import type { APIRoute } from 'astro';
import { getDb, hashPassword, hashResetToken, verifyPassword } from '@/lib/db';
import { destroySession } from '@/lib/auth';
import { validatePasswordComplexity } from '@/lib/password';
import { getLocaleFromCookies } from '@/i18n';

export const POST: APIRoute = async ({ request, cookies }) => {
  const locale = getLocaleFromCookies(cookies);
  const isFr = locale === 'fr';

  try {
    const body = await request.json();
    const rawToken = String(body.token ?? '').trim();
    const password = String(body.password ?? '');
    const confirmPassword = String(body.confirmPassword ?? '');

    if (!rawToken) {
      return new Response(
        JSON.stringify({
          error: isFr
            ? 'Ce lien de réinitialisation est invalide ou a expiré.'
            : 'This password reset link is invalid or has expired.',
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const pwCheck = validatePasswordComplexity(password, locale);
    if (!pwCheck.valid) {
      return new Response(
        JSON.stringify({ error: pwCheck.error }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (password !== confirmPassword) {
      return new Response(
        JSON.stringify({
          error: isFr ? 'Les mots de passe ne correspondent pas.' : 'Passwords do not match.',
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const db = await getDb();
    const tokenHash = hashResetToken(rawToken);
    const tokenRes = await db.execute({
      sql: `SELECT t.token_hash, t.user_id, t.expires_at, t.used_at, u.password_hash
            FROM password_reset_tokens t
            JOIN users u ON u.id = t.user_id
            WHERE t.token_hash = ?`,
      args: [tokenHash],
    });

    const row = tokenRes.rows[0];
    const isExpired = !row || new Date(String(row.expires_at)).getTime() < Date.now();
    const isUsed = Boolean(row?.used_at);

    if (!row || isExpired || isUsed) {
      return new Response(
        JSON.stringify({
          error: isFr
            ? 'Ce lien de réinitialisation est invalide ou a expiré. Demandez-en un nouveau.'
            : 'This password reset link is invalid or has expired. Please request a new one.',
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (row.password_hash && verifyPassword(password, String(row.password_hash))) {
      return new Response(
        JSON.stringify({
          error: isFr
            ? 'Votre nouveau mot de passe ne peut pas être identique à votre mot de passe actuel. Veuillez en choisir un autre.'
            : 'Your new password cannot be the same as your current password. Please choose a different one.',
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const userId = Number(row.user_id);
    const newHash = hashPassword(password);

    // Update password, mark token used, and invalidate all prior sessions for this user
    await db.batch(
      [
        {
          sql: 'UPDATE users SET password_hash = ? WHERE id = ?',
          args: [newHash, userId],
        },
        {
          sql: "UPDATE password_reset_tokens SET used_at = datetime('now') WHERE token_hash = ?",
          args: [tokenHash],
        },
        {
          sql: 'DELETE FROM sessions WHERE user_id = ?',
          args: [userId],
        },
      ],
      'write'
    );

    // Clear any existing session cookie so the user signs in fresh with their new password
    await destroySession(cookies);

    return new Response(
      JSON.stringify({
        ok: true,
        message: isFr
          ? 'Votre mot de passe a été mis à jour. Veuillez vous connecter.'
          : 'Your password has been updated. Please sign in.',
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    console.error('Reset password error:', err);
    return new Response(
      JSON.stringify({
        error: isFr
          ? 'Impossible de réinitialiser le mot de passe pour le moment.'
          : 'Could not reset password right now.',
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
