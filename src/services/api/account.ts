import { apiFetch } from './client';

export const deleteAccount = (): Promise<void> =>
  apiFetch<void>('/account', { method: 'DELETE' });
