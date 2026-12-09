import type { APIRoute } from 'astro';
import { getDb } from '@/lib/db';
import { getAdminAccess } from '@/lib/admin';
import { sendEtransferPaidEmail } from '@/lib/email';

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
      sql: `SELECT id, order_number, user_id, customer_email, customer_name,
                   shipping_address, fulfillment_method, pickup_note, total_cents, status
            FROM orders WHERE id = ?`,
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

    let paymentEmailSent = false;

    // When marking an Interac e-Transfer order as paid, activate matching paused subscriptions & notify customer
    if (prevStatus === 'awaiting_etransfer' && nextStatus === 'paid') {
      const itemsRes = await db.execute({
        sql: `SELECT product_slug, product_name, bag_size, grind_type, purchase_type,
                     frequency, quantity, line_total_cents
              FROM order_items WHERE order_id = ? ORDER BY id ASC`,
        args: [orderId],
      });

      if (existing.user_id !== null) {
        const subSlugs = new Set<string>();
        for (const row of itemsRes.rows) {
          if (String(row.purchase_type) === 'subscription') {
            subSlugs.add(String(row.product_slug));
          }
        }
        for (const slug of subSlugs) {
          await db.execute({
            sql: "UPDATE subscriptions SET status = 'active', updated_at = datetime('now') WHERE user_id = ? AND product_slug = ? AND status = 'paused'",
            args: [Number(existing.user_id), slug],
          });
        }
      }

      const customerEmail = String(existing.customer_email || '').trim();
      if (customerEmail) {
        const emailResult = await sendEtransferPaidEmail({
          orderNumber: String(existing.order_number),
          customerEmail,
          customerName: String(existing.customer_name || ''),
          fulfillmentMethod:
            String(existing.fulfillment_method || 'shipping') === 'pickup' ? 'pickup' : 'shipping',
          shippingAddress: String(existing.shipping_address || ''),
          pickupNote: String(existing.pickup_note || ''),
          totalCents: Number(existing.total_cents || 0),
          items: itemsRes.rows.map((row) => ({
            productName: String(row.product_name),
            bagSize: String(row.bag_size || '340g'),
            grindType: String(row.grind_type || 'whole-bean'),
            purchaseType: String(row.purchase_type || 'one_time'),
            frequency: row.frequency !== null ? String(row.frequency) : null,
            quantity: Number(row.quantity || 1),
            lineTotalCents: Number(row.line_total_cents || 0),
          })),
        });
        paymentEmailSent = emailResult.ok;
      }
    }

    return new Response(
      JSON.stringify({
        ok: true,
        id: orderId,
        orderNumber: String(existing.order_number),
        status: nextStatus,
        emailSent: paymentEmailSent,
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

export const DELETE: APIRoute = async ({ params, cookies }) => {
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
    const db = await getDb();
    const existingRes = await db.execute({
      sql: 'SELECT id, order_number, user_id, created_at FROM orders WHERE id = ?',
      args: [orderId],
    });

    if (existingRes.rows.length === 0) {
      return new Response(JSON.stringify({ error: 'Order not found.' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const existing = existingRes.rows[0];
    const orderNumber = String(existing.order_number);
    const userId = existing.user_id !== null ? Number(existing.user_id) : null;
    const orderCreatedAt = String(existing.created_at);

    // Locate any linked subscription rows created alongside this order (within +/- 15s)
    const linkedSubIds: number[] = [];
    if (userId !== null) {
      const subItemsRes = await db.execute({
        sql: `SELECT product_slug, bag_size, grind_type, frequency, quantity
              FROM order_items
              WHERE order_id = ? AND purchase_type = 'subscription'`,
        args: [orderId],
      });

      const usedIds = new Set<number>();
      for (const item of subItemsRes.rows) {
        const matchRes = await db.execute({
          sql: `SELECT id FROM subscriptions
                WHERE user_id = ?
                  AND product_slug = ?
                  AND bag_size = ?
                  AND grind_type = ?
                  AND bags_per_delivery = ?
                  AND ABS(strftime('%s', created_at) - strftime('%s', ?)) <= 15
                ORDER BY ABS(strftime('%s', created_at) - strftime('%s', ?)) ASC, id DESC`,
          args: [
            userId,
            String(item.product_slug),
            String(item.bag_size || '340g'),
            String(item.grind_type || 'whole-bean'),
            Number(item.quantity || 1),
            orderCreatedAt,
            orderCreatedAt,
          ],
        });

        for (const row of matchRes.rows) {
          const sid = Number(row.id);
          if (!usedIds.has(sid)) {
            usedIds.add(sid);
            linkedSubIds.push(sid);
            break;
          }
        }
      }
    }

    const statements = [
      ...linkedSubIds.map((sid) => ({
        sql: 'DELETE FROM subscriptions WHERE id = ?',
        args: [sid],
      })),
      {
        sql: 'DELETE FROM order_items WHERE order_id = ?',
        args: [orderId],
      },
      {
        sql: 'DELETE FROM orders WHERE id = ?',
        args: [orderId],
      },
    ];

    await db.batch(statements, 'write');

    return new Response(
      JSON.stringify({
        ok: true,
        id: orderId,
        orderNumber,
        deletedSubscriptions: linkedSubIds.length,
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (err) {
    console.error('Admin order delete error:', err);
    return new Response(JSON.stringify({ error: 'Could not delete order.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
