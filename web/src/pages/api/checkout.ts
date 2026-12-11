import type { APIRoute } from 'astro';
import type Stripe from 'stripe';
import { getDb, generateOrderNumber, getInteracEmail, getNextRoastDate, getStockOverrides } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { sendOrderConfirmationEmail } from '@/lib/email';
import {
  findCatalogSubscriptionPriceId,
  getOrCreateStripeCustomer,
  getSiteOrigin,
  getStripeClient,
  isStripeAutomaticTaxEnabled,
  isStripeConfigured,
} from '@/lib/stripe';
import {
  calculateShippingCents,
  getBundleBySlug,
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

    const stockOverrides = await getStockOverrides();
    const validatedItems = [];
    let subtotalCents = 0;
    let hasSub = false;
    let hasOneTime = false;

    for (const item of rawItems) {
      const slug = String(item.slug ?? '');
      const grindType = VALID_GRINDS.has(String(item.grindType)) ? String(item.grindType) : 'whole-bean';
      const quantity = Math.max(1, Math.min(20, Math.floor(Number(item.quantity) || 1)));

      const product = getProductBySlug(slug);
      if (product) {
        const effectiveStock = stockOverrides[product.slug] ?? product.stockStatus;
        if (product.status !== 'active' || effectiveStock === 'out_of_stock') {
          return new Response(
            JSON.stringify({ error: `Item "${product.name}" is currently sold out or unavailable.` }),
            { status: 400, headers: { 'Content-Type': 'application/json' } }
          );
        }

        const bagSize: '340g' | '1kg' = item.bagSize === '1kg' ? '1kg' : '340g';
        const purchaseType: 'one_time' | 'subscription' =
          item.purchaseType === 'subscription' ? 'subscription' : 'one_time';
        const frequency =
          purchaseType === 'subscription'
            ? VALID_FREQS.has(String(item.frequency))
              ? String(item.frequency)
              : 'monthly'
            : null;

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
          product: { slug: product.slug, name: product.name },
          bagSize,
          grindType,
          purchaseType,
          frequency,
          quantity,
          unitPriceCents,
          lineTotalCents,
        });
        continue;
      }

      const bundle = getBundleBySlug(slug);
      if (bundle) {
        const unitPriceCents = bundle.priceCents;
        const lineTotalCents = unitPriceCents * quantity;
        subtotalCents += lineTotalCents;
        hasOneTime = true;

        validatedItems.push({
          product: { slug: bundle.slug, name: bundle.name },
          bagSize: bundle.bagWeight,
          grindType,
          purchaseType: 'one_time' as const,
          frequency: null,
          quantity,
          unitPriceCents,
          lineTotalCents,
        });
        continue;
      }

      return new Response(
        JSON.stringify({ error: `Item "${slug}" is not currently available for purchase.` }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const orderType = hasSub && hasOneTime ? 'mixed' : hasSub ? 'subscription' : 'one_time';
    const shippingCents = fulfillmentMethod === 'pickup' ? 0 : calculateShippingCents(subtotalCents);
    const totalCents = subtotalCents + shippingCents;
    const interacEmail = getInteracEmail();
    const resolvedCustomerName = customerName || customerEmail.split('@')[0];
    const db = await getDb();

    // Require Stripe for card checkout in production so unconfigured keys never create fake paid orders
    if (paymentMethod === 'card' && !isStripeConfigured() && process.env.VERCEL) {
      return new Response(
        JSON.stringify({
          error: 'Card checkout is temporarily unavailable. Please select Interac e-Transfer to place your order.',
        }),
        { status: 503, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Stripe Checkout Session branch (official SDK + durable pending order + idempotency key)
    if (paymentMethod === 'card' && isStripeConfigured()) {
      const stripe = getStripeClient();
      const siteUrl = getSiteOrigin(request.url);
      const clientIdemKey = String(body.idempotencyKey ?? '').trim().slice(0, 120);

      // Replay existing session if client retried with the same idempotency key
      if (clientIdemKey) {
        const existingRes = await db.execute({
          sql: 'SELECT id, order_number, stripe_session_id FROM orders WHERE idempotency_key = ? LIMIT 1',
          args: [clientIdemKey],
        });
        const existingOrder = existingRes.rows[0];
        if (existingOrder?.stripe_session_id) {
          const existingSession = await stripe.checkout.sessions.retrieve(
            String(existingOrder.stripe_session_id)
          );
          if (existingSession.url) {
            return new Response(
              JSON.stringify({
                ok: true,
                mode: 'stripe',
                orderId: Number(existingOrder.id),
                orderNumber: String(existingOrder.order_number),
                checkoutUrl: existingSession.url,
                sessionId: existingSession.id,
              }),
              { status: 200, headers: { 'Content-Type': 'application/json' } }
            );
          }
        }
      }

      const orderNumber = generateOrderNumber();
      const idempotencyKey = clientIdemKey || `checkout_${orderNumber}`;

      // 1. Record durable pending order + line items BEFORE calling Stripe
      const orderRes = await db.execute({
        sql: `INSERT INTO orders (
          order_number, user_id, customer_email, customer_name, shipping_address,
          fulfillment_method, pickup_note, order_type, payment_mode, status,
          idempotency_key, subtotal_cents, shipping_cents, total_cents
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'stripe', 'pending', ?, ?, ?, ?)`,
        args: [
          orderNumber,
          user?.id ?? null,
          customerEmail,
          resolvedCustomerName,
          shippingAddress,
          fulfillmentMethod,
          pickupNote,
          orderType,
          idempotencyKey,
          subtotalCents,
          shippingCents,
          totalCents,
        ],
      });

      const orderId = Number(orderRes.lastInsertRowid);
      await db.batch(
        validatedItems.map((line) => ({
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
        })),
        'write'
      );

      try {
        const stripeCustomerId = user
          ? await getOrCreateStripeCustomer({ stripe, db, user })
          : null;

        const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [];

        for (const line of validatedItems) {
          if (line.purchaseType === 'subscription') {
            const catalogPriceId = await findCatalogSubscriptionPriceId(
              stripe,
              line.product.slug,
              line.bagSize,
              line.frequency
            );
            if (catalogPriceId) {
              lineItems.push({
                price: catalogPriceId,
                quantity: line.quantity,
              });
              continue;
            }

            const interval: 'week' | 'month' =
              line.frequency === 'weekly' || line.frequency === 'biweekly' ? 'week' : 'month';
            const intervalCount = line.frequency === 'biweekly' ? 2 : 1;

            lineItems.push({
              quantity: line.quantity,
              price_data: {
                currency: 'cad',
                unit_amount: line.unitPriceCents,
                tax_behavior: 'exclusive',
                recurring: {
                  interval,
                  interval_count: intervalCount,
                },
                product_data: {
                  name: `${line.product.name} (${line.bagSize}, ${line.grindType})`,
                  metadata: {
                    slug: line.product.slug,
                    bag_size: line.bagSize,
                    grind_type: line.grindType,
                  },
                },
              },
            });
          } else {
            lineItems.push({
              quantity: line.quantity,
              price_data: {
                currency: 'cad',
                unit_amount: line.unitPriceCents,
                tax_behavior: 'exclusive',
                product_data: {
                  name: `${line.product.name} (${line.bagSize}, ${line.grindType})`,
                  metadata: {
                    slug: line.product.slug,
                    bag_size: line.bagSize,
                    grind_type: line.grindType,
                  },
                },
              },
            });
          }
        }

        const sessionParams: Stripe.Checkout.SessionCreateParams = {
          mode: hasSub ? 'subscription' : 'payment',
          line_items: lineItems,
          client_reference_id: String(orderId),
          allow_promotion_codes: true,
          success_url: `${siteUrl}/account?checkout=stripe_success&order=${encodeURIComponent(orderNumber)}&session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `${siteUrl}/shop?checkout=cancelled&order=${encodeURIComponent(orderNumber)}`,
          metadata: {
            order_id: String(orderId),
            order_number: orderNumber,
            user_id: user ? String(user.id) : '',
            fulfillment_method: fulfillmentMethod,
            pickup_note: pickupNote,
          },
        };

        if (stripeCustomerId) {
          sessionParams.customer = stripeCustomerId;
          sessionParams.customer_update = { address: 'auto', name: 'auto' };
        } else {
          sessionParams.customer_email = customerEmail;
          if (!hasSub) {
            sessionParams.customer_creation = 'always';
          }
        }

        if (isStripeAutomaticTaxEnabled()) {
          sessionParams.automatic_tax = { enabled: true };
        }

        if (hasSub) {
          sessionParams.subscription_data = {
            metadata: {
              order_id: String(orderId),
              order_number: orderNumber,
              user_id: user ? String(user.id) : '',
              fulfillment_method: fulfillmentMethod,
              pickup_note: pickupNote,
            },
          };

          // In subscription mode, include shipping as a recurring line item when applicable
          if (shippingCents > 0) {
            const firstSub = validatedItems.find((l) => l.purchaseType === 'subscription');
            const interval: 'week' | 'month' =
              firstSub?.frequency === 'weekly' || firstSub?.frequency === 'biweekly' ? 'week' : 'month';
            const intervalCount = firstSub?.frequency === 'biweekly' ? 2 : 1;
            lineItems.push({
              quantity: 1,
              price_data: {
                currency: 'cad',
                unit_amount: shippingCents,
                tax_behavior: 'exclusive',
                recurring: {
                  interval,
                  interval_count: intervalCount,
                },
                product_data: {
                  name: 'Canadian Standard Shipping (Free over $100)',
                },
              },
            });
          }
        } else if (shippingCents > 0) {
          sessionParams.shipping_options = [
            {
              shipping_rate_data: {
                type: 'fixed_amount',
                fixed_amount: {
                  amount: shippingCents,
                  currency: 'cad',
                },
                display_name: 'Canadian Standard Shipping (Free over $100)',
              },
            },
          ];
        } else if (fulfillmentMethod === 'pickup') {
          sessionParams.shipping_options = [
            {
              shipping_rate_data: {
                type: 'fixed_amount',
                fixed_amount: {
                  amount: 0,
                  currency: 'cad',
                },
                display_name: 'Local Etobicoke Pickup (Free)',
              },
            },
          ];
        }

        const session = await stripe.checkout.sessions.create(sessionParams, {
          idempotencyKey: `cs_${idempotencyKey}`,
        });

        if (!session.url) {
          throw new Error('Stripe did not return a hosted checkout URL.');
        }

        // 2. Store Stripe Checkout Session ID immediately upon creation
        await db.execute({
          sql: 'UPDATE orders SET stripe_session_id = ? WHERE id = ?',
          args: [session.id, orderId],
        });

        return new Response(
          JSON.stringify({
            ok: true,
            mode: 'stripe',
            orderId,
            orderNumber,
            checkoutUrl: session.url,
            sessionId: session.id,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      } catch (stripeErr) {
        console.error('Stripe Checkout Session creation failed:', stripeErr);
        // Clean up orphaned pending order if Stripe rejected the call before creating a session
        await db
          .batch(
            [
              { sql: 'DELETE FROM order_items WHERE order_id = ?', args: [orderId] },
              { sql: 'DELETE FROM orders WHERE id = ? AND stripe_session_id IS NULL', args: [orderId] },
            ],
            'write'
          )
          .catch(() => {});

        const message =
          stripeErr instanceof Error ? stripeErr.message : 'Stripe Checkout session failed.';
        return new Response(JSON.stringify({ error: message }), {
          status: 502,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    }

    // Interac e-Transfer or Demo / Direct Order — persists directly into Turso / SQLite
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
        resolvedCustomerName,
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
