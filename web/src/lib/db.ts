import { createClient, type Client } from '@libsql/client';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { StockStatus } from '@/i18n/stock';

export interface UserRow {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  password_hash: string;
  stripe_customer_id?: string | null;
  email_verified?: number;
  created_at: string;
}

export interface OrderRow {
  id: number;
  order_number: string;
  user_id: number | null;
  customer_email: string;
  customer_name: string;
  shipping_address: string;
  fulfillment_method: string;
  pickup_note: string;
  order_type: string;
  payment_mode: string;
  stripe_session_id: string | null;
  stripe_payment_intent_id?: string | null;
  stripe_subscription_id?: string | null;
  idempotency_key?: string | null;
  status: string;
  subtotal_cents: number;
  shipping_cents: number;
  total_cents: number;
  created_at: string;
}

export function getInteracEmail(): string {
  return (process.env.INTERAC_EMAIL || import.meta.env?.INTERAC_EMAIL || 'hello@burrfect.ca').trim();
}

export interface OrderItemRow {
  id: number;
  order_id: number;
  product_slug: string;
  product_name: string;
  bag_size: string;
  grind_type: string;
  purchase_type: string;
  frequency: string | null;
  quantity: number;
  unit_price_cents: number;
  line_total_cents: number;
}

export interface SubscriptionRow {
  id: number;
  user_id: number;
  product_slug: string;
  product_name: string;
  bag_size: string;
  grind_type: string;
  frequency: string;
  bags_per_delivery: number;
  unit_price_cents: number;
  status: string;
  next_roast_date: string;
  stripe_subscription_id?: string | null;
  stripe_customer_id?: string | null;
  cancel_at_period_end?: number;
  created_at: string;
  updated_at: string;
}

let initPromise: Promise<Client> | null = null;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function hashResetToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function resolveDbConfig(): { url: string; authToken?: string; isLocalFile: boolean } {
  const tursoUrl = (process.env.TURSO_DATABASE_URL || import.meta.env?.TURSO_DATABASE_URL || '').trim();
  const tursoToken = (process.env.TURSO_AUTH_TOKEN || import.meta.env?.TURSO_AUTH_TOKEN || '').trim();

  if (tursoUrl) {
    return {
      url: tursoUrl,
      authToken: tursoToken || undefined,
      isLocalFile: tursoUrl.startsWith('file:'),
    };
  }

  const envPath = process.env.BURRFECT_DB_PATH || import.meta.env?.BURRFECT_DB_PATH;
  const absPath = envPath
    ? path.resolve(envPath)
    : path.resolve(process.cwd(), 'data', 'burrfect.sqlite');

  fs.mkdirSync(path.dirname(absPath), { recursive: true });

  return {
    url: pathToFileURL(absPath).href,
    isLocalFile: true,
  };
}

function addDaysIso(days: number): string {
  const d = new Date(Date.now() + days * 86400 * 1000);
  return d.toISOString().slice(0, 10);
}

async function initDb(): Promise<Client> {
  const { url, authToken, isLocalFile } = resolveDbConfig();
  const client = createClient({ url, authToken });

  if (isLocalFile) {
    await client.execute('PRAGMA journal_mode = WAL');
  }
  await client.execute('PRAGMA foreign_keys = ON');

  await client.batch(
    [
      `CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        first_name TEXT NOT NULL,
        last_name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE COLLATE NOCASE,
        phone TEXT DEFAULT '',
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`,
      `CREATE TABLE IF NOT EXISTS sessions (
        token TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL,
        expires_at TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )`,
      `CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_number TEXT NOT NULL UNIQUE,
        user_id INTEGER,
        customer_email TEXT NOT NULL,
        customer_name TEXT NOT NULL,
        shipping_address TEXT NOT NULL DEFAULT '',
        fulfillment_method TEXT NOT NULL DEFAULT 'shipping',
        pickup_note TEXT NOT NULL DEFAULT '',
        order_type TEXT NOT NULL DEFAULT 'one_time',
        payment_mode TEXT NOT NULL DEFAULT 'demo',
        stripe_session_id TEXT,
        status TEXT NOT NULL DEFAULT 'paid',
        subtotal_cents INTEGER NOT NULL,
        shipping_cents INTEGER NOT NULL DEFAULT 0,
        total_cents INTEGER NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
      )`,
      `CREATE TABLE IF NOT EXISTS order_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_id INTEGER NOT NULL,
        product_slug TEXT NOT NULL,
        product_name TEXT NOT NULL,
        bag_size TEXT NOT NULL DEFAULT '340g',
        grind_type TEXT NOT NULL DEFAULT 'whole-bean',
        purchase_type TEXT NOT NULL DEFAULT 'one_time',
        frequency TEXT,
        quantity INTEGER NOT NULL DEFAULT 1,
        unit_price_cents INTEGER NOT NULL,
        line_total_cents INTEGER NOT NULL,
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
      )`,
      `CREATE TABLE IF NOT EXISTS subscriptions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        product_slug TEXT NOT NULL,
        product_name TEXT NOT NULL,
        bag_size TEXT NOT NULL DEFAULT '340g',
        grind_type TEXT NOT NULL DEFAULT 'whole-bean',
        frequency TEXT NOT NULL DEFAULT 'monthly',
        bags_per_delivery INTEGER NOT NULL DEFAULT 1,
        unit_price_cents INTEGER NOT NULL,
        status TEXT NOT NULL DEFAULT 'active',
        next_roast_date TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )`,
      `CREATE TABLE IF NOT EXISTS wholesale_inquiries (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        business_name TEXT NOT NULL,
        contact_name TEXT NOT NULL,
        email TEXT NOT NULL,
        phone TEXT DEFAULT '',
        business_type TEXT NOT NULL DEFAULT 'cafe',
        weekly_volume TEXT DEFAULT '',
        message TEXT DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`,
      `CREATE TABLE IF NOT EXISTS newsletter_subscribers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT NOT NULL UNIQUE COLLATE NOCASE,
        interest TEXT NOT NULL DEFAULT 'roast-list',
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`,
      `CREATE TABLE IF NOT EXISTS stripe_events (
        event_id TEXT PRIMARY KEY,
        event_type TEXT NOT NULL,
        processed_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`,
      `CREATE TABLE IF NOT EXISTS product_stock (
        slug TEXT PRIMARY KEY,
        stock_status TEXT NOT NULL DEFAULT 'in_stock',
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`,
      `CREATE TABLE IF NOT EXISTS password_reset_tokens (
        token_hash TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL,
        expires_at TEXT NOT NULL,
        used_at TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )`,
      `CREATE TABLE IF NOT EXISTS email_verification_tokens (
        token_hash TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL,
        expires_at TEXT NOT NULL,
        used_at TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )`,
    ],
    'write'
  );

  await migrateSchema(client);
  await cleanupDemoData(client);
  return client;
}

async function migrateSchema(db: Client): Promise<void> {
  const [orderInfo, userInfo, subInfo] = await Promise.all([
    db.execute('PRAGMA table_info(orders)'),
    db.execute('PRAGMA table_info(users)'),
    db.execute('PRAGMA table_info(subscriptions)'),
  ]);

  const orderCols = new Set(orderInfo.rows.map((r) => String(r.name)));
  if (!orderCols.has('fulfillment_method')) {
    await db.execute("ALTER TABLE orders ADD COLUMN fulfillment_method TEXT NOT NULL DEFAULT 'shipping'");
  }
  if (!orderCols.has('pickup_note')) {
    await db.execute("ALTER TABLE orders ADD COLUMN pickup_note TEXT NOT NULL DEFAULT ''");
  }
  if (!orderCols.has('stripe_payment_intent_id')) {
    await db.execute('ALTER TABLE orders ADD COLUMN stripe_payment_intent_id TEXT');
  }
  if (!orderCols.has('stripe_subscription_id')) {
    await db.execute('ALTER TABLE orders ADD COLUMN stripe_subscription_id TEXT');
  }
  if (!orderCols.has('idempotency_key')) {
    await db.execute('ALTER TABLE orders ADD COLUMN idempotency_key TEXT');
  }

  const userCols = new Set(userInfo.rows.map((r) => String(r.name)));
  if (!userCols.has('stripe_customer_id')) {
    await db.execute('ALTER TABLE users ADD COLUMN stripe_customer_id TEXT');
  }
  if (!userCols.has('email_verified')) {
    await db.execute('ALTER TABLE users ADD COLUMN email_verified INTEGER NOT NULL DEFAULT 1');
  }

  const subCols = new Set(subInfo.rows.map((r) => String(r.name)));
  if (!subCols.has('stripe_subscription_id')) {
    await db.execute('ALTER TABLE subscriptions ADD COLUMN stripe_subscription_id TEXT');
  }
  if (!subCols.has('stripe_customer_id')) {
    await db.execute('ALTER TABLE subscriptions ADD COLUMN stripe_customer_id TEXT');
  }
  if (!subCols.has('cancel_at_period_end')) {
    await db.execute('ALTER TABLE subscriptions ADD COLUMN cancel_at_period_end INTEGER NOT NULL DEFAULT 0');
  }
}

async function cleanupDemoData(db: Client): Promise<void> {
  const demoCheck = await db.execute({
    sql: `SELECT 1 FROM users WHERE email = 'demo@burrfect.ca'
          UNION
          SELECT 1 FROM orders WHERE customer_email = 'demo@burrfect.ca'
          LIMIT 1`,
    args: [],
  });
  if (demoCheck.rows.length === 0) return;

  await db.batch(
    [
      "DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE customer_email = 'demo@burrfect.ca' OR user_id IN (SELECT id FROM users WHERE email = 'demo@burrfect.ca'))",
      "DELETE FROM orders WHERE customer_email = 'demo@burrfect.ca' OR user_id IN (SELECT id FROM users WHERE email = 'demo@burrfect.ca')",
      "DELETE FROM subscriptions WHERE user_id IN (SELECT id FROM users WHERE email = 'demo@burrfect.ca')",
      "DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE email = 'demo@burrfect.ca')",
      "DELETE FROM users WHERE email = 'demo@burrfect.ca'",
    ],
    'write'
  );
}

export async function getDb(): Promise<Client> {
  if (!initPromise) {
    initPromise = initDb().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

export function generateOrderNumber(): string {
  const year = new Date().getFullYear();
  const rand = crypto.randomInt(2000, 9999);
  return `BF-${year}-${rand}`;
}

export function getNextRoastDate(frequency: string): string {
  const days = frequency === 'weekly' ? 7 : frequency === 'biweekly' ? 14 : 30;
  return addDaysIso(days);
}

const VALID_STOCK_STATUSES = new Set<StockStatus>(['in_stock', 'low_stock', 'out_of_stock']);

export async function getStockOverrides(): Promise<Record<string, StockStatus>> {
  try {
    const db = await getDb();
    const res = await db.execute('SELECT slug, stock_status FROM product_stock');
    const map: Record<string, StockStatus> = {};
    for (const row of res.rows) {
      const slug = String(row.slug ?? '').trim();
      const status = String(row.stock_status ?? '').trim() as StockStatus;
      if (slug && VALID_STOCK_STATUSES.has(status)) {
        map[slug] = status;
      }
    }
    return map;
  } catch (err) {
    console.warn('Could not load product_stock overrides, falling back to defaults:', err);
    return {};
  }
}

export async function setProductStockStatus(slug: string, status: StockStatus): Promise<void> {
  if (!VALID_STOCK_STATUSES.has(status)) {
    throw new Error('Invalid stock status.');
  }
  const db = await getDb();
  await db.execute({
    sql: `INSERT INTO product_stock (slug, stock_status, updated_at)
          VALUES (?, ?, datetime('now'))
          ON CONFLICT(slug) DO UPDATE SET
            stock_status = excluded.stock_status,
            updated_at = datetime('now')`,
    args: [slug, status],
  });
}

export function applyStockOverrides<T extends { slug: string; stockStatus: StockStatus }>(
  products: T[],
  overrides: Record<string, StockStatus>
): T[] {
  if (!overrides || Object.keys(overrides).length === 0) return products;
  return products.map((p) => {
    const override = overrides[p.slug];
    return override && override !== p.stockStatus ? { ...p, stockStatus: override } : p;
  });
}
