import { useInfiniteQuery } from '@tanstack/react-query';
import { Stack, router } from 'expo-router';
import { FlatList, RefreshControl, View } from 'react-native';
import { ProposalSummary } from '@/components/proposal/ProposalSummary';
import { EmptyState, ErrorState, Loading, Text } from '@/components/ui';
import { useT } from '@/i18n';
import { api, type ListResponse } from '@/lib/api';
import { asProposalRow } from '@/lib/proposal';
import { space, usePalette } from '@/theme';

const PAGE = 25;

/** Pending proposals, oldest first (the server's order), 25 at a time. */
export default function ApprovalsScreen() {
  const { t } = useT();
  const p = usePalette();
  const query = useInfiniteQuery({
    queryKey: ['proposals', 'pending', 'list'],
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) =>
      api<ListResponse<Record<string, unknown>>>(`/api/proposals?status=pending&limit=${PAGE}&offset=${pageParam}&with_total=${pageParam === 0 ? 1 : 0}`, { signal }),
    getNextPageParam: (last) => (last.has_more && last.next_offset != null ? last.next_offset : undefined),
  });
  const rows = (query.data?.pages ?? []).flatMap((page) => page.results).map(asProposalRow);
  const total = query.data?.pages[0]?.total ?? rows.length;

  return (
    <>
      <Stack.Screen options={{ title: t('appr.title') }} />
      <FlatList
        data={rows}
        keyExtractor={(row) => row.id}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ padding: space.lg, gap: space.md, flexGrow: 1 }}
        refreshControl={<RefreshControl refreshing={query.isRefetching && !query.isFetchingNextPage} onRefresh={() => void query.refetch()} tintColor={p.accentInk} colors={[p.accent]} />}
        ListHeaderComponent={
          rows.length > 0 ? (
            <Text size="sm" tone="warn" weight="medium">
              {t('appr.count', { count: total })}
            </Text>
          ) : undefined
        }
        ListEmptyComponent={
          query.isPending ? (
            <Loading />
          ) : query.isError ? (
            <ErrorState error={query.error} onRetry={() => void query.refetch()} />
          ) : (
            <EmptyState icon="checkmark-done-circle-outline" title={t('appr.empty')} hint={t('appr.emptyHint')} />
          )
        }
        renderItem={({ item }) => <ProposalSummary proposal={item} onPress={() => router.push({ pathname: '/approvals/[id]', params: { id: item.id } })} />}
        onEndReached={() => {
          if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
        }}
        onEndReachedThreshold={0.5}
        ListFooterComponent={query.isFetchingNextPage ? <View style={{ paddingVertical: space.lg }}><Loading /></View> : undefined}
      />
    </>
  );
}
