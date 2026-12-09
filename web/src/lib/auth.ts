import crypto from 'node:crypto';
import type { AstroCookies } from 'astro';
import { getDb, type UserRow } from './db';

export const SESSION_COOKIE = 'burrfect_session';
const SESSION_DAYS = 14;

export interface PublicUser {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  stripeCustomerId: string | null;
  createdAt: string;
}

export function toPublicUser(row: UserRow): PublicUser {
  return {
    id: Number(row.id),
    firstName: String(row.first_name),
    lastName: String(row.last_name),
    email: String(row.email),
    phone: String(row.phone ?? ''),
    stripeCustomerId: row.stripe_customer_id ? String(row.stripe_customer_id) : null,
    createdAt: String(row.created_at),
  };
}

export async function createSession(userId: number, cookies: AstroCookies): Promise<string> {
  const db = await getDb();
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400 * 1000).toISOString();

  await db.execute({
    sql: 'INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)',
    args: [token, userId, expiresAt],
  });

  cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: Boolean(process.env.VERCEL),
    path: '/',
    maxAge: SESSION_DAYS * 86400,
  });

  return token;
}

export async function destroySession(cookies: AstroCookies): Promise<void> {
  const token = cookies.get(SESSION_COOKIE)?.value;
  if (token) {
    const db = await getDb();
    await db.execute({
      sql: 'DELETE FROM sessions WHERE token = ?',
      args: [token],
    });
  }
  cookies.delete(SESSION_COOKIE, { path: '/' });
}

export async function getSessionUser(cookies: AstroCookies): Promise<PublicUser | null> {
  const token = cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const db = await getDb();
  const res = await db.execute({
    sql: `SELECT u.id, u.first_name, u.last_name, u.email, u.phone, u.password_hash, u.stripe_customer_id, u.created_at, s.expires_at
          FROM sessions s
          JOIN users u ON u.id = s.user_id
          WHERE s.token = ?`,
    args: [token],
  });

  const row = res.rows[0] as unknown as (UserRow & { expires_at: string }) | undefined;
  if (!row) return null;

  if (new Date(String(row.expires_at)).getTime() < Date.now()) {
    await db.execute({
      sql: 'DELETE FROM sessions WHERE token = ?',
      args: [token],
    });
    return null;
  }

  return toPublicUser(row);
}
