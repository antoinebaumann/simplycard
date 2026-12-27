#!/bin/bash
# Construit EasyCards pour iPhone et l'envoie sur TestFlight (lancé par GitHub Actions sur un Mac)
set -euo pipefail
ROOT="$(pwd)"
# Xcode 26 (comme les versions deja validees) s'il est la, sinon le plus recent ; jamais une beta (refusee par Apple)
XC=$(ls -d /Applications/Xcode_26*.app 2>/dev/null | grep -vi beta | sort -V | tail -1 || true)
[ -n "$XC" ] || XC=$(ls -d /Applications/Xcode*.app | grep -vi beta | sort -V | tail -1)
sudo xcode-select -s "$XC"; xcodebuild -version
sudo xcodebuild -runFirstLaunch || true
xcodebuild -showsdks || true
xcrun simctl list runtimes | grep -i ios || xcodebuild -downloadPlatform iOS || true

# 3. Cle App Store Connect (secrets GitHub)
mkdir -p ~/private_keys
KEYFILE=~/private_keys/AuthKey_${ASC_KEY_ID}.p8
# Nettoyage de la cle collee (retours chariot Windows, espaces, cle sans en-tete)
K=$(printf '%s' "$ASC_KEY_P8" | tr -d '\r')
if ! printf '%s' "$K" | grep -q 'BEGIN PRIVATE KEY'; then
  B=$(printf '%s' "$K" | tr -d ' \n\t')
  K=$(printf -- '-----BEGIN PRIVATE KEY-----\n%s\n-----END PRIVATE KEY-----' "$(printf '%s' "$B" | fold -w 64)")
fi
printf '%s\n' "$K" | sed 's/^[ \t]*//;s/[ \t]*$//' | grep -v '^$' > "$KEYFILE"
echo "Cle : $(wc -l < "$KEYFILE") lignes, debut=$(head -c 27 "$KEYFILE"), fin=$(tail -n1 "$KEYFILE" | head -c 25)"
openssl pkey -in "$KEYFILE" -noout || { echo "ERREUR : le secret ASC_KEY_P8 n est pas une cle .p8 valide"; exit 1; }
AUTH=(-allowProvisioningUpdates -authenticationKeyPath "$KEYFILE" -authenticationKeyID "$ASC_KEY_ID" -authenticationKeyIssuerID "$ASC_ISSUER_ID")

# 1. Le site devient le contenu de l'appli (fonctionne hors connexion)
rm -rf www && mkdir www
cp index.html cat.js extra.js social.js payments.js privacy.html manifest.json icon-192.png icon-512.png apple-touch-icon.png bg-day.jpg www/
cp -R bg www/bg
cp -R nsfw www/nsfw
npm install --no-audit --no-fund
npx cap add ios

# 2. Icone, nom, orientation, chiffrement
APPDIR=ios/App/App
ICONSET=$(find "$APPDIR/Assets.xcassets" -type d -name 'AppIcon.appiconset' | head -1)
rm -f "$ICONSET"/*.png
cp ios-icon-1024.png "$ICONSET/AppIcon-512@2x.png"
cat > "$ICONSET/Contents.json" <<'JSON'
{"images":[{"filename":"AppIcon-512@2x.png","idiom":"universal","platform":"ios","size":"1024x1024"}],"info":{"author":"xcode","version":1}}
JSON
for f in "$APPDIR"/Assets.xcassets/Splash.imageset/*.png; do cp ios-splash-2732.png "$f"; done
PL="$APPDIR/Info.plist"
/usr/libexec/PlistBuddy -c "Set :CFBundleDisplayName EasyCards" "$PL" 2>/dev/null || /usr/libexec/PlistBuddy -c "Add :CFBundleDisplayName string EasyCards" "$PL"
/usr/libexec/PlistBuddy -c "Delete :UISupportedInterfaceOrientations" "$PL" 2>/dev/null || true
/usr/libexec/PlistBuddy -c "Add :UISupportedInterfaceOrientations array" "$PL"
/usr/libexec/PlistBuddy -c "Add :UISupportedInterfaceOrientations:0 string UIInterfaceOrientationPortrait" "$PL"
/usr/libexec/PlistBuddy -c "Delete :UISupportedInterfaceOrientations~ipad" "$PL" 2>/dev/null || true
/usr/libexec/PlistBuddy -c "Add :UISupportedInterfaceOrientations~ipad array" "$PL"
/usr/libexec/PlistBuddy -c "Add :UISupportedInterfaceOrientations~ipad:0 string UIInterfaceOrientationPortrait" "$PL"
/usr/libexec/PlistBuddy -c "Add :UIRequiresFullScreen bool true" "$PL" 2>/dev/null || true
/usr/libexec/PlistBuddy -c "Add :ITSAppUsesNonExemptEncryption bool false" "$PL" 2>/dev/null || true

# 4. Compilation (signature faite a l export, avec le certificat de distribution)
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Release \
  -destination 'generic/platform=iOS' -archivePath "$ROOT/build/App.xcarchive" \
  DEVELOPMENT_TEAM="$APPLE_TEAM_ID" CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO CODE_SIGN_IDENTITY="" \
  PRODUCT_BUNDLE_IDENTIFIER=fr.cartes.simples MARKETING_VERSION=1.0 CURRENT_PROJECT_VERSION="$BUILD_NUMBER" \
  TARGETED_DEVICE_FAMILY=1 archive

# 5. Envoi vers App Store Connect / TestFlight
cat > "$ROOT/build/ExportOptions.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>method</key><string>app-store-connect</string>
<key>destination</key><string>export</string>
<key>teamID</key><string>${APPLE_TEAM_ID}</string>
<key>signingStyle</key><string>automatic</string>
<key>manageAppVersionAndBuildNumber</key><false/>
</dict></plist>
PLIST
xcodebuild -exportArchive -archivePath "$ROOT/build/App.xcarchive" -exportOptionsPlist "$ROOT/build/ExportOptions.plist" \
  -exportPath "$ROOT/build/export" "${AUTH[@]}"
IPA=$(ls "$ROOT"/build/export/*.ipa | head -1); echo "IPA : $IPA"
# 6. Envoi vers App Store Connect (altool, sinon fastlane)
if xcrun altool --upload-app -f "$IPA" -t ios --apiKey "$ASC_KEY_ID" --apiIssuer "$ASC_ISSUER_ID"; then
  echo "Envoye sur App Store Connect (altool), build $BUILD_NUMBER"
else
  echo "altool a echoue, essai avec fastlane"
  python3 - <<PY
import json,os
k=open(os.path.expanduser("$KEYFILE")).read()
json.dump({"key_id":"$ASC_KEY_ID","issuer_id":"$ASC_ISSUER_ID","key":k,"in_house":False},open("$ROOT/build/asc.json","w"))
PY
  fastlane pilot upload --ipa "$IPA" --api_key_path "$ROOT/build/asc.json" --skip_waiting_for_build_processing true
  echo "Envoye sur App Store Connect (fastlane), build $BUILD_NUMBER"
fi
