import PocketBase, { BaseAuthStore, ClientResponseError, RecordModel } from 'pocketbase';
import { UserRole } from '../types';

class MemoryAuthStore extends BaseAuthStore {
  private _token = '';
  private _record: RecordModel | null = null;

  get token(): string {
    return this._token;
  }

  get record(): RecordModel | null {
    return this._record;
  }

  save(token: string, record?: RecordModel | null): void {
    this._token = token;
    this._record = record ?? null;
    super.save(token, record);
  }

  clear(): void {
    this._token = '';
    this._record = null;
    super.clear();
  }
}

const configuredPocketBaseUrl = (import.meta.env.VITE_POCKETBASE_URL ?? '').trim();

function resolveExternalPocketBaseUrl(rawUrl: string): string {
  if (!rawUrl) return '';
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return '';
    }
    const hostname = parsed.hostname.toLowerCase();
    if (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === '0.0.0.0' ||
      hostname === '::1' ||
      hostname === '[::1]'
    ) {
      return '';
    }
    if (typeof window !== 'undefined' && parsed.origin === window.location.origin) {
      return '';
    }
    const cleanPath = parsed.pathname === '/' ? '' : parsed.pathname.replace(/\/+$/, '');
    return `${parsed.origin}${cleanPath}`;
  } catch {
    return '';
  }
}

const externalPocketBaseUrl = resolveExternalPocketBaseUrl(configuredPocketBaseUrl);

export const isExternalPocketBase = externalPocketBaseUrl.length > 0;

function getBaseUrl(): string {
  if (externalPocketBaseUrl) return externalPocketBaseUrl;
  if (typeof window !== 'undefined') return window.location.origin;
  return 'http://127.0.0.1:3000';
}

export const pb = new PocketBase(getBaseUrl(), new MemoryAuthStore());

export const COACH_EMAIL = 'enriquecrivera@gmail.com';

export interface AuthUserRecord {
  id: string;
  username: string;
  email: string;
  name: string;
  role: UserRole;
}

function toAuthUser(record: RecordModel | null | undefined): AuthUserRecord | null {
  if (!record) return null;
  const email = typeof record.email === 'string' ? record.email.trim().toLowerCase() : '';
  const role: UserRole =
    record.role === 'coach' || email === COACH_EMAIL ? 'coach' : 'trainee';
  return {
    id: record.id,
    username: typeof record.username === 'string' ? record.username : record.id,
    email,
    name:
      typeof record.name === 'string' && record.name.trim()
        ? record.name
        : typeof record.username === 'string'
        ? record.username
        : 'Trainee',
    role,
  };
}

export async function restoreSession(): Promise<AuthUserRecord | null> {
  try {
    const res = await pb.collection('users').authRefresh({
      headers: { 'X-Requested-With': 'XMLHttpRequest' },
    });
    return toAuthUser(res.record);
  } catch {
    pb.authStore.clear();
    return null;
  }
}

export async function registerWithPocketBase(params: {
  username: string;
  email?: string;
  name: string;
  password: string;
  passwordConfirm: string;
}): Promise<AuthUserRecord> {
  const cleanUsername = params.username.trim().toLowerCase();
  const cleanEmail = params.email?.trim().toLowerCase();

  await pb.collection('users').create({
    username: cleanUsername,
    ...(cleanEmail ? { email: cleanEmail } : {}),
    name: params.name.trim() || cleanUsername,
    password: params.password,
    passwordConfirm: params.passwordConfirm,
    emailVisibility: false,
  });

  const authData = await pb
    .collection('users')
    .authWithPassword(cleanUsername, params.password);
  const user = toAuthUser(authData.record);
  if (!user) {
    throw new Error('Authentication failed after registration.');
  }
  return user;
}

export async function loginWithPocketBase(
  identity: string,
  password: string
): Promise<AuthUserRecord> {
  const authData = await pb
    .collection('users')
    .authWithPassword(identity.trim().toLowerCase(), password);
  const user = toAuthUser(authData.record);
  if (!user) {
    throw new Error('Authentication failed.');
  }
  return user;
}

export async function loginWithPocketBaseOAuth(
  provider: 'google' | 'apple'
): Promise<AuthUserRecord> {
  try {
    const methods = await pb.collection('users').listAuthMethods();
    const providers =
      methods.oauth2?.providers ??
      ((methods as unknown as { authProviders?: { name: string }[] }).authProviders ?? []);
    const hasProvider = providers.some((p) => p.name === provider);

    if (!hasProvider) {
      throw new Error(`OAUTH_PROVIDER_UNCONFIGURED:${provider}`);
    }

    const authData = await pb.collection('users').authWithOAuth2({ provider });
    const user = toAuthUser(authData.record);
    if (!user) {
      throw new Error('OAuth authentication failed.');
    }
    return user;
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('OAUTH_PROVIDER_UNCONFIGURED:')) {
      throw err;
    }
    if (err instanceof ClientResponseError && err.status === 400) {
      throw new Error(`OAUTH_PROVIDER_UNCONFIGURED:${provider}`);
    }
    throw err;
  }
}

export interface CoachAuthStatus {
  envConfigured: boolean;
  needsSetup: boolean;
}

export async function getCoachAuthStatus(): Promise<CoachAuthStatus> {
  if (isExternalPocketBase) {
    return { envConfigured: true, needsSetup: false };
  }
  const res = await fetch('/api/coach/status', {
    headers: { 'X-Requested-With': 'XMLHttpRequest' },
  });
  if (!res.ok) {
    return { envConfigured: false, needsSetup: false };
  }
  return (await res.json()) as CoachAuthStatus;
}

export async function claimCoachAccess(
  password: string,
  passwordConfirm: string
): Promise<AuthUserRecord> {
  const res = await fetch('/api/coach/claim', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    },
    body: JSON.stringify({ password, passwordConfirm }),
  });
  const payload = (await res.json()) as {
    token?: string;
    record?: RecordModel;
    message?: string;
  };
  if (!res.ok || !payload.token || !payload.record) {
    throw new Error(payload.message || 'Failed to configure coach password.');
  }
  pb.authStore.save(payload.token, payload.record);
  const user = toAuthUser(payload.record);
  if (!user) throw new Error('Coach authentication failed.');
  return user;
}

export async function loginAsCoach(
  password: string,
  identity?: string
): Promise<AuthUserRecord> {
  if (isExternalPocketBase) {
    const loginIdentity = (identity?.trim() || COACH_EMAIL).toLowerCase();
    const authData = await pb
      .collection('users')
      .authWithPassword(loginIdentity, password);
    const user = toAuthUser(authData.record);
    if (!user || user.role !== 'coach') {
      pb.authStore.clear();
      throw new Error('This account does not have coach access.');
    }
    return user;
  }

  const res = await fetch('/api/coach/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    },
    body: JSON.stringify({
      identity: identity?.trim() || COACH_EMAIL,
      password,
    }),
  });
  const payload = (await res.json()) as {
    token?: string;
    record?: RecordModel;
    message?: string;
  };
  if (!res.ok || !payload.token || !payload.record) {
    throw new Error(payload.message || 'Invalid coach password.');
  }
  pb.authStore.save(payload.token, payload.record);
  const user = toAuthUser(payload.record);
  if (!user) throw new Error('Coach authentication failed.');
  return user;
}

export async function logoutPocketBase(): Promise<void> {
  pb.authStore.clear();
  if (!isExternalPocketBase) {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
      });
    } catch {
      // ignore network error on logout cleanup
    }
  }
}

export function extractPocketBaseError(err: unknown): string {
  if (err instanceof ClientResponseError) {
    const data = err.response?.data as Record<string, { message?: string }> | undefined;
    if (data && typeof data === 'object') {
      const firstField = Object.values(data)[0];
      if (firstField?.message) return firstField.message;
    }
    return err.message;
  }
  if (err instanceof Error) return err.message;
  return 'Authentication error.';
}
