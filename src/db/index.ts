import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePglite, PgliteDatabase } from "drizzle-orm/pglite";
import { drizzle as drizzlePostgres, PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import path from "path";
import fs from "fs";
import * as schema from "./schema";
import { seedDatabase } from "./seed-data";

export type KineticDb =
  | PgliteDatabase<typeof schema>
  | PostgresJsDatabase<typeof schema>;

type GlobalDbState = typeof globalThis & {
  __kineticDb?: KineticDb;
  __kineticPglite?: PGlite;
  __kineticPgClient?: ReturnType<typeof postgres>;
  __kineticInitPromise?: Promise<void>;
};

const g = globalThis as GlobalDbState;

function createDbInstance(): { db: KineticDb; rawExec: (sql: string) => Promise<void> } {
  const databaseUrl = process.env.DATABASE_URL?.trim();

  if (databaseUrl) {
    if (!g.__kineticPgClient) {
      g.__kineticPgClient = postgres(databaseUrl, {
        max: 5,
        idle_timeout: 20,
        prepare: false,
      });
    }
    const client = g.__kineticPgClient;
    if (!g.__kineticDb) {
      g.__kineticDb = drizzlePostgres(client, { schema });
    }
    return {
      db: g.__kineticDb,
      rawExec: async (sqlStr: string) => {
        await client.unsafe(sqlStr);
      },
    };
  }

  // Local persistent PostgreSQL via PGlite (zero-config fallback)
  if (!g.__kineticPglite) {
    const dataDir =
      process.env.VERCEL === "1"
        ? "/tmp/.pglite"
        : path.join(process.cwd(), ".pglite");
    fs.mkdirSync(dataDir, { recursive: true });
    g.__kineticPglite = new PGlite(dataDir);
  }
  const pglite = g.__kineticPglite;
  if (!g.__kineticDb) {
    g.__kineticDb = drizzlePglite(pglite, { schema });
  }
  return {
    db: g.__kineticDb,
    rawExec: async (sqlStr: string) => {
      await pglite.exec(sqlStr);
    },
  };
}

const DDL_STATEMENTS = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'buyer',
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS drops (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'live',
  starts_at TIMESTAMP NOT NULL,
  ends_at TIMESTAMP,
  hero_image TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  sku TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  tagline TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  drop_id TEXT REFERENCES drops(id),
  price_cents INTEGER NOT NULL,
  compare_at_cents INTEGER,
  colorway TEXT NOT NULL,
  material TEXT NOT NULL,
  badge TEXT,
  images TEXT NOT NULL,
  specs TEXT NOT NULL,
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS product_variants (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  size TEXT NOT NULL,
  stock INTEGER NOT NULL DEFAULT 0,
  reserved INTEGER NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX IF NOT EXISTS product_variants_product_size_idx
  ON product_variants (product_id, size);

CREATE TABLE IF NOT EXISTS stock_reservations (
  id TEXT PRIMARY KEY,
  session_token TEXT NOT NULL,
  user_id TEXT,
  variant_id TEXT NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS promo_codes (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  discount_type TEXT NOT NULL,
  discount_value INTEGER NOT NULL,
  min_order_cents INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  order_number TEXT NOT NULL UNIQUE,
  user_id TEXT REFERENCES users(id),
  email TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  shipping_address TEXT NOT NULL,
  subtotal_cents INTEGER NOT NULL,
  discount_cents INTEGER NOT NULL DEFAULT 0,
  shipping_cents INTEGER NOT NULL DEFAULT 0,
  tax_cents INTEGER NOT NULL DEFAULT 0,
  total_cents INTEGER NOT NULL,
  promo_code TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  payment_provider TEXT NOT NULL DEFAULT 'sandbox',
  stripe_session_id TEXT UNIQUE,
  stripe_payment_intent_id TEXT,
  razorpay_order_id TEXT UNIQUE,
  tracking_number TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

ALTER TABLE orders ADD COLUMN IF NOT EXISTS razorpay_order_id TEXT;

CREATE TABLE IF NOT EXISTS order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL,
  variant_id TEXT NOT NULL,
  product_name TEXT NOT NULL,
  product_image TEXT NOT NULL,
  size TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  unit_price_cents INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS wishlist_items (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS wishlist_user_product_idx
  ON wishlist_items (user_id, product_id);

CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id TEXT,
  author_name TEXT NOT NULL,
  rating INTEGER NOT NULL,
  fit_feedback TEXT NOT NULL,
  comment TEXT NOT NULL,
  verified BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS restock_alerts (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  size TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS webhook_events (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  processed_at TIMESTAMP NOT NULL DEFAULT NOW()
);
`;

export async function getDb(): Promise<KineticDb> {
  const { db, rawExec } = createDbInstance();

  if (!g.__kineticInitPromise) {
    g.__kineticInitPromise = (async () => {
      await rawExec(DDL_STATEMENTS);
      await seedDatabase(db);
    })().catch((err) => {
      g.__kineticInitPromise = undefined;
      throw err;
    });
  }

  await g.__kineticInitPromise;
  return db;
}

export function isPostgresUrlConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}
