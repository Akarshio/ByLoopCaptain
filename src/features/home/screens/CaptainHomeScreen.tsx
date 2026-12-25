import React, {useCallback, useEffect, useRef, useState} from 'react';
import {View, StyleSheet, Pressable, Alert} from 'react-native';
import {ThemedText as Text} from '../../../shared/components/ThemedText';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useNavigation} from '@react-navigation/native';
import {Bike, MyLocation, PowerSettings} from '../../../shared/components/icons.tsx';
import {AppFrame, MapBackdrop} from '../../../shared/components/primitives';
import {colors} from '../../../app/theme/tokens';
import {apiGet, apiPatch} from '../../../shared/api/client';
import {getCurrentCoordinates} from '../../../shared/api/location';

export function CaptainHomeScreen() {
  const navigation = useNavigation<any>();
  const [online, setOnline] = useState(false);
  const [captain, setCaptain] = useState<any>(null);
  const [locationReady, setLocationReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const activePrompt = useRef<string|null>(null);
  const insets = useSafeAreaInsets();

  const sendLocation = useCallback(async () => {
    const point = await getCurrentCoordinates();
    await apiPatch('/captain/location', point);
    setLocationReady(true);
  }, []);

  const loadCaptain = useCallback(async () => {
    const value = await apiGet<any>('/captain/me');
    setCaptain(value);
    setOnline(Boolean(value?.isAvailable));
    return value;
  }, []);

  useEffect(() => { void loadCaptain().catch(error => Alert.alert('Captain profile', error.message || 'Unable to load your profile.')); }, [loadCaptain]);

  useEffect(() => {
    if (!online) return;
    let active = true;
    const poll = async () => {
      try {
        await sendLocation();
        const jobs = await apiGet<any[]>('/captain/jobs/available');
        if (!active || !Array.isArray(jobs) || jobs.length === 0) return;
        const job = jobs[0];
        const id = String(job._id);
        if (!id || activePrompt.current === id) return;
        activePrompt.current = id;
        navigation.getParent()?.navigate('IncomingRide', {jobId:id, jobType:job.jobType, job});
      } catch (error:any) {
        if (error?.status === 409) return;
        console.warn('[CAPTAIN] live location / job polling failed', error?.message);
      }
    };
    void poll();
    const timer = setInterval(() => { void poll(); }, 8000);
    return () => { active = false; clearInterval(timer); };
  }, [online, navigation, sendLocation]);

  const changeAvailability = async (next:boolean) => {
    setBusy(true);
    try {
      if (next) { await sendLocation(); }
      await apiPatch('/captain/availability', {available:next});
      setOnline(next);
      if (next) activePrompt.current = null;
      await loadCaptain();
    } catch (error:any) {
      Alert.alert('Availability not changed', error?.message || 'Please try again.');
    } finally { setBusy(false); }
  };

  return (
    <AppFrame background="#E9F0ED">
      <MapBackdrop />
      <View style={[s.top, {paddingTop: insets.top + 10}]}>
        <View style={[s.status, online && s.statusOnline]}>
          <View style={[s.statusDot, online && s.statusDotOnline]} />
          <Text style={[s.statusText, online && s.statusTextOnline]}>{online ? 'Online · Searching nearby jobs' : 'You are offline'}</Text>
        </View>
        <Pressable onPress={() => void sendLocation().catch(e=>Alert.alert('Location',e.message))} style={s.locate} accessibilityRole="button" accessibilityLabel="Refresh my location">
          <MyLocation size={21} color={colors.primary}/>
        </Pressable>
      </View>
      {online ? (
        <>
          <View pointerEvents="none" style={[s.highDemandTop, {top: insets.top + 116}]}><Text style={s.highDemandText}>Location sharing active</Text></View>
          <View pointerEvents="none" style={s.radarPosition}><View style={s.radarRing}><View style={s.radarCore}><Bike size={22} color="#FFFFFF"/></View></View></View>
          <View style={[s.bottom, {paddingBottom: Math.max(insets.bottom, 0) + 12}]}>
            <View style={s.onlineHead}><View style={{flex:1}}><Text style={s.onlineTitle}>Looking for nearby jobs</Text><Text style={s.onlineSub}>{locationReady?'Your live location is being shared securely.':'Waiting for location permission.'}</Text></View><Text style={s.todayAmount}>{captain?.rating != null ? `${Number(captain.rating).toFixed(1)} ★` : '—'}</Text></View>
            <Pressable disabled={busy} onPress={() => void changeAvailability(false)} style={[s.powerButton, s.offlineButton]}><PowerSettings size={20} color="#FFFFFF"/><Text style={s.powerText}>{busy?'Please wait…':'Go Offline'}</Text></Pressable>
          </View>
        </>
      ) : (
        <View style={[s.bottom, {paddingBottom: Math.max(insets.bottom, 0) + 12}]}>
          <View style={s.statsRow}>
            <View style={s.statCard}><Text style={s.statLabel}>Account status</Text><Text style={s.statAmount}>{captain?.status==='ACTIVE'?'Active':'—'}</Text><Text style={s.statFoot}>Live from ByLoop</Text></View>
            <View style={s.statCard}><Text style={s.statLabel}>Your rating</Text><Text style={s.statAmount}>{captain?.rating==null?'—':Number(captain.rating).toFixed(1)}</Text><Text style={s.statFoot}>Verified profile</Text></View>
          </View>
          <Pressable disabled={busy} onPress={() => void changeAvailability(true)} style={s.powerButton}><PowerSettings size={20} color="#FFFFFF"/><Text style={s.powerText}>{busy?'Please wait…':'Go Online'}</Text></Pressable>
        </View>
      )}
    </AppFrame>
  );
}

const s = StyleSheet.create({top:{position:'absolute',top:0,left:0,right:0,paddingHorizontal:16,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},status:{minHeight:34,borderRadius:18,paddingHorizontal:13,backgroundColor:'#FFFFFF',flexDirection:'row',alignItems:'center',gap:7,elevation:1,borderWidth:1,borderColor:'#DCE1E6'},statusOnline:{backgroundColor:'#087D70',borderColor:'#087D70'},statusDot:{height:8,width:8,borderRadius:4,backgroundColor:'#68717C'},statusDotOnline:{backgroundColor:'#FFFFFF'},statusText:{fontSize:12,fontWeight:'700',color:colors.primary},statusTextOnline:{color:'#FFFFFF'},locate:{height:46,width:46,borderRadius:23,backgroundColor:'#FFFFFF',alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'#DCE1E6',elevation:1},bottom:{position:'absolute',left:0,right:0,bottom:0,backgroundColor:'#FFFFFF',borderTopLeftRadius:23,borderTopRightRadius:23,paddingHorizontal:24,paddingTop:24,gap:16},highDemandTop:{position:'absolute',left:18,zIndex:3,paddingHorizontal:9,paddingVertical:6,borderRadius:999,backgroundColor:'#0B7A6B'},highDemandText:{fontSize:11,fontWeight:'600',color:'#FFFFFF'},radarPosition:{position:'absolute',top:'39%',left:0,right:0,alignItems:'center',zIndex:2},radarRing:{width:96,height:96,borderRadius:48,backgroundColor:'rgba(11,122,107,0.14)',borderWidth:2,borderColor:'rgba(11,122,107,0.3)',alignItems:'center',justifyContent:'center'},radarCore:{width:48,height:48,borderRadius:24,backgroundColor:'#0B7A6B',borderWidth:4,borderColor:'#FFFFFF',alignItems:'center',justifyContent:'center',elevation:3},statsRow:{flexDirection:'row',gap:8},statCard:{flex:1,minHeight:112,borderRadius:15,borderWidth:1,borderColor:'#D7DDE4',backgroundColor:'#F7F8F9',paddingHorizontal:16,paddingVertical:14,justifyContent:'center'},statLabel:{fontSize:12,fontWeight:'600',color:'#66707C'},statAmount:{fontSize:31,fontWeight:'800',color:'#17191C',lineHeight:37,marginTop:3},statFoot:{fontSize:12,fontWeight:'500',color:'#087D70',marginTop:2},powerButton:{height:60,borderRadius:14,backgroundColor:'#087D70',flexDirection:'row',alignItems:'center',justifyContent:'center',gap:9},offlineButton:{backgroundColor:'#B42318'},powerText:{fontSize:15,fontWeight:'800',color:'#FFFFFF'},onlineHead:{flexDirection:'row',alignItems:'flex-end',gap:12},onlineTitle:{fontSize:22,fontWeight:'800',color:colors.primary,lineHeight:28,maxWidth:210},onlineSub:{fontSize:12,color:'#5E6773',marginTop:5},todayAmount:{fontSize:14,fontWeight:'800',color:'#087D70',marginBottom:2}});
