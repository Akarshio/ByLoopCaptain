import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, ScrollView, Pressable, ActivityIndicator } from 'react-native';
import { ThemedText as Text } from '../../../shared/components/ThemedText';
import { TrendingUp, Wallet } from '../../../shared/components/icons.tsx';
import { AppFrame, PageHeader, SurfaceCard } from '../../../shared/components/primitives';
import { colors } from '../../../app/theme/tokens';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { apiGet } from '../../../shared/api/client';

type Period = 'TODAY' | 'WEEK' | 'MONTH';
type Earnings = {
  period: Period;
  rideCount: number;
  deliveryCount: number;
  rideTotalPaise: number;
  deliveryTotalPaise: number;
  totalPaise: number;
  daily: Array<{ day: string; amountPaise: number; jobs: number }>;
};
const money = (paise: number) => `₹${(Math.max(0, Number(paise) || 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const periodValue: Record<string, Period> = { Today: 'TODAY', 'This Week': 'WEEK', 'This Month': 'MONTH' };

export function CaptainEarningsScreen() {
  const [period, setPeriod] = useState('This Week');
  const [data, setData] = useState<Earnings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const insets = useSafeAreaInsets();
  const load = useCallback(async (selected: string) => {
    setLoading(true); setError('');
    try { setData(await apiGet<Earnings>(`/captain/earnings?period=${periodValue[selected]}`)); }
    catch (e) { setError(e instanceof Error ? e.message : 'Unable to load earnings.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(period); }, [load, period]);

  const chart = useMemo(() => {
    const rows = data?.daily ?? [];
    const recent = rows.slice(-7);
    const max = Math.max(1, ...recent.map(x => x.amountPaise));
    return recent.map(x => ({ ...x, height: Math.max(4, Math.round((x.amountPaise / max) * 82)), label: new Date(`${x.day}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short' }).slice(0, 1) }));
  }, [data]);

  return (
    <AppFrame>
      <PageHeader title="Earnings" subtitle="Your hard work, your money" right={<View style={s.verified}><Text style={s.verifiedText}>0% COMMISSION</Text></View>} />
      <ScrollView contentContainerStyle={[s.content, { paddingLeft: Math.max(17, insets.left + 8), paddingRight: Math.max(17, insets.right + 8) }]}>
        <View style={s.periods}>{['Today', 'This Week', 'This Month'].map(p => <Pressable key={p} onPress={() => setPeriod(p)} style={[s.period, period === p && s.periodActive]}><Text style={[s.periodText, period === p && s.periodTextActive]}>{p}</Text></Pressable>)}</View>
        <SurfaceCard style={s.total}>
          <Text style={s.label}>TOTAL COLLECTIONS · {period.toUpperCase()}</Text>
          {loading ? <ActivityIndicator color={colors.ride} /> : <Text style={s.amount}>{money(data?.totalPaise ?? 0)}</Text>}
          {error ? <Text style={s.error}>{error}</Text> : null}
          <View style={s.stats}>
            <View><Text style={s.statValue}>{data?.rideCount ?? '—'}</Text><Text style={s.statLabel}>Completed rides</Text></View>
            <View><Text style={s.statValue}>{data?.deliveryCount ?? '—'}</Text><Text style={s.statLabel}>Food collections</Text></View>
            <View><Text style={s.statValue}>{money(data?.rideTotalPaise ?? 0)}</Text><Text style={s.statLabel}>Ride fares</Text></View>
          </View>
        </SurfaceCard>
        <SurfaceCard>
          <View style={s.chartTitle}><Text style={s.cardTitle}>Daily breakdown</Text><Text style={s.label}>{period.toUpperCase()}</Text></View>
          {chart.length ? <View style={s.chart}>{chart.map((v, i) => <View key={v.day} style={s.barCol}><View style={[s.bar, { height: v.height, backgroundColor: i === chart.length - 1 ? colors.ride : '#BFDCD4' }]} /><Text style={s.day}>{v.label}</Text></View>)}</View> : <Text style={s.empty}>No completed jobs in this period.</Text>}
        </SurfaceCard>
        <View style={s.rowTitle}><Text style={s.cardTitle}>Collection summary</Text></View>
        <SurfaceCard style={s.payout}><View style={s.payoutIcon}><TrendingUp size={17} color={colors.ride} /></View><View style={{ flex: 1 }}><Text style={s.payoutTitle}>Completed bike rides</Text><Text style={s.label}>{data?.rideCount ?? 0} jobs</Text></View><Text style={s.payoutAmount}>{money(data?.rideTotalPaise ?? 0)}</Text></SurfaceCard>
        <SurfaceCard style={s.payout}><View style={s.payoutIcon}><Wallet size={17} color={colors.ride} /></View><View style={{ flex: 1 }}><Text style={s.payoutTitle}>Restaurant collections (P + D)</Text><Text style={s.label}>{data?.deliveryCount ?? 0} settled collections</Text></View><Text style={s.payoutAmount}>{money(data?.deliveryTotalPaise ?? 0)}</Text></SurfaceCard>
        <Text style={s.note}>Food delivery collections include the base parcel fare and customer delivery charge collected from the restaurant. These are shown separately from bike ride fares.</Text>
      </ScrollView>
    </AppFrame>
  );
}

const s = StyleSheet.create({
  content: { paddingHorizontal: 17, paddingBottom: 25, gap: 12 },
  verified: { backgroundColor: '#E8F5EC', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 6 },
  verifiedText: { fontSize: 8, fontWeight: '900', color: colors.success },
  periods: { height: 38, borderRadius: 11, backgroundColor: '#EAEDF0', padding: 3, flexDirection: 'row' },
  period: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 8 },
  periodActive: { backgroundColor: colors.food },
  periodText: { fontSize: 10, fontWeight: '700', color: colors.muted },
  periodTextActive: { color: '#FFFFFF' },
  total: { backgroundColor: '#FFFFFF', gap: 5 },
  label: { fontSize: 9, fontWeight: '900', letterSpacing: .6, color: colors.muted },
  amount: { fontSize: 35, fontWeight: '900', color: colors.primary, letterSpacing: -1.2 },
  error: { color: colors.error, fontSize: 11 },
  stats: { borderTopWidth: 1, borderTopColor: '#EEF0F2', marginTop: 14, paddingTop: 13, flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  statValue: { fontSize: 16, fontWeight: '900', color: colors.primary },
  statLabel: { fontSize: 9, color: colors.muted, marginTop: 3 },
  chartTitle: { flexDirection: 'row', justifyContent: 'space-between' },
  cardTitle: { fontSize: 14, fontWeight: '900', color: colors.primary },
  chart: { height: 116, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', paddingTop: 10 },
  barCol: { height: 104, justifyContent: 'flex-end', alignItems: 'center', gap: 6 },
  bar: { width: 20, borderRadius: 6 },
  day: { fontSize: 9, color: colors.muted },
  empty: { color: colors.muted, fontSize: 11, paddingVertical: 18, textAlign: 'center' },
  rowTitle: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  payout: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 },
  payoutIcon: { width: 35, height: 35, borderRadius: 10, backgroundColor: colors.rideSoft, alignItems: 'center', justifyContent: 'center' },
  payoutTitle: { fontSize: 12, fontWeight: '800', color: colors.primary },
  payoutAmount: { fontSize: 14, fontWeight: '900', color: colors.primary },
  note: { color: colors.muted, fontSize: 10, lineHeight: 15, paddingHorizontal: 3 },
});
