# ByLoop Captain V3.1.2 — Android Foreground Ride GPS

## What is included

- The native Android application scaffold is restored using the supplied `AndroidManifest.xml`, `MainActivity.kt`, `MainApplication.kt`, app/root Gradle files, `settings.gradle`, `gradle.properties` and Gradle wrapper properties.
- A non-exported Android `location` foreground service starts only after the Captain's Bike Ride screen is active and precise location permission has been granted.
- The service registers GPS and network location providers, keeps a persistent low-importance notification, samples no faster than 15 seconds, rejects stale/future/invalid/poor-accuracy fixes and stops after Ride completion or a terminal state detected by the active Ride screen.
- Samples are buffered in app-private preferences encrypted with an AES-GCM key held in Android Keystore. The queue is capped at 1,200 records (five hours at the configured 15-second interval).
- A small React Native bridge starts/stops the service, reads queued samples and acknowledges accepted samples. Every newly stored sample also wakes a short React Native Headless JS task. That task uploads through the existing authenticated Backend API client while the app UI is backgrounded; it never copies JWT/refresh tokens into native code. When the UI is active, the Ride screen also drains the queue and performs the final GPS sample acknowledgement before normal completion.
- Transient network/server failures retain the encrypted sample with the same ID and payload. The next location tick wakes another upload attempt, and app resume drains the queue again. Backend duplicate responses are acknowledged idempotently; expired/poor-quality samples are discarded rather than represented as trusted evidence.
- A service that is recreated by Android (`START_STICKY`) restores its Ride ID and resumes collection. Removing the app task does not intentionally stop the active Ride service.
- No Maps SDK, Directions API, geocoder, routing provider, extra npm dependency or third-party location dependency was added.

## Privacy and Android permissions

The manifest declares coarse/fine location, foreground-service, foreground-service-location and notification permissions. The app asks for precise location when the active Ride screen starts. Android 13+ notification permission is requested separately; denial does not turn into a false location-permission success.

The service is started from the visible active Ride screen and uses the Android location foreground-service type, so the system exposes an ongoing-service notice. Android treats location access performed by a running location foreground service as foreground access while the app is backgrounded or the screen is off. The implementation deliberately does not request unrestricted `ACCESS_BACKGROUND_LOCATION`; it does not need to start location tracking while the app is already in the background. The service continues only after a Captain-initiated active Ride has started in the foreground. Android 14+ additionally requires the `location` service type, `FOREGROUND_SERVICE_LOCATION`, enabled device location and coarse/fine runtime permission; these are declared/checked here.

Tracking is Ride-scoped. It does not run during ordinary online/offline availability or Food Delivery jobs. The native queue contains only that active Ride's samples and is cleared when the Ride ends or the Backend reports a terminal Ride status.

## Backend synchronization behavior

The native service collects locally while the React Native screen is suspended. When the app is active, JS uploads samples through `/captain/rides/:rideId/route-samples` using the saved access/refresh session in the existing API client. Accepted or duplicate samples are acknowledged and removed from the local queue. Transient network failures retain the same sample ID and payload. Stale samples are discarded client-side according to the Backend's configured 120-second default freshness limit; Backend rate-limit responses retain the sample for a later retry.

The Android service does not calculate route distance, travelled kilometres or fare. GPS samples remain operational evidence only. The existing straight-line value remains a provisional estimate and must not be described as actual road distance. A fresh final sample must be acknowledged by the Backend before ordinary Ride completion; the explicit complete-with-review path remains available when reliable evidence cannot be obtained.

## Native files

- `android/app/src/main/AndroidManifest.xml`
- `android/app/src/main/java/com/byloop/captain/MainActivity.kt`
- `android/app/src/main/java/com/byloop/captain/MainApplication.kt`
- `android/app/src/main/java/com/byloop/captain/location/RideLocationForegroundService.kt`
- `android/app/src/main/java/com/byloop/captain/location/RideTrackingModule.kt`
- `android/app/src/main/java/com/byloop/captain/location/RideTrackingPackage.kt`
- `android/app/src/main/java/com/byloop/captain/location/RideTrackingStore.kt`
- `android/app/src/main/java/com/byloop/captain/location/RideGpsSyncHeadlessService.kt`
- `src/shared/api/rideGpsHeadlessTask.ts`
- `android/app/build.gradle`, `android/build.gradle`, `android/settings.gradle`, `android/gradle.properties`, `android/gradle/wrapper/gradle-wrapper.properties`

## Platform scope

This delivery completes the supplied Android native side only. No iOS native project was supplied, so no iOS Info.plist, Xcode capability, AppDelegate, Podfile, or native location implementation is modified or claimed complete. The iOS JavaScript branch remains the baseline behavior and requires the actual iOS project before a background-location implementation can be finished.

## Build requirements and limitation

The supplied files did not include `gradlew`, `gradlew.bat` or `gradle-wrapper.jar`; they were not fabricated. The runtime also did not have Android SDK (`ANDROID_HOME`/`ANDROID_SDK_ROOT`), Gradle or installed JS dependencies, so an APK/AAB build and device test were not run. Use Android Studio with Android SDK Platform 37, matching Build Tools/NDK from the supplied Gradle config, Java 21, and Gradle 9.4.1. Generate a standard wrapper in the `android/` directory with `gradle wrapper --gradle-version 9.4.1` on a machine with Gradle installed, or open the project in Android Studio and sync using its installed Gradle.

## Physical-device verification checklist

1. Install a debug build on Android 10+ and grant precise location.
2. Start a Bike Ride; confirm the persistent `ByLoop Captain · Active Ride` foreground-service notification appears.
3. Lock the phone and leave ByLoop in the background for several minutes; confirm GPS samples accumulate in the encrypted app-private queue.
4. Return to ByLoop with network enabled; confirm samples sync and are acknowledged without duplicate IDs.
5. Disable data during the Ride, then restore it; confirm the same sample IDs retry and the queue drains subject to the Backend sampling interval/freshness policy.
6. Complete a Ride; confirm the final sample is acknowledged before the completion request and the foreground notification disappears afterward.
7. Complete with review when GPS is unavailable; confirm no fabricated travelled distance/fare is created and the service stops after Backend completion.
8. Cancel/expire a Ride from another session; bring the Captain app to foreground and verify terminal-state polling stops the service.
9. Deny/revoke location or notification permission; verify no success is displayed and the explicit review path remains usable.
10. Test process recreation, task removal, device reboot, battery saver and OEM battery-management behavior on supported devices. Android may still restrict background execution under force-stop, reboot, user revocation or manufacturer-specific task killers; those cases require device-specific verification.
