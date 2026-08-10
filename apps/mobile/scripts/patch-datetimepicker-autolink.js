/**
 * CLI 15.0.x only detects packages that implement ReactPackage or extend TurboReactPackage.
 * datetimepicker 9.x extends BaseReactPackage, so Android autolinking returns null.
 * Re-apply after installs until CLI is upgraded or datetimepicker is patched upstream.
 */
const fs = require('fs');
const path = require('path');

const target = path.resolve(
  __dirname,
  '../../../node_modules/@react-native-community/datetimepicker/android/src/main/java/com/reactcommunity/rndatetimepicker/RNDateTimePickerPackage.java',
);

if (!fs.existsSync(target)) {
  console.warn('[patch-datetimepicker] Package.java not found, skip');
  process.exit(0);
}

let src = fs.readFileSync(target, 'utf8');
const needle = 'public class RNDateTimePickerPackage extends BaseReactPackage {';
const replacement =
  'public class RNDateTimePickerPackage extends BaseReactPackage implements com.facebook.react.ReactPackage {';
if (src.includes(needle)) {
  fs.writeFileSync(target, src.replace(needle, replacement));
  console.log('[patch-datetimepicker] Applied ReactPackage implements patch');
} else if (src.includes('implements com.facebook.react.ReactPackage') || src.includes('implements ReactPackage')) {
  console.log('[patch-datetimepicker] Already patched');
} else {
  console.warn('[patch-datetimepicker] Unexpected Package.java contents, skip');
}
