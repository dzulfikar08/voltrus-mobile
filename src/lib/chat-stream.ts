/**
 * The assistant's UI messages (AI SDK UIMessage shape) and the reducer that
 * folds streamed chunks into the assistant message being written. Pure, so
 * it is tested without a socket (chat-stream.test.ts).
 */
export interface ChatPart {
  type: string;
  text?: string;
  /** text parts: the stream id of the text block being appended to. */
  streamId?: string;
  toolCallId?: string;
  toolName?: string;
  state?: 'input-streaming' | 'input-available' | 'output-available' | 'output-error';
  input?: unknown;
  output?: unknown;
  errorText?: string;
  data?: unknown;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  parts: ChatPart[];
}

export type Chunk = Record<string, unknown> & { type: string };

function str(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

function upsertTool(parts: ChatPart[], toolCallId: string, patch: Partial<ChatPart>): ChatPart[] {
  const index = parts.findIndex((part) => part.toolCallId === toolCallId);
  if (index === -1) return [...parts, { type: `tool-${patch.toolName ?? 'call'}`, toolCallId, ...patch }];
  const next = parts.slice();
  next[index] = { ...next[index], ...patch, type: next[index]!.type };
  return next;
}

/** Folds one chunk into the assistant message; returns the same object when nothing changed. */
export function applyChunk(message: ChatMessage, chunk: Chunk): ChatMessage {
  const { type } = chunk;
  if (type === 'start') {
    const id = str(chunk['messageId']);
    return id && id !== message.id ? { ...message, id } : message;
  }
  if (type === 'text-start') {
    return { ...message, parts: [...message.parts, { type: 'text', text: '', streamId: str(chunk['id']) }] };
  }
  if (type === 'text-delta') {
    const streamId = str(chunk['id']);
    const delta = str(chunk['delta']) ?? '';
    const parts = message.parts.slice();
    let index = -1;
    for (let i = parts.length - 1; i >= 0; i--) {
      if (parts[i]!.type === 'text' && (streamId === undefined || parts[i]!.streamId === streamId)) {
        index = i;
        break;
      }
    }
    if (index === -1) parts.push({ type: 'text', text: delta, streamId });
    else parts[index] = { ...parts[index]!, text: (parts[index]!.text ?? '') + delta };
    return { ...message, parts };
  }
  if (type === 'tool-input-start' || type === 'tool-input-available') {
    const toolCallId = str(chunk['toolCallId']);
    if (!toolCallId) return message;
    return {
      ...message,
      parts: upsertTool(message.parts, toolCallId, {
        toolName: str(chunk['toolName']),
        state: type === 'tool-input-start' ? 'input-streaming' : 'input-available',
        ...(type === 'tool-input-available' ? { input: chunk['input'] } : {}),
      }),
    };
  }
  if (type === 'tool-output-available' || type === 'tool-output-error') {
    const toolCallId = str(chunk['toolCallId']);
    if (!toolCallId) return message;
    return {
      ...message,
      parts: upsertTool(message.parts, toolCallId, type === 'tool-output-available' ? { state: 'output-available', output: chunk['output'] } : { state: 'output-error', errorText: str(chunk['errorText']) }),
    };
  }
  if (type.startsWith('data-')) {
    return { ...message, parts: [...message.parts, { type, data: chunk['data'] }] };
  }
  if (type === 'error') {
    return { ...message, parts: [...message.parts, { type: 'error', errorText: str(chunk['errorText']) ?? 'Error' }] };
  }
  return message;
}

/** Messages as the server stores them (get-messages, cf_agent_chat_messages): only the shapes this app draws. */
export function normalizeMessages(raw: unknown): ChatMessage[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((m): m is Record<string, unknown> => typeof m === 'object' && m !== null)
    .map((m) => ({
      id: String(m['id'] ?? ''),
      role: m['role'] === 'user' || m['role'] === 'system' ? m['role'] : 'assistant',
      parts: Array.isArray(m['parts']) ? (m['parts'] as ChatPart[]) : [],
    }));
}

/** Proposal ids the assistant created in a message (data-proposal parts). */
export function proposalIds(message: ChatMessage): string[] {
  return message.parts
    .filter((part) => part.type === 'data-proposal' && typeof part.data === 'object' && part.data !== null)
    .map((part) => (part.data as Record<string, unknown>)['proposalId'])
    .filter((id): id is string => typeof id === 'string');
}

/** The tool a part used, from its type (tool-<name>) or toolName. */
export function toolNameOf(part: ChatPart): string | null {
  if (part.toolName) return part.toolName;
  if (part.type.startsWith('tool-')) return part.type.slice(5);
  return null;
}

/** A tool name for people: voltruserp_find_operations reads as "find operations". */
export function toolLabel(name: string): string {
  return name.replace(/^voltruserp_/, '').replace(/_/g, ' ');
}

/** show_table input as header plus rows of strings, or null when it is not one. */
export function tableOf(part: ChatPart): string[][] | null {
  if (part.type !== 'tool-show_table' || typeof part.input !== 'object' || part.input === null) return null;
  const input = part.input as Record<string, unknown>;
  if (!Array.isArray(input['columns']) || !Array.isArray(input['rows'])) return null;
  const columns = input['columns'].map(String);
  const cell = (value: unknown) => (value === null || value === undefined ? '-' : String(value));
  const rows = (input['rows'] as unknown[]).filter(Array.isArray).slice(0, 200) as unknown[][];
  return [columns, ...rows.map((row) => columns.map((_c, i) => cell(row[i])))];
}

export type Segment =
  | { kind: 'text'; text: string }
  | { kind: 'tools'; names: string[] }
  | { kind: 'table'; rows: string[][] }
  | { kind: 'proposal'; id: string }
  | { kind: 'error'; text: string };

/** An assistant message as the screen draws it, in order; neighbouring tool calls share one line. */
export function segmentsOf(message: ChatMessage): Segment[] {
  const out: Segment[] = [];
  for (const part of message.parts) {
    const table = tableOf(part);
    if (table) {
      out.push({ kind: 'table', rows: table });
      continue;
    }
    if (part.type === 'text' && (part.text ?? '').trim() !== '') {
      out.push({ kind: 'text', text: part.text ?? '' });
      continue;
    }
    if (part.type === 'error') {
      out.push({ kind: 'error', text: part.errorText ?? 'Error' });
      continue;
    }
    if (part.type === 'data-proposal') {
      const id = (part.data as Record<string, unknown> | undefined)?.['proposalId'];
      if (typeof id === 'string') out.push({ kind: 'proposal', id });
      continue;
    }
    const tool = toolNameOf(part);
    if (tool) {
      const last = out[out.length - 1];
      const label = toolLabel(tool);
      if (last?.kind === 'tools') {
        if (!last.names.includes(label)) last.names.push(label);
      } else out.push({ kind: 'tools', names: [label] });
    }
  }
  return out;
}
