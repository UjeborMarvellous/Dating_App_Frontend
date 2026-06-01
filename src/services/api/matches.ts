import { apiFetch } from './client';

export type ApiMatchStatus = 'pending' | 'matched' | 'declined' | 'blocked';

export interface ApiMatchPartner {
  user_id: string;
  display_name: string;
  age: number;
  city: string | null;
  primary_photo_id: string | null;
}

export interface ApiMatchLastMessage {
  sender_id: string;
  kind: string;
  preview: string | null;
  created_at: number;
}

export interface ApiMatchListItem {
  id: string;
  status: ApiMatchStatus;
  matched_at: number | null;
  xp: number;
  level: number;
  partner: ApiMatchPartner | null;
  last_message: ApiMatchLastMessage | null;
}

export interface ApiMatchListResponse {
  matches: ApiMatchListItem[];
}

export interface ApiLikeResponse {
  match: { id: string; status: 'pending' | 'matched' };
}

export async function likeUser(targetUserId: string): Promise<ApiLikeResponse> {
  return apiFetch<ApiLikeResponse>('/matches/like', {
    method: 'POST',
    body: { userId: targetUserId },
  });
}

export async function passUser(targetUserId: string): Promise<void> {
  await apiFetch('/matches/pass', { method: 'POST', body: { userId: targetUserId } });
}

export async function listMatches(): Promise<ApiMatchListResponse> {
  return apiFetch<ApiMatchListResponse>('/matches');
}

export async function unmatchMatch(matchId: string): Promise<void> {
  await apiFetch(`/matches/${matchId}/unmatch`, { method: 'POST' });
}
