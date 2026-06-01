import { getToken } from '../api/client';
import type { ApiMessage } from '../api/messages';

const API_BASE = (import.meta.env.VITE_API_BASE ?? '').replace(/\/$/, '');

export type AckAction = 'answered' | 'verified' | 'completed' | 'skipped';
export type SendableKind = 'text' | 'audio' | 'image' | 'deep_question' | 'challenge';

export type IncomingEnvelope =
  | { type: 'message'; message: ApiMessage }
  | { type: 'typing'; user_id: string; is_typing: boolean }
  | { type: 'read'; user_id: string; up_to_message_id: string }
  | {
      type: 'ack';
      message_id: string;
      action: AckAction;
      metadata: Record<string, unknown>;
    }
  | {
      type: 'xp';
      match_id: string;
      sender_id: string;
      xp_delta: number;
      new_xp: number;
      new_level: number;
      leveled_up: boolean;
    }
  | { type: 'unmatched' }
  | { type: 'error'; code: string };

export interface ChatSocket {
  send(
    kind: SendableKind,
    body: string,
    metadata?: Record<string, unknown>,
  ): void;
  typing(isTyping: boolean): void;
  read(upToMessageId: string): void;
  ack(
    messageId: string,
    action: AckAction,
    extra?: { answer_text?: string; proof_storage_key?: string },
  ): void;
  close(): void;
  readyState(): number;
}

export interface ChatSocketHandlers {
  onOpen?: () => void;
  onEnvelope: (env: IncomingEnvelope) => void;
  onClose?: (code: number, reason: string) => void;
  onError?: (err: Event) => void;
}

export function openChatSocket(
  matchId: string,
  handlers: ChatSocketHandlers,
): ChatSocket {
  const wsBase = API_BASE.replace(/^http/, 'ws');
  const token = encodeURIComponent(getToken() ?? '');
  const ws = new WebSocket(`${wsBase}/matches/${matchId}/chat?token=${token}`);

  ws.addEventListener('open', () => handlers.onOpen?.());
  ws.addEventListener('close', (ev) => handlers.onClose?.(ev.code, ev.reason));
  ws.addEventListener('error', (ev) => handlers.onError?.(ev));
  ws.addEventListener('message', (ev) => {
    let parsed: IncomingEnvelope;
    try {
      parsed = JSON.parse(typeof ev.data === 'string' ? ev.data : '') as IncomingEnvelope;
    } catch {
      handlers.onEnvelope({ type: 'error', code: 'bad_json' });
      return;
    }
    handlers.onEnvelope(parsed);
  });

  const safeSend = (payload: unknown): void => {
    if (ws.readyState !== WebSocket.OPEN) return;
    try {
      ws.send(JSON.stringify(payload));
    } catch (err) {
      console.error('chat socket send failed', err);
    }
  };

  return {
    send(kind, body, metadata) {
      safeSend({ type: 'send', kind, body, metadata: metadata ?? {} });
    },
    typing(isTyping) {
      safeSend({ type: 'typing', is_typing: isTyping });
    },
    read(upToMessageId) {
      safeSend({ type: 'read', up_to_message_id: upToMessageId });
    },
    ack(messageId, action, extra) {
      safeSend({ type: 'ack', message_id: messageId, action, ...(extra ?? {}) });
    },
    close() {
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        try {
          ws.close(1000, 'client_close');
        } catch {}
      }
    },
    readyState() {
      return ws.readyState;
    },
  };
}
