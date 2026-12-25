import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {APP_DISPLAY_NAME} from '../../../core/config/app';
import {colors} from '../../../app/theme/colors';

export function LaunchScreen() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Text style={styles.title}>{APP_DISPLAY_NAME}</Text>
        <Text style={styles.subtitle}>UI foundation is ready.</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {flex: 1, backgroundColor: colors.background},
  container: {flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24},
  title: {color: colors.text, fontSize: 28, fontWeight: '700'},
  subtitle: {color: colors.muted, fontSize: 14, marginTop: 8},
});
