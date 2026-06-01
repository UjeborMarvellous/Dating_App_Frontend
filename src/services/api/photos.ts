import { ApiError, getToken } from './client';

const API_BASE = (import.meta.env.VITE_API_BASE ?? '').replace(/\/$/, '');

/**
 * Fetch a photo via the authed GET /photos/:id endpoint and return an object URL.
 * Browsers can't set Authorization on a plain <img src>, so we hydrate to a blob URL
 * the rest of the UI can render. Caller owns revoking via {@link revokePhotoBlobUrl}.
 */
export async function fetchPhotoBlobUrl(photoId: string): Promise<string> {
  const token = getToken();
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}/photos/${photoId}`, { headers });
  if (!res.ok) {
    throw new ApiError(`photo_fetch_failed_${res.status}`, res.status);
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

export function revokePhotoBlobUrl(url: string): void {
  if (url.startsWith('blob:')) URL.revokeObjectURL(url);
}
