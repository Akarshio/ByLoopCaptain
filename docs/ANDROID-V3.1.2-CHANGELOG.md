# Captain V3.1.2 Android GPS — Change Log

- Restored user-supplied Android native project files.
- Added Ride-scoped location foreground service and notification.
- Added Android runtime permissions and Android 14+ location FGS declaration.
- Added AES-GCM encrypted bounded local sample queue backed by Android Keystore.
- Added RN native module and package registration.
- Added Headless JS sample synchronization through the existing authenticated API client.
- Added app-resume sync, backend terminal-state tracking shutdown, and final sample acknowledgement before ordinary Ride completion.
- Preserved existing Ride/fare/business logic; no Maps/routing API or fare algorithm was added.
- iOS files were not supplied and are not modified.
- Android APK/AAB build not run: missing Gradle wrapper scripts/JAR, Gradle installation, Android SDK and node_modules.
