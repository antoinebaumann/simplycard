#!/bin/bash
# Construit l'appli Android EasyCards (TWA) et la publie en "release" GitHub (signature finale faite ensuite avec la vraie cle)
set -euo pipefail
VC="${1:-2}"; VN="${2:-1.1}"
npm i -g @bubblewrap/cli >/dev/null
mkdir -p ~/.bubblewrap
JDK="${JAVA_HOME_17_X64:-$JAVA_HOME}"
[ -e "$ANDROID_HOME/tools" ] || ln -s "$ANDROID_HOME/cmdline-tools/latest" "$ANDROID_HOME/tools" 2>/dev/null || sudo ln -s "$ANDROID_HOME/cmdline-tools/latest" "$ANDROID_HOME/tools"
ls "$ANDROID_HOME" "$ANDROID_HOME/build-tools" | head -30
echo "{\"jdkPath\":\"$JDK\",\"androidSdkPath\":\"$ANDROID_HOME\"}" > ~/.bubblewrap/config.json
(yes || true) | "$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" --licenses >/dev/null || true
rm -rf twa && mkdir twa && cd twa
python3 - "$VC" "$VN" <<'PY'
import json,sys
m=json.load(open("../twa-manifest.json")); m["appVersionCode"]=int(sys.argv[1]); m["appVersionName"]=sys.argv[2]; m["appVersion"]=sys.argv[2]
json.dump(m,open("twa-manifest.json","w"),indent=2)
PY
keytool -genkeypair -keystore android.keystore -alias android -storepass temp1234 -keypass temp1234 -dname "CN=EasyCards" -keyalg RSA -keysize 2048 -validity 10000 >/dev/null
export BUBBLEWRAP_KEYSTORE_PASSWORD=temp1234 BUBBLEWRAP_KEY_PASSWORD=temp1234
(yes "" || true) | bubblewrap update --skipVersionUpgrade --manifest=./twa-manifest.json
# Correctif 13/12/2026 : la minification (R8) renomme une classe d'androidbrowserhelper -> plantage au lancement
# ("Component class G0.u does not exist", LauncherActivity). On desactive la minification.
sed -i 's/minifyEnabled true/minifyEnabled false/' app/build.gradle
grep -q "minifyEnabled true" app/build.gradle && { echo "minifyEnabled encore actif"; exit 1; }
(yes "" || true) | bubblewrap build --skipPwaValidation
ls -la
cp app-release-bundle.aab "../EasyCards-$VC.aab"
