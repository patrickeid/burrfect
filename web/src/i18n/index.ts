import { en, type Dictionary, type Product } from './en';

export type Locale = 'en';

const dictionaries: Record<Locale, Dictionary> = {
  en,
};

export function getDictionary(locale: Locale = 'en'): Dictionary {
  return dictionaries[locale] ?? en;
}

export function getProductBySlug(slug: string, locale: Locale = 'en'): Product | undefined {
  return getDictionary(locale).products.find((p) => p.slug === slug);
}

export function getActiveRoasts(locale: Locale = 'en'): Product[] {
  return getDictionary(locale).products.filter((p) => p.status === 'active');
}

export const FREE_SHIPPING_THRESHOLD_CENTS = 10000; // Free shipping on orders exceeding $100.00 CAD
export const STANDARD_SHIPPING_CENTS = 995; // $9.95 CAD flat-rate shipping on orders $100.00 and under

export function calculateShippingCents(subtotalCents: number): number {
  if (subtotalCents <= 0) return 0;
  return subtotalCents > FREE_SHIPPING_THRESHOLD_CENTS ? 0 : STANDARD_SHIPPING_CENTS;
}

export function formatCad(cents: number): string {
  return new Intl.NumberFormat('en-CA', {
    style: 'currency',
    currency: 'CAD',
    minimumFractionDigits: 2,
  }).format(cents / 100);
}

export function getSubscriptionPriceCents(product: Product, bagSize: '340g' | '1kg' = '340g'): number {
  const base = bagSize === '1kg' ? product.price1kgCents : product.priceCents;
  if (!base) return 0;
  return Math.round(base * (1 - product.subscriptionDiscountPct / 100));
}

export { en };
export type { Dictionary, Product };
