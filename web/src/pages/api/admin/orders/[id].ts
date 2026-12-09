import type { APIRoute } from 'astro';
import { getDb } from '@/lib/db';
import { getAdminAccess } from '@/lib/admin';

const VALID_ORDER_STATUSES = new Set([
  'awaiting_etransfer',
  'pending',
  'paid',
  'roasted',
  'shipped',
  'delivered',
  'cancelled',
]);

export const PATCH: APIRoute = async ({ params, request, cookies }) => {
  const { authorized } = await getAdminAccess(cookies);
  if (!authorized) {
    return new Response(JSON.stringify({ error: 'Admin access required.' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const orderId = Number(params.id);
  if (!Number.isInteger(orderId) || orderId <= 0) {
    return new Response(JSON.stringify({ error: 'Invalid order ID.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = await request.json();
    const nextStatus = String(body?.status ?? '').trim().toLowerCase();

    if (!VALID_ORDER_STATUSES.has(nextStatus)) {
      return new Response(JSON.stringify({ error: 'Invalid order status.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const db = await getDb();
    const existingRes = await db.execute({
      sql: 'SELECT id, order_number, user_id, status FROM orders WHERE id = ?',
      args: [orderId],
    });

    if (existingRes.rows.length === 0) {
      return new Response(JSON.stringify({ error: 'Order not found.' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const existing = existingRes.rows[0];
    const prevStatus = String(existing.status || '').toLowerCase();

    await db.execute({
      sql: 'UPDATE orders SET status = ? WHERE id = ?',
      args: [nextStatus, orderId],
    });

    // When marking an Interac e-Transfer subscription order as paid, activate matching paused subscriptions
    if (prevStatus === 'awaiting_etransfer' && nextStatus === 'paid' && existing.user_id !== null) {
      const subItemsRes = await db.execute({
        sql: "SELECT DISTINCT product_slug FROM order_items WHERE order_id = ? AND purchase_type = 'subscription'",
        args: [orderId],
      });
      for (const row of subItemsRes.rows) {
        await db.execute({
          sql: "UPDATE subscriptions SET status = 'active', updated_at = datetime('now') WHERE user_id = ? AND product_slug = ? AND status = 'paused'",
          args: [Number(existing.user_id), String(row.product_slug)],
        });
      }
    }

    return new Response(
      JSON.stringify({
        ok: true,
        id: orderId,
        orderNumber: String(existing.order_number),
        status: nextStatus,
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (err) {
    console.error('Admin order status update error:', err);
    return new Response(JSON.stringify({ error: 'Could not update order status.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
