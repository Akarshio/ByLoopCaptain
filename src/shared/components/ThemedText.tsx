import React from 'react';
import {
  Platform,
  StyleProp,
  StyleSheet,
  Text as NativeText,
  TextInput as NativeTextInput,
  TextInputProps,
  TextProps,
  TextStyle,
} from 'react-native';

type TextRole = 'heading' | 'body' | 'label';
type ThemedTextProps = TextProps & {variant?: TextRole};

function getWeight(style: StyleProp<TextStyle>): 400 | 500 | 600 | 700 | 800 {
  const value = StyleSheet.flatten(style)?.fontWeight;
  if (value === '900' || value === '800' || value === 800 || value === 900 || value === 'bold') return 800;
  if (value === '700' || value === 700) return 700;
  if (value === '600' || value === 600) return 600;
  if (value === '500' || value === 500) return 500;
  return 400;
}

function fontName(role: TextRole, weight: 400 | 500 | 600 | 700 | 800): string {
  const plus = {
    400: Platform.select({android: 'PlusJakartaSans_400Regular', ios: 'PlusJakartaSans-Regular'}),
    500: Platform.select({android: 'PlusJakartaSans_500Medium', ios: 'PlusJakartaSans-Medium'}),
    600: Platform.select({android: 'PlusJakartaSans_600SemiBold', ios: 'PlusJakartaSans-SemiBold'}),
    700: Platform.select({android: 'PlusJakartaSans_700Bold', ios: 'PlusJakartaSans-Bold'}),
    800: Platform.select({android: 'PlusJakartaSans_800ExtraBold', ios: 'PlusJakartaSans-ExtraBold'}),
  } as const;
  const inter = {
    400: 'Inter-Regular',
    500: 'Inter-Medium',
    600: 'Inter-SemiBold',
    700: 'Inter-Bold',
    800: 'Inter-Bold',
  } as const;
  return role === 'heading' ? (plus[weight] ?? plus[400])! : inter[weight];
}

/** Prefer an explicit heading/body/label role. The fallback keeps compact bold section titles on the display family without promoting small Inter labels. */
export function ThemedText({style, variant, ...props}: ThemedTextProps) {
  const flattened = StyleSheet.flatten(style) || {};
  const weight = getWeight(style);
  const fontSize = flattened.fontSize ?? 14;
  const semanticHeader = props.accessibilityRole === 'header';
  // Stitch typography roles: headlines and compact bold section titles use Plus Jakarta Sans.
  // Body and label tokens remain Inter, including medium/semibold labels.
  const inferredRole: TextRole = semanticHeader || fontSize >= 18 || (fontSize >= 14 && weight >= 700) ? 'heading' : 'body';
  const family = flattened.fontFamily || fontName(variant || inferredRole, weight);
  return <NativeText {...props} style={[style, {fontFamily: family, fontWeight: 'normal'}]} />;
}

/** TextInput remains Inter because it is interface/body content rather than a display heading. */
export function ThemedTextInput({style, ...props}: TextInputProps) {
  const weight = getWeight(style);
  return <NativeTextInput {...props} style={[style, {fontFamily: fontName('body', weight), fontWeight: 'normal'}]} />;
}
