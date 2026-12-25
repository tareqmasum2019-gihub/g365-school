#!/bin/bash
# usage: ANDROID_HOME=... ./build.sh   -> G365-School.apk
set -e; cd "$(dirname "$0")"
BT=$(ls -d $ANDROID_HOME/build-tools/* | tail -1); AJ=$(ls -d $ANDROID_HOME/platforms/android-* | tail -1)/android.jar
rm -rf app/obj app/gen app/*.apk app/classes.dex; mkdir -p app/obj app/gen
mkdir -p app/assets; cp ../index.html app/assets/index.html 2>/dev/null || true
rm -f app/res.zip; $BT/aapt2 compile --dir app/res -o app/res.zip
$BT/aapt2 link -o app/base.apk -I $AJ --manifest app/AndroidManifest.xml -R app/res.zip --java app/gen --auto-add-overlay --min-sdk-version 23 --target-sdk-version 34 -A app/assets
javac -nowarn -g:none -source 8 -target 8 -bootclasspath $AJ -d app/obj $(find app/src app/gen -name '*.java')
$BT/d8 --lib $AJ --min-api 23 --output app $(find app/obj -name '*.class')
cp app/base.apk app/unsigned.apk; (cd app && zip -q -j unsigned.apk classes.dex)
$BT/zipalign -f 4 app/unsigned.apk app/aligned.apk
[ -f g365.jks ] || keytool -genkeypair -keystore g365.jks -alias g365 -keyalg RSA -keysize 2048 -validity 10000 -storepass g365school -keypass g365school -dname "CN=G365 School"
$BT/apksigner sign --ks g365.jks --ks-pass pass:g365school --out G365-School.apk app/aligned.apk
