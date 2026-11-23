import { describe, expect, it } from 'bun:test';
import { asProposalRow, changeOf, isAgentProposal } from './proposal';

const base = { id: 'p1', entity: 'sales_order', op: 'update', rationale: 'why', actor: 'agent-token', created_at: '2026-11-21T00:00:00Z' };

describe('changeOf', () => {
  it('diffs fields and hides bookkeeping columns', () => {
    const row = asProposalRow({ ...base, before_json: JSON.stringify({ id: 'SO-1', qty: 1, updated_at: 'a' }), after_json: JSON.stringify({ id: 'SO-1', qty: 2, updated_at: 'b' }) });
    expect(changeOf(row)).toEqual({ kind: 'diff', entries: [{ path: 'qty', before: 1, after: 2, state: 'changed' }] });
  });
  it('reads a transition as a status change with its payload', () => {
    const row = asProposalRow({ ...base, op: 'transition', before_json: JSON.stringify({ status: 'draft' }), after_json: JSON.stringify({ to: 'confirmed', payload: { note: 'ok' } }) });
    expect(changeOf(row)).toEqual({ kind: 'transition', from: 'draft', to: 'confirmed', payload: [{ path: 'note', before: null, after: 'ok', state: 'added' }] });
  });
  it('reads an agent API call and an import batch', () => {
    const call = asProposalRow({ ...base, op: 'call', entity: 'api_call', entity_id: 'payments.refund', after_json: JSON.stringify({ method: 'POST', path: '/api/payments/x/refund', body: { amount: 5 }, operation: { id: 'payments.refund', summary: 'Refund' } }) });
    expect(changeOf(call)).toMatchObject({ kind: 'call', call: { operationId: 'payments.refund', summary: 'Refund', method: 'POST', path: '/api/payments/x/refund', body: { amount: 5 } } });
    const batch = asProposalRow({ ...base, op: 'call', after_json: JSON.stringify({ method: 'POST', path: '/api/assistant/imports/b1/apply', body: { entity: 'item', sheet: 'S1', counts: { create: 3, update: 1 } }, operation: { id: 'assistant.imports.apply', summary: 'Import' } }) });
    expect(changeOf(batch)).toEqual({ kind: 'import', entity: 'item', sheet: 'S1', counts: { create: 3, update: 1, skip: 0, error: 0 } });
  });
});

describe('isAgentProposal', () => {
  it('tells agents and the assistant from people', () => {
    expect(isAgentProposal({ actor: 'agent-token', model: null })).toBe(true);
    expect(isAgentProposal({ actor: 'chat:budi', model: null })).toBe(true);
    expect(isAgentProposal({ actor: 'sari', model: 'gpt' })).toBe(true);
    expect(isAgentProposal({ actor: 'sari', model: null })).toBe(false);
  });
});

describe('isMoneyField', () => {
  it('formats rupiah fields as money and leaves quantities alone', async () => {
    const { isMoneyField } = await import('./proposal');
    expect(['unit_cost', 'unit_price', 'amount', 'lines.total', 'credit_limit'].every(isMoneyField)).toBe(true);
    expect(['qty', 'reorder_point', 'tax_rate', 'payment_terms_days'].some(isMoneyField)).toBe(false);
  });
});
