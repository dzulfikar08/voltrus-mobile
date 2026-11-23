import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, router } from 'expo-router';
import { FlatList, Pressable, RefreshControl } from 'react-native';
import { Card, EmptyState, ErrorState, Loading, Text } from '@/components/ui';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import type { Conversation } from '@/lib/chat';
import { relativeAge } from '@/lib/format';
import { space, usePalette } from '@/theme';

interface AssistantConfig {
  available: boolean;
  transport: 'agent' | 'sse';
}

/** Your conversations with Voltrus Assistant, newest first; the same list as in the console. */
export default function AssistantScreen() {
  const { t, lang } = useT();
  const p = usePalette();
  const queryClient = useQueryClient();
  const config = useQuery({ queryKey: ['assistant', 'config'], queryFn: ({ signal }) => api<AssistantConfig>('/api/assistant/config', { signal }), staleTime: 60_000 });
  const conversations = useQuery({
    queryKey: ['assistant', 'conversations'],
    queryFn: ({ signal }) => api<{ results: Conversation[] }>('/api/assistant/conversations', { signal }).then((r) => r.results),
    enabled: config.data?.available === true,
  });
  const create = useMutation({
    mutationFn: () => api<Conversation>('/api/assistant/conversations', { method: 'POST', body: {} }),
    onSuccess: (conversation) => {
      void queryClient.invalidateQueries({ queryKey: ['assistant', 'conversations'] });
      router.push({ pathname: '/assistant/[id]', params: { id: conversation.id, agent: conversation.agent_name, title: '' } });
    },
  });
  const available = config.data?.available === true && config.data.transport === 'agent';

  return (
    <>
      <Stack.Screen
        options={{
          title: t('chat.title'),
          headerRight: available
            ? () => (
                <Pressable accessibilityRole="button" accessibilityLabel={t('chat.new')} hitSlop={12} disabled={create.isPending} onPress={() => create.mutate()}>
                  <Ionicons name="create-outline" size={24} color={p.accentInk} />
                </Pressable>
              )
            : undefined,
        }}
      />
      <FlatList
        data={available ? (conversations.data ?? []) : []}
        keyExtractor={(c) => c.id}
        contentContainerStyle={{ padding: space.lg, gap: space.md, flexGrow: 1 }}
        refreshControl={<RefreshControl refreshing={conversations.isRefetching} onRefresh={() => void conversations.refetch()} tintColor={p.accentInk} colors={[p.accent]} />}
        ListEmptyComponent={
          config.isPending || (available && conversations.isPending) ? (
            <Loading />
          ) : config.isError ? (
            <ErrorState error={config.error} onRetry={() => void config.refetch()} />
          ) : !available ? (
            <EmptyState icon="chatbubbles-outline" title={t('chat.unavailable')} />
          ) : conversations.isError ? (
            <ErrorState error={conversations.error} onRetry={() => void conversations.refetch()} />
          ) : (
            <EmptyState icon="chatbubbles-outline" title={t('chat.empty')} hint={t('chat.emptyHint')} />
          )
        }
        renderItem={({ item }) => (
          <Card onPress={() => router.push({ pathname: '/assistant/[id]', params: { id: item.id, agent: item.agent_name, title: item.title } })} style={{ gap: 2 }}>
            <Text weight="medium" numberOfLines={1}>
              {item.title || t('chat.untitled')}
            </Text>
            <Text size="xs" tone="muted">
              {relativeAge(item.last_message_at ?? item.created_at, lang)}
            </Text>
          </Card>
        )}
      />
    </>
  );
}
