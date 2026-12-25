import React, { useCallback, useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { ThemedText as Text } from '../../../shared/components/ThemedText';
import { AppFrame, PageHeader, SurfaceCard, Pill } from '../../../shared/components/primitives';
import { colors } from '../../../app/theme/tokens';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { apiGet } from '../../../shared/api/client';

type HistoryItem = {
  _id: string; jobType: 'BIKE_RIDE' | 'FOOD_DELIVERY';
  completedOn?: string; completedAt?: string; deliveredAt?: string; createdAt?: string;
  bookingNumber?: string; orderNumber?: string; distanceKm?: number;
  earnedPaise?: number; estimatedFarePaise?: number; finalFarePaise?: number; totalCollectionPaise?: number;
  paymentMethod?: string; paymentStatus?: string;
  pickup?: { address?: string }; destination?: { address?: string }; drop?: { address?: string };
  customerId?: { name?: string } | string; restaurantId?: { name?: string } | string; outletId?: { name?: string } | string;
  itemSummary?: Array<{ name: string; quantity: number }>;
  collection?: { method?: string; totalDuePaise?: number };
};
const money = (paise: number) => `₹${(Math.max(0, Number(paise) || 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const asDate = (value?: string) => value ? new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : 'Completed';

export function CaptainHistoryScreen() {
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { setItems(await apiGet<HistoryItem[]>('/captain/history')); }
    catch (e) { setError(e instanceof Error ? e.message : 'Unable to load completed jobs.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  return (
    <AppFrame>
      <PageHeader title="Ride history" right={<Pill label="0% commission" />} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[s.content, { paddingLeft: Math.max(24, insets.left + 8), paddingRight: Math.max(24, insets.right + 8) }]}>
        {loading ? <ActivityIndicator color={colors.ride} style={{ marginTop: 30 }} /> : error ? <Text style={s.empty}>{error}</Text> : items.length === 0 ? <Text style={s.empty}>No completed rides or deliveries yet.</Text> : items.map(item => {
          const food = item.jobType === 'FOOD_DELIVERY';
          const amount = item.earnedPaise ?? item.finalFarePaise ?? item.estimatedFarePaise ?? item.totalCollectionPaise ?? 0;
          const customerName = typeof item.customerId === 'object' ? item.customerId?.name : undefined;
          const restaurantName = typeof item.restaurantId === 'object' ? item.restaurantId?.name : undefined;
          const locationTitle = food ? `${restaurantName ?? 'Restaurant'}${item.orderNumber ? ` · ${item.orderNumber}` : ''}` : (item.bookingNumber ?? 'Bike ride');
          const payment = food ? (item.collection?.method ?? 'Restaurant collection') : (item.paymentMethod ?? item.paymentStatus ?? 'Ride payment');
          return (
            <SurfaceCard key={`${item.jobType}-${item._id}`} style={s.card}>
              <View style={s.topLine}><Text style={s.time}>{asDate(item.completedOn ?? item.completedAt ?? item.deliveredAt ?? item.createdAt)}</Text><Text style={s.fare}>{money(amount)}</Text></View>
              <Text style={s.jobType}>{food ? 'FOOD DELIVERY' : 'BIKE RIDE'} · {locationTitle}</Text>
              <View style={s.locationLine}><View style={s.pickupDot} /><Text style={s.locationText}>{item.pickup?.address ?? 'Pickup location unavailable'}</Text></View>
              <View style={s.locationLine}><View style={s.dropDot} /><Text style={s.locationText}>{item.destination?.address ?? item.drop?.address ?? 'Drop location unavailable'}</Text></View>
              {food && item.itemSummary?.length ? <Text style={s.items}>{item.itemSummary.map(x => `${x.name} × ${x.quantity}`).join(' · ')}</Text> : null}
              <View style={s.separator} />
              <View style={s.footer}><Text style={s.rider}>{food ? `Outlet: ${typeof item.outletId === 'object' ? item.outletId?.name ?? restaurantName ?? 'Restaurant' : restaurantName ?? 'Restaurant'}` : `Customer: ${customerName || 'Customer'}`}</Text><Pill label={payment.replace('_', ' ')} background={payment.includes('CASH') ? '#EEF0F2' : '#E2F4F0'} color={payment.includes('CASH') ? '#303640' : '#087D70'} /></View>
            </SurfaceCard>
          );
        })}
      </ScrollView>
    </AppFrame>
  );
}

const s = StyleSheet.create({
  content: {paddingHorizontal: 24, paddingTop: 2, paddingBottom: 22, gap: 9},
  card: {padding: 15, borderRadius: 16, gap: 7},
  topLine: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 1},
  time: {fontSize: 12, color: '#5C6673'},
  fare: {fontSize: 18, fontWeight: '800', color: colors.primary},
  empty: {fontSize: 14, color: '#5C6673', textAlign: 'center', marginTop: 30},
  jobType: {fontSize: 11, fontWeight: '800', color: colors.primary},
  items: {fontSize: 12, color: '#5C6673'},
  locationLine: {flexDirection: 'row', alignItems: 'center', gap: 9},
  pickupDot: {width: 9, height: 9, borderRadius: 5, backgroundColor: '#078A78'},
  dropDot: {width: 9, height: 9, borderRadius: 5, backgroundColor: '#17191C'},
  locationText: {fontSize: 14, fontWeight: '700', color: colors.primary},
  separator: {height: 1, backgroundColor: '#D9DEE4', marginTop: 3},
  footer: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  rider: {fontSize: 12, color: '#5C6673'},
});
