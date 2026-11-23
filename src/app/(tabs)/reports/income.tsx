import { useQuery } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { RefreshControl, ScrollView, View } from 'react-native';
import { Card, Divider, EmptyState, ErrorState, Eyebrow, Loading, Text } from '@/components/ui';
import { useLabels } from '@/components/proposal/labels';
import { api } from '@/lib/api';
import { fmtDate, fmtRp } from '@/lib/format';
import { space, usePalette } from '@/theme';

/** Shape of GET /api/reports/income-statement (src/gl/statements.ts); amounts[0] is this period, [1] the previous one. */
interface Group {
  header: { code: string; name: string } | null;
  accounts: { id: string; code: string; name: string; amounts: number[] }[];
  total: number[];
}
interface IncomeStatement {
  from: string;
  to: string;
  columns: { key: string; from: string | null; to: string }[];
  sections: { section: string; groups: Group[]; total: number[] }[];
  gross_profit: number[];
  operating_profit: number[];
  net_profit: number[];
}

const SECTION_KEYS = new Set(['revenue', 'cogs', 'operating_expenses', 'other', 'income_tax']);

export default function IncomeScreen() {
  const L = useLabels();
  const p = usePalette();
  const query = useQuery({ queryKey: ['reports', 'income'], queryFn: ({ signal }) => api<IncomeStatement>('/api/reports/income-statement', { signal }) });
  const data = query.data;
  const sectionLabel = (section: string) => (SECTION_KEYS.has(section) ? L.t(`rep.section.${section}` as 'rep.section.revenue') : section);
  return (
    <>
      <Stack.Screen options={{ title: L.t('rep.income') }} />
      <ScrollView
        contentContainerStyle={{ padding: space.lg, gap: space.lg }}
        refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={() => void query.refetch()} tintColor={p.accentInk} colors={[p.accent]} />}>
        {query.isPending ? (
          <Loading />
        ) : query.isError ? (
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        ) : data ? (
          <>
            <Text size="sm" tone="muted">
              {L.t('rep.period', { from: fmtDate(data.from, L.lang), to: fmtDate(data.to, L.lang) })}
            </Text>
            <Card style={{ gap: space.sm }}>
              <Eyebrow>{L.t('rep.netProfit')}</Eyebrow>
              <Text size="xxl" weight="semibold" tone={(data.net_profit[0] ?? 0) < 0 ? 'danger' : 'default'}>
                {fmtRp(data.net_profit[0] ?? 0)}
              </Text>
              <Text size="sm" tone="muted">
                {L.t('rep.previous')}: {fmtRp(data.net_profit[1] ?? 0)}
              </Text>
            </Card>
            {data.sections.length === 0 ? (
              <EmptyState icon="document-text-outline" title={L.t('rep.noJournals')} />
            ) : (
              <Card style={{ gap: space.sm }}>
                <View style={{ flexDirection: 'row' }}>
                  <View style={{ flex: 1 }} />
                  <Eyebrow style={{ width: 120, textAlign: 'right' }}>{L.t('rep.current')}</Eyebrow>
                </View>
                {data.sections.map((section, index) => (
                  <View key={section.section} style={{ gap: 6 }}>
                    {index > 0 ? <Divider /> : null}
                    {section.groups.flatMap((group) => group.accounts).map((account) => (
                      <Row key={account.id} label={`${account.code} ${account.name}`} value={account.amounts[0] ?? 0} muted />
                    ))}
                    <Row label={sectionLabel(section.section)} value={section.total[0] ?? 0} bold />
                    {section.section === 'cogs' ? <Row label={L.t('rep.grossProfit')} value={data.gross_profit[0] ?? 0} bold accent /> : null}
                    {section.section === 'operating_expenses' ? <Row label={L.t('rep.operatingProfit')} value={data.operating_profit[0] ?? 0} bold accent /> : null}
                  </View>
                ))}
              </Card>
            )}
          </>
        ) : null}
      </ScrollView>
    </>
  );
}

function Row({ label, value, bold, muted, accent }: { label: string; value: number; bold?: boolean; muted?: boolean; accent?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 26 }}>
      <Text size="sm" tone={muted ? 'muted' : accent ? 'accent' : 'default'} weight={bold ? 'semibold' : 'regular'} style={{ flex: 1 }} numberOfLines={2}>
        {label}
      </Text>
      <Text size="sm" weight={bold ? 'semibold' : 'regular'} tone={value < 0 ? 'danger' : accent ? 'accent' : 'default'} style={{ width: 130, textAlign: 'right' }}>
        {fmtRp(value)}
      </Text>
    </View>
  );
}
