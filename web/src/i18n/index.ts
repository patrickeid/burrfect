import type { AstroCookies } from 'astro';
import { en, type CoffeeBundle, type Dictionary, type Product, type StockStatus } from './en';
import { fr } from './fr';

export type Locale = 'en' | 'fr';

export const LOCALE_COOKIE = 'burrfect_lang';

const dictionaries: Record<Locale, Dictionary> = {
  en,
  fr,
};

export function getLocaleFromCookies(cookies?: AstroCookies): Locale {
  const val = cookies?.get(LOCALE_COOKIE)?.value;
  return val === 'fr' ? 'fr' : 'en';
}

export function getDictionary(locale: Locale = 'en'): Dictionary {
  return dictionaries[locale] ?? en;
}

export function getProductBySlug(slug: string, locale: Locale = 'en'): Product | undefined {
  return getDictionary(locale).products.find((p) => p.slug === slug);
}

export function getActiveRoasts(locale: Locale = 'en'): Product[] {
  return getDictionary(locale).products.filter((p) => p.status === 'active');
}

export function getBundles(locale: Locale = 'en'): CoffeeBundle[] {
  return getDictionary(locale).bundles;
}

export function getBundleBySlug(slug: string, locale: Locale = 'en'): CoffeeBundle | undefined {
  return getDictionary(locale).bundles.find((b) => b.slug === slug);
}

export const FREE_SHIPPING_THRESHOLD_CENTS = 10000; // Free shipping on orders exceeding $100.00 CAD
export const STANDARD_SHIPPING_CENTS = 995; // $9.95 CAD flat-rate shipping on orders $100.00 and under

export function calculateShippingCents(subtotalCents: number): number {
  if (subtotalCents <= 0) return 0;
  return subtotalCents > FREE_SHIPPING_THRESHOLD_CENTS ? 0 : STANDARD_SHIPPING_CENTS;
}

export function formatCad(cents: number, locale: Locale = 'en'): string {
  return new Intl.NumberFormat(locale === 'fr' ? 'fr-CA' : 'en-CA', {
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

export { en, fr };
export type { CoffeeBundle, Dictionary, Product, StockStatus };
