#!/bin/bash
# Re-signe un AAB construit par android.yml avec la clé d'envoi Google Play (SHA1 D8:65:50:F4...).
# La clé = zip PWABuilder d'origine (signing.keystore + signing-key-info.txt), à ne JAMAIS committer.
# Usage : bash store/resign-aab.sh EasyCards-N.aab <dossier contenant signing.keystore et signing-key-info.txt>
set -euo pipefail
AAB="$1"; K="$2"; OUT="${AAB%.aab}-signe.aab"
cp "$AAB" "$OUT"
zip -q -d "$OUT" 'META-INF/*.SF' 'META-INF/*.RSA' 'META-INF/*.EC' 'META-INF/*.DSA' 'META-INF/MANIFEST.MF' || true
SP=$(grep -i 'store password' "$K/signing-key-info.txt" | sed 's/.*: *//' | tr -d '\r')
KP=$(grep -i '^key password' "$K/signing-key-info.txt" | sed 's/.*: *//' | tr -d '\r')
jarsigner -sigalg SHA256withRSA -digestalg SHA-256 -keystore "$K/signing.keystore" -storepass "$SP" -keypass "$KP" "$OUT" my-key-alias >/dev/null
keytool -printcert -jarfile "$OUT" | grep -q 'D8:65:50:F4:B7:90:AB:87:79:91:4C:39:EA:22:02:94:18:CC:74:4D' && echo "OK clé d'envoi : $OUT" || { echo "MAUVAISE CLE"; exit 1; }
