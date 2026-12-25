# CaptainByLoop

React Native 0.89.0 / TypeScript app.

- Workspace folder: `ByLoopCaptain`
- App display name: `CaptainByLoop`
- Android applicationId / iOS bundle ID: `com.byloop.captain`

## Native resource locations

All native resources are stored directly in their actual app-specific locations; no intermediate native resource folder is used.

- Android launcher images: `android/app/src/main/res/mipmap-*/`
- Android adaptive icon XML: `android/app/src/main/res/mipmap-anydpi-v26/`
- Android launcher background color: `android/app/src/main/res/values/byloop_launcher_colors.xml`
- iOS app icon: `ios/CaptainByLoop/Images.xcassets/AppIcon.appiconset/`
- Original SVG artwork: `src/assets/branding/byloop-app-icon.svg`

Run `npm install`, then `npx react-native-asset`, then `npm run typecheck`. The workspace initializer creates any missing native project scaffolding while preserving icons already present at these final paths.

Launch Android with `npm start` in one terminal and `npm run android` in another. Launch iOS only on macOS with Xcode using `npm run ios`.
