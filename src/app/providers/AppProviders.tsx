import React, {PropsWithChildren} from 'react';
import {StatusBar, View} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';

export function AppProviders({children}: PropsWithChildren) {
  return (
    <View style={{flex: 1}}>
      <SafeAreaProvider>
        <View style={{flex: 1, backgroundColor: '#F6F7F8'}}>
          <StatusBar barStyle="dark-content" />
          {children}
        </View>
      </SafeAreaProvider>
    </View>
  );
}
