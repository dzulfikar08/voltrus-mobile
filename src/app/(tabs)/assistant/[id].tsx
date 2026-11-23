import { Ionicons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Markdown, Table } from '@/components/Markdown';
import { Card, Text } from '@/components/ui';
import { useT } from '@/i18n';
import { useVoltrusChat } from '@/lib/chat';
import { segmentsOf, type ChatMessage } from '@/lib/chat-stream';
import { radius, space, usePalette } from '@/theme';

/** One conversation. Changes the assistant suggests become proposals; each shows a link into Approvals. */
export default function ChatScreen() {
  const { id, agent, title } = useLocalSearchParams<{ id: string; agent: string; title?: string }>();
  const { t, lang } = useT();
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const chat = useVoltrusChat({ id, agent_name: agent, title: title ?? '', last_message_at: null, created_at: '' }, lang);
  const [draft, setDraft] = useState('');
  const list = useRef<FlatList<ChatMessage>>(null);
  const streaming = chat.status === 'streaming';

  useEffect(() => {
    // A finished turn may have titled the conversation or created proposals.
    if (chat.status === 'ready') {
      void queryClient.invalidateQueries({ queryKey: ['assistant', 'conversations'] });
      void queryClient.invalidateQueries({ queryKey: ['proposals'] });
    }
  }, [chat.status, queryClient]);

  const visible = chat.messages.filter((m) => m.role !== 'system');
  const submit = () => {
    if (chat.send(draft)) setDraft('');
  };

  return (
    <>
      <Stack.Screen options={{ title: title || t('chat.untitled') }} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}>
        {chat.status === 'offline' ? (
          <View style={{ backgroundColor: p.surface2, padding: space.sm }}>
            <Text size="xs" tone="warn" style={{ textAlign: 'center' }}>
              {t('chat.disconnected')}
            </Text>
          </View>
        ) : null}
        <FlatList
          ref={list}
          data={visible}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: space.lg, gap: space.md, flexGrow: 1 }}
          onContentSizeChange={() => list.current?.scrollToEnd({ animated: true })}
          ListEmptyComponent={
            <View style={{ flex: 1, justifyContent: 'center', padding: space.xl }}>
              <Text tone="muted" style={{ textAlign: 'center' }}>
                {t('chat.emptyHint')}
              </Text>
            </View>
          }
          renderItem={({ item, index }) => <Message message={item} pending={streaming && index === visible.length - 1} />}
        />
        {chat.error ? (
          <Text size="sm" tone="danger" style={{ paddingHorizontal: space.lg }}>
            {t('chat.error', { message: chat.error })}
          </Text>
        ) : null}
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.sm, padding: space.md, paddingBottom: space.md + (Platform.OS === 'ios' ? insets.bottom : 0), borderTopWidth: 1, borderTopColor: p.border, backgroundColor: p.surface }}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder={t('chat.placeholder')}
            placeholderTextColor={p.muted}
            multiline
            style={{ flex: 1, maxHeight: 140, minHeight: 44, borderRadius: radius.md, borderWidth: 1, borderColor: p.borderStrong, paddingHorizontal: space.md, paddingTop: 11, paddingBottom: 11, color: p.foreground, fontSize: 16, backgroundColor: p.background }}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={streaming ? t('chat.stop') : t('chat.send')}
            onPress={streaming ? chat.stop : submit}
            disabled={!streaming && (draft.trim() === '' || chat.status !== 'ready')}
            style={({ pressed }) => ({
              width: 44,
              height: 44,
              borderRadius: 22,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: streaming ? p.surface2 : p.accent,
              opacity: !streaming && (draft.trim() === '' || chat.status !== 'ready') ? 0.4 : pressed ? 0.8 : 1,
            })}>
            <Ionicons name={streaming ? 'stop' : 'arrow-up'} size={20} color={streaming ? p.foreground : p.accentForeground} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </>
  );
}

function Message({ message, pending }: { message: ChatMessage; pending: boolean }) {
  const { t } = useT();
  const p = usePalette();
  if (message.role === 'user') {
    const text = message.parts.filter((part) => part.type === 'text').map((part) => part.text ?? '').join('\n');
    return (
      <View style={{ alignSelf: 'flex-end', maxWidth: '85%', backgroundColor: p.surface2, borderRadius: radius.lg, borderBottomRightRadius: 4, paddingHorizontal: space.md, paddingVertical: space.sm }}>
        <Text selectable>{text}</Text>
      </View>
    );
  }
  const segments = segmentsOf(message);
  return (
    <View style={{ gap: space.sm, maxWidth: '100%' }}>
      {segments.map((segment, index) => {
        switch (segment.kind) {
          case 'tools':
            return (
              <Text key={index} size="xs" tone="muted">
                {segment.names.map((name) => t('chat.tool', { tool: name })).join(' · ')}
              </Text>
            );
          case 'text':
            return <Markdown key={index} text={segment.text} />;
          case 'table':
            return <Table key={index} rows={segment.rows} />;
          case 'error':
            return (
              <Text key={index} tone="danger" size="sm">
                {segment.text}
              </Text>
            );
          case 'proposal':
            return (
              <Card key={index} onPress={() => router.push({ pathname: '/approvals/[id]', params: { id: segment.id } })} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, borderColor: p.warn }}>
                <Ionicons name="hourglass-outline" size={18} color={p.warn} />
                <View style={{ flex: 1 }}>
                  <Text weight="medium">{t('chat.proposal')}</Text>
                  <Text size="sm" tone="accent">
                    {t('chat.openProposal')}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={p.muted} />
              </Card>
            );
        }
      })}
      {pending && !segments.some((segment) => segment.kind === 'text') ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <ActivityIndicator size="small" color={p.accentInk} />
          <Text size="sm" tone="muted">
            {t('chat.thinking')}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
