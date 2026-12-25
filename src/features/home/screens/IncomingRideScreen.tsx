import React, {useState} from 'react';
import {View, StyleSheet, Pressable, Alert} from 'react-native';
import {ThemedText as Text} from '../../../shared/components/ThemedText';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {Bike, Check, Clock3, Utensils, X} from '../../../shared/components/icons.tsx';
import {RootStackParamList} from '../../../app/navigation/types';
import {AppFrame, MapBackdrop} from '../../../shared/components/primitives';
import {colors} from '../../../app/theme/tokens';
import {apiPost} from '../../../shared/api/client';

const money = (paise?: number) => `₹${((paise ?? 0) / 100).toFixed(2).replace(/\.00$/, '')}`;

export function IncomingRideScreen({navigation, route}: NativeStackScreenProps<RootStackParamList, 'IncomingRide'>) {
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = useState(false);
  const {jobId, jobType, job} = route.params;
  const food = jobType === 'FOOD_DELIVERY';
  const pickup = job?.pickup?.address ?? job?.pickup?.addressLine ?? 'Pickup location';
  const drop = job?.drop?.address ?? job?.destination?.address ?? 'Destination';
  const amount = food ? job?.totalCollectionPaise : job?.estimatedFarePaise;
  const distance = job?.distanceKm;

  const decline = async () => {
    setBusy(true);
    try {
      await apiPost(`/captain/jobs/${jobId}/decline`, {jobType});
      navigation.goBack();
    } catch (error: any) {
      Alert.alert('Unable to decline', error?.message ?? 'The job may already have been assigned.');
    } finally { setBusy(false); }
  };

  const accept = async () => {
    setBusy(true);
    try {
      const result = await apiPost<any>(`/captain/jobs/${jobId}/accept`, {});
      navigation.replace('NavigateToPickup', {jobId, jobType, job: result.job ?? job});
    } catch (error: any) {
      Alert.alert('Job no longer available', error?.message ?? 'Another captain may have accepted this job.');
      navigation.goBack();
    } finally { setBusy(false); }
  };

  return (
    <AppFrame background="#E9F0ED">
      <MapBackdrop />
      <View style={[s.topBar, {paddingTop: insets.top + 14, paddingLeft: 16, paddingRight: 16}]}>
        <View style={s.requestBadge}>
          {food ? <Utensils size={16} color="#FFFFFF" /> : <Bike size={16} color="#FFFFFF" />}
          <Text style={s.requestText}>{food ? 'Food delivery request' : 'Bike ride request'}</Text>
        </View>
        <View style={s.timerBadge}>
          <Clock3 size={14} color="#FFFFFF" />
          <Text style={s.timerText}>{Number(job?.distanceToPickupKm ?? 0).toFixed(1)} km away</Text>
        </View>
      </View>
      <View style={[s.sheet, {paddingBottom: Math.max(insets.bottom, 12) + 12}]}>
        <View style={s.fareHeader}>
          <View style={{flex: 1, gap: 10}}>
            <Text style={s.commission}>{food ? 'Restaurant collection due' : 'Ride fare'} · backend calculated</Text>
            <Text style={s.fare}>{money(amount)}</Text>
          </View>
          <View style={s.tripDistance}>
            <Text style={s.tripDistanceMain}>{food ? (distance ? `${Number(distance).toFixed(1)} km trip` : 'Distance pending') : (distance ? `Est. straight-line ${Number(distance).toFixed(1)} km` : 'Estimate pending')}</Text>
            <Text style={s.tripDistanceSub}>{job?.distanceToPickupKm ? `${Number(job.distanceToPickupKm).toFixed(1)} km estimated to pickup` : 'Nearby job'}</Text>
          </View>
        </View>
        <View style={s.routeCard}>
          <View style={s.routeRow}>
            <View style={s.pickupDot} />
            <View style={{flex: 1, gap: 2}}>
              <Text style={s.routeLabel}>{food ? 'Restaurant pickup' : 'Customer pickup'}</Text>
              <Text style={s.place}>{pickup}</Text>
            </View>
          </View>
          <View style={s.separator} />
          <View style={s.routeRow}>
            <View style={s.dropDot} />
            <View style={{flex: 1, gap: 2}}>
              <Text style={s.routeLabel}>{food ? 'Customer delivery' : 'Ride destination'}</Text>
              <Text style={s.place}>{drop}</Text>
            </View>
          </View>
        </View>
        {food ? <Text style={s.foodNote}>Order {job?.orderNumber ?? ''} · {Array.isArray(job?.itemSummary) ? job.itemSummary.map((item: any) => `${item.quantity}× ${item.name}`).join(', ') : 'Paid food order'} · Collect from restaurant after arrival.</Text> : null}
        <View style={s.actions}>
          <Pressable disabled={busy} onPress={() => void decline()} style={s.reject}>
            <X size={17} color="#FFFFFF" /><Text style={s.actionText}>Decline</Text>
          </Pressable>
          <Pressable disabled={busy} onPress={() => void accept()} style={s.accept}>
            <Check size={17} color="#FFFFFF" /><Text style={s.actionText}>{busy ? 'Please wait…' : 'Accept job'}</Text>
          </Pressable>
        </View>
      </View>
    </AppFrame>
  );
}

const s = StyleSheet.create({
  topBar: {position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  requestBadge: {height: 28, borderRadius: 18, paddingHorizontal: 13, backgroundColor: '#17191C', flexDirection: 'row', alignItems: 'center', gap: 6},
  requestText: {fontSize: 12, fontWeight: '700', color: '#FFFFFF'},
  timerBadge: {height: 28, minWidth: 80, borderRadius: 18, paddingHorizontal: 11, backgroundColor: colors.ride, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6},
  timerText: {fontSize: 12, fontWeight: '800', color: '#FFFFFF'},
  sheet: {position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#FFFFFF', borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingHorizontal: 24, paddingTop: 24, gap: 16},
  fareHeader: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  commission: {alignSelf: 'flex-start', backgroundColor: '#E3F4F1', color: colors.ride, fontSize: 11, fontWeight: '700', borderRadius: 18, paddingHorizontal: 9, paddingVertical: 5, overflow: 'hidden'},
  fare: {fontSize: 31, fontWeight: '900', lineHeight: 36, color: colors.primary, letterSpacing: -1},
  tripDistance: {alignItems: 'flex-end', gap: 3},
  tripDistanceMain: {fontSize: 14, fontWeight: '800', color: colors.primary},
  tripDistanceSub: {fontSize: 12, color: colors.muted},
  routeCard: {borderRadius: 15, borderWidth: 1, borderColor: '#D8DCE2', backgroundColor: '#F7F8F9', paddingHorizontal: 16, paddingVertical: 13, gap: 12},
  routeRow: {flexDirection: 'row', alignItems: 'center', gap: 9},
  pickupDot: {height: 11, width: 11, borderRadius: 6, backgroundColor: colors.ride},
  dropDot: {height: 11, width: 11, borderRadius: 6, backgroundColor: colors.primary},
  routeLabel: {fontSize: 11, fontWeight: '600', color: colors.muted},
  place: {fontSize: 14, fontWeight: '700', color: colors.primary},
  separator: {height: 1, backgroundColor: '#D8DCE2', marginLeft: 18},
  actions: {flexDirection: 'row', gap: 8},
  reject: {flex: 1, height: 60, borderRadius: 14, backgroundColor: '#B3261E', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8},
  accept: {flex: 1, height: 60, borderRadius: 14, backgroundColor: colors.ride, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8},
  actionText: {fontSize: 14, fontWeight: '800', color: '#FFFFFF'},
  foodNote: {fontSize: 11, color: colors.muted, lineHeight: 16},
});
