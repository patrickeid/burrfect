import type { APIRoute } from 'astro';
import { getDb } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import {
  getOrCreateStripeCustomer,
  getSiteOrigin,
  getStripeClient,
  getStripePortalConfigId,
  isStripeConfigured,
} from '@/lib/stripe';

export const POST: APIRoute = async ({ request, cookies }) => {
  const user = await getSessionUser(cookies);
  if (!user) {
    return new Response(JSON.stringify({ error: 'Please sign in to manage billing.' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (!isStripeConfigured()) {
    return new Response(
      JSON.stringify({ error: 'Stripe Billing Portal is not configured on this server yet.' }),
      {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }

  try {
    const db = await getDb();
    const stripe = getStripeClient();
    const customerId = await getOrCreateStripeCustomer({ stripe, db, user });
    const siteUrl = getSiteOrigin(request.url);
    const configId = getStripePortalConfigId();

    const portalSession = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: `${siteUrl}/account`,
      ...(configId ? { configuration: configId } : {}),
    });

    return new Response(JSON.stringify({ ok: true, url: portalSession.url }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('Stripe Billing Portal session error:', err);
    return new Response(
      JSON.stringify({ error: 'Could not open Stripe Billing Portal right now.' }),
      {
        status: 502,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
};
