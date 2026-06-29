var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// server.ts
var import_express = __toESM(require("express"), 1);
var import_path2 = __toESM(require("path"), 1);
var import_fs2 = __toESM(require("fs"), 1);
var import_multer = __toESM(require("multer"), 1);
var import_cors = __toESM(require("cors"), 1);
var import_vite = require("vite");

// src/db/client.ts
var import_pg = __toESM(require("pg"), 1);
var import_better_sqlite3 = __toESM(require("better-sqlite3"), 1);
var import_path = __toESM(require("path"), 1);
var import_fs = __toESM(require("fs"), 1);
var { Pool } = import_pg.default;
var DATA_DIR = import_path.default.join(process.cwd(), "data");
if (!import_fs.default.existsSync(DATA_DIR)) {
  import_fs.default.mkdirSync(DATA_DIR, { recursive: true });
}
var UPLOADS_DIR = import_path.default.join(process.cwd(), "uploads");
if (!import_fs.default.existsSync(UPLOADS_DIR)) {
  import_fs.default.mkdirSync(UPLOADS_DIR, { recursive: true });
}
var hasPgEnv = !!(process.env.DATABASE_URL || process.env.PGHOST && process.env.PGUSER && process.env.PGDATABASE);
var pool = null;
var sqliteDb = null;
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
      database: process.env.PGDATABASE
    });
  }
} else {
  console.log("Database Client: Using SQLite connection (local fallback)");
  const sqlitePath = import_path.default.join(DATA_DIR, "rental.db");
  sqliteDb = new import_better_sqlite3.default(sqlitePath);
}
var isPostgres = hasPgEnv;
async function query(sql, params = []) {
  if (isPostgres && pool) {
    let pgSql = sql;
    const pgParams = [...params];
    let index = 1;
    pgSql = pgSql.replace(/\?/g, () => `$${index++}`);
    const res = await pool.query(pgSql, pgParams);
    return res.rows;
  } else if (sqliteDb) {
    const stmt = sqliteDb.prepare(sql);
    if (sql.trim().toUpperCase().startsWith("SELECT")) {
      return stmt.all(...params);
    } else {
      const result = stmt.run(...params);
      if (sql.includes("RETURNING") || sql.includes("returning")) {
        const lastId = result.lastInsertRowid;
        return [{ id: lastId }];
      }
      return [result];
    }
  }
  throw new Error("No database connection available");
}
async function initDb() {
  console.log("Database Client: Initializing database tables...");
  if (isPostgres) {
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
async function backupData() {
  const barangList = await query("SELECT * FROM barang ORDER BY id ASC");
  const customerList = await query("SELECT * FROM customer ORDER BY id ASC");
  const ordersList = await query("SELECT * FROM orders ORDER BY id ASC");
  const orderItemsList = await query("SELECT * FROM order_items ORDER BY id ASC");
  const transactionsList = await query("SELECT * FROM transactions ORDER BY id ASC");
  return {
    version: "1.0",
    backup_date: (/* @__PURE__ */ new Date()).toISOString(),
    tables: {
      barang: barangList,
      customer: customerList,
      orders: ordersList,
      order_items: orderItemsList,
      transactions: transactionsList
    }
  };
}
async function restoreData(backup) {
  if (!backup || !backup.tables) {
    throw new Error("Format backup tidak valid.");
  }
  const { tables } = backup;
  await query("DELETE FROM transactions");
  await query("DELETE FROM order_items");
  await query("DELETE FROM orders");
  await query("DELETE FROM customer");
  await query("DELETE FROM barang");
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
    if (isPostgres && tables.barang.length > 0) {
      await query("SELECT setval(pg_get_serial_sequence('barang', 'id'), COALESCE(max(id), 1)) FROM barang");
    }
  }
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

// server.ts
var app = (0, import_express.default)();
var PORT = 3e3;
app.use((0, import_cors.default)());
app.use(import_express.default.json());
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", time: (/* @__PURE__ */ new Date()).toISOString() });
});
var UPLOADS_DIR2 = import_path2.default.join(process.cwd(), "uploads");
if (!import_fs2.default.existsSync(UPLOADS_DIR2)) {
  import_fs2.default.mkdirSync(UPLOADS_DIR2, { recursive: true });
}
app.use("/uploads", import_express.default.static(UPLOADS_DIR2));
var storage = import_multer.default.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR2);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = import_path2.default.extname(file.originalname);
    cb(null, file.fieldname + "-" + uniqueSuffix + ext);
  }
});
var upload = (0, import_multer.default)({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  // 5MB limit
  fileFilter: (req, file, cb) => {
    const filetypes = /jpeg|jpg|png|webp|gif/;
    const mimetype = filetypes.test(file.mimetype);
    const extname = filetypes.test(import_path2.default.extname(file.originalname).toLowerCase());
    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error("Only images are allowed (jpeg, jpg, png, webp, gif)"));
  }
});
async function getReservedQuantities(startDate, endDate, barangId) {
  let sql = `
    SELECT oi.barang_id, SUM(oi.jumlah) as total_reserved
    FROM order_items oi
    JOIN orders o ON oi.order_id = o.id
    WHERE o.status != 'CANCELLED'
      AND o.tanggal_mulai <= ?
      AND o.tanggal_selesai >= ?
  `;
  const params = [endDate, startDate];
  if (barangId) {
    sql += " AND oi.barang_id = ?";
    params.push(barangId);
  }
  sql += " GROUP BY oi.barang_id";
  const rows = await query(sql, params);
  const result = {};
  for (const row of rows) {
    result[Number(row.barang_id)] = Number(row.total_reserved);
  }
  return result;
}
app.get("/api/db/backup", async (req, res) => {
  try {
    const backup = await backupData();
    res.json(backup);
  } catch (error) {
    console.error("Backup failed:", error);
    res.status(500).json({ error: error.message || "Gagal melakukan backup database." });
  }
});
app.post("/api/db/restore", async (req, res) => {
  try {
    const backup = req.body;
    if (!backup || !backup.tables) {
      return res.status(400).json({ error: "Format backup tidak valid." });
    }
    await restoreData(backup);
    res.json({ message: "Database berhasil di-restore!" });
  } catch (error) {
    console.error("Restore failed:", error);
    res.status(500).json({ error: error.message || "Gagal melakukan restore database." });
  }
});
app.get("/api/dashboard/stats", async (req, res) => {
  try {
    const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
    const barangCount = await query("SELECT COUNT(*) as count FROM barang");
    const customerCount = await query("SELECT COUNT(*) as count FROM customer");
    const ordersCount = await query("SELECT COUNT(*) as count FROM orders");
    const activeOrdersCount = await query("SELECT COUNT(*) as count FROM orders WHERE status = 'ACTIVE' AND tanggal_mulai <= ? AND tanggal_selesai >= ?", [today, today]);
    const transactions = await query("SELECT tipe, SUM(jumlah) as total FROM transactions GROUP BY tipe");
    let income = 0;
    let expense = 0;
    for (const t of transactions) {
      if (t.tipe === "INCOME" || t.tipe === "PENGASILAN") {
        income = Number(t.total) || 0;
      } else if (t.tipe === "EXPENSE" || t.tipe === "PENGELUARAN") {
        expense = Number(t.total) || 0;
      }
    }
    res.json({
      total_barang: Number(barangCount[0]?.count || 0),
      total_customer: Number(customerCount[0]?.count || 0),
      total_orders: Number(ordersCount[0]?.count || 0),
      active_orders_today: Number(activeOrdersCount[0]?.count || 0),
      financial: {
        income,
        expense,
        balance: income - expense
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
app.get("/api/barang", async (req, res) => {
  try {
    const start = req.query.start;
    const end = req.query.end;
    const items = await query("SELECT * FROM barang ORDER BY id DESC");
    if (start && end) {
      const reservedMap = await getReservedQuantities(start, end);
      const enriched = items.map((item) => {
        const reserved = reservedMap[Number(item.id)] || 0;
        const available = Math.max(0, Number(item.total_stock) - Number(item.rusak) - Number(item.maintenance) - reserved);
        return {
          ...item,
          reserved,
          available
        };
      });
      return res.json(enriched);
    }
    const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
    const reservedMapToday = await getReservedQuantities(today, today);
    const enrichedDefault = items.map((item) => {
      const reserved = reservedMapToday[Number(item.id)] || 0;
      const available = Math.max(0, Number(item.total_stock) - Number(item.rusak) - Number(item.maintenance) - reserved);
      return {
        ...item,
        reserved,
        available
      };
    });
    res.json(enrichedDefault);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
app.post("/api/barang", upload.single("foto"), async (req, res) => {
  try {
    const { nama, total_stock, harga, rusak, maintenance } = req.body;
    const fotoPath = req.file ? `/uploads/${req.file.filename}` : null;
    if (!nama || total_stock === void 0 || harga === void 0) {
      return res.status(400).json({ error: "Nama, total stock, dan harga harus diisi." });
    }
    const result = await query(
      "INSERT INTO barang (nama, total_stock, harga, rusak, maintenance, foto) VALUES (?, ?, ?, ?, ?, ?) RETURNING id",
      [
        nama,
        parseInt(total_stock, 10),
        parseInt(harga, 10),
        parseInt(rusak || 0, 10),
        parseInt(maintenance || 0, 10),
        fotoPath
      ]
    );
    res.status(201).json({ id: result[0]?.id, message: "Barang berhasil ditambahkan." });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
app.put("/api/barang/:id", upload.single("foto"), async (req, res) => {
  try {
    const { id } = req.params;
    const { nama, total_stock, harga, rusak, maintenance } = req.body;
    const original = await query("SELECT * FROM barang WHERE id = ?", [id]);
    if (original.length === 0) {
      return res.status(404).json({ error: "Barang tidak ditemukan." });
    }
    let fotoPath = original[0].foto;
    if (req.file) {
      fotoPath = `/uploads/${req.file.filename}`;
    }
    await query(
      "UPDATE barang SET nama = ?, total_stock = ?, harga = ?, rusak = ?, maintenance = ?, foto = ? WHERE id = ?",
      [
        nama || original[0].nama,
        parseInt(total_stock, 10),
        parseInt(harga, 10),
        parseInt(rusak, 10),
        parseInt(maintenance, 10),
        fotoPath,
        id
      ]
    );
    res.json({ message: "Barang berhasil diperbarui." });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
app.delete("/api/barang/:id", async (req, res) => {
  try {
    const { id } = req.params;
    await query("DELETE FROM barang WHERE id = ?", [id]);
    res.json({ message: "Barang berhasil dihapus." });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
app.get("/api/customers", async (req, res) => {
  try {
    const list = await query("SELECT * FROM customer ORDER BY id DESC");
    res.json(list);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
app.post("/api/customers", async (req, res) => {
  try {
    const { nama, telepon, alamat } = req.body;
    if (!nama || !telepon || !alamat) {
      return res.status(400).json({ error: "Nama, telepon, dan alamat wajib diisi." });
    }
    const result = await query(
      "INSERT INTO customer (nama, telepon, alamat) VALUES (?, ?, ?) RETURNING id",
      [nama, telepon, alamat]
    );
    res.status(201).json({ id: result[0]?.id, message: "Customer berhasil ditambahkan." });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
app.put("/api/customers/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { nama, telepon, alamat } = req.body;
    const original = await query("SELECT * FROM customer WHERE id = ?", [id]);
    if (original.length === 0) {
      return res.status(404).json({ error: "Customer tidak ditemukan." });
    }
    await query("UPDATE customer SET nama = ?, telepon = ?, alamat = ? WHERE id = ?", [
      nama || original[0].nama,
      telepon || original[0].telepon,
      alamat || original[0].alamat,
      id
    ]);
    res.json({ message: "Customer berhasil diperbarui." });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
app.delete("/api/customers/:id", async (req, res) => {
  try {
    const { id } = req.params;
    await query("DELETE FROM customer WHERE id = ?", [id]);
    res.json({ message: "Customer berhasil dihapus." });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
app.get("/api/orders", async (req, res) => {
  try {
    const orders = await query(`
      SELECT o.*, c.nama as customer_nama, c.telepon as customer_telepon, c.alamat as customer_alamat
      FROM orders o
      JOIN customer c ON o.customer_id = c.id
      ORDER BY o.id DESC
    `);
    const enrichedOrders = [];
    for (const order of orders) {
      const items = await query(
        `SELECT oi.*, b.nama as barang_nama, b.foto as barang_foto 
         FROM order_items oi
         JOIN barang b ON oi.barang_id = b.id
         WHERE oi.order_id = ?`,
        [order.id]
      );
      enrichedOrders.push({
        ...order,
        items
      });
    }
    res.json(enrichedOrders);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
app.post("/api/orders", async (req, res) => {
  try {
    const { customer_id, tanggal_mulai, tanggal_selesai, status, catatan, items, pay_now, payment_method } = req.body;
    if (!customer_id || !tanggal_mulai || !tanggal_selesai || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "Data order tidak lengkap." });
    }
    const sDate = new Date(tanggal_mulai);
    const eDate = new Date(tanggal_selesai);
    if (isNaN(sDate.getTime()) || isNaN(eDate.getTime())) {
      return res.status(400).json({ error: "Format tanggal mulai atau selesai tidak valid." });
    }
    if (eDate < sDate) {
      return res.status(400).json({ error: "Tanggal selesai tidak boleh sebelum tanggal mulai (Durasi minimal 1 hari)." });
    }
    const diffTime = eDate.getTime() - sDate.getTime();
    const duration = Math.ceil(diffTime / (1e3 * 60 * 60 * 24)) || 1;
    const reservedMap = await getReservedQuantities(tanggal_mulai, tanggal_selesai);
    for (const item of items) {
      const barang = await query("SELECT * FROM barang WHERE id = ?", [item.barang_id]);
      if (barang.length === 0) {
        return res.status(404).json({ error: `Barang ID ${item.barang_id} tidak ditemukan.` });
      }
      const b = barang[0];
      const reserved = reservedMap[Number(b.id)] || 0;
      const available = Math.max(0, Number(b.total_stock) - Number(b.rusak) - Number(b.maintenance) - reserved);
      if (parseInt(item.jumlah, 10) > available) {
        return res.status(400).json({
          error: `Stok tidak mencukupi untuk "${b.nama}". Hanya ${available} unit yang tersedia pada rentang tanggal tersebut.`
        });
      }
    }
    let total_harga = 0;
    const calculatedItems = [];
    for (const item of items) {
      const barang = await query("SELECT * FROM barang WHERE id = ?", [item.barang_id]);
      const b = barang[0];
      const qty = parseInt(item.jumlah, 10);
      const cost = Number(b.harga) * qty;
      total_harga += cost;
      calculatedItems.push({
        barang_id: b.id,
        jumlah: qty,
        harga_satuan: Number(b.harga)
      });
    }
    const orderResult = await query(
      "INSERT INTO orders (customer_id, tanggal_mulai, tanggal_selesai, status, total_harga, catatan) VALUES (?, ?, ?, ?, ?, ?) RETURNING id",
      [customer_id, tanggal_mulai, tanggal_selesai, status || "PENDING", total_harga, catatan || ""]
    );
    const orderId = orderResult[0]?.id;
    for (const ci of calculatedItems) {
      await query(
        "INSERT INTO order_items (order_id, barang_id, jumlah, harga_satuan) VALUES (?, ?, ?, ?)",
        [orderId, ci.barang_id, ci.jumlah, ci.harga_satuan]
      );
    }
    if (pay_now && total_harga > 0) {
      const grandTotal = total_harga * duration;
      await query(
        "INSERT INTO transactions (order_id, tipe, jumlah, tanggal, metode, keterangan) VALUES (?, ?, ?, ?, ?, ?)",
        [
          orderId,
          "INCOME",
          grandTotal,
          tanggal_mulai,
          payment_method || "CASH",
          `Pembayaran lunas untuk Sewa Order #${orderId} (${duration} hari)`
        ]
      );
    }
    res.status(201).json({ id: orderId, message: "Order berhasil dibuat." });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
app.put("/api/orders/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { status, catatan } = req.body;
    const original = await query("SELECT * FROM orders WHERE id = ?", [id]);
    if (original.length === 0) {
      return res.status(404).json({ error: "Order tidak ditemukan." });
    }
    await query("UPDATE orders SET status = ?, catatan = ? WHERE id = ?", [
      status || original[0].status,
      catatan !== void 0 ? catatan : original[0].catatan,
      id
    ]);
    res.json({ message: "Order berhasil diperbarui." });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
app.delete("/api/orders/:id", async (req, res) => {
  try {
    const { id } = req.params;
    await query("DELETE FROM orders WHERE id = ?", [id]);
    res.json({ message: "Order berhasil dihapus." });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
app.get("/api/transactions", async (req, res) => {
  try {
    const list = await query("SELECT * FROM transactions ORDER BY id DESC");
    res.json(list);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
app.post("/api/transactions", async (req, res) => {
  try {
    const { order_id, tipe, jumlah, tanggal, metode, keterangan } = req.body;
    if (!tipe || !jumlah || !tanggal || !metode || !keterangan) {
      return res.status(400).json({ error: "Data transaksi tidak lengkap." });
    }
    const result = await query(
      "INSERT INTO transactions (order_id, tipe, jumlah, tanggal, metode, keterangan) VALUES (?, ?, ?, ?, ?, ?) RETURNING id",
      [order_id || null, tipe, parseInt(jumlah, 10), tanggal, metode, keterangan]
    );
    res.status(201).json({ id: result[0]?.id, message: "Transaksi berhasil dicatat." });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
app.delete("/api/transactions/:id", async (req, res) => {
  try {
    const { id } = req.params;
    await query("DELETE FROM transactions WHERE id = ?", [id]);
    res.json({ message: "Transaksi berhasil dihapus." });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
async function startServer() {
  try {
    await initDb();
    if (process.env.NODE_ENV !== "production") {
      const vite = await (0, import_vite.createServer)({
        server: { middlewareMode: true },
        appType: "spa"
      });
      app.use(vite.middlewares);
    } else {
      const distPath = import_path2.default.join(process.cwd(), "dist");
      app.use(import_express.default.static(distPath));
      app.get("*", (req, res) => {
        res.sendFile(import_path2.default.join(distPath, "index.html"));
      });
    }
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server is running at http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("Failed to start server:", err);
    process.exit(1);
  }
}
startServer();
//# sourceMappingURL=server.cjs.map
