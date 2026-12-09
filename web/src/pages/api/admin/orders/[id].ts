import type { APIRoute } from 'astro';
import { getDb } from '@/lib/db';
import { getAdminAccess } from '@/lib/admin';

const VALID_ORDER_STATUSES = new Set([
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
      sql: 'SELECT id, order_number FROM orders WHERE id = ?',
      args: [orderId],
    });

    if (existingRes.rows.length === 0) {
      return new Response(JSON.stringify({ error: 'Order not found.' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    await db.execute({
      sql: 'UPDATE orders SET status = ? WHERE id = ?',
      args: [nextStatus, orderId],
    });

    return new Response(
      JSON.stringify({
        ok: true,
        id: orderId,
        orderNumber: String(existingRes.rows[0].order_number),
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
