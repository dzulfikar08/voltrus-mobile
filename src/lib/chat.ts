/**
 * Voltrus Assistant over the VoltrusChat Durable Object, the same conversation
 * store the console uses (src/chat/agent.ts on the server). History comes from
 * GET /agents/voltrus-chat/<name>/get-messages; a turn is a
 * cf_agent_use_chat_request frame on the WebSocket, answered by
 * cf_agent_use_chat_response frames carrying UI message stream chunks.
 * The socket authenticates with the app's bearer token in its headers.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { applyChunk, normalizeMessages, type ChatMessage, type Chunk } from './chat-stream';
import { getSession } from './session';

export interface Conversation {
  id: string;
  title: string;
  last_message_at: string | null;
  created_at: string;
  agent_name: string;
}

export type ChatStatus = 'connecting' | 'ready' | 'streaming' | 'offline';

function randomId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

function socketUrl(origin: string, agentName: string): string {
  return `${origin.replace(/^http/, 'ws')}/agents/voltrus-chat/${encodeURIComponent(agentName)}`;
}

/** RN's WebSocket takes headers as a third argument; the DOM typings do not know it. */
type HeaderedWebSocket = new (url: string, protocols: string[] | undefined, options: { headers: Record<string, string> }) => WebSocket;

/** The client-side stream bookkeeping (streamId) stays on the phone. */
function forServer(message: ChatMessage): ChatMessage {
  return { ...message, parts: message.parts.map(({ streamId: _streamId, ...part }) => part) };
}

const RECONNECT_MS = [1000, 2000, 5000, 10000];

export function useVoltrusChat(conversation: Conversation, lang: 'en' | 'id') {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [status, setStatus] = useState<ChatStatus>('connecting');
  const [error, setError] = useState<string | null>(null);
  const socket = useRef<WebSocket | null>(null);
  const messagesRef = useRef<ChatMessage[]>([]);
  const active = useRef<{ requestId: string; messageId: string } | null>(null);

  const commit = useCallback((next: ChatMessage[]) => {
    messagesRef.current = next;
    setMessages(next);
  }, []);

  // History first, over HTTP.
  useEffect(() => {
    const session = getSession();
    if (!session) return;
    const controller = new AbortController();
    fetch(`${session.origin}/agents/voltrus-chat/${encodeURIComponent(conversation.agent_name)}/get-messages`, {
      headers: { Authorization: `Bearer ${session.token}`, Accept: 'application/json', Origin: session.origin },
      signal: controller.signal,
      credentials: 'omit',
    })
      .then((response) => (response.ok ? response.json() : []))
      .then((raw) => {
        if (messagesRef.current.length === 0) commit(normalizeMessages(raw));
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [conversation.agent_name, commit]);

  // The socket, reconnecting with backoff while the screen is open.
  useEffect(() => {
    const session = getSession();
    if (!session) return;
    let closed = false;
    let attempt = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const connect = () => {
      setStatus('connecting');
      const Ws = WebSocket as unknown as HeaderedWebSocket;
      const ws = new Ws(socketUrl(session.origin, conversation.agent_name), undefined, {
        headers: { Authorization: `Bearer ${session.token}`, Origin: session.origin },
      });
      socket.current = ws;
      ws.onopen = () => {
        attempt = 0;
        setStatus(active.current ? 'streaming' : 'ready');
      };
      ws.onmessage = (event) => {
        let frame: Record<string, unknown>;
        try {
          frame = JSON.parse(String(event.data)) as Record<string, unknown>;
        } catch {
          return;
        }
        if (frame['type'] === 'cf_agent_chat_messages' && !active.current) {
          commit(normalizeMessages(frame['messages']));
          return;
        }
        if (frame['type'] !== 'cf_agent_use_chat_response' || !active.current || frame['id'] !== active.current.requestId) return;
        if (frame['error']) {
          setError(typeof frame['body'] === 'string' && frame['body'] ? frame['body'] : 'Stream error');
          active.current = null;
          setStatus('ready');
          return;
        }
        const body = typeof frame['body'] === 'string' ? frame['body'].trim() : '';
        if (body) {
          try {
            const chunk = JSON.parse(body) as Chunk;
            const current = active.current;
            const list = messagesRef.current;
            const index = list.findIndex((m) => m.id === current.messageId);
            if (index !== -1) {
              const updated = applyChunk(list[index]!, chunk);
              if (updated !== list[index]) {
                if (updated.id !== current.messageId) current.messageId = updated.id;
                const next = list.slice();
                next[index] = updated;
                commit(next);
              }
            }
          } catch {
            // a malformed chunk is skipped
          }
        }
        if (frame['done']) {
          active.current = null;
          setStatus('ready');
        }
      };
      ws.onclose = () => {
        if (socket.current === ws) socket.current = null;
        if (closed) return;
        active.current = null;
        setStatus('offline');
        timer = setTimeout(connect, RECONNECT_MS[Math.min(attempt++, RECONNECT_MS.length - 1)]);
      };
      ws.onerror = () => undefined;
    };
    connect();
    return () => {
      closed = true;
      if (timer) clearTimeout(timer);
      socket.current?.close();
      socket.current = null;
    };
  }, [conversation.agent_name, commit]);

  const send = useCallback(
    (text: string) => {
      const ws = socket.current;
      const trimmed = text.trim();
      if (!ws || ws.readyState !== WebSocket.OPEN || !trimmed || active.current) return false;
      setError(null);
      const user: ChatMessage = { id: randomId(), role: 'user', parts: [{ type: 'text', text: trimmed }] };
      const assistant: ChatMessage = { id: randomId(), role: 'assistant', parts: [] };
      const history = [...messagesRef.current, user];
      const requestId = randomId();
      active.current = { requestId, messageId: assistant.id };
      commit([...history, assistant]);
      setStatus('streaming');
      ws.send(
        JSON.stringify({
          type: 'cf_agent_use_chat_request',
          id: requestId,
          init: { method: 'POST', body: JSON.stringify({ messages: history.map(forServer), trigger: 'submit-message', lang, page: '/mobile/assistant' }) },
        }),
      );
      return true;
    },
    [commit, lang],
  );

  const stop = useCallback(() => {
    const current = active.current;
    if (!current) return;
    socket.current?.send(JSON.stringify({ type: 'cf_agent_chat_request_cancel', id: current.requestId }));
    active.current = null;
    setStatus('ready');
  }, []);

  return { messages, status, error, send, stop };
}
