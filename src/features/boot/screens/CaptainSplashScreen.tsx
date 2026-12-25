import React,{useEffect} from 'react';
import {View, StyleSheet, StatusBar} from 'react-native';
import {ThemedText as Text} from '../../../shared/components/ThemedText';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {RootStackParamList} from '../../../app/navigation/types';
export function CaptainSplashScreen({navigation}:NativeStackScreenProps<RootStackParamList,'Splash'>){useEffect(()=>{const t=setTimeout(()=>navigation.replace('Login'),1400);return()=>clearTimeout(t)},[navigation]);return <View style={s.root}><StatusBar barStyle="light-content"/><View style={s.logo}><Text style={s.icon}>↻</Text></View><Text style={s.title}>ByLoop Captain</Text><Text style={s.sub}>Keep 100% of your fare.</Text><View style={s.footer}><Text style={s.foot}>YOUR CITY. YOUR RIDE. YOUR EARNINGS.</Text></View></View>}
const s=StyleSheet.create({root:{flex:1,backgroundColor:'#17191C',alignItems:'center',justifyContent:'center'},logo:{height:56,width:56,borderRadius:16,backgroundColor:'#0B7A6B',alignItems:'center',justifyContent:'center',marginBottom:19},icon:{fontSize:34,color:'#FFFFFF',fontWeight:'800'},title:{fontSize:25,fontWeight:'900',color:'#FFFFFF',letterSpacing:-.7},sub:{fontSize:12,color:'#C9D0D1',marginTop:7},footer:{position:'absolute',bottom:45},foot:{fontSize:8,color:'#A7B0B1',letterSpacing:1.2,fontWeight:'800'}});
