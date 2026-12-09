import type { APIRoute } from 'astro';
import { destroySession } from '@/lib/auth';
import { clearAdminAuthCookie } from '@/lib/admin';

export const POST: APIRoute = async ({ cookies }) => {
  await destroySession(cookies);
  clearAdminAuthCookie(cookies);
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
