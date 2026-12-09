import type Stripe from 'stripe';
import type { Client, InStatement } from '@libsql/client';
import { generateOrderNumber, getNextRoastDate } from './db';
import { sendOrderConfirmationEmail, type EmailOrderItem } from './email';
import { mapStripeSubStatusToLocal } from './stripe';

export interface WebhookHandleResult {
  handled: boolean;
  duplicate?: boolean;
  retryable?: boolean;
  action?: string;
}

const TERMINAL_OR_FULFILLED_STATUSES = new Set(['roasted', 'shipped', 'delivered']);

function extractId(val: string | { id: string } | null | undefined): string | null {
  if (!val) return null;
  return typeof val === 'string' ? val : val.id ?? null;
}

function isoDateFromUnix(unixSeconds: number | null | undefined, fallbackFrequency = 'monthly'): string {
  if (typeof unixSeconds === 'number' && Number.isFinite(unixSeconds) && unixSeconds > 0) {
    return new Date(unixSeconds * 1000).toISOString().slice(0, 10);
  }
  return getNextRoastDate(fallbackFrequency);
}

/**
 * Processes a verified Stripe webhook event with:
 * - Atomic idempotency via `stripe_events`
 * - Fresh Stripe object retrieval (never trusting stale event snapshots)
 * - Compare-and-set status protection so out-of-order events cannot overwrite newer state
 * - Retryable error signaling if the local order row hasn't finished saving yet
 */
export async function processStripeWebhookEvent(params: {
  event: Stripe.Event;
  stripe: Stripe;
  db: Client;
  sendEmail?: typeof sendOrderConfirmationEmail;
}): Promise<WebhookHandleResult> {
  const { event, stripe, db } = params;
  const sendEmail = params.sendEmail ?? sendOrderConfirmationEmail;

  // 1. Check idempotency ledger first
  const seenRes = await db.execute({
    sql: 'SELECT event_id FROM stripe_events WHERE event_id = ?',
    args: [event.id],
  });
  if (seenRes.rows.length > 0) {
    return { handled: true, duplicate: true, action: 'skipped_duplicate' };
  }

  const markEventStmt: InStatement = {
    sql: 'INSERT OR IGNORE INTO stripe_events (event_id, event_type) VALUES (?, ?)',
    args: [event.id, event.type],
  };

  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded': {
      const rawSession = event.data.object as Stripe.Checkout.Session;
      const freshSession = await stripe.checkout.sessions.retrieve(rawSession.id);

      const metaOrderId = Number(freshSession.metadata?.order_id || freshSession.client_reference_id || 0);
      const orderRes =
        Number.isInteger(metaOrderId) && metaOrderId > 0
          ? await db.execute({ sql: 'SELECT * FROM orders WHERE id = ?', args: [metaOrderId] })
          : await db.execute({
              sql: 'SELECT * FROM orders WHERE stripe_session_id = ?',
              args: [freshSession.id],
            });

      const order = orderRes.rows[0];
      if (!order) {
        // Order may not have finished committing yet — signal 500 so Stripe retries
        return { handled: false, retryable: true, action: 'order_not_ready' };
      }

      const storedSessionId = order.stripe_session_id ? String(order.stripe_session_id) : null;
      if (storedSessionId && storedSessionId !== freshSession.id) {
        // Session mismatch — reject and do not corrupt the order
        return { handled: false, retryable: false, action: 'session_mismatch' };
      }

      const orderId = Number(order.id);
      const currentStatus = String(order.status || 'pending').toLowerCase();
      const paymentConfirmed =
        freshSession.payment_status === 'paid' ||
        freshSession.payment_status === 'no_payment_required';

      if (!paymentConfirmed) {
        await db.batch([markEventStmt], 'write');
        return { handled: true, action: 'awaiting_payment_confirmation' };
      }

      const stripeCustomerId = extractId(freshSession.customer);
      const stripePaymentIntentId = extractId(freshSession.payment_intent);
      const stripeSubscriptionId = extractId(freshSession.subscription);

      const statements: InStatement[] = [markEventStmt];

      // Compare-and-set: never downgrade orders already roasted/shipped/delivered
      const shouldTransitionToPaid = !TERMINAL_OR_FULFILLED_STATUSES.has(currentStatus) && currentStatus !== 'paid';
      if (shouldTransitionToPaid) {
        statements.push({
          sql: `UPDATE orders
                SET status = 'paid',
                    stripe_session_id = COALESCE(stripe_session_id, ?),
                    stripe_payment_intent_id = COALESCE(?, stripe_payment_intent_id),
                    stripe_subscription_id = COALESCE(?, stripe_subscription_id),
                    total_cents = COALESCE(?, total_cents)
                WHERE id = ? AND status IN ('pending', 'awaiting_etransfer')`,
          args: [
            freshSession.id,
            stripePaymentIntentId,
            stripeSubscriptionId,
            typeof freshSession.amount_total === 'number' && freshSession.amount_total > 0
              ? freshSession.amount_total
              : null,
            orderId,
          ],
        });
      } else {
        statements.push({
          sql: `UPDATE orders
                SET stripe_session_id = COALESCE(stripe_session_id, ?),
                    stripe_payment_intent_id = COALESCE(?, stripe_payment_intent_id),
                    stripe_subscription_id = COALESCE(?, stripe_subscription_id)
                WHERE id = ?`,
          args: [freshSession.id, stripePaymentIntentId, stripeSubscriptionId, orderId],
        });
      }

      const userId = order.user_id !== null ? Number(order.user_id) : null;
      if (userId && stripeCustomerId) {
        statements.push({
          sql: 'UPDATE users SET stripe_customer_id = COALESCE(stripe_customer_id, ?) WHERE id = ?',
          args: [stripeCustomerId, userId],
        });
      }

      const itemsRes = await db.execute({
        sql: 'SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC',
        args: [orderId],
      });

      // Provision local subscription records when Checkout created a Stripe Subscription
      if (freshSession.mode === 'subscription' && stripeSubscriptionId && userId) {
        const existingSubRes = await db.execute({
          sql: 'SELECT id FROM subscriptions WHERE stripe_subscription_id = ? LIMIT 1',
          args: [stripeSubscriptionId],
        });

        if (existingSubRes.rows.length === 0) {
          const freshSub = await stripe.subscriptions.retrieve(stripeSubscriptionId);
          const localStatus = mapStripeSubStatusToLocal(freshSub.status);
          const periodEnd =
            (freshSub as unknown as { current_period_end?: number }).current_period_end ??
            freshSub.items?.data?.[0]?.current_period_end;

          for (const item of itemsRes.rows) {
            if (String(item.purchase_type) !== 'subscription') continue;
            const freq = item.frequency ? String(item.frequency) : 'monthly';
            statements.push({
              sql: `INSERT INTO subscriptions (
                user_id, product_slug, product_name, bag_size, grind_type, frequency,
                bags_per_delivery, unit_price_cents, status, next_roast_date,
                stripe_subscription_id, stripe_customer_id, cancel_at_period_end
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              args: [
                userId,
                String(item.product_slug),
                String(item.product_name),
                String(item.bag_size || '340g'),
                String(item.grind_type || 'whole-bean'),
                freq,
                Number(item.quantity || 1),
                Number(item.unit_price_cents || 1980),
                localStatus,
                isoDateFromUnix(periodEnd, freq),
                stripeSubscriptionId,
                stripeCustomerId,
                freshSub.cancel_at_period_end ? 1 : 0,
              ],
            });
          }
        }
      }

      await db.batch(statements, 'write');

      // Send Brevo order confirmation email on first paid transition
      if (shouldTransitionToPaid) {
        const emailItems: EmailOrderItem[] = itemsRes.rows.map((row) => ({
          productName: String(row.product_name),
          bagSize: String(row.bag_size || '340g'),
          grindType: String(row.grind_type || 'whole-bean'),
          purchaseType: String(row.purchase_type || 'one_time'),
          frequency: row.frequency !== null ? String(row.frequency) : null,
          quantity: Number(row.quantity || 1),
          lineTotalCents: Number(row.line_total_cents || 0),
        }));

        await sendEmail({
          orderNumber: String(order.order_number),
          customerEmail: String(order.customer_email),
          customerName: String(order.customer_name || ''),
          fulfillmentMethod:
            String(order.fulfillment_method || 'shipping') === 'pickup' ? 'pickup' : 'shipping',
          shippingAddress:
            String(order.fulfillment_method || 'shipping') === 'pickup'
              ? undefined
              : String(order.shipping_address || ''),
          pickupNote: String(order.pickup_note || ''),
          paymentMethod: 'card',
          subtotalCents: Number(order.subtotal_cents || 0),
          shippingCents: Number(order.shipping_cents || 0),
          totalCents:
            typeof freshSession.amount_total === 'number' && freshSession.amount_total > 0
              ? freshSession.amount_total
              : Number(order.total_cents || 0),
          items: emailItems,
        });
      }

      return { handled: true, action: 'checkout_completed' };
    }

    case 'checkout.session.expired': {
      const rawSession = event.data.object as Stripe.Checkout.Session;
      const metaOrderId = Number(rawSession.metadata?.order_id || rawSession.client_reference_id || 0);
      const statements: InStatement[] = [markEventStmt];

      if (Number.isInteger(metaOrderId) && metaOrderId > 0) {
        statements.push({
          sql: "UPDATE orders SET status = 'cancelled' WHERE id = ? AND status = 'pending'",
          args: [metaOrderId],
        });
      } else {
        statements.push({
          sql: "UPDATE orders SET status = 'cancelled' WHERE stripe_session_id = ? AND status = 'pending'",
          args: [rawSession.id],
        });
      }

      await db.batch(statements, 'write');
      return { handled: true, action: 'checkout_expired' };
    }

    case 'customer.subscription.updated':
    case 'customer.subscription.deleted': {
      const rawSub = event.data.object as Stripe.Subscription;
      const freshSub = await stripe.subscriptions.retrieve(rawSub.id);
      const localStatus =
        event.type === 'customer.subscription.deleted'
          ? 'cancelled'
          : mapStripeSubStatusToLocal(freshSub.status);

      const firstItem = freshSub.items?.data?.[0];
      const nextQty = firstItem?.quantity && firstItem.quantity > 0 ? firstItem.quantity : null;
      const periodEnd =
        (freshSub as unknown as { current_period_end?: number }).current_period_end ??
        firstItem?.current_period_end;

      await db.batch(
        [
          markEventStmt,
          {
            sql: `UPDATE subscriptions
                  SET status = ?,
                      cancel_at_period_end = ?,
                      bags_per_delivery = COALESCE(?, bags_per_delivery),
                      next_roast_date = CASE WHEN ? = 'active' THEN ? ELSE next_roast_date END,
                      updated_at = datetime('now')
                  WHERE stripe_subscription_id = ?`,
            args: [
              localStatus,
              freshSub.cancel_at_period_end ? 1 : 0,
              nextQty,
              localStatus,
              isoDateFromUnix(periodEnd, 'monthly'),
              freshSub.id,
            ],
          },
        ],
        'write'
      );

      return { handled: true, action: `subscription_${localStatus}` };
    }

    case 'invoice.paid': {
      const rawInvoice = event.data.object as Stripe.Invoice;
      // Initial checkout invoice is already fulfilled by checkout.session.completed
      if (rawInvoice.billing_reason !== 'subscription_cycle') {
        await db.batch([markEventStmt], 'write');
        return { handled: true, action: 'invoice_initial_skipped' };
      }

      const freshInvoice = await stripe.invoices.retrieve(rawInvoice.id);
      const invoiceSubId = extractId(
        (freshInvoice as unknown as { subscription?: string | { id: string } | null }).subscription ??
          (freshInvoice as unknown as { parent?: { subscription_details?: { subscription?: string | { id: string } } } })
            .parent?.subscription_details?.subscription
      );

      if (!invoiceSubId) {
        await db.batch([markEventStmt], 'write');
        return { handled: true, action: 'invoice_no_subscription' };
      }

      const subRes = await db.execute({
        sql: `SELECT s.*, u.email AS user_email, u.first_name, u.last_name
              FROM subscriptions s
              JOIN users u ON u.id = s.user_id
              WHERE s.stripe_subscription_id = ?`,
        args: [invoiceSubId],
      });

      if (subRes.rows.length === 0) {
        await db.batch([markEventStmt], 'write');
        return { handled: true, action: 'invoice_subscription_not_found' };
      }

      const freshSub = await stripe.subscriptions.retrieve(invoiceSubId);
      const firstSub = subRes.rows[0];
      const orderNumber = generateOrderNumber();
      const totalCents = Number(freshInvoice.amount_paid || 0);
      const subtotalCents = subRes.rows.reduce(
        (sum, s) => sum + Number(s.unit_price_cents) * Number(s.bags_per_delivery),
        0
      );
      const shippingCents = Math.max(0, totalCents - subtotalCents);
      const fulfillmentMethod =
        freshSub.metadata?.fulfillment_method === 'pickup' ? 'pickup' : 'shipping';
      const pickupNote = String(freshSub.metadata?.pickup_note || '');
      const shippingAddress =
        fulfillmentMethod === 'pickup'
          ? pickupNote
            ? `Local Etobicoke Pickup — ${pickupNote}`
            : 'Local Etobicoke Pickup'
          : freshInvoice.customer_address
            ? [
                freshInvoice.customer_address.line1,
                freshInvoice.customer_address.city,
                freshInvoice.customer_address.state,
                freshInvoice.customer_address.postal_code,
              ]
                .filter(Boolean)
                .join(', ')
            : 'Subscription Renewal Delivery';

      const orderRes = await db.execute({
        sql: `INSERT INTO orders (
          order_number, user_id, customer_email, customer_name, shipping_address,
          fulfillment_method, pickup_note, order_type, payment_mode, status,
          stripe_subscription_id, idempotency_key, subtotal_cents, shipping_cents, total_cents
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'subscription', 'stripe', 'paid', ?, ?, ?, ?, ?)`,
        args: [
          orderNumber,
          Number(firstSub.user_id),
          String(firstSub.user_email),
          `${firstSub.first_name} ${firstSub.last_name}`.trim(),
          shippingAddress,
          fulfillmentMethod,
          pickupNote,
          invoiceSubId,
          `inv_${freshInvoice.id}`,
          subtotalCents,
          shippingCents,
          totalCents || subtotalCents,
        ],
      });

      const orderId = Number(orderRes.lastInsertRowid);
      const periodEnd =
        (freshSub as unknown as { current_period_end?: number }).current_period_end ??
        freshSub.items?.data?.[0]?.current_period_end;

      const statements: InStatement[] = [
        markEventStmt,
        {
          sql: `UPDATE subscriptions
                SET status = 'active',
                    next_roast_date = ?,
                    updated_at = datetime('now')
                WHERE stripe_subscription_id = ?`,
          args: [isoDateFromUnix(periodEnd, String(firstSub.frequency || 'monthly')), invoiceSubId],
        },
        ...subRes.rows.map((s) => ({
          sql: `INSERT INTO order_items (
            order_id, product_slug, product_name, bag_size, grind_type, purchase_type,
            frequency, quantity, unit_price_cents, line_total_cents
          ) VALUES (?, ?, ?, ?, ?, 'subscription', ?, ?, ?, ?)`,
          args: [
            orderId,
            String(s.product_slug),
            String(s.product_name),
            String(s.bag_size || '340g'),
            String(s.grind_type || 'whole-bean'),
            String(s.frequency || 'monthly'),
            Number(s.bags_per_delivery || 1),
            Number(s.unit_price_cents || 1980),
            Number(s.unit_price_cents || 1980) * Number(s.bags_per_delivery || 1),
          ],
        })),
      ];

      await db.batch(statements, 'write');
      return { handled: true, action: 'renewal_order_created' };
    }

    case 'invoice.payment_failed': {
      const rawInvoice = event.data.object as Stripe.Invoice;
      const invoiceSubId = extractId(
        (rawInvoice as unknown as { subscription?: string | { id: string } | null }).subscription ??
          (rawInvoice as unknown as { parent?: { subscription_details?: { subscription?: string | { id: string } } } })
            .parent?.subscription_details?.subscription
      );

      const statements: InStatement[] = [markEventStmt];
      if (invoiceSubId) {
        const freshSub = await stripe.subscriptions.retrieve(invoiceSubId);
        statements.push({
          sql: `UPDATE subscriptions
                SET status = ?, updated_at = datetime('now')
                WHERE stripe_subscription_id = ?`,
          args: [mapStripeSubStatusToLocal(freshSub.status), invoiceSubId],
        });
      }
      await db.batch(statements, 'write');
      return { handled: true, action: 'invoice_payment_failed_synced' };
    }

    default: {
      await db.batch([markEventStmt], 'write');
      return { handled: true, action: 'ignored_event' };
    }
  }
}
