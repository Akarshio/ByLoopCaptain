import React from 'react';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {Bike, Wallet, History, UserRound} from '../../shared/components/icons.tsx';
import {RootStackParamList, CaptainTabParamList} from './types';
import {CaptainSplashScreen} from '../../features/boot/screens/CaptainSplashScreen';
import {CaptainLoginScreen} from '../../features/auth/screens/CaptainLoginScreen';
import {CaptainHomeScreen} from '../../features/home/screens/CaptainHomeScreen';
import {CaptainEarningsScreen} from '../../features/earnings/screens/CaptainEarningsScreen';
import {CaptainHistoryScreen} from '../../features/history/screens/CaptainHistoryScreen';
import {CaptainProfileScreen} from '../../features/profile/screens/CaptainProfileScreen';
import {IncomingRideScreen} from '../../features/home/screens/IncomingRideScreen';
import {KycDocumentsScreen, BikeDetailsScreen} from '../../features/onboarding/screens/OnboardingScreens';
import {NavigateToPickupScreen, CaptainOnTripScreen, CollectPaymentScreen, RateRiderScreen} from '../../features/flows/screens/ReferenceFlowScreens';
import {colors} from '../theme/tokens';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tabs = createBottomTabNavigator<CaptainTabParamList>();
function CaptainTabs() {
  const insets = useSafeAreaInsets();
  return <Tabs.Navigator screenOptions={{headerShown: false, tabBarActiveTintColor: colors.ride, tabBarInactiveTintColor: '#929AA3', tabBarLabelStyle: {fontSize: 10, fontWeight: '700'}, tabBarStyle: {height: 57 + Math.max(insets.bottom, 8), paddingTop: 7, paddingBottom: Math.max(insets.bottom, 6), borderTopColor: colors.outline, backgroundColor: '#FFFFFF'}}}>
    <Tabs.Screen name="Home" component={CaptainHomeScreen} options={{tabBarIcon: ({color, size, focused}) => <Bike color={color} size={size} filled={focused}/>}}/>
    <Tabs.Screen name="Earnings" component={CaptainEarningsScreen} options={{tabBarIcon: ({color, size, focused}) => <Wallet color={color} size={size} filled={focused}/>}}/>
    <Tabs.Screen name="History" component={CaptainHistoryScreen} options={{tabBarIcon: ({color, size}) => <History color={color} size={size}/>}}/>
    <Tabs.Screen name="Profile" component={CaptainProfileScreen} options={{tabBarIcon: ({color, size, focused}) => <UserRound color={color} size={size} filled={focused}/>}}/>
  </Tabs.Navigator>;
}
export function RootNavigator() {
  return <Stack.Navigator initialRouteName="Splash" screenOptions={{headerShown: false, animation: 'slide_from_right', contentStyle: {backgroundColor: colors.background}}}>
    <Stack.Screen name="Splash" component={CaptainSplashScreen}/>
    <Stack.Screen name="Login" component={CaptainLoginScreen}/>
    <Stack.Screen name="MainTabs" component={CaptainTabs}/>
    <Stack.Screen name="IncomingRide" component={IncomingRideScreen}/>
    <Stack.Screen name="KycDocuments" component={KycDocumentsScreen}/>
    <Stack.Screen name="BikeDetails" component={BikeDetailsScreen}/>
    <Stack.Screen name="NavigateToPickup" component={NavigateToPickupScreen}/>
    <Stack.Screen name="CaptainOnTrip" component={CaptainOnTripScreen}/>
    <Stack.Screen name="CollectPayment" component={CollectPaymentScreen}/>
    <Stack.Screen name="RateRider" component={RateRiderScreen}/>
  </Stack.Navigator>;
}
