import { createClient, type Client } from '@libsql/client';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export interface UserRow {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  password_hash: string;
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
    ],
    'write'
  );

  await migrateOrdersTable(client);
  await seedDemoData(client);
  return client;
}

async function migrateOrdersTable(db: Client): Promise<void> {
  const info = await db.execute('PRAGMA table_info(orders)');
  const cols = new Set(info.rows.map((r) => String(r.name)));
  if (!cols.has('fulfillment_method')) {
    await db.execute("ALTER TABLE orders ADD COLUMN fulfillment_method TEXT NOT NULL DEFAULT 'shipping'");
  }
  if (!cols.has('pickup_note')) {
    await db.execute("ALTER TABLE orders ADD COLUMN pickup_note TEXT NOT NULL DEFAULT ''");
  }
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

async function seedDemoData(db: Client): Promise<void> {
  const existing = await db.execute({
    sql: 'SELECT id FROM users WHERE email = ?',
    args: ['demo@burrfect.ca'],
  });
  if (existing.rows.length > 0) return;

  await db.execute({
    sql: `INSERT OR IGNORE INTO users (first_name, last_name, email, phone, password_hash, created_at)
          VALUES (?, ?, ?, ?, ?, ?)`,
    args: [
      'Alex',
      'Tremblay',
      'demo@burrfect.ca',
      '(514) 555-0192',
      hashPassword('coffee123'),
      '2026-08-14 09:30:00',
    ],
  });

  const userRes = await db.execute({
    sql: 'SELECT id FROM users WHERE email = ?',
    args: ['demo@burrfect.ca'],
  });
  if (userRes.rows.length === 0) return;
  const userId = Number(userRes.rows[0].id);

  // Guard against concurrent serverless cold starts seeding twice
  const existingOrders = await db.execute({
    sql: 'SELECT id FROM orders WHERE order_number = ?',
    args: ['BF-2026-1041'],
  });
  if (existingOrders.rows.length > 0) return;

  // Seed 2 active monthly 340g subscriptions
  await db.batch(
    [
      {
        sql: `INSERT INTO subscriptions (
          user_id, product_slug, product_name, bag_size, grind_type, frequency,
          bags_per_delivery, unit_price_cents, status, next_roast_date, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          userId,
          'ethiopia-yirgacheffe-aricha',
          'Ethiopia — Yirgacheffe Aricha',
          '340g',
          'whole-bean',
          'monthly',
          1,
          1980,
          'active',
          addDaysIso(12),
          '2026-09-01 10:15:00',
          '2026-11-01 10:15:00',
        ],
      },
      {
        sql: `INSERT INTO subscriptions (
          user_id, product_slug, product_name, bag_size, grind_type, frequency,
          bags_per_delivery, unit_price_cents, status, next_roast_date, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          userId,
          'honduras-el-izote',
          'Honduras — El Izote',
          '340g',
          'espresso',
          'monthly',
          2,
          1980,
          'active',
          addDaysIso(19),
          '2026-10-05 14:20:00',
          '2026-11-05 14:20:00',
        ],
      },
    ],
    'write'
  );

  // Seed 3 historical orders
  const o1 = await db.execute({
    sql: `INSERT OR IGNORE INTO orders (
      order_number, user_id, customer_email, customer_name, shipping_address,
      order_type, payment_mode, status, subtotal_cents, shipping_cents, total_cents, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      'BF-2026-1041',
      userId,
      'demo@burrfect.ca',
      'Alex Tremblay',
      '420 Rue Saint-Paul O, Montréal, QC',
      'one_time',
      'demo',
      'delivered',
      4400,
      995,
      5395,
      '2026-09-04 11:12:00',
    ],
  });

  if (o1.lastInsertRowid) {
    const o1Id = Number(o1.lastInsertRowid);
    await db.batch(
      [
        {
          sql: `INSERT INTO order_items (
            order_id, product_slug, product_name, bag_size, grind_type, purchase_type,
            frequency, quantity, unit_price_cents, line_total_cents
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          args: [
            o1Id,
            'honduras-el-izote',
            'Honduras — El Izote',
            '340g',
            'whole-bean',
            'one_time',
            null,
            1,
            2200,
            2200,
          ],
        },
        {
          sql: `INSERT INTO order_items (
            order_id, product_slug, product_name, bag_size, grind_type, purchase_type,
            frequency, quantity, unit_price_cents, line_total_cents
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          args: [
            o1Id,
            'mexico-chiapas-nantic',
            'Mexico — Chiapas Nantic RFA',
            '340g',
            'pourover',
            'one_time',
            null,
            1,
            2200,
            2200,
          ],
        },
      ],
      'write'
    );
  }

  const o2 = await db.execute({
    sql: `INSERT OR IGNORE INTO orders (
      order_number, user_id, customer_email, customer_name, shipping_address,
      order_type, payment_mode, status, subtotal_cents, shipping_cents, total_cents, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      'BF-2026-1088',
      userId,
      'demo@burrfect.ca',
      'Alex Tremblay',
      '420 Rue Saint-Paul O, Montréal, QC',
      'subscription',
      'demo',
      'delivered',
      5940,
      995,
      6935,
      '2026-10-05 14:20:00',
    ],
  });

  if (o2.lastInsertRowid) {
    const o2Id = Number(o2.lastInsertRowid);
    await db.batch(
      [
        {
          sql: `INSERT INTO order_items (
            order_id, product_slug, product_name, bag_size, grind_type, purchase_type,
            frequency, quantity, unit_price_cents, line_total_cents
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          args: [
            o2Id,
            'ethiopia-yirgacheffe-aricha',
            'Ethiopia — Yirgacheffe Aricha',
            '340g',
            'whole-bean',
            'subscription',
            'monthly',
            1,
            1980,
            1980,
          ],
        },
        {
          sql: `INSERT INTO order_items (
            order_id, product_slug, product_name, bag_size, grind_type, purchase_type,
            frequency, quantity, unit_price_cents, line_total_cents
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          args: [
            o2Id,
            'honduras-el-izote',
            'Honduras — El Izote',
            '340g',
            'espresso',
            'subscription',
            'monthly',
            2,
            1980,
            3960,
          ],
        },
      ],
      'write'
    );
  }

  const o3 = await db.execute({
    sql: `INSERT OR IGNORE INTO orders (
      order_number, user_id, customer_email, customer_name, shipping_address,
      order_type, payment_mode, status, subtotal_cents, shipping_cents, total_cents, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      'BF-2026-1124',
      userId,
      'demo@burrfect.ca',
      'Alex Tremblay',
      '420 Rue Saint-Paul O, Montréal, QC',
      'subscription',
      'demo',
      'shipped',
      5940,
      995,
      6935,
      '2026-11-05 08:45:00',
    ],
  });

  if (o3.lastInsertRowid) {
    const o3Id = Number(o3.lastInsertRowid);
    await db.batch(
      [
        {
          sql: `INSERT INTO order_items (
            order_id, product_slug, product_name, bag_size, grind_type, purchase_type,
            frequency, quantity, unit_price_cents, line_total_cents
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          args: [
            o3Id,
            'ethiopia-yirgacheffe-aricha',
            'Ethiopia — Yirgacheffe Aricha',
            '340g',
            'whole-bean',
            'subscription',
            'monthly',
            1,
            1980,
            1980,
          ],
        },
        {
          sql: `INSERT INTO order_items (
            order_id, product_slug, product_name, bag_size, grind_type, purchase_type,
            frequency, quantity, unit_price_cents, line_total_cents
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          args: [
            o3Id,
            'honduras-el-izote',
            'Honduras — El Izote',
            '340g',
            'espresso',
            'subscription',
            'monthly',
            2,
            1980,
            3960,
          ],
        },
      ],
      'write'
    );
  }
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
