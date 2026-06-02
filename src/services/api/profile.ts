import { apiFetch } from './client';
import type { UserProfile } from '../../types';
import { mapAnswersToTraits } from '../matchService';
import { DEFAULT_ONBOARDING_ANSWERS } from '../../constants';

const SECONDS_PER_YEAR = 365.25 * 24 * 60 * 60;

export type ApiGender = 'man' | 'woman' | 'diverse';

export interface ApiPhoto {
  id: string;
  position: number;
  bytes: number | null;
  uploaded_at: number;
  /** Relative path served by the worker — requires Bearer auth via the photos helper. */
  url: string;
}

export interface ApiProfile {
  user_id: string;
  display_name: string;
  dob: number;
  gender: ApiGender;
  looking_for: ApiGender[];
  queer_mode: boolean;
  bio: string;
  city: string | null;
  lat: number | null;
  lng: number | null;
  distance_km: number;
  age_min: number;
  age_max: number;
  fact_1: string;
  fact_2: string;
  fact_3: string;
  answers: Record<string, unknown>;
  onboarding_done: boolean;
  last_seen_at: number | null;
  created_at: number;
  updated_at: number;
  photos: ApiPhoto[];
}

export interface ApiProfileInput {
  display_name: string;
  dob: number;
  gender: ApiGender;
  looking_for: ApiGender[];
  queer_mode: boolean;
  bio: string;
  city?: string | null;
  lat?: number | null;
  lng?: number | null;
  distance_km: number;
  age_min: number;
  age_max: number;
  fact_1: string;
  fact_2: string;
  fact_3: string;
  answers: Record<string, unknown>;
}

export async function getMyProfile(): Promise<ApiProfile | null> {
  const res = await apiFetch<{ profile: ApiProfile | null }>('/profile/me');
  return res.profile;
}

export async function getPublicProfile(userId: string): Promise<ApiProfile | null> {
  const res = await apiFetch<{ profile: ApiProfile | null }>(`/profile/${userId}`);
  return res.profile;
}

export async function updateMyProfile(payload: ApiProfileInput): Promise<ApiProfile> {
  const res = await apiFetch<{ profile: ApiProfile }>('/profile/me', { method: 'PUT', body: payload });
  return res.profile;
}

export async function uploadPhoto(file: File | Blob, filename = 'photo'): Promise<ApiPhoto> {
  const form = new FormData();
  form.append('file', file, file instanceof File ? file.name : filename);
  const res = await apiFetch<{ photo: ApiPhoto }>('/profile/me/photos', { method: 'POST', body: form });
  return res.photo;
}

export async function deletePhoto(photoId: string): Promise<void> {
  await apiFetch(`/profile/me/photos/${photoId}`, { method: 'DELETE' });
}

export async function reorderPhotos(ids: string[]): Promise<ApiPhoto[]> {
  const res = await apiFetch<{ photos: ApiPhoto[] }>('/profile/me/photos/reorder', {
    method: 'PUT',
    body: { order: ids },
  });
  return res.photos;
}

// --- Adapter between the API shape and the FE-internal UserProfile shape. ---
// The FE was written against the legacy `users.json` shape (name/age/coordinates/etc.); the
// worker uses normalised columns (display_name/dob/lat-lng). Bridging it here keeps every other
// FE file untouched.

const SAFE_GENDERS: ApiGender[] = ['man', 'woman', 'diverse'];

const coerceGender = (value: unknown): ApiGender | undefined => {
  return typeof value === 'string' && (SAFE_GENDERS as string[]).includes(value)
    ? (value as ApiGender)
    : undefined;
};

const coerceLookingFor = (value: unknown): ApiGender[] => {
  if (!Array.isArray(value)) return [];
  return value.filter((g): g is ApiGender => typeof g === 'string' && (SAFE_GENDERS as string[]).includes(g));
};

export const apiProfileToUserProfile = (api: ApiProfile, photoBlobUrls: string[] = []): UserProfile => {
  const age = Math.floor((Date.now() / 1000 - api.dob) / SECONDS_PER_YEAR);
  const onboardingAnswers = {
    ...DEFAULT_ONBOARDING_ANSWERS,
    ...api.answers,
    name: api.display_name,
    age: String(age),
    gender: api.gender,
    looking_for: api.looking_for,
    queer_mode: api.queer_mode,
    bio: api.bio,
    fact_1: api.fact_1,
    fact_2: api.fact_2,
    fact_3: api.fact_3,
    age_range: { min: api.age_min, max: api.age_max },
    loc_distance: api.distance_km,
    loc_city: api.city ?? '',
    loc_coordinates: api.lat !== null && api.lng !== null ? { lat: api.lat, lng: api.lng } : null,
  };
  return {
    id: api.user_id,
    name: api.display_name,
    age,
    ageRange: { min: api.age_min, max: api.age_max },
    bio: api.bio,
    revealBits: { fact1: api.fact_1, fact2: api.fact_2, fact3: api.fact_3 },
    location: api.city ?? 'Unbekannt',
    coordinates: api.lat !== null && api.lng !== null ? { lat: api.lat, lng: api.lng } : undefined,
    maxDistance: api.distance_km,
    images: photoBlobUrls,
    traits: mapAnswersToTraits(onboardingAnswers),
    interests: [],
    socialBattery: 50,
    matchPercentage: 100,
    revealLevel: 0,
    gender: api.gender,
    lookingFor: api.looking_for,
    queerMode: api.queer_mode,
    onboardingAnswers,
    // API `last_seen_at` is epoch SECONDS; the FE compares lastSeen against Date.now() (ms).
    lastSeen: api.last_seen_at != null ? api.last_seen_at * 1000 : undefined,
  };
};

const clampAge = (age: number): number => Math.min(99, Math.max(18, Math.round(age)));

// Backend `answers` accepts only Record<string, primitive | primitive[]>. The FE stashes a few
// composite values (age_range:{min,max}, loc_coordinates:{lat,lng}) in onboardingAnswers for its
// own convenience — those are already mirrored into top-level columns (age_min/age_max/lat/lng)
// so we strip them from `answers` before sending to keep Zod happy.
const sanitizeAnswers = (raw: Record<string, unknown>): Record<string, unknown> => {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (value === null || value === undefined) continue;
    const t = typeof value;
    if (t === 'string' || t === 'number' || t === 'boolean') {
      out[key] = value;
    } else if (Array.isArray(value)) {
      const filtered = value.filter((v) => {
        const vt = typeof v;
        return vt === 'string' || vt === 'number' || vt === 'boolean';
      });
      if (filtered.length > 0) out[key] = filtered;
    }
    // Drop nested objects (age_range, loc_coordinates, anything else).
  }
  return out;
};

/** Build a valid PUT /profile/me payload from the merged FE profile state. */
export const userProfileToApiInput = (profile: UserProfile): ApiProfileInput => {
  const answers = profile.onboardingAnswers ?? {};
  const ageNum = clampAge(typeof profile.age === 'number' && profile.age > 0
    ? profile.age
    : parseInt(String((answers as Record<string, unknown>).age ?? '18'), 10) || 18);
  // Backend's dob is epoch seconds; we don't track a real birthday FE-side, so synthesise one
  // that yields the same integer age on the server's age = floor((now - dob) / year) calc.
  const dob = Math.floor(Date.now() / 1000 - ageNum * SECONDS_PER_YEAR);

  const gender = coerceGender(profile.gender) ?? coerceGender((answers as Record<string, unknown>).gender) ?? 'man';
  const lookingFor = profile.lookingFor && profile.lookingFor.length > 0
    ? profile.lookingFor
    : coerceLookingFor((answers as Record<string, unknown>).looking_for);
  const lookingForFinal: ApiGender[] = lookingFor.length > 0 ? lookingFor : ['woman'];

  const ageMin = clampAge(profile.ageRange?.min ?? 18);
  const ageMaxRaw = profile.ageRange?.max ?? 99;
  const ageMax = clampAge(Math.max(ageMaxRaw, ageMin));

  const coords = profile.coordinates
    ?? ((answers as Record<string, unknown>).loc_coordinates as { lat: number; lng: number } | undefined);
  const city = profile.location && profile.location !== 'Unbekannt' ? profile.location : null;

  return {
    display_name: (profile.name || 'Anonym').slice(0, 50),
    dob,
    gender,
    looking_for: lookingForFinal,
    queer_mode: !!profile.queerMode,
    bio: (profile.bio ?? '').slice(0, 500),
    city: city ? city.slice(0, 100) : null,
    lat: coords?.lat ?? null,
    lng: coords?.lng ?? null,
    distance_km: Math.min(1000, Math.max(0, Math.round(profile.maxDistance ?? 50))),
    age_min: ageMin,
    age_max: ageMax,
    fact_1: (profile.revealBits?.fact1 ?? '').slice(0, 200),
    fact_2: (profile.revealBits?.fact2 ?? '').slice(0, 200),
    fact_3: (profile.revealBits?.fact3 ?? '').slice(0, 200),
    answers: sanitizeAnswers(answers as Record<string, unknown>),
  };
};
