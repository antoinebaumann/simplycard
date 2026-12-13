#!/bin/bash
# Test de lancement iPhone : construit l'appli comme ios-build.sh, l'installe sur un simulateur,
# la lance 30 s, prend une capture et echoue si elle a plante.
set -uo pipefail
ROOT="$(pwd)"; mkdir -p out
XC=$(ls -d /Applications/Xcode*.app | sort -V | tail -1); sudo xcode-select -s "$XC"; xcodebuild -version
rm -rf www && mkdir www
cp index.html extra.js social.js payments.js privacy.html manifest.json icon-192.png icon-512.png apple-touch-icon.png bg-day.jpg www/
cp -R bg www/bg
npm install --no-audit --no-fund >/dev/null
npx cap add ios >/dev/null || exit 1
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Debug -sdk iphonesimulator \
  -derivedDataPath build/sim CODE_SIGNING_ALLOWED=NO PRODUCT_BUNDLE_IDENTIFIER=fr.cartes.simples build -quiet || exit 1
APP=$(find build/sim -name 'App.app' -path '*iphonesimulator*' | head -1); echo "APP=$APP"
DEV=$(xcrun simctl list devices available | grep -E 'iPhone 1[5-7]' | head -1 | sed -E 's/.*\(([0-9A-F-]{36})\).*/\1/')
[ -n "$DEV" ] || DEV=$(xcrun simctl list devices available | grep iPhone | head -1 | sed -E 's/.*\(([0-9A-F-]{36})\).*/\1/')
echo "Simulateur $DEV"; xcrun simctl boot "$DEV"; xcrun simctl bootstatus "$DEV" -b
xcrun simctl install "$DEV" "$APP"
xcrun simctl spawn "$DEV" log stream --style compact --predicate 'process == "App"' > out/log.txt 2>&1 &
LOGPID=$!
PID=$(xcrun simctl launch "$DEV" fr.cartes.simples | awk '{print $NF}'); echo "PID lancement : $PID"
sleep 30
xcrun simctl io "$DEV" screenshot out/ecran.png
kill $LOGPID 2>/dev/null
ALIVE=$(xcrun simctl spawn "$DEV" launchctl list | grep -c "fr.cartes.simples" || true)
CRASH=$(ls ~/Library/Logs/DiagnosticReports/ 2>/dev/null | grep -i '^App' || true)
echo "Toujours en vie : $ALIVE ; rapports de plantage : ${CRASH:-aucun}"
grep -iE "error|exception|fatal" out/log.txt | head -30
cp ~/Library/Logs/DiagnosticReports/App* out/ 2>/dev/null
if [ "$ALIVE" = "0" ] || [ -n "$CRASH" ]; then echo "ECHEC : l'appli ne tourne plus"; exit 1; fi
echo "OK : l'appli tourne apres 30 s"
