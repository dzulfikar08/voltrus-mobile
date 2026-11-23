import { describe, expect, it } from 'bun:test';
import { inlineRuns, parseMarkdown } from './markdown';

const reply = 'Usulan sudah dibuat:\n\n| Field | Sebelum | Sesudah |\n|---|---|---|\n| reorder_point | 10 | 14 |\n\n- **Barang**: OIL-ISO68\n1. Buka `Persetujuan`\n\n```\nGET /api/x\n```\n## Catatan\nSelesai.';

describe('parseMarkdown', () => {
  it('reads paragraphs, tables, lists, code and headings', () => {
    expect(parseMarkdown(reply)).toEqual([
      { kind: 'paragraph', text: 'Usulan sudah dibuat:' },
      { kind: 'table', rows: [['Field', 'Sebelum', 'Sesudah'], ['reorder_point', '10', '14']] },
      { kind: 'list', items: [{ marker: '•', text: '**Barang**: OIL-ISO68' }, { marker: '1.', text: 'Buka `Persetujuan`' }] },
      { kind: 'code', text: 'GET /api/x' },
      { kind: 'heading', level: 2, text: 'Catatan' },
      { kind: 'paragraph', text: 'Selesai.' },
    ]);
  });

  it('finishes on every prefix of a streamed reply (half rows, open fences)', () => {
    for (let n = 0; n <= reply.length; n++) expect(Array.isArray(parseMarkdown(reply.slice(0, n)))).toBe(true);
    expect(parseMarkdown('| reorder_point')).toEqual([{ kind: 'paragraph', text: '| reorder_point' }]);
  });
});

describe('inlineRuns', () => {
  it('splits bold and code from plain text', () => {
    expect(inlineRuns('a **b** `c`')).toEqual([
      { kind: 'text', text: 'a ' },
      { kind: 'bold', text: 'b' },
      { kind: 'text', text: ' ' },
      { kind: 'code', text: 'c' },
    ]);
  });
});
