#!/bin/bash
# Installe l'APK, lance l'appli, attend, puis enregistre logcat + capture. Echoue si l'appli a plante.
mkdir -p out; cp manifest.xml out/ 2>/dev/null
adb install -r universal.apk
adb logcat -c
adb shell monkey -p fr.cartes.simples -c android.intent.category.LAUNCHER 1
sleep 25
adb exec-out screencap -p > out/ecran.png
adb logcat -d > out/logcat.txt
adb shell pidof fr.cartes.simples > out/pid.txt || true
grep -n -A40 "FATAL EXCEPTION" out/logcat.txt > out/crash.txt || true
echo "=== CRASH ==="; cat out/crash.txt | head -80
echo "=== PID ==="; cat out/pid.txt
if [ -s out/crash.txt ]; then exit 1; fi
