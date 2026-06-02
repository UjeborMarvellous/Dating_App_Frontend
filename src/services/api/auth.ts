import { apiFetch, clearToken, setToken } from './client';

export interface AuthUser {
  id: string;
  email: string;
  emailVerified: boolean;
}

export interface AuthSession {
  user: AuthUser;
  onboardingDone: boolean;
}

interface AuthIssueResponse {
  user: { id: string; email: string };
  token: string;
  expiresAt: number;
}

interface MeResponse {
  user: { id: string; email: string; email_verified: boolean };
  onboardingDone: boolean;
}

export async function register(
  email: string,
  password: string,
  turnstileToken: string,
): Promise<AuthSession> {
  const res = await apiFetch<AuthIssueResponse>('/auth/register', {
    method: 'POST',
    body: { email, password, turnstile_token: turnstileToken },
  });
  setToken(res.token);
  return {
    user: { id: res.user.id, email: res.user.email, emailVerified: false },
    onboardingDone: false,
  };
}

export async function login(
  email: string,
  password: string,
  turnstileToken: string,
): Promise<AuthSession> {
  const res = await apiFetch<AuthIssueResponse>('/auth/login', {
    method: 'POST',
    body: { email, password, turnstile_token: turnstileToken },
  });
  setToken(res.token);
  // /auth/login only returns the user stub; /auth/me carries onboardingDone + email_verified.
  return me();
}

export async function me(): Promise<AuthSession> {
  const res = await apiFetch<MeResponse>('/auth/me');
  return {
    user: { id: res.user.id, email: res.user.email, emailVerified: res.user.email_verified },
    onboardingDone: res.onboardingDone,
  };
}

export async function logout(): Promise<void> {
  try {
    await apiFetch('/auth/logout', { method: 'POST' });
  } catch {
    // Network/401 still drops the local token below — the session is unusable either way.
  }
  clearToken();
}
