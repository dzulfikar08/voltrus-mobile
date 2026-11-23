/**
 * Copies the console's record, field and status labels (console/src/i18n.ts in
 * voltrus-erp) into the app, so a proposal reads the same on the phone as in
 * Approvals on the web. It also writes the record and status labels the server
 * words pushes with (src/push-labels.json in voltrus-erp). Run after the
 * console's labels change, with a voltrus-erp checkout next to this repo:
 *   bun run labels [path/to/voltrus-erp]
 */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const erp = resolve(process.argv[2] ?? new URL('../../voltrus-erp', import.meta.url).pathname);
const { dicts } = (await import(`${erp}/console/src/i18n`)) as { dicts: Record<'en' | 'id', Record<string, string>> };

const PREFIXES = ['entity.', 'col.', 'status.'];

const pick = (dict: Record<string, string>) =>
  Object.fromEntries(
    Object.entries(dict)
      .filter(([key]) => PREFIXES.some((prefix) => key.startsWith(prefix)))
      .sort(([a], [b]) => a.localeCompare(b)),
  );

const out = { en: pick(dicts.en), id: pick(dicts.id) };
writeFileSync(new URL('../src/i18n/console-labels.json', import.meta.url), `${JSON.stringify(out, null, 1)}\n`);
const forPush = (dict: Record<string, string>) =>
  Object.fromEntries(Object.entries(dict).filter(([key]) => key.startsWith('entity.') || key.startsWith('status.')));
const push = { en: forPush(out.en), id: forPush(out.id) };
writeFileSync(`${erp}/src/push-labels.json`, `${JSON.stringify(push, null, 1)}\n`);
console.log(`console labels: ${Object.keys(out.en).length} en, ${Object.keys(out.id).length} id`);
