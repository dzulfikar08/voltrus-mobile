import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';
import { Badge, Card, Text } from '@/components/ui';
import { relativeAge } from '@/lib/format';
import { apiCallOf, changeOf, isAgentProposal, type ProposalRow } from '@/lib/proposal';
import { space, usePalette } from '@/theme';
import { OP_TONE, useLabels } from './labels';

/** One pending proposal in the list: what, who, why, how old. */
export function ProposalSummary({ proposal, onPress }: { proposal: ProposalRow; onPress: () => void }) {
  const L = useLabels();
  const p = usePalette();
  const agent = isAgentProposal(proposal);
  const change = changeOf(proposal);
  const call = apiCallOf(proposal);
  const ref = call ? call.operationId : proposal.entity_id;
  const detail =
    change.kind === 'transition'
      ? `${change.from ? L.status(change.from) : '?'} → ${L.status(change.to)}`
      : change.kind === 'diff'
        ? change.entries
            .slice(0, 3)
            .map((entry) => L.field(entry.path) ?? entry.path)
            .join(', ') + (change.entries.length > 3 ? ` +${change.entries.length - 3}` : '')
        : change.kind === 'call'
          ? `${change.call.method} ${change.call.path}`
          : L.t('appr.import.summary', change.counts);
  return (
    <Card onPress={onPress} style={{ gap: space.sm }} accessibilityLabel={`${L.op(proposal.op)} ${L.title(proposal)}`}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Badge tone={OP_TONE[proposal.op] ?? 'default'}>{L.op(proposal.op)}</Badge>
        <Text size="xs" tone="muted" style={{ marginLeft: 'auto' }}>
          {relativeAge(proposal.created_at, L.lang)}
        </Text>
      </View>
      <View style={{ gap: 2 }}>
        <Text weight="semibold" numberOfLines={2}>
          {L.title(proposal)}
        </Text>
        <Text size="xs" tone="muted" mono numberOfLines={1}>
          {ref ?? L.t('appr.newRecord')}
        </Text>
      </View>
      {detail ? (
        <Text size="sm" numberOfLines={1}>
          {detail}
        </Text>
      ) : null}
      <Text size="sm" tone="muted" numberOfLines={2}>
        {proposal.rationale}
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Ionicons name={agent ? 'sparkles-outline' : 'person-outline'} size={14} color={agent ? p.info : p.muted} />
        <Text size="xs" tone="muted" numberOfLines={1} style={{ flex: 1 }}>
          {proposal.actor} · {agent ? L.t('appr.kind.agent') : L.t('appr.kind.human')}
        </Text>
        <Ionicons name="chevron-forward" size={16} color={p.muted} />
      </View>
    </Card>
  );
}
