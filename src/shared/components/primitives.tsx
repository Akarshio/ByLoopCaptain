import React, {PropsWithChildren} from 'react';
import {
  Image,
  ImageSourcePropType,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import {ThemedText as Text, ThemedTextInput as TextInput} from './ThemedText';

import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {ArrowLeft, ChevronRight, MapPin, Search, Star} from './icons.tsx';
import {colors, radius, spacing} from '../../app/theme/tokens';

export function AppFrame({children, background = colors.background, style}: PropsWithChildren<{background?: string; style?: StyleProp<ViewStyle>}>) {
  return <View style={[styles.frame, {backgroundColor: background}, style]}>{children}</View>;
}

export function PageHeader({title, subtitle, right, light = false, back}: {title: string; subtitle?: string; right?: React.ReactNode; light?: boolean; back?: () => void}) {
  const insets = useSafeAreaInsets();
  const textColor = light ? colors.surface : colors.primary;
  return (
    <View style={[styles.header, {paddingTop: insets.top + 10, paddingLeft: Math.max(18, insets.left + 8), paddingRight: Math.max(18, insets.right + 8)}]}>
      <View style={styles.headerMain}>
        {back ? <Pressable onPress={back} hitSlop={12} style={styles.iconButton}><ArrowLeft size={20} color={textColor} /></Pressable> : null}
        <View style={{flex: 1}}>
          <Text variant="heading" accessibilityRole="header" style={[styles.headerTitle, {color: textColor}]}>{title}</Text>
          {subtitle ? <Text style={[styles.headerSubtitle, {color: light ? '#D7DDDF' : colors.muted}]}>{subtitle}</Text> : null}
        </View>
        {right}
      </View>
    </View>
  );
}

export function AppText({children, size = 14, weight = '400', color = colors.primary, style, numberOfLines}: PropsWithChildren<{size?: number; weight?: TextStyle['fontWeight']; color?: string; style?: StyleProp<TextStyle>; numberOfLines?: number}>) {
  return <Text numberOfLines={numberOfLines} style={[{fontSize: size, fontWeight: weight, color, letterSpacing: size >= 20 ? -0.45 : 0}, style]}>{children}</Text>;
}

export function PrimaryButton({title, onPress, color = colors.ride, disabled = false, icon, style}: {title: string; onPress: () => void; color?: string; disabled?: boolean; icon?: React.ReactNode; style?: StyleProp<ViewStyle>}) {
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={({pressed}) => [styles.primaryButton, {backgroundColor: disabled ? '#AEB6BC' : color, opacity: pressed ? 0.88 : 1}, style]}>
      {icon}{<Text style={styles.primaryButtonText}>{title}</Text>}
    </Pressable>
  );
}

export function SecondaryButton({title, onPress, color = colors.primary, style}: {title: string; onPress: () => void; color?: string; style?: StyleProp<ViewStyle>}) {
  return <Pressable onPress={onPress} style={({pressed}) => [styles.secondaryButton, {borderColor: colors.outline, opacity: pressed ? 0.78 : 1}, style]}><Text style={[styles.secondaryButtonText, {color}]}>{title}</Text></Pressable>;
}

export function SurfaceCard({children, style, onPress}: PropsWithChildren<{style?: StyleProp<ViewStyle>; onPress?: () => void}>) {
  const content = <View style={[styles.card, style]}>{children}</View>;
  return onPress ? <Pressable onPress={onPress}>{content}</Pressable> : content;
}

export function Pill({label, background = colors.rideSoft, color = colors.ride, dot = false}: {label: string; background?: string; color?: string; dot?: boolean}) {
  return <View style={[styles.pill, {backgroundColor: background}]}>{dot ? <View style={[styles.dot, {backgroundColor: color}]} /> : null}<Text style={[styles.pillText, {color}]}>{label}</Text></View>;
}

export function SearchField({placeholder, value, onChangeText}: {placeholder: string; value?: string; onChangeText?: (value: string) => void}) {
  return <View style={styles.searchField}><Search size={18} color={colors.muted}/><TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#87909A" style={styles.searchInput}/></View>;
}

export function TextField({label, placeholder, value, onChangeText, keyboardType = 'default'}: {label: string; placeholder: string; value?: string; onChangeText?: (value: string) => void; keyboardType?: 'default' | 'phone-pad' | 'numeric'}) {
  return <View style={{gap: 7}}><Text style={styles.fieldLabel}>{label}</Text><TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#9AA1A9" keyboardType={keyboardType} style={styles.textField}/></View>;
}

export function SectionTitle({title, action, onAction}: {title: string; action?: string; onAction?: () => void}) {
  return <View style={styles.sectionTitleRow}><Text variant="heading" accessibilityRole="header" style={styles.sectionTitle}>{title}</Text>{action ? <Pressable onPress={onAction}><Text style={styles.actionText}>{action}</Text></Pressable> : null}</View>;
}

export function LocationRow({title, subtitle, accent = colors.ride}: {title: string; subtitle: string; accent?: string}) {
  return <View style={styles.locationRow}><View style={[styles.locationIcon, {backgroundColor: accent + '16'}]}><MapPin size={17} color={accent}/></View><View style={{flex: 1}}><Text style={styles.locationTitle}>{title}</Text><Text style={styles.locationSubtitle}>{subtitle}</Text></View><ChevronRight size={18} color="#929AA3"/></View>;
}

export function RestaurantCard({name, cuisine, time, rating, image}: {name: string; cuisine: string; time: string; rating: string; image: ImageSourcePropType}) {
  return <View style={styles.restaurantCard}><Image source={image} style={styles.restaurantImage}/><View style={styles.restaurantInfo}><Text variant="heading" style={styles.restaurantName}>{name}</Text><Text style={styles.restaurantCuisine}>{cuisine}</Text><View style={styles.restaurantMeta}><View style={styles.rating}><Star size={12} color="#E0A51B" fill="#E0A51B"/><Text style={styles.ratingText}>{rating}</Text></View><Text style={styles.restaurantCuisine}>· {time}</Text><Text style={styles.restaurantCuisine}>· Pure Veg</Text></View></View></View>;
}

export function MapBackdrop({accent = colors.ride}: {accent?: string}) {
  return <View pointerEvents="none" style={styles.mapRoot}>
    <View style={styles.mapBlockA}/><View style={styles.mapBlockB}/><View style={styles.mapBlockC}/><View style={styles.mapBlockD}/>
    <View style={styles.roadHorizontal}/><View style={styles.roadHorizontal2}/><View style={styles.roadVertical}/><View style={styles.roadVertical2}/>
    <View style={[styles.routeLine, {borderColor: accent}]}/>
    <View style={[styles.mapPin, {backgroundColor: accent}]}><View style={styles.mapPinInner}/></View>
    <View style={styles.mapLabel}><Text style={styles.mapLabelText}>CURRENT LOCATION</Text></View>
  </View>;
}

export function SmallIconButton({children, onPress}: PropsWithChildren<{onPress?: () => void}>) {
  return <Pressable onPress={onPress} style={styles.iconButton}>{children}</Pressable>;
}

export function BottomActionArea({children}: PropsWithChildren) {
  const insets = useSafeAreaInsets();
  return <View style={[styles.bottomAction, {paddingBottom: Math.max(insets.bottom, 10) + 10, paddingLeft: Math.max(18, insets.left + 8), paddingRight: Math.max(18, insets.right + 8)}]}>{children}</View>;
}

const styles = StyleSheet.create({
  frame: {flex: 1, overflow: 'hidden'},
  header: {paddingHorizontal: 18, paddingBottom: 14},
  headerMain: {minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: 10},
  headerTitle: {fontSize: 21, fontWeight: '800', letterSpacing: -0.5},
  headerSubtitle: {fontSize: 12, marginTop: 3},
  iconButton: {width: 40, height: 40, borderRadius: 12, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.outline},
  primaryButton: {height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, paddingHorizontal: 18},
  primaryButtonText: {color: '#FFFFFF', fontSize: 14, fontWeight: '700'},
  secondaryButton: {height: 48, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16},
  secondaryButtonText: {fontSize: 14, fontWeight: '700'},
  card: {backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.outline, padding: 16, shadowColor: '#101820', shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.035, shadowRadius: 8, elevation: 1},
  pill: {alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', gap: 6},
  pillText: {fontSize: 11, fontWeight: '700'},
  dot: {width: 6, height: 6, borderRadius: 3},
  searchField: {height: 48, backgroundColor: '#FFFFFF', borderRadius: 14, borderColor: colors.outline, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14},
  searchInput: {flex: 1, fontSize: 14, color: colors.primary, paddingVertical: 0},
  fieldLabel: {fontSize: 12, fontWeight: '700', color: colors.primary},
  textField: {height: 50, borderRadius: 12, borderWidth: 1, borderColor: colors.outline, paddingHorizontal: 14, backgroundColor: '#FFFFFF', color: colors.primary, fontSize: 15},
  sectionTitleRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  sectionTitle: {fontSize: 17, fontWeight: '800', color: colors.primary, letterSpacing: -0.25},
  actionText: {fontSize: 12, fontWeight: '700', color: colors.ride},
  locationRow: {flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomColor: '#EEF0F2', borderBottomWidth: 1},
  locationIcon: {height: 36, width: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center'},
  locationTitle: {fontSize: 13, fontWeight: '700', color: colors.primary},
  locationSubtitle: {fontSize: 11, color: colors.muted, marginTop: 3},
  restaurantCard: {flexDirection: 'row', gap: 12, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.outline, borderRadius: 14, padding: 9, marginBottom: 10},
  restaurantImage: {width: 104, height: 96, borderRadius: 10, backgroundColor: colors.surfaceVariant},
  restaurantInfo: {flex: 1, justifyContent: 'center', gap: 5},
  restaurantName: {fontSize: 15, fontWeight: '800', color: colors.primary},
  restaurantCuisine: {fontSize: 11, color: colors.muted},
  restaurantMeta: {flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap'},
  rating: {flexDirection: 'row', alignItems: 'center', gap: 3},
  ratingText: {fontSize: 11, fontWeight: '700', color: colors.primary},
  bottomAction: {paddingHorizontal: 18, paddingTop: 12, backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: colors.outline},
  mapRoot: {...StyleSheet.absoluteFill, backgroundColor: '#E9F0ED'},
  mapBlockA: {position: 'absolute', left: '5%', top: '9%', width: '30%', height: '20%', backgroundColor: '#DDE9E4', borderRadius: 14},
  mapBlockB: {position: 'absolute', right: '4%', top: '17%', width: '28%', height: '24%', backgroundColor: '#DDE9E4', borderRadius: 14},
  mapBlockC: {position: 'absolute', left: '10%', bottom: '21%', width: '34%', height: '21%', backgroundColor: '#DDE9E4', borderRadius: 14},
  mapBlockD: {position: 'absolute', right: '7%', bottom: '12%', width: '27%', height: '18%', backgroundColor: '#DDE9E4', borderRadius: 14},
  roadHorizontal: {position: 'absolute', height: 23, left: -20, right: -20, top: '39%', backgroundColor: '#FFFFFF', borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#D4E0DC', transform: [{rotate: '-7deg'}]},
  roadHorizontal2: {position: 'absolute', height: 18, left: -20, right: -20, top: '67%', backgroundColor: '#FFFFFF', borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#D4E0DC', transform: [{rotate: '5deg'}]},
  roadVertical: {position: 'absolute', width: 20, top: -20, bottom: -20, left: '38%', backgroundColor: '#FFFFFF', borderLeftWidth: 1, borderRightWidth: 1, borderColor: '#D4E0DC', transform: [{rotate: '9deg'}]},
  roadVertical2: {position: 'absolute', width: 17, top: -20, bottom: -20, right: '25%', backgroundColor: '#FFFFFF', borderLeftWidth: 1, borderRightWidth: 1, borderColor: '#D4E0DC', transform: [{rotate: '-12deg'}]},
  routeLine: {position: 'absolute', left: '15%', top: '25%', width: '68%', height: '43%', borderLeftWidth: 4, borderTopWidth: 4, borderRightWidth: 4, borderBottomWidth: 0, borderTopLeftRadius: 30, borderTopRightRadius: 24, borderBottomRightRadius: 24, opacity: 0.85, transform: [{rotate: '2deg'}]},
  mapPin: {position: 'absolute', left: '46%', top: '43%', width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: '#FFFFFF'},
  mapPinInner: {width: 8, height: 8, borderRadius: 4, backgroundColor: '#FFFFFF'},
  mapLabel: {position: 'absolute', left: '49%', top: '39%', backgroundColor: '#FFFFFF', paddingHorizontal: 8, paddingVertical: 5, borderRadius: 7},
  mapLabelText: {fontSize: 8, fontWeight: '800', color: colors.primary, letterSpacing: 0.5},
});
