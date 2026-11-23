import { useQuery } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { FlatList, RefreshControl, View } from 'react-native';
import { Card, EmptyState, ErrorState, Loading, Text } from '@/components/ui';
import { useT } from '@/i18n';
import { api, type ListResponse } from '@/lib/api';
import { fmtNumber } from '@/lib/format';
import { space, usePalette } from '@/theme';

interface BelowReorder {
  sku: string;
  name: string;
  reorder_point: number;
  qty_on_hand: number;
}

/** Items below their reorder point, biggest shortfall first (GET /api/stock/below-reorder). */
export default function StockScreen() {
  const { t, lang } = useT();
  const p = usePalette();
  const query = useQuery({ queryKey: ['reports', 'below-reorder'], queryFn: ({ signal }) => api<ListResponse<BelowReorder>>('/api/stock/below-reorder', { signal }) });
  return (
    <>
      <Stack.Screen options={{ title: t('rep.stock') }} />
      <FlatList
        data={query.data?.results ?? []}
        keyExtractor={(row) => row.sku}
        contentContainerStyle={{ padding: space.lg, gap: space.md, flexGrow: 1 }}
        refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={() => void query.refetch()} tintColor={p.accentInk} colors={[p.accent]} />}
        ListEmptyComponent={
          query.isPending ? <Loading /> : query.isError ? <ErrorState error={query.error} onRetry={() => void query.refetch()} /> : <EmptyState icon="cube-outline" title={t('rep.reorderEmpty')} />
        }
        renderItem={({ item }) => {
          const onHand = Number(item.qty_on_hand);
          const point = Number(item.reorder_point);
          const share = point > 0 ? Math.max(0, Math.min(1, onHand / point)) : 0;
          return (
            <Card style={{ gap: space.sm }}>
              <View style={{ flexDirection: 'row', gap: space.md }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text weight="semibold" numberOfLines={2}>
                    {item.name}
                  </Text>
                  <Text size="xs" tone="muted" mono>
                    {item.sku}
                  </Text>
                </View>
                <Text size="sm" tone="warn" weight="semibold">
                  {t('rep.short', { qty: fmtNumber(point - onHand, lang) })}
                </Text>
              </View>
              <View style={{ height: 6, backgroundColor: p.surface2, borderRadius: 3 }}>
                <View style={{ height: 6, width: `${Math.round(share * 100)}%`, backgroundColor: p.warn, borderRadius: 3 }} />
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text size="xs" tone="muted">
                  {t('rep.onHand', { qty: fmtNumber(onHand, lang) })}
                </Text>
                <Text size="xs" tone="muted">
                  {t('rep.reorderAt', { qty: fmtNumber(point, lang) })}
                </Text>
              </View>
            </Card>
          );
        }}
      />
    </>
  );
}
