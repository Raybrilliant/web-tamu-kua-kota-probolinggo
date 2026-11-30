import crypto from 'node:crypto';
import type { AstroCookies } from 'astro';
import { remoteApiFetch } from './remoteApi';
import { getSettings } from './settings';

const SESSION_SECRET = process.env.SESSION_SECRET || 'sibuta_secret_wonoasih_kua_2026_super_secure';
const API_TOKEN_COOKIE = 'sibuta_api_token';
const API_REFRESH_COOKIE = 'sibuta_api_refresh';
const API_USER_COOKIE = 'sibuta_api_user';
const USER_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;

export interface AdminSessionUser {
  id: number | string;
  username?: string;
  nip?: string;
  nama: string;
  unit?: string | null;
  kecamatan?: string | null;
  avatar?: string | null;
  role: string;
  token?: string;
  refreshToken?: string;
}

export function isAdminRole(user: AdminSessionUser | null): boolean {
  const role = String(user?.role || '').toLowerCase().replace(/[\s-]/g, '_');
  return role === 'admin' || role === 'super_admin' || role === 'superadmin' || role === 'administrator';
}

export function signToken(payload: string): string {
  const hmac = crypto.createHmac('sha256', SESSION_SECRET);
  hmac.update(payload);
  return `${payload}.${hmac.digest('hex')}`;
}

export function verifyToken(token: string): string | null {
  const lastDot = token.lastIndexOf('.');
  if (lastDot === -1) return null;
  const payload = token.slice(0, lastDot);
  const signature = token.slice(lastDot + 1);

  const hmac = crypto.createHmac('sha256', SESSION_SECRET);
  hmac.update(payload);
  const expectedSignature = hmac.digest('hex');

  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expectedSignature);
  if (sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf)) {
    return payload;
  }
  return null;
}

function setUserCookie(cookies: AstroCookies, user: AdminSessionUser): void {
  cookies.set(API_USER_COOKIE, signToken(JSON.stringify(user)), {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: false,
    maxAge: USER_COOKIE_MAX_AGE
  });
}

export function setRemoteAuthSession(
  cookies: AstroCookies,
  data: {
    token: string;
    refreshToken?: string;
    expiresIn?: number;
    user: any;
  }
) {
  const maxAge = data.expiresIn && data.expiresIn > 0 ? data.expiresIn : 60 * 60 * 24;

  cookies.set(API_TOKEN_COOKIE, data.token, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: false,
    maxAge
  });

  if (data.refreshToken) {
    cookies.set(API_REFRESH_COOKIE, data.refreshToken, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: false,
      maxAge: USER_COOKIE_MAX_AGE
    });
  }

  setUserCookie(cookies, {
    id: data.user?.id || 1,
    nip: data.user?.nip || data.user?.username || '',
    username: data.user?.username || data.user?.nip || '',
    nama: data.user?.nama || data.user?.name || 'Admin Kemenag',
    unit: data.user?.unit || data.user?.unitKerja || data.user?.satker || null,
    kecamatan: data.user?.kecamatan || null,
    avatar: data.user?.avatar || data.user?.foto || null,
    role: data.user?.role || 'Administrator'
  });
}

export function updateSessionUser(
  cookies: AstroCookies,
  patch: Partial<Pick<AdminSessionUser, 'nama' | 'avatar' | 'unit' | 'kecamatan' | 'role'>>
): AdminSessionUser | null {
  const rawUser = verifyToken(cookies.get(API_USER_COOKIE)?.value || '');
  if (!rawUser) return null;

  try {
    const current = JSON.parse(rawUser) as AdminSessionUser;
    const updated = { ...current, ...patch };
    setUserCookie(cookies, updated);
    return updated;
  } catch {
    return null;
  }
}

export function clearAdminSession(cookies: AstroCookies) {
  const cookieOpts = {
    path: '/',
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: false,
    maxAge: 0,
    expires: new Date(0)
  };

  for (const name of [API_TOKEN_COOKIE, API_REFRESH_COOKIE, API_USER_COOKIE]) {
    cookies.set(name, '', cookieOpts);
    cookies.delete(name, { path: '/' });
  }
}

export function getAdminToken(cookies: AstroCookies, request?: Request): string | null {
  const tokenCookie = cookies.get(API_TOKEN_COOKIE);
  if (tokenCookie?.value) return tokenCookie.value;

  if (request) {
    const authHeader = request.headers.get('authorization');
    if (authHeader && authHeader.startsWith('Bearer ')) {
      return authHeader.slice(7).trim();
    }
  }
  return null;
}

export function getAdminRefreshToken(cookies: AstroCookies): string | null {
  return cookies.get(API_REFRESH_COOKIE)?.value || null;
}

function decodeJwtPayload(token: string): Record<string, any> | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(Buffer.from(base64, 'base64').toString('utf8'));
  } catch {
    return null;
  }
}

export function isAccessTokenExpired(token: string, skewSeconds = 60): boolean {
  const payload = decodeJwtPayload(token);
  const expiresAt = Number(payload?.exp);
  if (!Number.isFinite(expiresAt)) return true;
  return expiresAt * 1000 <= Date.now() + skewSeconds * 1000;
}

// Dedupe refresh paralel agar rotasi refresh token tidak saling mencabut.
const refreshRequests = new Map<string, ReturnType<typeof remoteApiFetch>>();

async function requestTokenRefresh(refreshToken: string) {
  const pending = refreshRequests.get(refreshToken);
  if (pending) return pending;

  const request = remoteApiFetch('/api/v1/auth/refresh', {
    method: 'POST',
    body: { refreshToken }
  }).finally(() => refreshRequests.delete(refreshToken));

  refreshRequests.set(refreshToken, request);
  return request;
}

/**
 * Perbarui access token (umur 15 menit) memakai refresh token (7 hari).
 * Dipanggil dari middleware sebelum sesi admin diperiksa.
 */
export async function ensureFreshAdminSession(cookies: AstroCookies): Promise<void> {
  const token = cookies.get(API_TOKEN_COOKIE)?.value;
  const refreshToken = cookies.get(API_REFRESH_COOKIE)?.value;

  if (!refreshToken) return;
  if (token && !isAccessTokenExpired(token)) return;

  let existingUser: AdminSessionUser | null = null;
  try {
    const rawUser = verifyToken(cookies.get(API_USER_COOKIE)?.value || '');
    existingUser = rawUser ? (JSON.parse(rawUser) as AdminSessionUser) : null;
  } catch {}

  const result = await requestTokenRefresh(refreshToken);
  if (!result.ok || !result.data?.token) return;

  setRemoteAuthSession(cookies, {
    token: result.data.token,
    refreshToken: result.data.refreshToken || refreshToken,
    expiresIn: result.data.expiresIn,
    user: result.data.user || existingUser || {}
  });
}

export function getAdminSession(cookies: AstroCookies): AdminSessionUser | null {
  const apiToken = cookies.get(API_TOKEN_COOKIE)?.value;
  const apiUserCookie = cookies.get(API_USER_COOKIE)?.value;
  if (!apiToken || !apiUserCookie) return null;

  try {
    const userJson = verifyToken(apiUserCookie);
    if (!userJson) return null;

    const parsed = JSON.parse(userJson) as AdminSessionUser;
    const savedAvatar = getSettings()[`avatar_${parsed.id}`];

    return {
      ...parsed,
      avatar: savedAvatar || parsed.avatar || null,
      token: apiToken,
      refreshToken: cookies.get(API_REFRESH_COOKIE)?.value
    };
  } catch {
    return null;
  }
}
