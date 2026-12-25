const fs = require('node:fs');
const path = require('node:path');

const packageRoot = path.resolve(__dirname, '../node_modules/@expo-google-fonts/plus-jakarta-sans');
const target = path.resolve(__dirname, '../src/assets/fonts');
const faces = [
  ['400Regular', 'PlusJakartaSans_400Regular.ttf'],
  ['500Medium', 'PlusJakartaSans_500Medium.ttf'],
  ['600SemiBold', 'PlusJakartaSans_600SemiBold.ttf'],
  ['700Bold', 'PlusJakartaSans_700Bold.ttf'],
  ['800ExtraBold', 'PlusJakartaSans_800ExtraBold.ttf'],
];

if (!fs.existsSync(packageRoot)) {
  console.error('Plus Jakarta Sans package is missing. Run npm install before copying fonts.');
  process.exit(1);
}
fs.mkdirSync(target, {recursive: true});
for (const [folder, filename] of faces) {
  const source = path.join(packageRoot, folder, filename);
  if (!fs.existsSync(source)) {
    throw new Error(`Expected Plus Jakarta Sans font is missing: ${source}`);
  }
  fs.copyFileSync(source, path.join(target, filename));
}
const licenseCandidates = ['OFL.txt', 'OFL', 'LICENSE'];
for (const candidate of licenseCandidates) {
  const source = path.join(packageRoot, candidate);
  if (fs.existsSync(source) && fs.statSync(source).isFile()) {
    fs.copyFileSync(source, path.join(target, 'PlusJakartaSans-LICENSE.txt'));
    break;
  }
}
console.log('Copied Plus Jakarta Sans font faces into src/assets/fonts.');
