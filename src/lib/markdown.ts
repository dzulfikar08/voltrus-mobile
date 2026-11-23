/**
 * Block parser for the little Markdown the assistant writes. Pure and
 * total: every input, including half-streamed lines, ends in a finite list
 * of blocks (markdown.test.ts feeds it text cut at every length).
 */
export type Block =
  | { kind: 'code'; text: string }
  | { kind: 'table'; rows: string[][] }
  | { kind: 'heading'; level: number; text: string }
  | { kind: 'list'; items: { marker: string; text: string }[] }
  | { kind: 'paragraph'; text: string };

const TABLE_ROW = /^\s*\|.*\|\s*$/;
const LIST_ITEM = /^\s*([-*•]|\d+[.)])\s+(.*)$/;
const HEADING = /^(#{1,4})\s+(.*)$/;
const STARTS_BLOCK = /^(#{1,4}\s|\s*([-*•]|\d+[.)])\s|\s*\||\s*```)/;

export function parseMarkdown(text: string): Block[] {
  const blocks: Block[] = [];
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  let i = 0;
  while (i < lines.length) {
    const line = lines[i]!;
    if (line.trim() === '') {
      i++;
      continue;
    }
    if (line.trim().startsWith('```')) {
      const body: string[] = [];
      i++;
      while (i < lines.length && !lines[i]!.trim().startsWith('```')) body.push(lines[i++]!);
      i++;
      blocks.push({ kind: 'code', text: body.join('\n') });
      continue;
    }
    if (TABLE_ROW.test(line)) {
      const rows: string[][] = [];
      while (i < lines.length && TABLE_ROW.test(lines[i]!)) {
        const cells = lines[i]!.trim().slice(1, -1).split('|').map((cell) => cell.trim());
        if (!cells.every((cell) => /^:?-{2,}:?$/.test(cell))) rows.push(cells);
        i++;
      }
      if (rows.length > 0) blocks.push({ kind: 'table', rows });
      continue;
    }
    const heading = HEADING.exec(line);
    if (heading) {
      blocks.push({ kind: 'heading', level: heading[1]!.length, text: heading[2]! });
      i++;
      continue;
    }
    if (LIST_ITEM.test(line)) {
      const items: { marker: string; text: string }[] = [];
      let match: RegExpExecArray | null;
      while (i < lines.length && (match = LIST_ITEM.exec(lines[i]!))) {
        items.push({ marker: /\d/.test(match[1]!) ? match[1]! : '•', text: match[2]! });
        i++;
      }
      blocks.push({ kind: 'list', items });
      continue;
    }
    // The first line is always taken, so a line no block claims (a table row still streaming in) cannot stall the loop.
    const paragraph: string[] = [lines[i++]!];
    while (i < lines.length && lines[i]!.trim() !== '' && !STARTS_BLOCK.test(lines[i]!)) paragraph.push(lines[i++]!);
    blocks.push({ kind: 'paragraph', text: paragraph.join(' ') });
  }
  return blocks;
}

/** Inline runs: **bold**, `code`, plain text. */
export function inlineRuns(text: string): { kind: 'bold' | 'code' | 'text'; text: string }[] {
  return text
    .split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
    .filter((part) => part !== '')
    .map((part) =>
      part.startsWith('**') && part.endsWith('**') && part.length > 4
        ? { kind: 'bold' as const, text: part.slice(2, -2) }
        : part.startsWith('`') && part.endsWith('`') && part.length > 2
          ? { kind: 'code' as const, text: part.slice(1, -1) }
          : { kind: 'text' as const, text: part },
    );
}
