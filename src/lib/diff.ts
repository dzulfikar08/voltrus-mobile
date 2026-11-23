// Copied from console/src/lib/diff.ts so a proposal diffs the same on the phone as on the web.
import { isRecord } from './guards';

/**
 * JSON diff for proposal before/after payloads (US-071). Pure module — the
 * root vitest suite imports this directly.
 *
 * Plain objects flatten to dot paths; arrays and primitives compare as whole
 * JSON values (line arrays read better as one atomic blob than index noise).
 */

export type DiffState = 'added' | 'removed' | 'changed';

export interface DiffEntry {
  path: string;
  before: unknown;
  after: unknown;
  state: DiffState;
}

function canonical(value: unknown): string {
  return JSON.stringify(value) ?? 'undefined';
}

function flatten(value: unknown, prefix: string, into: Map<string, string>): void {
  if (isRecord(value)) {
    const keys = Object.keys(value);
    if (keys.length === 0) {
      into.set(prefix, '{}');
      return;
    }
    for (const key of keys) {
      const path = prefix.length === 0 ? key : `${prefix}.${key}`;
      flatten(value[key], path, into);
    }
    return;
  }
  into.set(prefix, canonical(value));
}

function collectLeaves(value: unknown): Map<string, string> {
  const leaves = new Map<string, string>();
  flatten(value, '', leaves);
  return leaves;
}

function reviver(key: string, value: unknown): unknown {
  return key.length === 0 && value === undefined ? null : value;
}

function parseLeaf(encoded: string): unknown {
  return JSON.parse(encoded, reviver) as unknown;
}

/** Entries where before and after differ, sorted by field path. */
export function jsonDiff(before: unknown, after: unknown): DiffEntry[] {
  if (before === null || before === undefined) {
    const entries: DiffEntry[] = [];
    for (const [path, encoded] of collectLeaves(after)) {
      entries.push({ path, before: null, after: parseLeaf(encoded), state: 'added' });
    }
    return entries.sort((a, b) => a.path.localeCompare(b.path));
  }
  const beforeLeaves = collectLeaves(before);
  const afterLeaves = collectLeaves(after);
  const entries: DiffEntry[] = [];
  for (const [path, encodedBefore] of beforeLeaves) {
    const encodedAfter = afterLeaves.get(path);
    if (encodedAfter === undefined) {
      entries.push({ path, before: parseLeaf(encodedBefore), after: null, state: 'removed' });
      continue;
    }
    if (encodedBefore !== encodedAfter) {
      entries.push({
        path,
        before: parseLeaf(encodedBefore),
        after: parseLeaf(encodedAfter),
        state: 'changed',
      });
    }
  }
  for (const [path, encodedAfter] of afterLeaves) {
    if (!beforeLeaves.has(path)) {
      entries.push({ path, before: null, after: parseLeaf(encodedAfter), state: 'added' });
    }
  }
  return entries.sort((a, b) => a.path.localeCompare(b.path));
}

/** Parses a proposal JSON column; invalid or empty JSON yields undefined. */
export function parseProposalJson(value: string | null | undefined): unknown {
  if (value === null || value === undefined || value.length === 0) return undefined;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return undefined;
  }
}
