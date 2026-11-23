import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ProposalChange } from '@/components/proposal/ProposalChange';
import { OP_TONE, useLabels } from '@/components/proposal/labels';
import { Badge, Button, Card, ErrorState, Eyebrow, Input, Loading, Text, errorMessage } from '@/components/ui';
import { api } from '@/lib/api';
import { relativeAge } from '@/lib/format';
import { apiCallOf, asProposalRow, isAgentProposal, type ProposalRow } from '@/lib/proposal';
import { useSession } from '@/lib/session';
import { space, usePalette } from '@/theme';

interface WhoAmI {
  source?: string;
  role?: string;
  read_only?: boolean;
  read_only_reason?: string | null;
  self_approval?: { mode: 'sole_approver_only' | 'never'; actor: string; may_approve_own: boolean };
}

type Mode = 'idle' | 'approving' | 'rejecting';

/** One proposal: what changes, who asked and why, then approve (optional note) or reject (reason). */
export default function ProposalScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const L = useLabels();
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const session = useSession();
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<Mode>('idle');
  const [text, setText] = useState('');

  const proposal = useQuery({
    queryKey: ['proposals', 'one', id],
    queryFn: ({ signal }) => api<Record<string, unknown>>(`/api/proposals/${encodeURIComponent(id)}`, { signal }).then(asProposalRow),
  });
  const who = useQuery({ queryKey: ['whoami'], queryFn: ({ signal }) => api<WhoAmI>('/api/whoami', { signal }), staleTime: 300_000 });

  const decide = useMutation({
    mutationFn: async (kind: 'approve' | 'reject') =>
      api<Record<string, unknown>>(`/api/proposals/${encodeURIComponent(id)}/${kind}`, {
        method: 'POST',
        body: kind === 'reject' ? { reason: text.trim() } : text.trim() ? { note: text.trim() } : {},
      }).then(asProposalRow),
    onSuccess: (row) => {
      queryClient.setQueryData(['proposals', 'one', id], row);
      void queryClient.invalidateQueries({ queryKey: ['proposals'] });
      setMode('idle');
      setText('');
    },
  });

  const row = proposal.data;
  const canDecide = session?.user.role === 'OPS' && who.data?.read_only !== true;
  const ownBlocked = row ? ownBlockReason(row, who.data, L.t) : null;

  return (
    <>
      <Stack.Screen options={{ title: row ? L.op(row.op) : '' }} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}>
        <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.lg, paddingBottom: insets.bottom + space.xl }} keyboardShouldPersistTaps="handled">
          {proposal.isPending ? (
            <Loading />
          ) : proposal.isError ? (
            <ErrorState error={proposal.error} onRetry={() => void proposal.refetch()} />
          ) : row ? (
            <>
              <Header row={row} />

              <Card style={{ gap: space.md }}>
                <Proposer row={row} />
                <View style={{ borderLeftWidth: 2, borderLeftColor: p.accent, paddingLeft: space.md, gap: 2 }}>
                  <Eyebrow>{L.t('appr.rationale')}</Eyebrow>
                  <Text selectable>{row.rationale}</Text>
                </View>
              </Card>

              <View style={{ gap: space.sm }}>
                <Eyebrow>{L.t('appr.diff')}</Eyebrow>
                <ProposalChange proposal={row} />
              </View>

              {row.status !== 'pending' ? (
                <Decided row={row} />
              ) : !canDecide ? (
                <Card style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
                  <Ionicons name="lock-closed-outline" size={16} color={p.muted} />
                  <Text size="sm" tone="muted" style={{ flex: 1 }}>
                    {who.data?.read_only ? L.t('appr.readOnly', { reason: who.data.read_only_reason ?? '' }) : L.t('appr.needsOps')}
                  </Text>
                </Card>
              ) : (
                <View style={{ gap: space.md }}>
                  {decide.isError ? <Text tone="danger">{L.t('appr.failed', { message: errorMessage(decide.error, L.t) })}</Text> : null}
                  {mode === 'idle' ? (
                    <>
                      {ownBlocked ? (
                        <Text size="sm" tone="muted">
                          {ownBlocked}
                        </Text>
                      ) : null}
                      <View style={{ flexDirection: 'row', gap: space.md }}>
                        <Button label={L.t('appr.reject')} variant="danger" icon="close" style={{ flex: 1 }} onPress={() => setMode('rejecting')} />
                        <Button label={L.t('appr.approve')} icon="checkmark" style={{ flex: 1 }} disabled={ownBlocked !== null} onPress={() => setMode('approving')} />
                      </View>
                    </>
                  ) : (
                    <>
                      <Input
                        value={text}
                        onChangeText={setText}
                        multiline
                        // A reason is required, so the keyboard opens for it; the approval note is optional.
                        autoFocus={mode === 'rejecting'}
                        placeholder={mode === 'rejecting' ? L.t('appr.reasonPlaceholder') : L.t('appr.notePlaceholder')}
                      />
                      <View style={{ flexDirection: 'row', gap: space.md }}>
                        <Button label={L.t('common.cancel')} variant="secondary" style={{ flex: 1 }} disabled={decide.isPending} onPress={() => { setMode('idle'); setText(''); decide.reset(); }} />
                        {mode === 'rejecting' ? (
                          <Button label={L.t('appr.confirmReject')} variant="danger" style={{ flex: 1 }} busy={decide.isPending} disabled={text.trim() === ''} onPress={() => decide.mutate('reject')} />
                        ) : (
                          <Button label={L.t('appr.confirmApprove')} style={{ flex: 1 }} busy={decide.isPending} onPress={() => decide.mutate('approve')} />
                        )}
                      </View>
                    </>
                  )}
                </View>
              )}
              {row.status !== 'pending' && router.canGoBack() ? <Button label={L.t('appr.title')} variant="secondary" icon="arrow-back" onPress={() => router.back()} /> : null}
            </>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}

/** Same rule as the console: nobody approves their own proposal while someone else can. */
function ownBlockReason(row: ProposalRow, who: WhoAmI | undefined, t: ReturnType<typeof useLabels>['t']): string | null {
  const self = who?.self_approval;
  if (!self || who?.source === 'env' || self.may_approve_own) return null;
  if (row.actor.toLowerCase() !== self.actor.toLowerCase()) return null;
  return self.mode === 'never' ? t('appr.ownNever') : t('appr.ownOther');
}

function Header({ row }: { row: ProposalRow }) {
  const L = useLabels();
  const call = apiCallOf(row);
  const ref = call ? call.operationId : row.entity_id;
  return (
    <View style={{ gap: space.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Badge tone={OP_TONE[row.op] ?? 'default'}>{L.op(row.op)}</Badge>
        <Text size="xs" tone="muted">
          {relativeAge(row.created_at, L.lang)}
        </Text>
      </View>
      <Text size="xl" weight="semibold">
        {L.title(row)}
      </Text>
      <Text size="sm" tone="muted" mono selectable>
        {ref ?? L.t('appr.newRecord')}
      </Text>
    </View>
  );
}

function Proposer({ row }: { row: ProposalRow }) {
  const L = useLabels();
  const p = usePalette();
  const agent = isAgentProposal(row);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
      <View style={{ width: 36, height: 36, borderRadius: 8, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: agent ? p.info : p.borderStrong, backgroundColor: p.surface2 }}>
        <Ionicons name={agent ? 'sparkles-outline' : 'person-outline'} size={18} color={agent ? p.info : p.muted} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Eyebrow>{L.t('appr.proposer')}</Eyebrow>
        <Text weight="medium" numberOfLines={1}>
          {row.actor}
          <Text size="sm" tone="muted">
            {' '}
            · {agent ? L.t('appr.kind.agent') : L.t('appr.kind.human')}
          </Text>
        </Text>
        {row.model ? (
          <Text size="xs" tone="muted" mono numberOfLines={1}>
            {L.t('appr.model')}: {row.model}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

function Decided({ row }: { row: ProposalRow }) {
  const L = useLabels();
  const p = usePalette();
  const good = row.status === 'approved' || row.status === 'applied';
  return (
    <Card style={{ gap: space.sm, borderColor: good ? p.success : row.status === 'failed' ? p.warn : p.danger }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Ionicons name={good ? 'checkmark-circle' : row.status === 'failed' ? 'alert-circle' : 'close-circle'} size={20} color={good ? p.success : row.status === 'failed' ? p.warn : p.danger} />
        <Text weight="semibold">{L.t('appr.decided', { status: L.status(row.status) })}</Text>
      </View>
      {row.decided_by ? (
        <Text size="sm" tone="muted">
          {L.t('appr.decidedBy', { by: row.decided_by })}
          {row.decided_at ? ` · ${relativeAge(row.decided_at, L.lang)}` : ''}
        </Text>
      ) : null}
      {row.decision_note ? <Text size="sm">{row.decision_note}</Text> : null}
      {row.apply_error ? (
        <Text size="sm" tone="warn">
          {row.apply_error}
        </Text>
      ) : null}
    </Card>
  );
}
