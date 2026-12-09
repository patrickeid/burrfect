import type { APIRoute } from 'astro';
import { getDb, generateOrderNumber, getInteracEmail, getNextRoastDate } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { sendOrderConfirmationEmail } from '@/lib/email';
import {
  calculateShippingCents,
  getProductBySlug,
  getSubscriptionPriceCents,
} from '@/i18n';

interface CheckoutItemInput {
  slug: string;
  bagSize?: '340g' | '1kg';
  grindType?: string;
  purchaseType?: 'one_time' | 'subscription';
  frequency?: 'monthly' | 'biweekly' | 'weekly';
  quantity?: number;
}

const VALID_GRINDS = new Set(['whole-bean', 'espresso', 'pourover', 'drip', 'french-press']);
const VALID_FREQS = new Set(['monthly', 'biweekly', 'weekly']);

export const POST: APIRoute = async ({ request, cookies }) => {
  try {
    const user = await getSessionUser(cookies);
    const body = await request.json();
    const rawItems: CheckoutItemInput[] = Array.isArray(body.items) ? body.items : [];

    if (rawItems.length === 0) {
      return new Response(JSON.stringify({ error: 'Your coffee bag is empty.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const customerEmail = (user?.email ?? String(body.email ?? '').trim()).toLowerCase();
    const customerName =
      user ? `${user.firstName} ${user.lastName}`.trim() : String(body.customerName ?? '').trim();

    const fulfillmentMethod: 'pickup' | 'shipping' =
      body.fulfillmentMethod === 'pickup' ? 'pickup' : 'shipping';
    const paymentMethod: 'etransfer' | 'card' =
      body.paymentMethod === 'etransfer' ? 'etransfer' : 'card';

    const pickupNote = String(body.pickupNote ?? '').trim().slice(0, 240);
    const rawShippingAddress = String(body.shippingAddress ?? '').trim().slice(0, 300);

    if (!customerEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
      return new Response(
        JSON.stringify({ error: 'Please sign in or enter a valid email address for checkout.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (fulfillmentMethod === 'shipping' && !rawShippingAddress) {
      return new Response(
        JSON.stringify({
          error: 'Please enter a delivery address for Canadian shipping, or choose Free Local Etobicoke Pickup.',
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const shippingAddress =
      fulfillmentMethod === 'pickup'
        ? pickupNote
          ? `Local Etobicoke Pickup — ${pickupNote}`
          : 'Local Etobicoke Pickup'
        : rawShippingAddress;

    const validatedItems = [];
    let subtotalCents = 0;
    let hasSub = false;
    let hasOneTime = false;

    for (const item of rawItems) {
      const product = getProductBySlug(String(item.slug ?? ''));
      if (!product || product.status !== 'active') {
        return new Response(
          JSON.stringify({ error: `Item "${item.slug}" is not currently available for purchase.` }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      }

      const bagSize: '340g' | '1kg' = item.bagSize === '1kg' ? '1kg' : '340g';
      const grindType = VALID_GRINDS.has(String(item.grindType)) ? String(item.grindType) : 'whole-bean';
      const purchaseType: 'one_time' | 'subscription' =
        item.purchaseType === 'subscription' ? 'subscription' : 'one_time';
      const frequency =
        purchaseType === 'subscription'
          ? VALID_FREQS.has(String(item.frequency))
            ? String(item.frequency)
            : 'monthly'
          : null;
      const quantity = Math.max(1, Math.min(20, Math.floor(Number(item.quantity) || 1)));

      const unitPriceCents =
        purchaseType === 'subscription'
          ? getSubscriptionPriceCents(product, bagSize)
          : bagSize === '1kg'
            ? product.price1kgCents
            : product.priceCents;

      const lineTotalCents = unitPriceCents * quantity;
      subtotalCents += lineTotalCents;

      if (purchaseType === 'subscription') hasSub = true;
      else hasOneTime = true;

      validatedItems.push({
        product,
        bagSize,
        grindType,
        purchaseType,
        frequency,
        quantity,
        unitPriceCents,
        lineTotalCents,
      });
    }

    const orderType = hasSub && hasOneTime ? 'mixed' : hasSub ? 'subscription' : 'one_time';
    const shippingCents = fulfillmentMethod === 'pickup' ? 0 : calculateShippingCents(subtotalCents);
    const totalCents = subtotalCents + shippingCents;
    const interacEmail = getInteracEmail();

    // Stripe-ready branch: only used for card payments when STRIPE_SECRET_KEY is configured
    const stripeKey = process.env.STRIPE_SECRET_KEY || import.meta.env?.STRIPE_SECRET_KEY;
    if (paymentMethod === 'card' && stripeKey && !body.forceDemo) {
      const siteUrl = process.env.PUBLIC_SITE_URL || import.meta.env?.PUBLIC_SITE_URL || new URL(request.url).origin;
      const params = new URLSearchParams();
      params.set('mode', hasSub ? 'subscription' : 'payment');
      params.set('customer_email', customerEmail);
      params.set('success_url', `${siteUrl}/account?checkout=stripe_success&session_id={CHECKOUT_SESSION_ID}`);
      params.set('cancel_url', `${siteUrl}/shop?checkout=cancelled`);
      params.set('metadata[fulfillment_method]', fulfillmentMethod);
      if (pickupNote) params.set('metadata[pickup_note]', pickupNote);

      validatedItems.forEach((line, idx) => {
        params.set(`line_items[${idx}][quantity]`, String(line.quantity));
        params.set(`line_items[${idx}][price_data][currency]`, 'cad');
        params.set(`line_items[${idx}][price_data][unit_amount]`, String(line.unitPriceCents));
        params.set(
          `line_items[${idx}][price_data][product_data][name]`,
          `${line.product.name} (${line.bagSize}, ${line.grindType})`
        );
        if (hasSub && line.purchaseType === 'subscription') {
          const interval = line.frequency === 'weekly' || line.frequency === 'biweekly' ? 'week' : 'month';
          const count = line.frequency === 'biweekly' ? '2' : '1';
          params.set(`line_items[${idx}][price_data][recurring][interval]`, interval);
          params.set(`line_items[${idx}][price_data][recurring][interval_count]`, count);
        }
      });

      if (shippingCents > 0) {
        const sIdx = validatedItems.length;
        params.set(`line_items[${sIdx}][quantity]`, '1');
        params.set(`line_items[${sIdx}][price_data][currency]`, 'cad');
        params.set(`line_items[${sIdx}][price_data][unit_amount]`, String(shippingCents));
        params.set(
          `line_items[${sIdx}][price_data][product_data][name]`,
          'Standard Canadian Shipping (Free on orders over $100)'
        );
        if (hasSub) {
          const firstSub = validatedItems.find((l) => l.purchaseType === 'subscription');
          const interval =
            firstSub?.frequency === 'weekly' || firstSub?.frequency === 'biweekly' ? 'week' : 'month';
          const count = firstSub?.frequency === 'biweekly' ? '2' : '1';
          params.set(`line_items[${sIdx}][price_data][recurring][interval]`, interval);
          params.set(`line_items[${sIdx}][price_data][recurring][interval_count]`, count);
        }
      }

      const stripeResp = await fetch('https://api.stripe.com/v1/checkout/sessions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${stripeKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
      });

      const stripeData = await stripeResp.json();
      if (!stripeResp.ok || !stripeData.url) {
        return new Response(
          JSON.stringify({
            error: stripeData?.error?.message || 'Stripe Checkout session failed.',
          }),
          { status: 502, headers: { 'Content-Type': 'application/json' } }
        );
      }

      return new Response(
        JSON.stringify({
          ok: true,
          mode: 'stripe',
          checkoutUrl: stripeData.url,
          sessionId: stripeData.id,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Interac e-Transfer or Demo / Direct Order — persists directly into Turso / SQLite
    const db = await getDb();
    const orderNumber = generateOrderNumber();
    const paymentMode = paymentMethod === 'etransfer' ? 'etransfer' : 'demo';
    const orderStatus = paymentMethod === 'etransfer' ? 'awaiting_etransfer' : 'paid';

    const orderRes = await db.execute({
      sql: `INSERT INTO orders (
        order_number, user_id, customer_email, customer_name, shipping_address,
        fulfillment_method, pickup_note, order_type, payment_mode, status,
        subtotal_cents, shipping_cents, total_cents
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        orderNumber,
        user?.id ?? null,
        customerEmail,
        customerName || customerEmail.split('@')[0],
        shippingAddress,
        fulfillmentMethod,
        pickupNote,
        orderType,
        paymentMode,
        orderStatus,
        subtotalCents,
        shippingCents,
        totalCents,
      ],
    });

    const orderId = Number(orderRes.lastInsertRowid);
    const statements = [];
    let createdSubscriptions = 0;

    for (const line of validatedItems) {
      statements.push({
        sql: `INSERT INTO order_items (
          order_id, product_slug, product_name, bag_size, grind_type, purchase_type,
          frequency, quantity, unit_price_cents, line_total_cents
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          orderId,
          line.product.slug,
          line.product.name,
          line.bagSize,
          line.grindType,
          line.purchaseType,
          line.frequency,
          line.quantity,
          line.unitPriceCents,
          line.lineTotalCents,
        ],
      });

      if (line.purchaseType === 'subscription' && user) {
        statements.push({
          sql: `INSERT INTO subscriptions (
            user_id, product_slug, product_name, bag_size, grind_type, frequency,
            bags_per_delivery, unit_price_cents, status, next_roast_date
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          args: [
            user.id,
            line.product.slug,
            line.product.name,
            line.bagSize,
            line.grindType,
            line.frequency ?? 'monthly',
            line.quantity,
            line.unitPriceCents,
            paymentMethod === 'etransfer' ? 'paused' : 'active',
            getNextRoastDate(line.frequency ?? 'monthly'),
          ],
        });
        createdSubscriptions += 1;
      }
    }

    if (statements.length > 0) {
      await db.batch(statements, 'write');
    }

    const resolvedCustomerName = customerName || customerEmail.split('@')[0];
    const emailResult = await sendOrderConfirmationEmail({
      orderNumber,
      customerEmail,
      customerName: resolvedCustomerName,
      fulfillmentMethod,
      shippingAddress: fulfillmentMethod === 'pickup' ? undefined : shippingAddress,
      pickupNote,
      paymentMethod,
      subtotalCents,
      shippingCents,
      totalCents,
      items: validatedItems.map((line) => ({
        productName: line.product.name,
        bagSize: line.bagSize,
        grindType: line.grindType,
        purchaseType: line.purchaseType,
        frequency: line.frequency,
        quantity: line.quantity,
        lineTotalCents: line.lineTotalCents,
      })),
    });

    return new Response(
      JSON.stringify({
        ok: true,
        mode: paymentMode,
        orderId,
        orderNumber,
        status: orderStatus,
        fulfillmentMethod,
        pickupNote,
        paymentMethod,
        interacEmail,
        emailSent: emailResult.ok,
        subtotalCents,
        shippingCents,
        totalCents,
        createdSubscriptions,
        signedIn: Boolean(user),
        redirectUrl: user ? `/account?order=${encodeURIComponent(orderNumber)}` : null,
      }),
      { status: 201, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    console.error('Checkout error:', err);
    return new Response(JSON.stringify({ error: 'Could not complete checkout right now.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
