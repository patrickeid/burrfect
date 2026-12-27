import crypto from 'node:crypto';
import type { APIRoute } from 'astro';
import { getDb, hashResetToken } from '@/lib/db';
import { sendPasswordResetEmail } from '@/lib/email';
import { getLocaleFromCookies } from '@/i18n';

const RESET_TOKEN_TTL_MS = 30 * 60 * 1000; // 30 minutes

function resolveSiteOrigin(requestUrl: string): string {
  const configured = (process.env.PUBLIC_SITE_URL || import.meta.env?.PUBLIC_SITE_URL || '').trim();
  if (configured) return configured.replace(/\/+$/, '');
  try {
    return new URL(requestUrl).origin;
  } catch {
    return 'https://www.burrfect.ca';
  }
}

export const POST: APIRoute = async ({ request, cookies }) => {
  const locale = getLocaleFromCookies(cookies);
  const isFr = locale === 'fr';
  const genericMessage = isFr
    ? 'Si un compte est associé à cette adresse courriel, nous avons envoyé un lien de réinitialisation (valide 30 minutes).'
    : "If an account exists for that email, we've sent a password reset link (valid for 30 minutes).";

  try {
    const body = await request.json();
    const email = String(body.email ?? '').trim().toLowerCase();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return new Response(
        JSON.stringify({
          error: isFr
            ? 'Veuillez entrer une adresse courriel valide.'
            : 'Please enter a valid email address.',
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const db = await getDb();
    const userRes = await db.execute({
      sql: 'SELECT id, first_name, last_name, email FROM users WHERE email = ?',
      args: [email],
    });

    const userRow = userRes.rows[0];
    if (userRow) {
      const userId = Number(userRow.id);
      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = hashResetToken(rawToken);
      const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS).toISOString();

      // Clear any previous unused tokens for this user and store only the SHA-256 hash
      await db.batch(
        [
          {
            sql: 'DELETE FROM password_reset_tokens WHERE user_id = ? AND used_at IS NULL',
            args: [userId],
          },
          {
            sql: 'INSERT INTO password_reset_tokens (token_hash, user_id, expires_at) VALUES (?, ?, ?)',
            args: [tokenHash, userId, expiresAt],
          },
        ],
        'write'
      );

      const origin = resolveSiteOrigin(request.url);
      const resetUrl = `${origin}/account?reset=${encodeURIComponent(rawToken)}`;
      const fullName = `${String(userRow.first_name ?? '')} ${String(userRow.last_name ?? '')}`.trim();

      await sendPasswordResetEmail({
        customerEmail: String(userRow.email),
        customerName: fullName,
        resetUrl,
        locale,
      });
    }

    // Always return the same generic message to prevent email enumeration
    return new Response(
      JSON.stringify({
        ok: true,
        message: genericMessage,
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    console.error('Forgot password error:', err);
    return new Response(
      JSON.stringify({
        error: isFr
          ? 'Impossible de traiter votre demande pour le moment.'
          : 'Could not process your request right now.',
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
