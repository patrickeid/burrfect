import type { APIRoute } from 'astro';
import { getDb, verifyPassword, type UserRow } from '@/lib/db';
import { createSession, toPublicUser } from '@/lib/auth';
import { getLocaleFromCookies } from '@/i18n';

export const POST: APIRoute = async ({ request, cookies }) => {
  const isFr = getLocaleFromCookies(cookies) === 'fr';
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
      return new Response(
        JSON.stringify({
          error: isFr ? 'Courriel ou mot de passe invalide.' : 'Invalid email or password.',
        }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (Number(row.email_verified ?? 1) === 0) {
      return new Response(
        JSON.stringify({
          error: isFr
            ? 'Veuillez vérifier votre adresse courriel avant de vous connecter. Consultez votre boîte de réception ou renvoyez le lien ci-dessous.'
            : 'Please verify your email address before signing in. Check your inbox or resend the verification link below.',
          needsVerification: true,
          email: String(row.email),
        }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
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
