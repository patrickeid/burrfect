import crypto from 'node:crypto';
import type { AstroCookies } from 'astro';
import { getSessionUser, type PublicUser } from './auth';

export const ADMIN_AUTH_COOKIE = 'burrfect_admin_auth';
const DEFAULT_ADMIN_EMAILS = ['hello@burrfect.ca', 'demo@burrfect.ca'];

export function getAllowedAdminEmails(): string[] {
  const raw = (process.env.ADMIN_EMAIL || import.meta.env?.ADMIN_EMAIL || '').trim();
  if (!raw) return DEFAULT_ADMIN_EMAILS;
  const parsed = raw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return parsed.length > 0 ? parsed : DEFAULT_ADMIN_EMAILS;
}

export function getAdminPassword(): string {
  return (process.env.ADMIN_PASSWORD || import.meta.env?.ADMIN_PASSWORD || '').trim();
}

export function hasAdminPassword(): boolean {
  return getAdminPassword().length > 0;
}

function sha256Buffer(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

function computeAdminToken(password: string): string {
  return crypto.createHmac('sha256', password).update('burrfect-roastery-admin-v1').digest('hex');
}

export function verifyAdminPassword(candidate: string): boolean {
  const expected = getAdminPassword();
  if (!expected || !candidate) return false;
  return crypto.timingSafeEqual(sha256Buffer(candidate), sha256Buffer(expected));
}

export function setAdminAuthCookie(cookies: AstroCookies): void {
  const password = getAdminPassword();
  if (!password) return;
  cookies.set(ADMIN_AUTH_COOKIE, computeAdminToken(password), {
    httpOnly: true,
    sameSite: 'lax',
    secure: Boolean(process.env.VERCEL),
    path: '/',
    maxAge: 7 * 86400,
  });
}

export function clearAdminAuthCookie(cookies: AstroCookies): void {
  cookies.delete(ADMIN_AUTH_COOKIE, { path: '/' });
}

export function hasValidAdminCookie(cookies: AstroCookies): boolean {
  const password = getAdminPassword();
  if (!password) return false;
  const provided = cookies.get(ADMIN_AUTH_COOKIE)?.value;
  if (!provided) return false;
  const expected = computeAdminToken(password);
  return crypto.timingSafeEqual(sha256Buffer(provided), sha256Buffer(expected));
}

export function isAdminUser(user: PublicUser | null): boolean {
  if (!user) return false;
  return getAllowedAdminEmails().includes(user.email.toLowerCase());
}

export function isAdminAuthorized(cookies: AstroCookies, user: PublicUser | null): boolean {
  return isAdminUser(user) || hasValidAdminCookie(cookies);
}

export async function getAdminAccess(cookies: AstroCookies): Promise<{
  authorized: boolean;
  user: PublicUser | null;
  viaEmail: boolean;
  viaPassword: boolean;
  passwordFallbackEnabled: boolean;
}> {
  const user = await getSessionUser(cookies);
  const viaEmail = isAdminUser(user);
  const viaPassword = hasValidAdminCookie(cookies);
  return {
    authorized: viaEmail || viaPassword,
    user,
    viaEmail,
    viaPassword,
    passwordFallbackEnabled: hasAdminPassword(),
  };
}
