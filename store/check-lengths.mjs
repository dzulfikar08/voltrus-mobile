// Checks the store text limits in listing.md: node store/check-lengths.mjs
import { readFileSync } from 'node:fs';

const text = readFileSync(new URL('./listing.md', import.meta.url), 'utf8');
let failed = false;
for (const line of text.split('\n')) {
  const cells = line.split('|').map((c) => c.trim());
  const limit = Number(cells[2]);
  if (cells.length < 6 || !Number.isFinite(limit) || limit === 0) continue;
  for (const value of cells.slice(3, 5)) {
    const ok = [...value].length <= limit;
    if (!ok) failed = true;
    console.log(`${ok ? 'ok  ' : 'LONG'} ${cells[1]} (${[...value].length}/${limit}): ${value}`);
  }
}
for (const [heading, limit] of [['## Description (4000)', 4000]]) {
  for (const lang of ['### Indonesian', '### English']) {
    const start = text.indexOf(lang, text.indexOf(heading));
    const end = text.indexOf('\n#', start + lang.length);
    const body = text.slice(start + lang.length, end).trim();
    const ok = body.length <= limit;
    if (!ok) failed = true;
    console.log(`${ok ? 'ok  ' : 'LONG'} description ${lang.slice(4)} (${body.length}/${limit})`);
  }
}
process.exit(failed ? 1 : 0);
