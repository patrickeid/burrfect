import type { APIRoute } from 'astro';
import { getDb } from '@/lib/db';
import { getStripeClient, getStripeWebhookSecret, isStripeConfigured } from '@/lib/stripe';
import { processStripeWebhookEvent } from '@/lib/stripe-webhook';

export const POST: APIRoute = async ({ request }) => {
  if (!isStripeConfigured()) {
    return new Response(JSON.stringify({ error: 'Stripe is not configured.' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const webhookSecret = getStripeWebhookSecret();
  if (!webhookSecret) {
    console.error('[Stripe Webhook] STRIPE_WEBHOOK_SECRET is not set.');
    return new Response(JSON.stringify({ error: 'Webhook secret not configured.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const signature = request.headers.get('stripe-signature');
  if (!signature) {
    return new Response(JSON.stringify({ error: 'Missing stripe-signature header.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const rawBody = await request.text();
  const stripe = getStripeClient();

  let event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    console.error('[Stripe Webhook] Signature verification failed:', err);
    return new Response(JSON.stringify({ error: 'Invalid webhook signature.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const db = await getDb();
    const result = await processStripeWebhookEvent({ event, stripe, db });

    if (result.retryable) {
      return new Response(JSON.stringify({ error: 'Order record not ready yet; please retry.' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ received: true, ...result }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('[Stripe Webhook] Processing error:', err);
    return new Response(JSON.stringify({ error: 'Webhook processing failed.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
