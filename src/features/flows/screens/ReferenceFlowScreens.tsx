import React, {useEffect, useRef, useState} from 'react';
import QRCode from 'react-native-qrcode-svg';
import {
  Alert,
  AppState,
  Image,
  Pressable,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  TextInput,
} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {ArrowLeft, CheckCircle2, ChevronRight, Clock3, MapPin, MessageCircle, Navigation, Phone, ShieldAlert, Star, TurnRight, Wallet} from '../../../shared/components/icons.tsx';
import {RootStackParamList} from '../../../app/navigation/types';
import {colors} from '../../../app/theme/tokens';
import {AppFrame, BottomActionArea, MapBackdrop, PageHeader, Pill, PrimaryButton, SecondaryButton, SurfaceCard} from '../../../shared/components/primitives';
import {ThemedText as Text} from '../../../shared/components/ThemedText';
import {apiGet, apiPost} from '../../../shared/api/client';
import {acknowledgeNativeRideSamples, clearRideLocationWatch, getCurrentCoordinates, getNativeRideTrackingStatus, getPendingNativeRideSamples, requestRideTrackingPermissions, startNativeRideTracking, stopNativeRideTracking, watchRideLocation, RIDE_GPS_SAMPLE_INTERVAL_MS, type RideGpsPoint} from '../../../shared/api/location';

const captainImage = require('../../../assets/images/captain-rajesh-avatar.jpeg');
type CaptainProps<T extends keyof RootStackParamList> = NativeStackScreenProps<RootStackParamList, T>;

function SmallLabel({children}: React.PropsWithChildren) { return <Text style={s.label}>{children}</Text>; }

/** Existing map placeholder retained; job progression and collection are backend-authoritative. */
export function NavigateToPickupScreen({navigation,route}: CaptainProps<'NavigateToPickup'>) {
  const insets = useSafeAreaInsets();
  const {jobId,jobType,job} = route.params;
  const food = jobType === 'FOOD_DELIVERY';
  const [busy,setBusy] = useState(false);
  const [arrived,setArrived] = useState(false);
  const [collectionMethod,setCollectionMethod] = useState<'CASH'|'CAPTAIN_UPI'>('CASH');
  const [collectionSent,setCollectionSent] = useState(false);
  const [ridePickupCode,setRidePickupCode] = useState('');
  const [captain,setCaptain] = useState<any>(null);
  const [activeJob,setActiveJob] = useState<any>(job);
  const amount = Number(job?.totalCollectionPaise ?? 0);
  const pickup = job?.pickup?.address ?? 'Pickup location';
  useEffect(()=>{if(food)void apiGet<any>('/captain/me').then(setCaptain).catch(()=>{});},[food]);
  useEffect(()=>{
    if(!food||!collectionSent)return;
    let alive=true;
    const refresh=()=>apiGet<any>('/captain/active-job').then(v=>{if(alive&&v?.job)setActiveJob(v.job);}).catch(()=>{});
    void refresh();const timer=setInterval(()=>void refresh(),3500);
    return()=>{alive=false;clearInterval(timer);};
  },[food,collectionSent]);
  const arrive=async()=>{
    setBusy(true);
    try{
      if(food){await apiPost(`/captain/delivery-jobs/${jobId}/arriving`,{});const value=await apiPost<any>(`/captain/delivery-jobs/${jobId}/arrived`,{});setActiveJob(value);}
      else {await apiPost(`/captain/rides/${jobId}/arriving`,{});const value=await apiPost<any>(`/captain/rides/${jobId}/arrived`,{});setActiveJob(value);}
      setArrived(true);
    }catch(error:any){Alert.alert('Unable to update arrival',error?.message??'The job state has changed.');}
    finally{setBusy(false);}
  };
  const sendCollection=async()=>{
    setBusy(true);
    try{await apiPost(`/captain/delivery-jobs/${jobId}/collection`,{method:collectionMethod});setCollectionSent(true);Alert.alert('Collection recorded','Ask the restaurant staff to confirm the same amount in their app.');}
    catch(error:any){Alert.alert('Collection not recorded',error?.message??'Please check your registered UPI details and try again.');}
    finally{setBusy(false);}
  };
  const pickupComplete=async()=>{
    setBusy(true);
    try{const value=await apiPost<any>(`/captain/delivery-jobs/${jobId}/pickup`,{});navigation.replace('CaptainOnTrip',{jobId,jobType,job:value??activeJob});}
    catch(error:any){Alert.alert('Pickup not confirmed',error?.message??'Restaurant confirmation is still pending.');}
    finally{setBusy(false);}
  };
  const upiId=String(captain?.upiId??'').trim();
  const upiUri=upiId?`upi://pay?pa=${encodeURIComponent(upiId)}&pn=ByLoop%20Captain&am=${(amount/100).toFixed(2)}&cu=INR`:'';
  return <AppFrame background="#E9F0ED">
    <MapBackdrop accent={food?colors.food:colors.ride}/>
    <View style={[s.navigationPill, {top: insets.top + 12}]}><TurnRight size={23} color="#FFFFFF"/><View style={{flex: 1}}><Text style={s.distance}>{food?`${Number(job?.distanceToPickupKm??0).toFixed(1)} km`:`Est. straight-line ${Number(job?.distanceToPickupKm??0).toFixed(1)} km`}</Text><Text style={s.turnText}>{food?'Navigate to the restaurant pickup':'Navigate to customer pickup'}</Text></View><Pill label="PICKUP"/></View>
    <View style={[s.bottomCard, {paddingBottom: Math.max(insets.bottom, 12) + 12}]}>
      <SmallLabel>{food?'FOOD DELIVERY PICKUP':'BIKE RIDE PICKUP'}</SmallLabel>
      <View style={s.personRow}><Image source={captainImage} style={s.avatar}/><View style={{flex: 1}}><Text style={s.name}>{food?job?.outletSnapshot?.outletName??'Restaurant outlet':'Customer pickup'}</Text><Text style={s.muted}>{pickup}</Text></View><Text style={s.amount}>{food?`₹${(amount/100).toFixed(2)}`:`Est. straight-line ${Number(job?.distanceKm??0).toFixed(1)} km`}</Text></View>
      {!arrived?<PrimaryButton title={busy?'Updating…':'Mark arrived at pickup'} onPress={()=>void arrive()} disabled={busy}/>:null}
      {food&&arrived?<>
        <Text style={s.muted}>Captain collection due from restaurant: base parcel fare + customer delivery charge (P + D).</Text>
        <View style={s.actions}><SecondaryButton title="Cash" onPress={()=>setCollectionMethod('CASH')} style={{flex:1}}/><SecondaryButton title="Captain UPI" onPress={()=>setCollectionMethod('CAPTAIN_UPI')} style={{flex:1}}/></View>
        {collectionMethod==='CAPTAIN_UPI'&&upiUri?<View style={{alignItems:'center',gap:6}}><QRCode value={upiUri} size={150}/><Text style={s.muted}>{upiId} · Collect ₹{(amount/100).toFixed(2)} directly into your own UPI account</Text></View>:null}
        {collectionMethod==='CAPTAIN_UPI'&&!upiId?<Text style={s.muted}>Register your own UPI ID in Captain Profile before choosing UPI collection.</Text>:null}
        {!collectionSent?<PrimaryButton title={busy?'Saving…':`Record ${collectionMethod==='CASH'?'cash':'UPI'} collection`} disabled={busy||(collectionMethod==='CAPTAIN_UPI'&&!upiId)} onPress={()=>void sendCollection()}/>:<Pill label={activeJob?.status==='PICKUP_PAYMENT_CONFIRMED'?'RESTAURANT CONFIRMED':'WAITING FOR RESTAURANT CONFIRMATION'} background="#FFF6E5" color="#98643D"/>}
        {collectionSent?<PrimaryButton title={busy?'Checking…':activeJob?.status==='PICKUP_PAYMENT_CONFIRMED'?'Confirm pickup':'Refresh restaurant confirmation'} disabled={busy} onPress={()=>activeJob?.status==='PICKUP_PAYMENT_CONFIRMED'?void pickupComplete():void apiGet<any>('/captain/active-job').then(v=>{if(v?.job)setActiveJob(v.job);}).catch(e=>Alert.alert('Refresh failed',e.message))}/>:null}
      </>:null}
      {!food&&arrived?<>
        <Text style={s.muted}>Ask the customer for the four-digit pickup code. The backend validates it before the ride starts.</Text>
        <TextInput value={ridePickupCode} onChangeText={v=>setRidePickupCode(v.replace(/[^0-9]/g,'').slice(0,4))} keyboardType="number-pad" maxLength={4} placeholder="4-digit customer pickup code" style={{height:52,borderWidth:1,borderColor:'#D8DCE2',borderRadius:12,paddingHorizontal:14,fontSize:20,letterSpacing:7,textAlign:'center',color:colors.primary}}/>
        <PrimaryButton title={busy?'Verifying…':'Verify code & start ride'} disabled={busy||ridePickupCode.length!==4} onPress={async()=>{setBusy(true);try{const value=await apiPost<any>(`/captain/rides/${jobId}/start`,{pickupCode:ridePickupCode});navigation.replace('CaptainOnTrip',{jobId,jobType,job:value});}catch(e:any){Alert.alert('Ride not started',e.message??'The pickup code may be incorrect.');}finally{setBusy(false);}}}/>
      </>:null}
      <View style={s.actions}><SecondaryButton title="Safety help" onPress={()=>Alert.alert('Safety assistance','Use the ByLoop support channel for urgent help.')} style={{flex:1}}/></View>
    </View>
  </AppFrame>;
}

/** Bike ride and food delivery completion are intentionally separate backend flows. */
export function CaptainOnTripScreen({navigation,route}: CaptainProps<'CaptainOnTrip'>) {
  const insets = useSafeAreaInsets();
  const {jobId,jobType,job} = route.params;
  const food=jobType==='FOOD_DELIVERY';
  const [busy,setBusy]=useState(false);
  const [pickupCode,setPickupCode]=useState('');
  const [started,setStarted]=useState(food||job?.status==='RIDE_STARTED');
  const [gpsWarning,setGpsWarning]=useState('');
  const pendingGpsSampleRef = useRef<null | {
    clientSampleId: string; clientTimestamp: string; latitude: number; longitude: number; accuracyM: number;
  }>(null);
  const gpsSampleInFlightRef = useRef(false);
  const nativeGpsSyncInFlightRef = useRef(false);
  const gpsSampleSequenceRef = useRef(0);
  const gpsWatchIdRef = useRef<number|null>(null);
  const lastGpsUploadAtRef = useRef(0);
  const makeSample = (point: RideGpsPoint) => {
    gpsSampleSequenceRef.current += 1;
    return {
      clientSampleId:`${Date.now()}-${gpsSampleSequenceRef.current}-${Math.random().toString(36).slice(2,10)}`,
      clientTimestamp:point.clientTimestamp,
      latitude:point.latitude,
      longitude:point.longitude,
      accuracyM:point.accuracyM,
    };
  };
  const syncNativeGpsQueue = async () => {
    if (Platform.OS !== 'android' || nativeGpsSyncInFlightRef.current) return;
    nativeGpsSyncInFlightRef.current = true;
    try {
      const queued = await getPendingNativeRideSamples(jobId);
      const now = Date.now();
      const staleIds = queued.filter(sample => {
        const ageMs = now - new Date(sample.clientTimestamp).getTime();
        return !Number.isFinite(ageMs) || ageMs < 0 || ageMs > 120_000 || !Number.isFinite(sample.accuracyM) || sample.accuracyM > 50;
      }).map(sample => sample.clientSampleId);
      if(staleIds.length)await acknowledgeNativeRideSamples(staleIds);
      const freshSamples = queued.filter(sample => !staleIds.includes(sample.clientSampleId));
      for (const sample of freshSamples) {
        try {
          const result = await apiPost<any>(`/captain/rides/${jobId}/route-samples`, sample);
          if (result?.accepted === true || result?.duplicate === true) {
            await acknowledgeNativeRideSamples([sample.clientSampleId]);
            lastGpsUploadAtRef.current = Date.now();
            setGpsWarning('');
            continue;
          }
          if (result?.reason === 'GPS_SAMPLE_INTERVAL_NOT_REACHED') {
            // Keep the same sample ID and wait until the Backend rate window opens.
            break;
          }
          // A quality rejection is an explicit Backend decision; do not retry it forever.
          await acknowledgeNativeRideSamples([sample.clientSampleId]);
          setGpsWarning('A background GPS sample was not accepted. The Ride can continue, but location evidence may require review.');
        } catch (error: any) {
          const code = error?.code;
          if (code === 'STALE_GPS_SAMPLE' || code === 'OUT_OF_ORDER_GPS_SAMPLE' || code === 'GPS_SPEED_JUMP_REJECTED') {
            await acknowledgeNativeRideSamples([sample.clientSampleId]);
            setGpsWarning('An older or invalid GPS sample was skipped. Waiting for a fresh location fix.');
            continue;
          }
          if (code === 'RIDE_GPS_NOT_AUTHORIZED') {
            await stopNativeRideTracking(jobId).catch(() => {});
            setGpsWarning('Backend no longer recognizes this as an active Ride. Background tracking has been stopped.');
            return;
          }
          // Network/server failures leave the sample in the native queue for safe retry.
          throw error;
        }
      }
    } finally {
      nativeGpsSyncInFlightRef.current = false;
    }
  };
  useEffect(()=>{
    if(food||!started)return;
    let active=true;
    let watchId:number|null=null;
    pendingGpsSampleRef.current=null;
    gpsSampleSequenceRef.current=0;
    const sendPending=async()=>{
      if(!active||gpsSampleInFlightRef.current||!pendingGpsSampleRef.current)return;
      gpsSampleInFlightRef.current=true;
      const pending=pendingGpsSampleRef.current;
      try{
        const result=await apiPost<any>(`/captain/rides/${jobId}/route-samples`,pending);
        if(result?.accepted===true){
          if(pendingGpsSampleRef.current?.clientSampleId===pending.clientSampleId)pendingGpsSampleRef.current=null;
          lastGpsUploadAtRef.current=Date.now();
          setGpsWarning('');
        }else if(result?.accepted===false){
          if(pendingGpsSampleRef.current?.clientSampleId===pending.clientSampleId)pendingGpsSampleRef.current=null;
          setGpsWarning('ByLoop did not accept the latest GPS sample. Distance and fare will require review.');
        }
      }catch(error:any){
        if(error?.code==='STALE_GPS_SAMPLE'||error?.code==='OUT_OF_ORDER_GPS_SAMPLE'){
          if(pendingGpsSampleRef.current?.clientSampleId===pending.clientSampleId)pendingGpsSampleRef.current=null;
          setGpsWarning('GPS sample became stale. Waiting for a fresh location fix.');
        }
        // Keep the same sample ID and payload after network failures for safe retry.
      }finally{gpsSampleInFlightRef.current=false;}
    };
    const queuePoint=(point:RideGpsPoint,force=false)=>{
      if(!active)return;
      const ageMs=Date.now()-new Date(point.clientTimestamp).getTime();
      if(!Number.isFinite(ageMs)||ageMs<0||ageMs>30_000||!Number.isFinite(point.accuracyM)||point.accuracyM>50){
        setGpsWarning('GPS signal is stale or inaccurate. The Ride can still be completed, but the fare will require review.');
        return;
      }
      if(pendingGpsSampleRef.current)return;
      if(!force&&Date.now()-lastGpsUploadAtRef.current<RIDE_GPS_SAMPLE_INTERVAL_MS)return;
      pendingGpsSampleRef.current=makeSample(point);
      void sendPending();
    };
    const sampleNow=async(force=false)=>{
      if(!active||gpsSampleInFlightRef.current)return;
      if(pendingGpsSampleRef.current){void sendPending();return;}
      if(!force&&Date.now()-lastGpsUploadAtRef.current<RIDE_GPS_SAMPLE_INTERVAL_MS)return;
      try{queuePoint(await getCurrentCoordinates(),force);}
      catch(error:any){setGpsWarning(error?.message??'Location permission or GPS fix is unavailable.');}
    };
    let nativeServiceStarted=false;
    const start=async()=>{
      const permission=await requestRideTrackingPermissions();
      if(!active)return;
      if(Platform.OS==='android'){
        try{
          const nativeStatus=await getNativeRideTrackingStatus();
          if(nativeStatus.active&&nativeStatus.rideId&&nativeStatus.rideId!==jobId){
            let existingRide:any=null;
            try{existingRide=await apiGet<any>(`/captain/rides/${nativeStatus.rideId}`);}
            catch(error:any){if(error?.status!==404&&error?.code!=='RIDE_NOT_FOUND')throw error;}
            const existingStatus=String(existingRide?.ride?.status??'');
            if(existingRide?.ride&&existingStatus!=='RIDE_COMPLETED'&&existingStatus!=='CANCELLED'&&existingStatus!=='NO_CAPTAIN'&&existingStatus!=='EXPIRED'){
              throw new Error('Another non-terminal Ride is still associated with the Android location service. Complete or resolve it before tracking a different Ride.');
            }
            await stopNativeRideTracking(nativeStatus.rideId);
          }
          await startNativeRideTracking(jobId);
          nativeServiceStarted=true;
          if(!permission.backgroundLocationGranted)setGpsWarning('Android native tracking capability is unavailable. Keep ByLoop open; missing location evidence may require review.');
          else setGpsWarning('Android background Ride tracking is active. Location is recorded only while this Ride remains active.');
          void syncNativeGpsQueue().catch(error=>{if(active)setGpsWarning(error?.message??'Background GPS samples are waiting for network sync.');});
          return;
        }catch(error:any){
          setGpsWarning(`${error?.message??'Android background tracking could not start.'} Foreground-only tracking will be used while ByLoop remains open.`);
        }
      }
      watchId=watchRideLocation(queuePoint,error=>{if(active)setGpsWarning(error.message);});
      gpsWatchIdRef.current=watchId;
      void sampleNow(true);
    };
    void start().catch(error=>{if(active)setGpsWarning(error instanceof Error?error.message:'Ride GPS tracking is unavailable.');});
    const retryTimer=setInterval(()=>{
      if(Platform.OS==='android'&&nativeServiceStarted){
        void syncNativeGpsQueue().catch(error=>{if(active)setGpsWarning(error?.message??'Background GPS samples are waiting for network sync.');});
      }else if(pendingGpsSampleRef.current)void sendPending();
      else if(AppState.currentState==='active')void sampleNow(false);
    },5000);
    const appStateSubscription=AppState.addEventListener('change',state=>{
      if(active&&state==='active'){
        if(Platform.OS==='android'&&nativeServiceStarted)void syncNativeGpsQueue().catch(error=>setGpsWarning(error?.message??'GPS sync is waiting for network.'));
        else void sampleNow(true);
      }
    });
    return()=>{
      active=false;
      clearInterval(retryTimer);
      appStateSubscription.remove();
      if(watchId!=null)clearRideLocationWatch(watchId);
      if(gpsWatchIdRef.current===watchId)gpsWatchIdRef.current=null;
    };
  },[food,jobId,started]);
  useEffect(()=>{
    if(food||!started)return;
    let alive=true;
    const stopIfRideIsTerminal=async()=>{
      try{
        const response=await apiGet<any>(`/captain/rides/${jobId}`);
        const status=String(response?.ride?.status??'');
        if(alive&&['RIDE_COMPLETED','CANCELLED','NO_CAPTAIN','EXPIRED'].includes(status)){
          if(Platform.OS==='android')await stopNativeRideTracking(jobId);
        }
      }catch{
        // Temporary network loss must not falsely stop an otherwise active Ride.
      }
    };
    const timer=setInterval(()=>void stopIfRideIsTerminal(),15_000);
    const appStateSubscription=AppState.addEventListener('change',state=>{
      if(alive&&state==='active')void stopIfRideIsTerminal();
    });
    return()=>{alive=false;clearInterval(timer);appStateSubscription.remove();};
  },[food,jobId,started]);
  const postRideCompletion=async(allowGpsReview=false)=>{
    const result=await apiPost<any>(`/captain/rides/${jobId}/complete`,allowGpsReview?{allowGpsReview:true}:{});
    if(!food&&Platform.OS==='android'){
      try{await stopNativeRideTracking(jobId);}
      catch(error:any){Alert.alert('Ride saved; tracking cleanup needs attention',error?.message??'Open the app again to stop the background location service.');}
    }
    navigation.replace('CollectPayment',{jobId,jobType,job:{...job,...(result.ride??{}),settlement:result.settlement,payment:result.payment,gateway:result.gateway}});
  };
  const completeWithoutFinalGps=async()=>{
    setBusy(true);
    try{await postRideCompletion(true);}
    catch(error:any){Alert.alert('Unable to complete',error?.message??'The job state may have changed.');}
    finally{setBusy(false);}
  };
  const flushFinalGps=async()=>{
    if(Platform.OS==='android')await syncNativeGpsQueue();
    let waitCount=0;
    while(gpsSampleInFlightRef.current&&waitCount<50){await new Promise<void>(resolve=>setTimeout(resolve,100));waitCount+=1;}
    if(gpsSampleInFlightRef.current)throw new Error('A previous GPS upload is still pending. Retry before completing.');
    gpsSampleInFlightRef.current=true;
    try{
      // First retry an unacknowledged sample with its original idempotency ID.
      // A lost HTTP response must not create a second GPS evidence record.
      if(pendingGpsSampleRef.current){
        const pending=pendingGpsSampleRef.current;
        const pendingAge=Date.now()-new Date(pending.clientTimestamp).getTime();
        if(Number.isFinite(pendingAge)&&pendingAge>=0&&pendingAge<=30_000&&Number.isFinite(pending.accuracyM)&&pending.accuracyM<=50){
          const retry=await apiPost<any>(`/captain/rides/${jobId}/route-samples`,{...pending,isFinalSample:true});
          if(retry?.accepted!==true)throw new Error('Backend did not acknowledge the pending final GPS sample. Retry or complete with fare review.');
          pendingGpsSampleRef.current=null;
          lastGpsUploadAtRef.current=Date.now();
          return;
        }
      }
      const point=await getCurrentCoordinates();
      const ageMs=Date.now()-new Date(point.clientTimestamp).getTime();
      if(!Number.isFinite(ageMs)||ageMs<0||ageMs>30_000)throw new Error('The latest GPS fix is stale. Retry or complete with fare review.');
      if(!Number.isFinite(point.accuracyM)||point.accuracyM>50)throw new Error('GPS accuracy is too low to confirm the final sample. Retry or complete with fare review.');
      const finalSample={...makeSample(point),isFinalSample:true};
      pendingGpsSampleRef.current=finalSample;
      const result=await apiPost<any>(`/captain/rides/${jobId}/route-samples`,finalSample);
      if(result?.accepted!==true){
        if(pendingGpsSampleRef.current?.clientSampleId===finalSample.clientSampleId)pendingGpsSampleRef.current=null;
        throw new Error('Backend did not acknowledge the final GPS sample. Retry or complete with fare review.');
      }
      pendingGpsSampleRef.current=null;
      lastGpsUploadAtRef.current=Date.now();
    }finally{gpsSampleInFlightRef.current=false;}
  };
  const complete=async()=>{
    setBusy(true);
    try{
      if(food){
        if(!/^\d{4}$/.test(pickupCode)){Alert.alert('Enter handover code','Ask the customer for the four-digit delivery handover code.');return;}
        await apiPost(`/captain/delivery-jobs/${jobId}/delivered`,{pickupCode});
        Alert.alert('Delivery completed','The delivery status has been saved.');navigation.popToTop();
      }else{
        try{await flushFinalGps();}
        catch(error:any){
          setBusy(false);
          Alert.alert(
            'Final GPS sample not confirmed',
            `${error?.message??'The last location could not be confirmed.'} You can retry, or explicitly complete with distance/fare review. No distance or final fare will be fabricated.`,
            [
              {text:'Retry GPS',onPress:()=>void complete()},
              {text:'Complete with review',style:'destructive',onPress:()=>void completeWithoutFinalGps()},
            ],
          );
          return;
        }
        await postRideCompletion();
      }
    }catch(error:any){Alert.alert('Unable to complete',error?.message??'The job state may have changed.');}
    finally{setBusy(false);}
  };
  return <AppFrame background="#E9F0ED">
    <MapBackdrop accent={food?colors.food:colors.ride}/>
    <View style={[s.navigationPill, {top: insets.top + 12}]}><Navigation size={22} color="#FFFFFF"/><View style={{flex: 1}}><Text style={s.distance}>{food?'DELIVERY IN PROGRESS':'RIDE IN PROGRESS'}</Text><Text style={s.turnText}>{food?job?.drop?.address??'Customer delivery location':job?.destination?.address??'Ride destination'}</Text></View><Pill label="ACTIVE"/></View>
    <View style={[s.bottomCard, {paddingBottom: Math.max(insets.bottom, 12) + 12}]}>
      <SmallLabel>{food?'FOOD DELIVERY · HANDOVER':'BIKE RIDE · IN PROGRESS'}</SmallLabel>
      <Text style={s.destination}>{food?job?.drop?.address??'Customer delivery':job?.destination?.address??'Destination'}</Text>
      <View style={s.personRow}><Image source={captainImage} style={s.avatar}/><View style={{flex: 1}}><Text style={s.name}>{food?job?.orderNumber??'Food order':job?.bookingNumber??'Bike ride'}</Text><Text style={s.muted}>{food?'Enter the customer handover code at delivery.':'Complete the trip when you reach the destination. The displayed distance is only an estimate.'}</Text></View></View>
      {food?<TextInput value={pickupCode} onChangeText={v=>setPickupCode(v.replace(/[^0-9]/g,'').slice(0,4))} keyboardType="number-pad" maxLength={4} placeholder="4-digit handover code" style={{height:52,borderWidth:1,borderColor:'#D8DCE2',borderRadius:12,paddingHorizontal:14,fontSize:20,letterSpacing:7,textAlign:'center',color:colors.primary}}/>:null}
      {!food&&!started?<Text style={s.muted}>Starting ride…</Text>:null}
      {!food&&gpsWarning?<Text style={s.muted}>{gpsWarning}</Text>:null}
      <PrimaryButton title={busy?'Saving…':food?'Confirm delivery handover':'Complete ride'} disabled={busy||(!food&&!started)||(food&&pickupCode.length!==4)} onPress={()=>void complete()}/>
      <SecondaryButton title="Safety assistance" onPress={()=>Alert.alert('Safety assistance','Use the ByLoop support channel for urgent help.')}/>
    </View>
  </AppFrame>;
}

/** Direct Cash/UPI receipt confirmation is recorded by the assigned Captain. */
export function CollectPaymentScreen({navigation,route}: CaptainProps<'CollectPayment'>) {
  const {job,jobId,jobType}=route.params;
  const [currentRide,setCurrentRide]=useState<any>(job);
  const [currentPayment,setCurrentPayment]=useState<any>(job?.payment??null);
  const [busy,setBusy]=useState(false);
  const [settled,setSettled]=useState(job?.paymentStatus==='PAID'||job?.payment?.status==='PAID');
  useEffect(()=>{
    if(jobType!=='BIKE_RIDE')return;
    let active=true;
    const refresh=async()=>{try{const result=await apiGet<any>(`/captain/rides/${jobId}`);if(!active)return;if(result?.ride)setCurrentRide(result.ride);if(result?.payment){setCurrentPayment(result.payment);setSettled(result.payment.status==='PAID');}}catch{/* A temporary refresh failure must not invent payment success. */}};
    void refresh();const timer=setInterval(()=>void refresh(),7000);return()=>{active=false;clearInterval(timer);};
  },[jobId,jobType]);
  const visibleJob=currentRide??job;
  const fareNeedsReview=visibleJob?.fareStatus==='REVIEW_REQUIRED'||visibleJob?.finalFarePaise==null;
  const cash=visibleJob?.paymentMethod==='CASH';
  const confirmReceipt=async()=>{
    if(fareNeedsReview){Alert.alert('Fare review required','Do not collect payment until ByLoop has resolved the ride distance and final fare.');return;}
    setBusy(true);
    try{await apiPost(`/captain/rides/${jobId}/confirm-payment`,{});setSettled(true);}
    catch(error:any){Alert.alert('Payment receipt not confirmed',error?.message??'Please retry.');}
    finally{setBusy(false);}
  };
  return <AppFrame background="#FFFFFF">
    <PageHeader title="Trip completed" subtitle={visibleJob?.bookingNumber??'Bike ride'} right={<Pill label="RIDE SETTLEMENT"/>}/>
    <ScrollView contentContainerStyle={s.collectPage}>
      <SurfaceCard style={s.collectHero}><SmallLabel>RIDE FARE</SmallLabel><Text style={s.collectAmount}>{fareNeedsReview?'Fare under review':`₹${(Number(visibleJob?.finalFarePaise)/100).toFixed(2)}`}</Text><Pill label={settled?'PAYMENT CONFIRMED':cash?'CASH DUE FROM CUSTOMER':job?.paymentStatus??'PAYMENT STATUS'} background={settled?'#E8F5EC':'#FFF6E5'} color={settled?colors.success:'#98643D'}/></SurfaceCard>
      {fareNeedsReview?<Text style={s.muted}>The distance-based fare algorithm is deferred. This Ride requires Admin review before a final payable fare is available. Do not collect or confirm payment until the fare is resolved.</Text>:cash?<Text style={s.muted}>Collect the ride fare directly from the customer in cash. Confirm only after cash has actually been received.</Text>:<Text style={s.muted}>The customer transfers directly to your UPI ID. Confirm only after the money is visible in your UPI/bank account. ByLoop does not process this payment.</Text>}
    </ScrollView>
    {!fareNeedsReview?<BottomActionArea><PrimaryButton title={busy?'Saving…':settled?'Payment confirmed':cash?'Confirm cash received':'Confirm UPI received'} disabled={busy||settled} onPress={()=>void confirmReceipt()}/></BottomActionArea>:null}
  </AppFrame>;
}

/** Reference: rate_rider. Driver feedback remains an explicit, local interaction. */
export function RateRiderScreen({navigation}: CaptainProps<'RateRider'>) {
  const [rating, setRating] = useState(5);
  const [tags, setTags] = useState<string[]>(['Polite', 'Ready on time']);
  const choices = ['Polite', 'Ready on time', 'Exact pickup', 'Fast payment'];
  return <AppFrame background="#FFFFFF">
    <View style={s.ratingPage}>
      <Pill label="RIDE COMPLETED" background="#E8F5EC" color={colors.success}/>
      <View style={s.userAvatar}><Text style={s.userInitial}>A</Text></View>
      <Text style={s.ratingTitle}>Rate the rider</Text>
      <Text style={s.muted}>How was your ride experience?</Text>
      <View style={s.stars}>{[1,2,3,4,5].map(value => <Pressable key={value} onPress={() => setRating(value)} hitSlop={8}><Star size={30} color={value <= rating ? colors.ride : '#D8DDE1'} fill={value <= rating ? colors.ride : 'transparent'}/></Pressable>)}</View>
      <View style={s.tagWrap}>{choices.map(value => <Pressable key={value} onPress={() => setTags(old => old.includes(value) ? old.filter(x => x !== value) : [...old, value])} style={[s.tag, tags.includes(value) && s.tagActive]}><Text style={[s.tagText, tags.includes(value) && s.tagTextActive]}>{value}</Text></Pressable>)}</View>
      <View style={{flex: 1}}/>
      <PrimaryButton title="Submit & Go Online" onPress={() => navigation.popToTop()}/>
    </View>
  </AppFrame>;
}

const s = StyleSheet.create({
  label: {fontSize: 8, fontWeight: '800', letterSpacing: 0.8, color: colors.muted},
  muted: {fontSize: 10, lineHeight: 15, color: colors.muted},
  navigationPill: {position: 'absolute', left: 18, right: 18, minHeight: 58, backgroundColor: '#17191C', borderRadius: 12, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 10},
  direction: {fontSize: 25, fontWeight: '800', color: '#FFFFFF'},
  distance: {fontSize: 13, fontWeight: '800', color: '#FFFFFF'},
  turnText: {fontSize: 9, color: '#E4E8E9', marginTop: 2},
  bottomCard: {position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#FFFFFF', borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingHorizontal: 17, paddingTop: 16, gap: 12},
  personRow: {flexDirection: 'row', alignItems: 'center', gap: 10},
  avatar: {width: 42, height: 42, borderRadius: 21, borderWidth: 1, borderColor: colors.outline},
  name: {fontSize: 13, fontWeight: '800', color: colors.primary},
  amount: {fontSize: 18, fontWeight: '900', color: colors.primary},
  actions: {flexDirection: 'row', gap: 8},
  sos: {position: 'absolute', right: 18, backgroundColor: '#FDECEC', borderRadius: 999, paddingHorizontal: 11, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 5},
  sosText: {fontSize: 9, fontWeight: '900', color: colors.error},
  destination: {fontSize: 17, fontWeight: '800', color: colors.primary},
  collectPage: {paddingHorizontal: 17, paddingBottom: 20, gap: 13},
  collectHero: {alignItems: 'center', gap: 7, backgroundColor: '#F0F8F5'},
  collectAmount: {fontSize: 34, fontWeight: '900', color: colors.primary},
  cardTitle: {fontSize: 13, fontWeight: '800', color: colors.primary},
  qrWrap: {width: 174, height: 174, padding: 8, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.outline, borderRadius: 7, flexDirection: 'row', flexWrap: 'wrap'},
  qrPixel: {width: '14.285%', height: '14.285%'},
  ratingPage: {flex: 1, alignItems: 'center', paddingHorizontal: 20, paddingTop: 52, paddingBottom: 16},
  userAvatar: {height: 60, width: 60, borderRadius: 30, backgroundColor: '#ECEEF1', alignItems: 'center', justifyContent: 'center', marginTop: 30, marginBottom: 14},
  userInitial: {fontSize: 20, fontWeight: '800', color: colors.muted},
  ratingTitle: {fontSize: 21, fontWeight: '800', color: colors.primary, marginBottom: 5},
  stars: {flexDirection: 'row', gap: 11, marginTop: 20},
  tagWrap: {flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 25},
  tag: {borderWidth: 1, borderColor: colors.outline, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8},
  tagActive: {borderColor: colors.ride, backgroundColor: colors.rideSoft},
  tagText: {fontSize: 10, color: colors.muted, fontWeight: '600'},
  tagTextActive: {color: colors.ride},
});
