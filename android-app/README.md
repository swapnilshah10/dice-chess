# Dice Chess Android app

Capacitor shell that opens https://dicechess.silentkillerop.me full screen (`server.url` in `capacitor.config.json`).
It loads the live site instead of bundling it because online play talks to `/ws` on the same origin. `www/offline.html` shows when there is no network.
Launcher icons are generated from `public/icon-512.png` (adaptive background #312E2B).

## Build on this Mac (toolchain from the Atom Reaction app, not installed system-wide)
    export JAVA_HOME=~/atom-android-tools/jdk/Contents/Home ANDROID_HOME=~/atom-android-tools/sdk
    echo "sdk.dir=$ANDROID_HOME" > android/local.properties        # gitignored
    cd android && ./gradlew assembleDebug --no-daemon
`android/gradle/wrapper/gradle-wrapper.properties` points `distributionUrl` at the local `~/atom-android-tools/gradle-8.11.1-all.zip` because Java on this Mac cannot reach services.gradle.org. Do not commit that line. Debug APK: `android/app/build/outputs/apk/debug/app-debug.apk` (copied to `~/Desktop/dice-chess-test.apk`, checked on the `atom_mid` emulator). Status and navigation bars are coloured natively in `res/values/styles.xml`, because the remote site cannot call the StatusBar plugin.

## Build elsewhere (needs JDK 17+ and the Android SDK)
    cd android-app && npm install
    npx cap sync android
    npm run apk      # android/app/build/outputs/apk/debug/app-debug.apk
    npm run bundle   # release .aab for Play Console (needs a signing config)

`npx cap open android` opens the project in Android Studio. Bump `versionCode` in `android/app/build.gradle` for every Play upload.
