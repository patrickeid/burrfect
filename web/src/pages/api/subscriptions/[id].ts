import type { APIRoute } from 'astro';
import { getDb, getNextRoastDate, type SubscriptionRow } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

const VALID_STATUSES = new Set(['active', 'paused', 'cancelled']);
const VALID_FREQS = new Set(['monthly', 'biweekly', 'weekly']);
const VALID_GRINDS = new Set(['whole-bean', 'espresso', 'pourover', 'drip', 'french-press']);

export const PATCH: APIRoute = async ({ params, request, cookies }) => {
  const user = await getSessionUser(cookies);
  if (!user) {
    return new Response(JSON.stringify({ error: 'Please sign in to manage subscriptions.' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const subId = Number(params.id);
  if (!Number.isInteger(subId) || subId <= 0) {
    return new Response(JSON.stringify({ error: 'Invalid subscription ID.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const db = await getDb();
    const existingRes = await db.execute({
      sql: 'SELECT * FROM subscriptions WHERE id = ? AND user_id = ?',
      args: [subId, user.id],
    });
    const existing = existingRes.rows[0] as unknown as SubscriptionRow | undefined;

    if (!existing) {
      return new Response(JSON.stringify({ error: 'Subscription not found.' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const body = await request.json();
    const nextStatus =
      body.status && VALID_STATUSES.has(body.status) ? String(body.status) : String(existing.status);
    const nextFreq =
      body.frequency && VALID_FREQS.has(body.frequency)
        ? String(body.frequency)
        : String(existing.frequency);
    const nextGrind =
      body.grindType && VALID_GRINDS.has(body.grindType)
        ? String(body.grindType)
        : String(existing.grind_type);
    const nextRoastDate =
      nextStatus === 'active' &&
      (String(existing.status) !== 'active' || nextFreq !== String(existing.frequency))
        ? getNextRoastDate(nextFreq)
        : String(existing.next_roast_date);

    await db.execute({
      sql: `UPDATE subscriptions
            SET status = ?, frequency = ?, grind_type = ?, next_roast_date = ?, updated_at = datetime('now')
            WHERE id = ? AND user_id = ?`,
      args: [nextStatus, nextFreq, nextGrind, nextRoastDate, subId, user.id],
    });

    const updatedRes = await db.execute({
      sql: 'SELECT * FROM subscriptions WHERE id = ? AND user_id = ?',
      args: [subId, user.id],
    });

    return new Response(JSON.stringify({ ok: true, subscription: updatedRes.rows[0] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('Subscription update error:', err);
    return new Response(JSON.stringify({ error: 'Could not update subscription.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
