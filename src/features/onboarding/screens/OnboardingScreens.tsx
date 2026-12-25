import React from 'react';
import {View, StyleSheet, ScrollView} from 'react-native';
import {ThemedText as Text} from '../../../shared/components/ThemedText';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {Clock3, FileText, Bike} from '../../../shared/components/icons.tsx';
import {RootStackParamList} from '../../../app/navigation/types';
import {AppFrame,PageHeader,PrimaryButton,SurfaceCard} from '../../../shared/components/primitives';
import {colors} from '../../../app/theme/tokens';
import {openOnboardingVerificationForm} from '../../../shared/api/onboardingForms';
export function KycDocumentsScreen({navigation}:NativeStackScreenProps<RootStackParamList,'KycDocuments'>){
 const insets=useSafeAreaInsets();
 const docs=['Driving Licence number','PAN number','Vehicle registration / RC details','Other business-required details'];
 return <AppFrame>
  <PageHeader title="Verification details" subtitle="Manual review · Captain onboarding" back={()=>navigation.goBack()}/>
  <ScrollView contentContainerStyle={s.content}>
   <SurfaceCard style={s.notice}>
    <Clock3 color="#9A5B00" size={19}/>
    <View style={{flex:1}}>
     <Text style={s.noticeTitle}>Manual verification by ByLoop</Text>
     <Text style={s.sub}>Submit your details through the official Google Form. The ByLoop team checks submissions manually. This app does not upload, scan or automatically verify documents.</Text>
    </View>
   </SurfaceCard>
   {docs.map(d=><SurfaceCard key={d} style={s.doc}>
    <View style={s.docIcon}><FileText size={18} color={colors.ride}/></View>
    <View style={{flex:1}}><Text style={s.docTitle}>{d}</Text><Text style={s.sub}>Enter the applicable details directly in the Google Form.</Text></View>
   </SurfaceCard>)}
   <SurfaceCard>
    <Text style={s.docTitle}>Before you submit</Text>
    <Text style={s.sub}>Use the same 10-digit mobile number registered in CaptainByLoop. Also enter your ByLoop application reference if the Admin team has shared one. Do not send document numbers through app chat or support messages.</Text>
   </SurfaceCard>
  </ScrollView>
  <View style={[s.bottom,{paddingBottom:Math.max(insets.bottom,12)+12}]}>
   <PrimaryButton title="Submit Verification Details" onPress={()=>void openOnboardingVerificationForm('CAPTAIN')}/>
  </View>
 </AppFrame>;
}
export function BikeDetailsScreen({navigation}:NativeStackScreenProps<RootStackParamList,'BikeDetails'>){const insets=useSafeAreaInsets();return <AppFrame><PageHeader title="Personal & bike details" subtitle="Step 1 of 2" back={()=>navigation.goBack()}/><View style={s.content}><SurfaceCard><Text style={s.docTitle}>Vehicle details</Text><View style={s.vehicle}><View style={s.vehicleIcon}><Bike size={34} color={colors.ride}/></View><View style={{flex:1}}><Text style={s.docTitle}>Vehicle profile not connected</Text><Text style={s.sub}>Vehicle make, registration and ownership details are not stored by the current shared backend.</Text></View></View></SurfaceCard><SurfaceCard><Text style={s.docTitle}>Personal details</Text><Text style={s.sub}>Your authenticated Captain profile is available in the Profile section. Vehicle and address editing APIs are not part of this V2 contract.</Text></SurfaceCard></View><View style={[s.bottom,{paddingBottom:Math.max(insets.bottom,12)+12}]}><PrimaryButton title="Back to profile" onPress={()=>navigation.goBack()}/></View></AppFrame>}
const s=StyleSheet.create({content:{padding:17,gap:11},notice:{backgroundColor:'#FEF3DC',flexDirection:'row',gap:10,alignItems:'center'},noticeTitle:{fontSize:13,fontWeight:'900',color:'#805000'},sub:{fontSize:10,color:colors.muted,marginTop:3,lineHeight:15},doc:{padding:12,flexDirection:'row',alignItems:'center',gap:10},docIcon:{width:35,height:35,borderRadius:10,backgroundColor:colors.rideSoft,alignItems:'center',justifyContent:'center'},docTitle:{fontSize:12,fontWeight:'800',color:colors.primary},bottom:{padding:17,paddingBottom:12,marginTop:'auto'},vehicle:{flexDirection:'row',alignItems:'center',gap:14,marginTop:18,paddingTop:15,borderTopColor:'#EEF0F2',borderTopWidth:1},vehicleIcon:{width:54,height:54,borderRadius:15,backgroundColor:colors.rideSoft,alignItems:'center',justifyContent:'center'}});
