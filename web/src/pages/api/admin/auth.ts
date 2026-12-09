import type { APIRoute } from 'astro';
import {
  clearAdminAuthCookie,
  hasAdminPassword,
  setAdminAuthCookie,
  verifyAdminPassword,
} from '@/lib/admin';

export const POST: APIRoute = async ({ request, cookies }) => {
  if (!hasAdminPassword()) {
    return new Response(
      JSON.stringify({ error: 'Admin password fallback is not configured on this server.' }),
      {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }

  try {
    const body = await request.json();
    const password = String(body?.password ?? '');
    if (!verifyAdminPassword(password)) {
      return new Response(JSON.stringify({ error: 'Invalid admin password.' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    setAdminAuthCookie(cookies);
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch {
    return new Response(JSON.stringify({ error: 'Could not verify admin password.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};

export const DELETE: APIRoute = async ({ cookies }) => {
  clearAdminAuthCookie(cookies);
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
