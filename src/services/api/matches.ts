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
  /** Server-computed legacy compatibility score (0-100). Orders the list + drives the "% match". */
  compat_score: number;
  partner: ApiMatchPartner | null;
  last_message: ApiMatchLastMessage | null;
}

export interface ApiMatchListResponse {
  matches: ApiMatchListItem[];
}

export interface ApiCompatRadarEntry {
  subject: string;
  value: number;
  fullMark: number;
}

export interface ApiMatchDetailPartnerPhoto {
  id: string;
  position: number;
  url: string;
}

export interface ApiMatchDetail {
  match: {
    id: string;
    status: ApiMatchStatus;
    matched_at: number | null;
    xp: number;
    level: number;
    compat_score: number;
    /** The 5 radar categories, computed server-side from decrypted answers. */
    compat_radar: ApiCompatRadarEntry[];
  };
  partner: {
    user_id: string;
    display_name: string;
    age: number;
    gender: string;
    bio: string;
    city: string | null;
    fact_1: string;
    fact_2: string;
    fact_3: string;
    last_seen_at: number | null;
    photos: ApiMatchDetailPartnerPhoto[];
  } | null;
}

export async function listMatches(): Promise<ApiMatchListResponse> {
  return apiFetch<ApiMatchListResponse>('/matches');
}

export async function getMatch(matchId: string): Promise<ApiMatchDetail> {
  return apiFetch<ApiMatchDetail>(`/matches/${matchId}`);
}

export async function unmatchMatch(matchId: string): Promise<void> {
  await apiFetch(`/matches/${matchId}/unmatch`, { method: 'POST' });
}
