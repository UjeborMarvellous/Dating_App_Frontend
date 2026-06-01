import { apiFetch } from './client';

export async function sendHeartbeat(): Promise<void> {
  await apiFetch('/presence/heartbeat', { method: 'POST' });
}
