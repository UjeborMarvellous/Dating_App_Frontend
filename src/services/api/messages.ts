import { apiFetch } from './client';

export type ApiMessageKind = 'text' | 'audio' | 'image' | 'deep_question' | 'challenge';

export interface ApiMessage {
  id: string;
  match_id: string;
  sender_id: string;
  kind: ApiMessageKind | string;
  body: string;
  metadata: Record<string, unknown>;
  created_at: number;
  read_at: number | null;
}

export interface ListMessagesResponse {
  messages: ApiMessage[];
  nextBefore: number | null;
}

export async function listMessages(
  matchId: string,
  opts: { before?: number; limit?: number } = {},
): Promise<ListMessagesResponse> {
  const qs = new URLSearchParams();
  if (opts.before !== undefined) qs.set('before', String(opts.before));
  if (opts.limit !== undefined) qs.set('limit', String(opts.limit));
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return apiFetch<ListMessagesResponse>(`/matches/${matchId}/messages${suffix}`);
}
