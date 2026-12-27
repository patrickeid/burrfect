import crypto from 'node:crypto';
import type { APIRoute } from 'astro';
import { getDb, hashResetToken } from '@/lib/db';
import { sendEmailVerificationEmail } from '@/lib/email';
import { getLocaleFromCookies } from '@/i18n';

const VERIFY_TOKEN_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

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
    ? 'Si un compte non vérifié correspond à cette adresse, un nouveau lien de vérification vient d’être envoyé (valide 24 heures).'
    : "If an unverified account exists for that email, we've sent a fresh verification link (valid for 24 hours).";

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
      sql: 'SELECT id, first_name, last_name, email, email_verified FROM users WHERE email = ?',
      args: [email],
    });

    const userRow = userRes.rows[0];
    if (userRow && Number(userRow.email_verified ?? 1) === 0) {
      const userId = Number(userRow.id);
      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = hashResetToken(rawToken);
      const expiresAt = new Date(Date.now() + VERIFY_TOKEN_TTL_MS).toISOString();

      await db.batch(
        [
          {
            sql: 'DELETE FROM email_verification_tokens WHERE user_id = ? AND used_at IS NULL',
            args: [userId],
          },
          {
            sql: 'INSERT INTO email_verification_tokens (token_hash, user_id, expires_at) VALUES (?, ?, ?)',
            args: [tokenHash, userId, expiresAt],
          },
        ],
        'write'
      );

      const origin = resolveSiteOrigin(request.url);
      const verifyUrl = `${origin}/account?verify=${encodeURIComponent(rawToken)}`;
      const fullName = `${String(userRow.first_name ?? '')} ${String(userRow.last_name ?? '')}`.trim();

      await sendEmailVerificationEmail({
        customerEmail: String(userRow.email),
        customerName: fullName,
        verifyUrl,
        locale,
      });
    }

    return new Response(
      JSON.stringify({
        ok: true,
        message: genericMessage,
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    console.error('Resend verification error:', err);
    return new Response(
      JSON.stringify({
        error: isFr
          ? 'Impossible de renvoyer le courriel pour le moment.'
          : 'Could not resend verification email right now.',
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
