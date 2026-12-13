#!/bin/bash
# Installe l'appli Android sur l'emulateur, la pilote et capture ce que voit vraiment un telephone.
mkdir -p out
adb install -r universal.apk
adb shell settings put global window_animation_scale 0
adb shell am set-debug-app --persistent com.android.chrome || true
adb shell 'echo "_ --disable-fre --no-default-browser-check --no-first-run --enable-remote-debugging --remote-allow-origins=*" > /data/local/tmp/chrome-command-line' || true
echo "lancement"; adb shell monkey -p fr.cartes.simples -c android.intent.category.LAUNCHER 1
sleep 15
# passe les ecrans d'accueil de Chrome s'ils apparaissent
for i in 1 2 3 4 5 6; do
  timeout 25 adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; timeout 15 adb pull /sdcard/ui.xml /tmp/ui.xml >/dev/null 2>&1
  python3 store/tap_text.py /tmp/ui.xml "Use without an account" "No thanks" "No Thanks" "Got it" "Accept & continue" "Continue" "Skip" "Allow" "Not now" || break
  sleep 4
done
sleep 10
adb exec-out screencap -p > out/00_lancement.png
adb exec-out screencap -p > out/00b_apres_chrome.png
timeout 420 python3 -u store/visual_cdp.py || echo "pilotage incomplet"
if command -v ffmpeg >/dev/null && [ -s out/video.mp4 ]; then ffmpeg -loglevel error -i out/video.mp4 -vf fps=2,scale=360:-1 out/v_%02d.png; fi
ls -la out
