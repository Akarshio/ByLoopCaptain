import React, {useEffect, useState} from 'react';
import {View, StyleSheet, ScrollView, Pressable, Alert, TextInput, ActivityIndicator} from 'react-native';
import {ThemedText as Text} from '../../../shared/components/ThemedText';
import {ChevronRight, Languages, LogOut, ShieldCheck} from '../../../shared/components/icons.tsx';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {RootStackParamList} from '../../../app/navigation/types';
import {AppFrame, PageHeader, SurfaceCard, Pill} from '../../../shared/components/primitives';
import {colors} from '../../../app/theme/tokens';
import {apiGet, apiPatch} from '../../../shared/api/client';

export function CaptainProfileScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [profile, setProfile] = useState<any>(null);
  const [editingUpi, setEditingUpi] = useState(false);
  const [upiDraft, setUpiDraft] = useState('');
  const [savingUpi, setSavingUpi] = useState(false);
  useEffect(() => {
    let active = true;
    void apiGet<any>('/captain/me').then(value => { if (active) { setProfile(value); setUpiDraft(String(value?.upiId ?? '')); } })
      .catch(error => Alert.alert('Profile unavailable', error?.message ?? 'Unable to load Captain profile.'));
    return () => { active = false; };
  }, []);
  const initials = String(profile?.name ?? 'C').split(/\s+/).filter(Boolean).slice(0, 2).map((part: string) => part[0]).join('').toUpperCase();
  return (
    <AppFrame>
      <PageHeader title="Profile" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[s.content, {paddingBottom: Math.max(insets.bottom, 18) + 18}]}>
        <Pressable onPress={() => navigation.navigate('BikeDetails')}><SurfaceCard style={s.identity}>
          <View style={s.avatar}><Text style={s.avatarInitials}>{initials || 'C'}</Text></View>
          <View style={s.identityText}>
            <Text style={s.name}>{profile?.name ?? 'Loading Captain…'}</Text>
            <Text style={s.vehicle}>{profile?.phone ?? 'Phone unavailable'}</Text>
            <Pill label={profile?.status ?? 'PROFILE'} background={profile?.status === 'ACTIVE' ? '#E4F5F1' : undefined} color={profile?.status === 'ACTIVE' ? '#087D70' : undefined}/>
          </View>
        </SurfaceCard></Pressable>

        <SurfaceCard style={s.documents}>
          <Text style={s.sectionTitle}>Account details</Text>
          <View style={s.documentRow}>
            <View style={s.documentText}>
              <Text style={s.documentTitle}>Personal UPI ID</Text>
              {!editingUpi ? <Text style={s.documentExpiry}>{profile?.upiId ?? 'Not registered'}</Text> : <TextInput value={upiDraft} onChangeText={setUpiDraft} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" maxLength={100} placeholder="name@bank" placeholderTextColor="#8A929D" style={s.upiInput}/>}
            </View>
            {!editingUpi ? <Pressable accessibilityRole="button" onPress={()=>{setUpiDraft(String(profile?.upiId??''));setEditingUpi(true);}} style={s.upiAction}><Text style={s.upiActionText}>{profile?.upiId?'Edit':'Add'}</Text></Pressable> : null}
          </View>
          {editingUpi ? <View style={s.upiActions}>
            <Pressable disabled={savingUpi} onPress={()=>{setEditingUpi(false);setUpiDraft(String(profile?.upiId??''));}} style={s.upiCancel}><Text style={s.upiCancelText}>Cancel</Text></Pressable>
            <Pressable disabled={savingUpi} onPress={async()=>{
              const value=upiDraft.trim();
              if(!/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}@[A-Za-z0-9][A-Za-z0-9.-]{1,31}$/.test(value)){Alert.alert('Invalid UPI ID','Enter a valid UPI ID such as name@bank.');return;}
              setSavingUpi(true);
              try{const saved=await apiPatch<any>('/captain/upi',{upiId:value});setProfile((old:any)=>({...old,...saved}));setUpiDraft(saved.upiId);setEditingUpi(false);Alert.alert('UPI ID saved','Your UPI ID was updated successfully.');}
              catch(error:any){Alert.alert('Unable to save UPI ID',error?.message??'Please try again.');}
              finally{setSavingUpi(false);}
            }} style={s.upiSave}>{savingUpi?<ActivityIndicator size="small" color="#FFFFFF"/>:<Text style={s.upiSaveText}>Save UPI ID</Text>}</Pressable>
          </View> : null}
          <Pressable style={s.documentRow} onPress={() => navigation.navigate('KycDocuments')}><View style={s.documentText}><Text style={s.documentTitle}>Verification details</Text><Text style={s.documentExpiry}>Submit your details through the official form</Text></View><ChevronRight size={18} color="#69727D" /></Pressable>
        </SurfaceCard>

        <SurfaceCard style={s.settings}>
          <Pressable style={s.settingRow} onPress={() => {}}>
            <Languages size={21} color={colors.primary}/>
            <Text style={s.settingTitle}>App language</Text>
            <View style={{flex:1}} />
            <Text style={s.language}>English / हिन्दी</Text>
          </Pressable>
          <Pressable style={s.settingRow}>
            <ShieldCheck size={20} color={colors.primary}/>
            <Text style={s.settingTitle}>Help & Safety</Text>
            <View style={{flex:1}} />
            <ChevronRight size={18} color="#69727D" />
          </Pressable>
          <Pressable style={[s.settingRow, s.logoutRow]} onPress={() => navigation.navigate('Login')}>
            <LogOut size={19} color="#D92D20" />
            <Text style={s.logoutText}>Logout</Text>
          </Pressable>
        </SurfaceCard>
      </ScrollView>
    </AppFrame>
  );
}

const s = StyleSheet.create({
  content: {paddingHorizontal: 24, paddingTop: 4, gap: 16},
  identity: {minHeight: 101, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 16, borderRadius: 16},
  avatar: {width: 64, height: 64, borderRadius: 32, borderWidth: 2, borderColor: '#087D70', backgroundColor: colors.rideSoft, alignItems: 'center', justifyContent: 'center'},
  avatarInitials: {fontSize: 20, fontWeight: '800', color: colors.primary},
  identityText: {flex: 1, gap: 5},
  name: {fontSize: 16, fontWeight: '800', color: colors.primary},
  vehicle: {fontSize: 12, color: '#596575'},
  documents: {paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8, borderRadius: 16, gap: 4},
  sectionTitle: {fontSize: 16, fontWeight: '800', color: colors.primary, marginBottom: 3},
  documentRow: {minHeight: 53, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#D9DEE4'},
  noBorder: {borderBottomWidth: 0},
  documentText: {flex: 1, gap: 2},
  documentTitle: {fontSize: 13, fontWeight: '700', color: colors.primary},
  documentExpiry: {fontSize: 12, color: '#596575'},
  upiInput: {minHeight: 40, borderWidth: 1, borderColor: '#D9DEE4', borderRadius: 9, paddingHorizontal: 10, color: colors.primary, fontSize: 13, marginTop: 5},
  upiAction: {paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, backgroundColor: colors.rideSoft},
  upiActionText: {fontSize: 12, fontWeight: '800', color: colors.ride},
  upiActions: {flexDirection: 'row', justifyContent: 'flex-end', gap: 9, paddingVertical: 9},
  upiCancel: {paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, backgroundColor: '#F0F2F4'},
  upiCancelText: {fontSize: 12, fontWeight: '700', color: colors.primary},
  upiSave: {minWidth: 94, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, backgroundColor: colors.primary},
  upiSaveText: {fontSize: 12, fontWeight: '800', color: '#FFFFFF'},
  settings: {paddingVertical: 0, paddingHorizontal: 0, borderRadius: 16, overflow: 'hidden'},
  settingRow: {minHeight: 55, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: '#D9DEE4'},
  settingTitle: {fontSize: 14, fontWeight: '700', color: colors.primary},
  language: {fontSize: 12, color: '#087D70'},
  logoutRow: {borderBottomWidth: 0, minHeight: 54},
  logoutText: {fontSize: 14, fontWeight: '700', color: '#D92D20'},
});
