import type { APIRoute } from 'astro';
import { getDb, hashPassword } from '@/lib/db';
import { createSession } from '@/lib/auth';
import { validatePasswordComplexity } from '@/lib/password';
import { getLocaleFromCookies } from '@/i18n';

export const POST: APIRoute = async ({ request, cookies }) => {
  const locale = getLocaleFromCookies(cookies);
  try {
    const body = await request.json();
    const firstName = String(body.firstName ?? '').trim();
    const lastName = String(body.lastName ?? '').trim();
    const email = String(body.email ?? '').trim().toLowerCase();
    const phone = String(body.phone ?? '').trim();
    const password = String(body.password ?? '');
    const confirmPassword = String(body.confirmPassword ?? '');

    if (!firstName || !lastName || !email || !password) {
      return new Response(
        JSON.stringify({ error: 'First name, last name, email, and password are required.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return new Response(JSON.stringify({ error: 'Please enter a valid email address.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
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
        JSON.stringify({ error: 'Passwords do not match.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const db = await getDb();
    const existing = await db.execute({
      sql: 'SELECT id FROM users WHERE email = ?',
      args: [email],
    });
    if (existing.rows.length > 0) {
      return new Response(
        JSON.stringify({ error: 'An account with this email already exists. Please sign in.' }),
        { status: 409, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const res = await db.execute({
      sql: 'INSERT INTO users (first_name, last_name, email, phone, password_hash) VALUES (?, ?, ?, ?, ?)',
      args: [firstName, lastName, email, phone, hashPassword(password)],
    });

    const userId = Number(res.lastInsertRowid);

    // Link any prior guest orders placed with this email to the new account
    await db.execute({
      sql: 'UPDATE orders SET user_id = ? WHERE lower(customer_email) = ? AND user_id IS NULL',
      args: [userId, email],
    });

    await createSession(userId, cookies);

    return new Response(
      JSON.stringify({
        ok: true,
        user: { id: userId, firstName, lastName, email, phone },
      }),
      { status: 201, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    console.error('Register error:', err);
    return new Response(JSON.stringify({ error: 'Could not create account right now.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
