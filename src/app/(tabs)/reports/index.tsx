import { useQuery } from '@tanstack/react-query';
import { Stack, router } from 'expo-router';
import { RefreshControl, ScrollView, View } from 'react-native';
import { Card, Divider, ErrorState, Eyebrow, Loading, NavRow, Text } from '@/components/ui';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { fmtNumber, fmtRp } from '@/lib/format';
import { radius, space, usePalette } from '@/theme';

/** Shape of GET /api/reports/overview (src/reports.ts). */
interface Overview {
  stock_value: { qty: number; value: number };
  open_documents: { purchase_orders: number; sales_orders: number; work_orders: number; proposals_pending: number };
  activity_30d: { date: string; receipts: number; issues: number }[];
  maintenance: { due_now: number; overdue: number };
}

/** The dashboard numbers, then links to the main finance and stock reports. */
export default function ReportsScreen() {
  const { t, lang } = useT();
  const p = usePalette();
  const overview = useQuery({ queryKey: ['reports', 'overview'], queryFn: ({ signal }) => api<Overview>('/api/reports/overview', { signal }) });
  const data = overview.data;

  return (
    <>
      <Stack.Screen options={{ title: t('rep.title') }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ padding: space.lg, gap: space.lg }}
        refreshControl={<RefreshControl refreshing={overview.isRefetching} onRefresh={() => void overview.refetch()} tintColor={p.accentInk} colors={[p.accent]} />}>
        {overview.isPending ? (
          <Loading />
        ) : overview.isError ? (
          <ErrorState error={overview.error} onRetry={() => void overview.refetch()} />
        ) : data ? (
          <>
            <Card style={{ gap: 4 }}>
              <Eyebrow>{t('rep.stockValue')}</Eyebrow>
              <Text size="xxl" weight="semibold">
                {fmtRp(data.stock_value.value)}
              </Text>
              <Text size="sm" tone="muted">
                {t('rep.units', { qty: fmtNumber(data.stock_value.qty, lang) })}
              </Text>
            </Card>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
              <Tile label={t('rep.pending')} value={data.open_documents.proposals_pending} tone={data.open_documents.proposals_pending > 0 ? 'warn' : undefined} onPress={() => router.navigate('/approvals')} />
              <Tile label={t('rep.maintDue')} value={data.maintenance.due_now} hint={data.maintenance.overdue > 0 ? t('rep.maintOverdue', { count: data.maintenance.overdue }) : undefined} tone={data.maintenance.overdue > 0 ? 'danger' : undefined} />
              <Tile label={t('rep.openSo')} value={data.open_documents.sales_orders} />
              <Tile label={t('rep.openPo')} value={data.open_documents.purchase_orders} />
              <Tile label={t('rep.openWo')} value={data.open_documents.work_orders} />
            </View>

            <Activity days={data.activity_30d} />
          </>
        ) : null}

        <Card style={{ paddingVertical: space.xs }}>
          <NavRow icon="cash-outline" title={t('rep.finance')} hint={t('rep.financeHint')} onPress={() => router.push('/reports/finance')} />
          <Divider />
          <NavRow icon="trending-up-outline" title={t('rep.income')} hint={t('rep.incomeHint')} onPress={() => router.push('/reports/income')} />
          <Divider />
          <NavRow icon="cube-outline" title={t('rep.stock')} hint={t('rep.stockHint')} onPress={() => router.push('/reports/stock')} />
        </Card>
      </ScrollView>
    </>
  );
}

function Tile({ label, value, hint, tone, onPress }: { label: string; value: number; hint?: string; tone?: 'warn' | 'danger'; onPress?: () => void }) {
  const { lang } = useT();
  return (
    <Card onPress={onPress} style={{ flexBasis: '47%', flexGrow: 1, gap: 4, padding: space.md }}>
      <Text size="sm" tone="muted" numberOfLines={2}>
        {label}
      </Text>
      <Text size="xl" weight="semibold" tone={tone}>
        {fmtNumber(value, lang)}
      </Text>
      {hint ? (
        <Text size="xs" tone={tone}>
          {hint}
        </Text>
      ) : null}
    </Card>
  );
}

/** 30 days of stock in and out as paired bars; drawn with plain views, no chart library. */
function Activity({ days }: { days: Overview['activity_30d'] }) {
  const { t, lang } = useT();
  const p = usePalette();
  const max = Math.max(1, ...days.map((day) => Math.max(day.receipts, day.issues)));
  const totalIn = days.reduce((sum, day) => sum + day.receipts, 0);
  const totalOut = days.reduce((sum, day) => sum + day.issues, 0);
  const HEIGHT = 64;
  return (
    <Card style={{ gap: space.md }}>
      <Eyebrow>{t('rep.activity')}</Eyebrow>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: HEIGHT, gap: 2 }} accessibilityLabel={`${t('rep.receipts')} ${totalIn}, ${t('rep.issues')} ${totalOut}`}>
        {days.map((day) => (
          <View key={day.date} style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-end', gap: 1 }}>
            <View style={{ flex: 1, height: Math.max(day.receipts > 0 ? 2 : 0, (day.receipts / max) * HEIGHT), backgroundColor: p.accent, borderRadius: 1 }} />
            <View style={{ flex: 1, height: Math.max(day.issues > 0 ? 2 : 0, (day.issues / max) * HEIGHT), backgroundColor: p.info, borderRadius: 1 }} />
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: space.lg }}>
        <Legend color={p.accent} label={`${t('rep.receipts')} ${fmtNumber(totalIn, lang)}`} />
        <Legend color={p.info} label={`${t('rep.issues')} ${fmtNumber(totalOut, lang)}`} />
      </View>
    </Card>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ width: 10, height: 10, borderRadius: radius.sm / 4, backgroundColor: color }} />
      <Text size="sm">{label}</Text>
    </View>
  );
}
