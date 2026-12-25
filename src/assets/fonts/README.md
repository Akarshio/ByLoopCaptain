# App-bundled typefaces

Inter Regular, Medium, SemiBold and Bold are committed in this folder. Plus Jakarta Sans uses the licensed TTF faces from the pinned `@expo-google-fonts/plus-jakarta-sans@0.4.2` package. The app `postinstall` script copies the five required faces into this folder and then runs `react-native-asset`, which registers the local fonts for native Android and iOS builds.

The typography wrapper in `src/shared/components/ThemedText.tsx` chooses Plus Jakarta Sans for heading roles and Inter for body/form roles. Android uses the registered font file family name; iOS uses the font's PostScript family name. The application does not fetch typefaces at runtime.
