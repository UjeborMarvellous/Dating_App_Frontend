import { apiFetch } from './client';
import type { UserProfile } from '../../types';

export interface ApiDiscoveryCandidate {
  user_id: string;
  display_name: string;
  age: number;
  city: string | null;
  distance_km: number | null;
  queer_mode: boolean;
  primary_photo_id: string | null;
}

export interface ApiDiscoveryPage {
  candidates: ApiDiscoveryCandidate[];
  nextCursor: string | null;
}

export async function getDiscoveryPage(params: { cursor?: string; limit?: number } = {}): Promise<ApiDiscoveryPage> {
  const qs = new URLSearchParams();
  if (params.cursor) qs.set('cursor', params.cursor);
  if (params.limit !== undefined) qs.set('limit', String(params.limit));
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return apiFetch<ApiDiscoveryPage>(`/discovery${suffix}`);
}

export const apiCandidateToUserProfile = (
  c: ApiDiscoveryCandidate,
  photoBlobUrl: string | null,
): UserProfile => ({
  id: c.user_id,
  name: c.display_name,
  age: c.age,
  bio: '',
  location: c.city ?? 'Unbekannt',
  images: photoBlobUrl ? [photoBlobUrl] : [],
  traits: [],
  interests: [],
  socialBattery: 50,
  matchPercentage: 100,
  revealLevel: 0,
  queerMode: c.queer_mode,
});
