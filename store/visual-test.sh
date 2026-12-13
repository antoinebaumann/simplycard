#!/bin/bash
# Installe l'appli Android sur l'emulateur, la pilote et capture ce que voit vraiment un telephone.
mkdir -p out
adb install -r universal.apk
adb shell settings put global window_animation_scale 0
adb shell am set-debug-app --persistent com.android.chrome || true
adb shell 'echo "chrome --enable-remote-debugging" > /data/local/tmp/chrome-command-line' || true
adb shell monkey -p fr.cartes.simples -c android.intent.category.LAUNCHER 1
sleep 25
adb exec-out screencap -p > out/00_lancement.png
python3 store/visual_cdp.py || echo "pilotage incomplet"
if command -v ffmpeg >/dev/null && [ -s out/video.mp4 ]; then ffmpeg -loglevel error -i out/video.mp4 -vf fps=2,scale=360:-1 out/v_%02d.png; fi
ls -la out
