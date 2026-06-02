import { apiFetch, ApiError, getToken } from './client';

const API_BASE = (import.meta.env.VITE_API_BASE ?? '').replace(/\/$/, '');

/**
 * Upload chat media (voice note / image) to R2 via the worker. Returns the storage key
 * (e.g. `chats/media/audio_<uuid>.webm`) which is what gets sent over the chat socket as the
 * message body — the ChatRoom DO rejects audio/image bodies that aren't a `chats/media/` key.
 *
 * The body MUST be FormData so the browser sets the multipart boundary itself — apiFetch leaves
 * FormData untouched (no forced application/json Content-Type).
 */
export async function uploadMedia(
  blob: Blob,
  type: 'audio' | 'image',
): Promise<{ storage_key: string }> {
  const form = new FormData();
  form.append('type', type);
  form.append('file', blob, `media.${type === 'audio' ? 'webm' : 'jpg'}`);
  return apiFetch<{ storage_key: string }>('/media/upload', { method: 'POST', body: form });
}

/**
 * Fetch chat media by storage key and return an object URL. Mirrors {@link fetchPhotoBlobUrl}:
 * browsers can't set Authorization on a plain <img src>/<audio src>, so we hydrate to a blob URL.
 * Caller owns revoking via {@link revokeMediaBlobUrl}.
 */
export async function fetchMediaBlobUrl(storageKey: string): Promise<string> {
  const filename = storageKey.slice(storageKey.lastIndexOf('/') + 1);
  const token = getToken();
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}/media/${filename}`, { headers });
  if (!res.ok) {
    throw new ApiError(`media_fetch_failed_${res.status}`, res.status);
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

export function revokeMediaBlobUrl(url: string): void {
  if (url.startsWith('blob:')) URL.revokeObjectURL(url);
}
