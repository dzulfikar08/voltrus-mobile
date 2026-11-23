import { describe, expect, it } from 'bun:test';
import labels from './console-labels.json';
import { en, id } from './strings';

describe('strings', () => {
  it('has the same keys in both languages', () => {
    expect(Object.keys(id).sort()).toEqual(Object.keys(en).sort());
    expect(Object.keys(labels.id).sort()).toEqual(Object.keys(labels.en).sort());
  });
  it('uses the same placeholders in both languages', () => {
    const vars = (s: string) => (s.match(/\{\{\w+\}\}/g) ?? []).sort();
    for (const key of Object.keys(en) as (keyof typeof en)[]) expect([key, vars(id[key])]).toEqual([key, vars(en[key])]);
  });
  it('has no em dashes', () => {
    for (const text of [...Object.values(en), ...Object.values(id)]) expect(text.includes('—')).toBe(false);
  });
});
