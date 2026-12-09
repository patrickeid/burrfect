import Stripe from 'stripe';
import type { Client } from '@libsql/client';
import type { PublicUser } from './auth';

let cachedStripe: Stripe | null = null;
let cachedKey = '';

export function getStripeSecretKey(): string {
  return (process.env.STRIPE_SECRET_KEY || import.meta.env?.STRIPE_SECRET_KEY || '').trim();
}

export function getStripeWebhookSecret(): string {
  return (process.env.STRIPE_WEBHOOK_SECRET || import.meta.env?.STRIPE_WEBHOOK_SECRET || '').trim();
}

export function getStripePortalConfigId(): string {
  return (
    process.env.STRIPE_PORTAL_CONFIGURATION_ID ||
    import.meta.env?.STRIPE_PORTAL_CONFIGURATION_ID ||
    ''
  ).trim();
}

/**
 * Automatic tax collection defaults to OFF while BurrFect is under the $30,000 CAD
 * CRA small-supplier threshold (Stripe Tax Free Threshold Monitoring tracks sales).
 * Set STRIPE_AUTOMATIC_TAX=true in Vercel once registered for GST/HST.
 */
export function isStripeAutomaticTaxEnabled(): boolean {
  const val = (process.env.STRIPE_AUTOMATIC_TAX || import.meta.env?.STRIPE_AUTOMATIC_TAX || '')
    .trim()
    .toLowerCase();
  return val === 'true' || val === '1' || val === 'yes';
}

export function isStripeConfigured(): boolean {
  return getStripeSecretKey().length > 0;
}

export function getStripeClient(): Stripe {
  const key = getStripeSecretKey();
  if (!key) {
    throw new Error('STRIPE_SECRET_KEY is not configured.');
  }
  if (!cachedStripe || cachedKey !== key) {
    cachedStripe = new Stripe(key, {
      maxNetworkRetries: 2,
      appInfo: {
        name: 'BurrFect Coffee Roasters',
        url: 'https://www.burrfect.ca',
      },
    });
    cachedKey = key;
  }
  return cachedStripe;
}

export function getSiteOrigin(requestUrl: string): string {
  const configured = (
    process.env.PUBLIC_SITE_URL ||
    import.meta.env?.PUBLIC_SITE_URL ||
    ''
  ).trim();
  if (configured) return configured.replace(/\/+$/, '');
  return new URL(requestUrl).origin;
}

export async function getOrCreateStripeCustomer(params: {
  stripe: Stripe;
  db: Client;
  user: PublicUser;
}): Promise<string> {
  if (params.user.stripeCustomerId) {
    return params.user.stripeCustomerId;
  }

  const customer = await params.stripe.customers.create(
    {
      email: params.user.email,
      name: `${params.user.firstName} ${params.user.lastName}`.trim() || undefined,
      phone: params.user.phone || undefined,
      metadata: {
        burrfect_user_id: String(params.user.id),
      },
    },
    {
      idempotencyKey: `burrfect_customer_u_${params.user.id}`,
    }
  );

  await params.db.execute({
    sql: 'UPDATE users SET stripe_customer_id = ? WHERE id = ?',
    args: [customer.id, params.user.id],
  });

  return customer.id;
}

/**
 * Looks up a catalog recurring Price by lookup_key (e.g. sub_monthly_340g_honduras-el-izote)
 * so Checkout Sessions reuse the seeded Stripe Product/Price and work seamlessly with
 * Stripe Customer Portal plan switching. Returns null if not found (falls back to inline price_data).
 */
export async function findCatalogSubscriptionPriceId(
  stripe: Stripe,
  slug: string,
  bagSize: '340g' | '1kg',
  frequency: string | null
): Promise<string | null> {
  if (bagSize !== '340g' || frequency !== 'monthly') return null;
  const lookupKey = `sub_monthly_340g_${slug}`;
  try {
    const prices = await stripe.prices.list({
      lookup_keys: [lookupKey],
      active: true,
      limit: 1,
    });
    return prices.data[0]?.id ?? null;
  } catch {
    return null;
  }
}

export function mapStripeSubStatusToLocal(stripeStatus: string): 'active' | 'paused' | 'cancelled' {
  switch (stripeStatus) {
    case 'active':
    case 'trialing':
      return 'active';
    case 'paused':
    case 'past_due':
    case 'unpaid':
    case 'incomplete':
      return 'paused';
    case 'canceled':
    case 'incomplete_expired':
    default:
      return 'cancelled';
  }
}
