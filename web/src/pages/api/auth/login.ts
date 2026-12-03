import type { APIRoute } from 'astro';
import { getDb, verifyPassword, type UserRow } from '@/lib/db';
import { createSession, toPublicUser } from '@/lib/auth';

export const POST: APIRoute = async ({ request, cookies }) => {
  try {
    const body = await request.json();
    const email = String(body.email ?? '').trim().toLowerCase();
    const password = String(body.password ?? '');

    if (!email || !password) {
      return new Response(JSON.stringify({ error: 'Email and password are required.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const db = await getDb();
    const res = await db.execute({
      sql: 'SELECT * FROM users WHERE email = ?',
      args: [email],
    });
    const row = res.rows[0] as unknown as UserRow | undefined;

    if (!row || !verifyPassword(password, String(row.password_hash))) {
      return new Response(JSON.stringify({ error: 'Invalid email or password.' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    await createSession(Number(row.id), cookies);

    return new Response(JSON.stringify({ ok: true, user: toPublicUser(row) }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('Login error:', err);
    return new Response(JSON.stringify({ error: 'Could not sign in right now.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
