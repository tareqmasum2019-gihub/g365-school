#!/bin/bash
# usage: ANDROID_HOME=... ./build.sh   -> G365-Food.apk  (keystore stays outside the repo)
set -e; cd "$(dirname "$0")"
KS=${KS:-/home/claude/apk/g365food.jks}; KP=${KP:-g365food-key}
BT=$(ls -d $ANDROID_HOME/build-tools/* | tail -1); AJ=$(ls -d $ANDROID_HOME/platforms/android-* | tail -1)/android.jar
rm -rf app/obj app/gen app/*.apk app/classes.dex app/res.zip; mkdir -p app/obj app/gen
$BT/aapt2 compile --dir app/res -o app/res.zip
$BT/aapt2 link -o app/base.apk -I $AJ --manifest app/AndroidManifest.xml -R app/res.zip --java app/gen --auto-add-overlay --min-sdk-version 23 --target-sdk-version 34
javac -nowarn -g:none -source 8 -target 8 -bootclasspath $AJ -d app/obj $(find app/src app/gen -name '*.java')
$BT/d8 --lib $AJ --min-api 23 --output app $(find app/obj -name '*.class')
cp app/base.apk app/unsigned.apk; (cd app && zip -q -j unsigned.apk classes.dex)
$BT/zipalign -f 4 app/unsigned.apk app/aligned.apk
[ -f "$KS" ] || keytool -genkeypair -keystore "$KS" -alias g365food -keyalg RSA -keysize 2048 -validity 10000 -storepass "$KP" -keypass "$KP" -dname "CN=G365 Food"
$BT/apksigner sign --ks "$KS" --ks-pass pass:"$KP" --out G365-Food.apk app/aligned.apk
rm -f app/base.apk app/unsigned.apk app/aligned.apk app/res.zip app/classes.dex G365-Food.apk.idsig
rm -rf app/obj app/gen
