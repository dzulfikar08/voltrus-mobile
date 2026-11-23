import { useQuery } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { RefreshControl, ScrollView, View } from 'react-native';
import { Card, Divider, ErrorState, Eyebrow, Loading, Text } from '@/components/ui';
import { useLabels } from '@/components/proposal/labels';
import { api } from '@/lib/api';
import { fmtDate, fmtNumber, fmtRp } from '@/lib/format';
import { space, usePalette } from '@/theme';

interface AgingRow {
  party: string;
  party_name: string;
  invoice_number: string;
  due_date: string | null;
  open: number;
  bucket: string;
}
interface Aging {
  total: number;
  buckets: Record<string, number>;
  rows: AgingRow[];
}
/** Shape of GET /api/reports/finance (src/reports.ts). */
interface FinanceReports {
  inventory_valuation: { total_value: number; total_qty: number; by_type: { type: string; qty: number; value: number }[] };
  ar_aging: Aging;
  ap_aging: Aging;
  journals_mtd: { ar: number; ap: number; revenue: number; cash_in: number; cash_out: number; inventory_billed: number };
}

/** The server's aging buckets, oldest last, with the app's labels. */
const BUCKETS = [
  ['current', 'rep.bucket.current'],
  ['1-30d overdue', 'rep.bucket.1_30'],
  ['31-60d overdue', 'rep.bucket.31_60'],
  ['61-90d overdue', 'rep.bucket.61_90'],
  ['90d+ overdue', 'rep.bucket.90_plus'],
] as const;

const TOP_ROWS = 5;

export default function FinanceScreen() {
  const L = useLabels();
  const p = usePalette();
  const query = useQuery({ queryKey: ['reports', 'finance'], queryFn: ({ signal }) => api<FinanceReports>('/api/reports/finance', { signal }) });
  const data = query.data;
  return (
    <>
      <Stack.Screen options={{ title: L.t('rep.finance') }} />
      <ScrollView
        contentContainerStyle={{ padding: space.lg, gap: space.lg }}
        refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={() => void query.refetch()} tintColor={p.accentInk} colors={[p.accent]} />}>
        {query.isPending ? (
          <Loading />
        ) : query.isError ? (
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        ) : data ? (
          <>
            <Card style={{ gap: space.sm }}>
              <Eyebrow>{L.t('rep.mtd')}</Eyebrow>
              {(['revenue', 'cash_in', 'cash_out', 'ar', 'ap'] as const).map((key) => (
                <Line key={key} label={L.t(`rep.mtd.${key}`)} value={fmtRp(data.journals_mtd[key])} />
              ))}
            </Card>
            <AgingCard title={L.t('rep.ar')} aging={data.ar_aging} />
            <AgingCard title={L.t('rep.ap')} aging={data.ap_aging} />
            <Card style={{ gap: space.sm }}>
              <Eyebrow>{L.t('rep.valuation')}</Eyebrow>
              <Text size="xl" weight="semibold">
                {fmtRp(data.inventory_valuation.total_value)}
              </Text>
              <Text size="sm" tone="muted">
                {L.t('rep.units', { qty: fmtNumber(data.inventory_valuation.total_qty, L.lang) })}
              </Text>
              {data.inventory_valuation.by_type.map((row) => (
                <Line key={row.type} label={L.status(row.type)} value={fmtRp(row.value)} hint={fmtNumber(row.qty, L.lang)} />
              ))}
            </Card>
          </>
        ) : null}
      </ScrollView>
    </>
  );
}

function AgingCard({ title, aging }: { title: string; aging: Aging }) {
  const L = useLabels();
  const p = usePalette();
  const top = [...aging.rows].sort((a, b) => b.open - a.open).slice(0, TOP_ROWS);
  return (
    <Card style={{ gap: space.sm }}>
      <Eyebrow>{title}</Eyebrow>
      <Text size="xl" weight="semibold">
        {fmtRp(aging.total)}
      </Text>
      <Text size="sm" tone="muted">
        {L.t('rep.open')}
      </Text>
      <View style={{ gap: 6, marginTop: space.xs }}>
        {BUCKETS.map(([key, label]) => {
          const value = aging.buckets[key] ?? 0;
          const share = aging.total > 0 ? value / aging.total : 0;
          const overdue = key !== 'current' && value > 0;
          return (
            <View key={key} style={{ gap: 3 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text size="sm" tone={overdue ? 'warn' : 'muted'}>
                  {L.t(label)}
                </Text>
                <Text size="sm" weight="medium">
                  {fmtRp(value)}
                </Text>
              </View>
              <View style={{ height: 4, backgroundColor: p.surface2, borderRadius: 2 }}>
                <View style={{ height: 4, width: `${Math.round(share * 100)}%`, backgroundColor: overdue ? p.warn : p.accent, borderRadius: 2 }} />
              </View>
            </View>
          );
        })}
      </View>
      {top.length > 0 ? (
        <>
          <Divider />
          <Eyebrow>{L.t('rep.topOpen')}</Eyebrow>
          {top.map((row) => (
            <Line key={`${row.invoice_number}-${row.party}`} label={row.party_name || row.party} hint={`${row.invoice_number}${row.due_date ? ` · ${fmtDate(row.due_date, L.lang)}` : ''}`} value={fmtRp(row.open)} />
          ))}
        </>
      ) : null}
    </Card>
  );
}

function Line({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 32 }}>
      <View style={{ flex: 1 }}>
        <Text size="sm" numberOfLines={1}>
          {label}
        </Text>
        {hint ? (
          <Text size="xs" tone="muted" numberOfLines={1}>
            {hint}
          </Text>
        ) : null}
      </View>
      <Text size="sm" weight="medium">
        {value}
      </Text>
    </View>
  );
}
