import { describe, expect, it } from 'bun:test';
import { applyChunk, proposalIds, segmentsOf, type ChatMessage, type Chunk } from './chat-stream';

const run = (chunks: Chunk[]): ChatMessage => chunks.reduce(applyChunk, { id: 'tmp', role: 'assistant', parts: [] } as ChatMessage);

describe('applyChunk', () => {
  it('assembles streamed text into one part per text block', () => {
    const message = run([
      { type: 'start', messageId: 'm1' },
      { type: 'text-start', id: 't1' },
      { type: 'text-delta', id: 't1', delta: 'Stok ' },
      { type: 'text-delta', id: 't1', delta: 'aman.' },
      { type: 'text-end', id: 't1' },
      { type: 'finish' },
    ]);
    expect(message.id).toBe('m1');
    expect(message.parts).toEqual([{ type: 'text', text: 'Stok aman.', streamId: 't1' }]);
  });

  it('tracks a tool call from input to output and keeps data parts', () => {
    const message = run([
      { type: 'tool-input-start', toolCallId: 'c1', toolName: 'search' },
      { type: 'tool-input-available', toolCallId: 'c1', toolName: 'search', input: { q: 'bearing' } },
      { type: 'tool-output-available', toolCallId: 'c1', output: { count: 2 } },
      { type: 'data-proposal', data: { proposalId: 'p9' } },
    ]);
    expect(message.parts[0]).toEqual({ type: 'tool-search', toolCallId: 'c1', toolName: 'search', state: 'output-available', input: { q: 'bearing' }, output: { count: 2 } });
    expect(proposalIds(message)).toEqual(['p9']);
  });

  it('keeps an error the server streamed', () => {
    expect(run([{ type: 'error', errorText: 'quota' }]).parts).toEqual([{ type: 'error', errorText: 'quota' }]);
  });
});

describe('segmentsOf', () => {
  it('keeps the order, merges neighbouring tools and draws show_table', () => {
    const message: ChatMessage = {
      id: 'm',
      role: 'assistant',
      parts: [
        { type: 'step-start' },
        { type: 'reasoning', text: 'thinking' },
        { type: 'tool-voltruserp_search', toolCallId: 'a' },
        { type: 'tool-voltruserp_find_operations', toolCallId: 'b' },
        { type: 'text', text: 'Ada 2 barang:' },
        { type: 'tool-show_table', toolCallId: 'c', input: { columns: ['SKU', 'Stok'], rows: [['BRG-6205', 18], ['OIL', null]] } },
        { type: 'data-proposal', data: { proposalId: 'p1' } },
      ],
    };
    expect(segmentsOf(message)).toEqual([
      { kind: 'tools', names: ['search', 'find operations'] },
      { kind: 'text', text: 'Ada 2 barang:' },
      { kind: 'table', rows: [['SKU', 'Stok'], ['BRG-6205', '18'], ['OIL', '-']] },
      { kind: 'proposal', id: 'p1' },
    ]);
  });
});
