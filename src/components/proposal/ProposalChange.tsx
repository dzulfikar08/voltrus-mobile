import { Ionicons } from '@expo/vector-icons';
import { ScrollView, View } from 'react-native';
import { Badge, Eyebrow, Text } from '@/components/ui';
import type { DiffEntry } from '@/lib/diff';
import { fmtNumber, fmtRp } from '@/lib/format';
import { isRecord } from '@/lib/guards';
import { changeOf, isLineArray, isMoneyField, type ProposalRow } from '@/lib/proposal';
import { radius, space, usePalette } from '@/theme';
import { useLabels } from './labels';

/** What the decision is about, phone-sized: one block per changed field, before above after. */
export function ProposalChange({ proposal }: { proposal: ProposalRow }) {
  const L = useLabels();
  const p = usePalette();
  const change = changeOf(proposal);

  if (change.kind === 'transition') {
    return (
      <View style={{ gap: space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap', backgroundColor: p.surface2, borderRadius: radius.md, padding: space.md }}>
          <Eyebrow>{L.t('appr.statusChange')}</Eyebrow>
          {change.from ? <Badge>{L.status(change.from)}</Badge> : null}
          <Ionicons name="arrow-forward" size={16} color={p.muted} />
          <Badge tone="warn">{L.status(change.to)}</Badge>
        </View>
        {change.payload.length > 0 ? <DiffList entries={change.payload} /> : null}
      </View>
    );
  }

  if (change.kind === 'call') {
    const body = change.call.body;
    const hasBody = body !== null && body !== undefined && !(isRecord(body) && Object.keys(body).length === 0);
    return (
      <View style={{ gap: space.md }}>
        <View style={{ backgroundColor: p.surface2, borderRadius: radius.md, padding: space.md, gap: 4 }}>
          <Eyebrow>{L.t('appr.call.request')}</Eyebrow>
          <Text mono size="sm" selectable>
            {change.call.method} {change.call.path}
            {change.call.query}
          </Text>
        </View>
        {hasBody ? (
          <ScrollView horizontal style={{ backgroundColor: p.surface2, borderRadius: radius.md }} contentContainerStyle={{ padding: space.md }}>
            <Text mono size="xs" selectable>
              {JSON.stringify(body, null, 2)}
            </Text>
          </ScrollView>
        ) : (
          <Text size="sm" tone="muted">
            {L.t('appr.call.noBody')}
          </Text>
        )}
        <Text size="sm" tone="muted">
          {L.t('appr.call.hint')}
        </Text>
      </View>
    );
  }

  if (change.kind === 'import') {
    return (
      <View style={{ gap: space.sm }}>
        <Text weight="medium">
          {L.entity(change.entity)}
          {change.sheet ? ` · ${change.sheet}` : ''}
        </Text>
        <Text size="sm">{L.t('appr.import.summary', change.counts)}</Text>
      </View>
    );
  }

  if (change.entries.length === 0) {
    return (
      <Text size="sm" tone="muted">
        {L.t('appr.noChanges')}
      </Text>
    );
  }
  return <DiffList entries={change.entries} />;
}

function DiffList({ entries }: { entries: DiffEntry[] }) {
  const L = useLabels();
  const p = usePalette();
  return (
    <View style={{ borderWidth: 1, borderColor: p.border, borderRadius: radius.md, overflow: 'hidden' }}>
      {entries.map((entry, index) => {
        const label = L.field(entry.path);
        return (
          <View key={entry.path} style={{ padding: space.md, gap: 6, borderTopWidth: index === 0 ? 0 : 1, borderTopColor: p.border }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm, flexWrap: 'wrap' }}>
              <Text size="sm" weight="semibold">
                {label ?? entry.path}
              </Text>
              {label ? (
                <Text size="xs" tone="muted" mono>
                  {entry.path}
                </Text>
              ) : null}
            </View>
            {entry.state !== 'added' ? <Value path={entry.path} value={entry.before} tone="old" /> : null}
            {entry.state !== 'removed' ? <Value path={entry.path} value={entry.after} tone="new" /> : null}
          </View>
        );
      })}
    </View>
  );
}

function Value({ path, value, tone }: { path: string; value: unknown; tone: 'old' | 'new' }) {
  const L = useLabels();
  const p = usePalette();
  const color = tone === 'old' ? p.danger : p.success;
  const box = {
    borderLeftWidth: 3,
    borderLeftColor: color,
    backgroundColor: p.surface2,
    borderRadius: radius.sm,
    paddingHorizontal: space.sm,
    paddingVertical: 6,
  } as const;
  const strike = tone === 'old' ? ({ textDecorationLine: 'line-through', color: p.muted } as const) : undefined;

  if (isLineArray(value)) {
    return (
      <View style={[box, { gap: 4 }]}>
        <View style={{ flexDirection: 'row' }}>
          <Eyebrow style={{ flex: 1 }}>{L.t('appr.lineItem')}</Eyebrow>
          <Eyebrow style={{ width: 56, textAlign: 'right' }}>{L.t('appr.lineQty')}</Eyebrow>
          <Eyebrow style={{ width: 110, textAlign: 'right' }}>{L.t('appr.linePrice')}</Eyebrow>
        </View>
        {value.map((line, index) => {
          const qty = Number(line['qty']);
          const priceRaw = line['unit_price'] ?? line['unit_cost'];
          const price = priceRaw === undefined || priceRaw === null ? null : Number(priceRaw);
          return (
            <View key={index} style={{ flexDirection: 'row' }}>
              <Text size="sm" mono style={[{ flex: 1 }, strike]} numberOfLines={2}>
                {String(line['item_sku'] ?? line['description'] ?? '-')}
              </Text>
              <Text size="sm" style={[{ width: 56, textAlign: 'right' }, strike]}>
                {Number.isFinite(qty) ? fmtNumber(qty, L.lang) : '-'}
              </Text>
              <Text size="sm" style={[{ width: 110, textAlign: 'right' }, strike]}>
                {price !== null && Number.isFinite(price) ? fmtRp(price) : '-'}
              </Text>
            </View>
          );
        })}
      </View>
    );
  }

  let text: string;
  if (value === null || value === undefined || value === '') text = '-';
  else if (path === 'status' && typeof value === 'string') text = L.status(value);
  else if (typeof value === 'boolean') text = value ? '✓' : '✗';
  else if (typeof value === 'number') text = isMoneyField(path) ? fmtRp(value) : fmtNumber(value, L.lang);
  else if (typeof value === 'string') text = value;
  else text = JSON.stringify(value);
  return (
    <View style={box}>
      <Text size="sm" style={strike} selectable>
        {text}
      </Text>
    </View>
  );
}
