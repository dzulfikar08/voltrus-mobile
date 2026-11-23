/**
 * A proposal as the phone shows it, built from the stored row the same way
 * the console's decision card does (console/src/components/proposals):
 * a status change for transitions, the request for an agent's API call, a
 * spreadsheet import summary, else a field diff without bookkeeping columns.
 */
import { jsonDiff, parseProposalJson, type DiffEntry } from './diff';
import { isRecord } from './guards';

export interface ProposalRow {
  id: string;
  entity: string;
  entity_id: string | null;
  op: string;
  before_json: string | null;
  after_json: string;
  rationale: string;
  status: string;
  actor: string;
  model: string | null;
  decision_note: string | null;
  decided_by: string | null;
  decided_at: string | null;
  apply_error: string | null;
  created_at: string;
}

export function asProposalRow(row: Record<string, unknown>): ProposalRow {
  const text = (key: string) => (typeof row[key] === 'string' ? (row[key] as string) : null);
  return {
    id: String(row['id'] ?? ''),
    entity: String(row['entity'] ?? ''),
    entity_id: text('entity_id'),
    op: String(row['op'] ?? ''),
    before_json: text('before_json'),
    after_json: String(row['after_json'] ?? '{}'),
    rationale: String(row['rationale'] ?? ''),
    status: String(row['status'] ?? 'pending'),
    actor: String(row['actor'] ?? ''),
    model: text('model'),
    decision_note: text('decision_note'),
    decided_by: text('decided_by'),
    decided_at: text('decided_at'),
    apply_error: text('apply_error'),
    created_at: String(row['created_at'] ?? ''),
  };
}

const BOOKKEEPING = new Set(['id', 'tenant_id', 'created_at', 'created_by', 'updated_at', 'updated_by', 'deleted_at', 'deleted_by']);

export interface ApiCall {
  operationId: string;
  summary: string;
  method: string;
  path: string;
  query: string;
  body: unknown;
}

export type Change =
  | { kind: 'transition'; from: string | null; to: string; payload: DiffEntry[] }
  | { kind: 'call'; call: ApiCall }
  | { kind: 'import'; entity: string; sheet: string; counts: Record<'create' | 'update' | 'skip' | 'error', number> }
  | { kind: 'diff'; entries: DiffEntry[] };

export function apiCallOf(proposal: ProposalRow): ApiCall | null {
  if (proposal.op !== 'call') return null;
  const after = parseProposalJson(proposal.after_json);
  if (!isRecord(after)) return null;
  const op = isRecord(after['operation']) ? after['operation'] : {};
  return {
    operationId: String(op['id'] ?? proposal.entity_id ?? ''),
    summary: String(op['summary'] ?? proposal.entity_id ?? ''),
    method: String(after['method'] ?? op['method'] ?? ''),
    path: String(after['path'] ?? op['path'] ?? ''),
    query: typeof after['query'] === 'string' ? after['query'] : '',
    body: after['body'] ?? null,
  };
}

export function changeOf(proposal: ProposalRow): Change {
  const call = apiCallOf(proposal);
  if (call && call.operationId === 'assistant.imports.apply') {
    const body = isRecord(call.body) ? call.body : {};
    const counts = isRecord(body['counts']) ? body['counts'] : {};
    const n = (key: string) => Number(counts[key] ?? 0) || 0;
    return { kind: 'import', entity: String(body['entity'] ?? ''), sheet: String(body['sheet'] ?? ''), counts: { create: n('create'), update: n('update'), skip: n('skip'), error: n('error') } };
  }
  if (call) return { kind: 'call', call };
  const before = parseProposalJson(proposal.before_json);
  const after = parseProposalJson(proposal.after_json);
  if (proposal.op === 'transition' && isRecord(after) && typeof after['to'] === 'string') {
    const from = isRecord(before) && typeof before['status'] === 'string' ? before['status'] : null;
    const payload = isRecord(after['payload']) ? jsonDiff(null, after['payload']) : [];
    return { kind: 'transition', from, to: after['to'], payload };
  }
  return { kind: 'diff', entries: jsonDiff(before, after).filter((entry) => !BOOKKEEPING.has(entry.path)) };
}

/** An agent proposed it (a model is named, or the actor is an agent or the assistant). */
export function isAgentProposal(proposal: Pick<ProposalRow, 'actor' | 'model'>): boolean {
  return (proposal.model !== null && proposal.model.length > 0) || /agent/i.test(proposal.actor) || proposal.actor.startsWith('chat:');
}

/** Line arrays (sales or purchase lines) read as a small table. */
export function isLineArray(value: unknown): value is Record<string, unknown>[] {
  return Array.isArray(value) && value.length > 0 && value.every((entry) => isRecord(entry));
}

export function camel(path: string): string {
  return path.replace(/_([a-z])/g, (_m, c: string) => c.toUpperCase());
}

/** Fields that hold rupiah amounts (unit_cost, unit_price, amount, total, …) read as money. */
export function isMoneyField(path: string): boolean {
  const leaf = path.split('.').pop() ?? path;
  return /(^|_)(cost|price|amount|total|subtotal|value|balance|limit)$/.test(leaf) && !/(qty|percent|rate|days)/.test(leaf);
}
