import pg from "pg";
import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

const { Pool } = pg;

// Ensure local data directory exists for SQLite fallback
const DATA_DIR = path.join(process.cwd(), "data");
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const UPLOADS_DIR = path.join(process.cwd(), "uploads");
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Check for PostgreSQL environment variables
const hasPgEnv = !!(
  process.env.DATABASE_URL ||
  (process.env.PGHOST && process.env.PGUSER && process.env.PGDATABASE)
);

let pool: pg.Pool | null = null;
let sqliteDb: any = null;

if (hasPgEnv) {
  console.log("Database Client: Using PostgreSQL connection");
  const connectionString = process.env.DATABASE_URL;
  if (connectionString) {
    pool = new Pool({ connectionString });
  } else {
    pool = new Pool({
      host: process.env.PGHOST,
      port: process.env.PGPORT ? parseInt(process.env.PGPORT, 10) : 5432,
      user: process.env.PGUSER,
      password: process.env.PGPASSWORD,
      database: process.env.PGDATABASE,
    });
  }
} else {
  console.log("Database Client: Using SQLite connection (local fallback)");
  const sqlitePath = path.join(DATA_DIR, "rental.db");
  sqliteDb = new Database(sqlitePath);
}

export const isPostgres = hasPgEnv;

// Generic query executor that behaves the same for both DBs
export async function query(sql: string, params: any[] = []): Promise<any[]> {
  if (isPostgres && pool) {
    // Standardize PostgreSQL parameter placeholders if they are written in ? style
    // Convert ? placeholders to $1, $2, etc.
    let pgSql = sql;
    const pgParams = [...params];
    
    let index = 1;
    pgSql = pgSql.replace(/\?/g, () => `$${index++}`);
    
    const res = await pool.query(pgSql, pgParams);
    return res.rows;
  } else if (sqliteDb) {
    // For SQLite, standard ? placeholders are supported natively.
    // Map any PostgreSQL style placeholders ($1, etc.) back to ? if any, but we write queries in ? style anyway.
    const stmt = sqliteDb.prepare(sql);
    if (sql.trim().toUpperCase().startsWith("SELECT")) {
      return stmt.all(...params);
    } else {
      const result = stmt.run(...params);
      // To mimic pg return rows for INSERT ... RETURNING id
      if (sql.includes("RETURNING") || sql.includes("returning")) {
        // Find last inserted id
        const lastId = result.lastInsertRowid;
        return [{ id: lastId }];
      }
      return [result];
    }
  }
  throw new Error("No database connection available");
}

export async function initDb() {
  console.log("Database Client: Initializing database tables...");

  if (isPostgres) {
    // PostgreSQL DDL
    await query(`
      CREATE TABLE IF NOT EXISTS barang (
        id SERIAL PRIMARY KEY,
        nama VARCHAR(255) NOT NULL,
        total_stock INTEGER NOT NULL,
        harga INTEGER NOT NULL,
        rusak INTEGER NOT NULL DEFAULT 0,
        maintenance INTEGER NOT NULL DEFAULT 0,
        foto TEXT
      );
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS customer (
        id SERIAL PRIMARY KEY,
        nama VARCHAR(255) NOT NULL,
        telepon VARCHAR(100) NOT NULL,
        alamat TEXT NOT NULL
      );
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS orders (
        id SERIAL PRIMARY KEY,
        customer_id INTEGER NOT NULL REFERENCES customer(id) ON DELETE CASCADE,
        tanggal_mulai DATE NOT NULL,
        tanggal_selesai DATE NOT NULL,
        status VARCHAR(50) NOT NULL,
        total_harga INTEGER NOT NULL DEFAULT 0,
        catatan TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS order_items (
        id SERIAL PRIMARY KEY,
        order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
        barang_id INTEGER NOT NULL REFERENCES barang(id) ON DELETE CASCADE,
        jumlah INTEGER NOT NULL,
        harga_satuan INTEGER NOT NULL
      );
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS transactions (
        id SERIAL PRIMARY KEY,
        order_id INTEGER REFERENCES orders(id) ON DELETE SET NULL,
        tipe VARCHAR(50) NOT NULL,
        jumlah INTEGER NOT NULL,
        tanggal DATE NOT NULL,
        metode VARCHAR(100) NOT NULL,
        keterangan TEXT NOT NULL
      );
    `);
  } else {
    // SQLite DDL (mostly compatible, but we use INTEGER PRIMARY KEY AUTOINCREMENT)
    sqliteDb.exec(`
      CREATE TABLE IF NOT EXISTS barang (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nama TEXT NOT NULL,
        total_stock INTEGER NOT NULL,
        harga INTEGER NOT NULL,
        rusak INTEGER NOT NULL DEFAULT 0,
        maintenance INTEGER NOT NULL DEFAULT 0,
        foto TEXT
      );

      CREATE TABLE IF NOT EXISTS customer (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nama TEXT NOT NULL,
        telepon TEXT NOT NULL,
        alamat TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_id INTEGER NOT NULL,
        tanggal_mulai TEXT NOT NULL,
        tanggal_selesai TEXT NOT NULL,
        status TEXT NOT NULL,
        total_harga INTEGER NOT NULL DEFAULT 0,
        catatan TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (customer_id) REFERENCES customer(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS order_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_id INTEGER NOT NULL,
        barang_id INTEGER NOT NULL,
        jumlah INTEGER NOT NULL,
        harga_satuan INTEGER NOT NULL,
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
        FOREIGN KEY (barang_id) REFERENCES barang(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_id INTEGER,
        tipe TEXT NOT NULL,
        jumlah INTEGER NOT NULL,
        tanggal TEXT NOT NULL,
        metode TEXT NOT NULL,
        keterangan TEXT NOT NULL,
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL
      );
    `);
  }
  console.log("Database Client: Initialized successfully");
}

export async function backupData() {
  const barangList = await query("SELECT * FROM barang ORDER BY id ASC");
  const customerList = await query("SELECT * FROM customer ORDER BY id ASC");
  const ordersList = await query("SELECT * FROM orders ORDER BY id ASC");
  const orderItemsList = await query("SELECT * FROM order_items ORDER BY id ASC");
  const transactionsList = await query("SELECT * FROM transactions ORDER BY id ASC");

  return {
    version: "1.0",
    backup_date: new Date().toISOString(),
    tables: {
      barang: barangList,
      customer: customerList,
      orders: ordersList,
      order_items: orderItemsList,
      transactions: transactionsList
    }
  };
}

export async function restoreData(backup: any) {
  if (!backup || !backup.tables) {
    throw new Error("Format backup tidak valid.");
  }

  const { tables } = backup;

  // Perform restore in a simple transaction/order
  // Clear tables first (respecting foreign key order)
  await query("DELETE FROM transactions");
  await query("DELETE FROM order_items");
  await query("DELETE FROM orders");
  await query("DELETE FROM customer");
  await query("DELETE FROM barang");

  // Restore barang
  if (Array.isArray(tables.barang)) {
    for (const b of tables.barang) {
      if (isPostgres) {
        await query(
          "INSERT INTO barang (id, nama, total_stock, harga, rusak, maintenance, foto) VALUES (?, ?, ?, ?, ?, ?, ?)",
          [b.id, b.nama, b.total_stock, b.harga, b.rusak, b.maintenance, b.foto]
        );
      } else {
        await query(
          "INSERT INTO barang (id, nama, total_stock, harga, rusak, maintenance, foto) VALUES (?, ?, ?, ?, ?, ?, ?)",
          [b.id, b.nama, b.total_stock, b.harga, b.rusak, b.maintenance, b.foto]
        );
      }
    }
    // Reset sequences in postgres if needed
    if (isPostgres && tables.barang.length > 0) {
      await query("SELECT setval(pg_get_serial_sequence('barang', 'id'), COALESCE(max(id), 1)) FROM barang");
    }
  }

  // Restore customer
  if (Array.isArray(tables.customer)) {
    for (const c of tables.customer) {
      await query(
        "INSERT INTO customer (id, nama, telepon, alamat) VALUES (?, ?, ?, ?)",
        [c.id, c.nama, c.telepon, c.alamat]
      );
    }
    if (isPostgres && tables.customer.length > 0) {
      await query("SELECT setval(pg_get_serial_sequence('customer', 'id'), COALESCE(max(id), 1)) FROM customer");
    }
  }

  // Restore orders
  if (Array.isArray(tables.orders)) {
    for (const o of tables.orders) {
      await query(
        "INSERT INTO orders (id, customer_id, tanggal_mulai, tanggal_selesai, status, total_harga, catatan, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        [o.id, o.customer_id, o.tanggal_mulai, o.tanggal_selesai, o.status, o.total_harga, o.catatan, o.created_at]
      );
    }
    if (isPostgres && tables.orders.length > 0) {
      await query("SELECT setval(pg_get_serial_sequence('orders', 'id'), COALESCE(max(id), 1)) FROM orders");
    }
  }

  // Restore order_items
  if (Array.isArray(tables.order_items)) {
    for (const oi of tables.order_items) {
      await query(
        "INSERT INTO order_items (id, order_id, barang_id, jumlah, harga_satuan) VALUES (?, ?, ?, ?, ?)",
        [oi.id, oi.order_id, oi.barang_id, oi.jumlah, oi.harga_satuan]
      );
    }
    if (isPostgres && tables.order_items.length > 0) {
      await query("SELECT setval(pg_get_serial_sequence('order_items', 'id'), COALESCE(max(id), 1)) FROM order_items");
    }
  }

  // Restore transactions
  if (Array.isArray(tables.transactions)) {
    for (const t of tables.transactions) {
      await query(
        "INSERT INTO transactions (id, order_id, tipe, jumlah, tanggal, metode, keterangan) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [t.id, t.order_id, t.tipe, t.jumlah, t.tanggal, t.metode, t.keterangan]
      );
    }
    if (isPostgres && tables.transactions.length > 0) {
      await query("SELECT setval(pg_get_serial_sequence('transactions', 'id'), COALESCE(max(id), 1)) FROM transactions");
    }
  }
}
