import { ScrollView, View } from 'react-native';
import { Text } from '@/components/ui';
import { inlineRuns, parseMarkdown } from '@/lib/markdown';
import { radius, space, usePalette } from '@/theme';

/** The assistant's Markdown (src/lib/markdown.ts), drawn with the app's text styles. */
export function Markdown({ text }: { text: string }) {
  const p = usePalette();
  return (
    <View style={{ gap: space.sm }}>
      {parseMarkdown(text).map((block, index) => {
        switch (block.kind) {
          case 'code':
            return (
              <ScrollView key={index} horizontal style={{ backgroundColor: p.surface2, borderRadius: radius.sm }} contentContainerStyle={{ padding: space.sm }}>
                <Text mono size="xs" selectable>
                  {block.text}
                </Text>
              </ScrollView>
            );
          case 'table':
            return <Table key={index} rows={block.rows} />;
          case 'heading':
            return (
              <Text key={index} weight="semibold" size={block.level <= 2 ? 'lg' : 'md'}>
                <Inline text={block.text} />
              </Text>
            );
          case 'list':
            return (
              <View key={index} style={{ gap: 4 }}>
                {block.items.map((item, i) => (
                  <View key={i} style={{ flexDirection: 'row', gap: space.sm }}>
                    <Text tone="muted" style={{ minWidth: 16 }}>
                      {item.marker}
                    </Text>
                    <Text style={{ flex: 1 }} selectable>
                      <Inline text={item.text} />
                    </Text>
                  </View>
                ))}
              </View>
            );
          default:
            return (
              <Text key={index} selectable>
                <Inline text={block.text} />
              </Text>
            );
        }
      })}
    </View>
  );
}

function Inline({ text }: { text: string }) {
  return (
    <>
      {inlineRuns(text).map((run, index) =>
        run.kind === 'bold' ? (
          <Text key={index} weight="semibold">
            {run.text}
          </Text>
        ) : run.kind === 'code' ? (
          <Text key={index} mono size="sm">
            {run.text}
          </Text>
        ) : (
          run.text
        ),
      )}
    </>
  );
}

export function Table({ rows }: { rows: string[][] }) {
  const p = usePalette();
  const width = Math.max(...rows.map((row) => row.length));
  return (
    <ScrollView horizontal style={{ borderWidth: 1, borderColor: p.border, borderRadius: radius.sm }}>
      <View>
        {rows.map((row, r) => (
          <View key={r} style={{ flexDirection: 'row', backgroundColor: r === 0 ? p.surface2 : 'transparent', borderTopWidth: r === 0 ? 0 : 1, borderTopColor: p.border }}>
            {Array.from({ length: width }, (_, c) => (
              <View key={c} style={{ width: 130, padding: 6 }}>
                <Text size="sm" weight={r === 0 ? 'semibold' : 'regular'}>
                  <Inline text={row[c] ?? ''} />
                </Text>
              </View>
            ))}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
