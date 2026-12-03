import type { APIRoute } from 'astro';
import { getDb } from '@/lib/db';

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const email = String(body.email ?? '').trim().toLowerCase();
    const interest = String(body.interest ?? 'roast-list').trim();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return new Response(JSON.stringify({ error: 'Please enter a valid email address.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const db = await getDb();
    await db.execute({
      sql: 'INSERT INTO newsletter_subscribers (email, interest) VALUES (?, ?) ON CONFLICT(email) DO UPDATE SET interest = excluded.interest',
      args: [email, interest],
    });

    return new Response(
      JSON.stringify({
        ok: true,
        message: "You're on the BurrFect roast list — we'll notify you as soon as fresh seasonal lots drop.",
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    console.error('Newsletter error:', err);
    return new Response(JSON.stringify({ error: 'Could not subscribe right now.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
