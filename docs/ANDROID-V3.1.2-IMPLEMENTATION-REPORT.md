# ByLoop Captain V3.1.2 — Android GPS Native Completion Report

## Baseline and scope

- Baseline: supplied `ByLoopCaptain-V3.1.2.zip` from the V3.1.2 combined repository.
- Native configuration inputs: the eight user-supplied Android files (`AndroidManifest.xml`, `MainActivity.kt`, `MainApplication.kt`, app/root `build.gradle`, `gradle.properties`, `settings.gradle`, `gradle-wrapper.properties`).
- Implemented scope: Captain Android native location foreground service, Android Keystore queue, React Native bridge, background JS upload task, Ride-screen sync/final-sample sequencing.
- Not modified: ByLoopBackend, ByLoopUser, ByLoopRestaurant, and all iOS native files.
- Deferred: Maps/routing provider, road-distance algorithm, travelled-distance computation, and fare algorithm redesign.

## Implemented

1. Restored the Android Gradle/native source scaffold from the files supplied by the user.
2. Added a non-exported `location` foreground service and Android 10+ foreground-service type declaration.
3. Declared coarse/fine, `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_LOCATION`, and notification permissions. The service is started only from the visible active Ride screen after permission and device-location checks.
4. Added 15-second GPS/network provider updates, stale/future/invalid/poor-accuracy filtering, provider retry, persistent service notification and terminal Ride shutdown.
5. Stored GPS evidence in an app-private queue encrypted with AES-GCM and an Android Keystore key. Queue is bounded at 1,200 samples. No distance or fare is computed.
6. Added a manually registered React Native native module for starting/stopping tracking, queue reads/acks and service status.
7. Added a Headless JS worker: each newly persisted location sample wakes the JS worker which uses the existing authenticated API client to upload samples. JWT/refresh tokens are not passed into native code. Transient failures keep the same sample ID/payload for retry; app resume also drains the queue.
8. Ride screen ensures the final GPS sample is acknowledged before ordinary completion; if this cannot be achieved, user can explicitly complete with review. Successful completion and terminal-state detection stop Android tracking.
9. No Maps SDK, directions API, geocoding API, paid provider, or new npm dependency added.

## Key changed/new files

### Modified

- `android/app/src/main/AndroidManifest.xml`
- `android/app/src/main/java/com/byloop/captain/MainApplication.kt`
- `android/app/build.gradle`
- `android/build.gradle`
- `android/settings.gradle`
- `android/gradle.properties`
- `android/gradle/wrapper/gradle-wrapper.properties`
- `src/shared/api/location.ts`
- `src/features/flows/screens/ReferenceFlowScreens.tsx`
- `index.js`

### New

- `android/app/src/main/java/com/byloop/captain/location/RideLocationForegroundService.kt`
- `android/app/src/main/java/com/byloop/captain/location/RideTrackingModule.kt`
- `android/app/src/main/java/com/byloop/captain/location/RideTrackingPackage.kt`
- `android/app/src/main/java/com/byloop/captain/location/RideTrackingStore.kt`
- `android/app/src/main/java/com/byloop/captain/location/RideGpsSyncHeadlessService.kt`
- `android/app/src/main/res/drawable/ic_stat_byloop_location.xml`
- `android/app/src/main/res/values/strings.xml`
- `android/app/src/main/res/values/styles.xml` (created only because none existed in supplied native scaffold)
- `android/app/proguard-rules.pro` (minimal project file)
- `src/shared/api/rideGpsHeadlessTask.ts`
- `docs/ANDROID-V3.1.2-BACKGROUND-GPS.md`
- `docs/ANDROID-V3.1.2-IMPLEMENTATION-REPORT.md`
- `docs/ANDROID-V3.1.2-CHANGELOG.md`

## Verification performed

- TypeScript/TSX syntax transpile pass: 27 files, zero syntax diagnostics. This is a syntax parse, not a full TypeScript typecheck.
- Android XML parse: 7 XML files parsed successfully.
- Kotlin syntax parsing: `kotlinc` was invoked. It reported unresolved Android/React Native symbols because the Android SDK and React Native Android classpath are absent; no Kotlin parser/`expecting` diagnostics were reported. This is not a successful Kotlin compile.
- ZIP integrity: checked after packaging.
- No Android APK/AAB build or physical-device runtime test was run.

## Exact build blocker

The supplied Android files include `gradle-wrapper.properties`, but do not include `android/gradlew`, `android/gradlew.bat`, or `android/gradle/wrapper/gradle-wrapper.jar`. The runtime also has no installed `gradle`, no Android SDK / `ANDROID_HOME` / `ANDROID_SDK_ROOT`, and no project `node_modules`. The native source can be opened in Android Studio on a configured development machine, but a build cannot be claimed here.

Build environment needed: Java 21, Gradle 9.4.1 wrapper, Android SDK Platform/Build Tools 37, NDK 28.2.13676358 as specified by the supplied Gradle config, and dependencies installed from the project's lockfile (if present). Generate a standard Gradle wrapper using an installed Gradle distribution rather than fabricating wrapper files. Also resolve/confirm the plugin versions in the supplied root `android/build.gradle` if Gradle sync reports that the versionless `com.android.tools.build:gradle` or Kotlin plugin classpath cannot be resolved. The delivered source preserves the user's supplied Gradle file rather than guessing plugin versions.

## Runtime constraints

- Android location FGS must be started while a visible activity is in foreground and location permission is granted. It cannot be created from a background-only process on Android 14+ without the specific background-location allowance.
- The service is user-initiated and Ride-scoped. Android force-stop, permission revocation, reboot, and OEM battery/task-killer behavior require physical-device tests and can interrupt tracking.
- GPS collection continues in the native foreground service; uploads use Headless JS and the existing API client. Network loss keeps a bounded encrypted queue; very stale points are dropped/rejected according to the existing backend freshness rules.
- The iOS native implementation is not included because the user has not yet obtained the actual iOS project files.
- GPS points remain operational evidence only. Straight-line/Haversine values are estimates; no new road-distance/fare logic has been created.

## Release status

Android native source integration is complete in this delivery, but the APK/AAB and device-level validation remain pending because the SDK, Gradle wrapper binaries and package dependencies were unavailable in this environment. Do not treat this as a signed or production-validated Android build.
