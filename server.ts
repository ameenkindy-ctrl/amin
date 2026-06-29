import express from "express";
import path from "path";
import fs from "fs";
import multer from "multer";
import cors from "cors";
import { createServer as createViteServer } from "vite";
import { initDb, query, backupData, restoreData, isPostgres } from "./src/db/client.js";

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// API Connection health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

// Set up persistent uploads folder
const UPLOADS_DIR = path.join(process.cwd(), "uploads");
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Serve uploaded files statically
app.use("/uploads", express.static(UPLOADS_DIR));

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, file.fieldname + "-" + uniqueSuffix + ext);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const filetypes = /jpeg|jpg|png|webp|gif/;
    const mimetype = filetypes.test(file.mimetype);
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error("Only images are allowed (jpeg, jpg, png, webp, gif)"));
  },
});

// Helper: Calculate overlapping reservations for all items or a specific item
// Range: [startDate, endDate]
// Status: orders that are NOT cancelled
async function getReservedQuantities(startDate: string, endDate: string, barangId?: number): Promise<Record<number, number>> {
  let sql = `
    SELECT oi.barang_id, SUM(oi.jumlah) as total_reserved
    FROM order_items oi
    JOIN orders o ON oi.order_id = o.id
    WHERE o.status != 'CANCELLED'
      AND o.tanggal_mulai <= ?
      AND o.tanggal_selesai >= ?
  `;
  const params: any[] = [endDate, startDate];

  if (barangId) {
    sql += " AND oi.barang_id = ?";
    params.push(barangId);
  }

  sql += " GROUP BY oi.barang_id";

  const rows = await query(sql, params);
  const result: Record<number, number> = {};
  for (const row of rows) {
    result[Number(row.barang_id)] = Number(row.total_reserved);
  }
  return result;
}

// --- API ENDPOINTS ---

// BACKUP DATABASE
app.get("/api/db/backup", async (req, res) => {
  try {
    const backup = await backupData();
    res.json(backup);
  } catch (error: any) {
    console.error("Backup failed:", error);
    res.status(500).json({ error: error.message || "Gagal melakukan backup database." });
  }
});

// RESTORE DATABASE
app.post("/api/db/restore", async (req, res) => {
  try {
    const backup = req.body;
    if (!backup || !backup.tables) {
      return res.status(400).json({ error: "Format backup tidak valid." });
    }
    await restoreData(backup);
    res.json({ message: "Database berhasil di-restore!" });
  } catch (error: any) {
    console.error("Restore failed:", error);
    res.status(500).json({ error: error.message || "Gagal melakukan restore database." });
  }
});

// GET SYSTEM STATS (Dashboard)
app.get("/api/dashboard/stats", async (req, res) => {
  try {
    const today = new Date().toISOString().split("T")[0];
    
    const barangCount = await query("SELECT COUNT(*) as count FROM barang");
    const customerCount = await query("SELECT COUNT(*) as count FROM customer");
    const ordersCount = await query("SELECT COUNT(*) as count FROM orders");
    const activeOrdersCount = await query("SELECT COUNT(*) as count FROM orders WHERE status = 'ACTIVE' AND tanggal_mulai <= ? AND tanggal_selesai >= ?", [today, today]);
    
    // Finance Summary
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
        balance: income - expense,
      },
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 1. MASTER BARANG ENDPOINTS
app.get("/api/barang", async (req, res) => {
  try {
    const start = req.query.start as string;
    const end = req.query.end as string;

    const items = await query("SELECT * FROM barang ORDER BY id DESC");

    // If start and end date ranges are provided, compute availability for that range
    if (start && end) {
      const reservedMap = await getReservedQuantities(start, end);
      const enriched = items.map((item) => {
        const reserved = reservedMap[Number(item.id)] || 0;
        const available = Math.max(0, Number(item.total_stock) - Number(item.rusak) - Number(item.maintenance) - reserved);
        return {
          ...item,
          reserved,
          available,
        };
      });
      return res.json(enriched);
    }

    // Default availability based on today's range
    const today = new Date().toISOString().split("T")[0];
    const reservedMapToday = await getReservedQuantities(today, today);
    const enrichedDefault = items.map((item) => {
      const reserved = reservedMapToday[Number(item.id)] || 0;
      const available = Math.max(0, Number(item.total_stock) - Number(item.rusak) - Number(item.maintenance) - reserved);
      return {
        ...item,
        reserved,
        available,
      };
    });

    res.json(enrichedDefault);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/barang", upload.single("foto"), async (req, res) => {
  try {
    const { nama, total_stock, harga, rusak, maintenance } = req.body;
    const fotoPath = req.file ? `/uploads/${req.file.filename}` : null;

    if (!nama || total_stock === undefined || harga === undefined) {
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
        fotoPath,
      ]
    );

    res.status(201).json({ id: result[0]?.id, message: "Barang berhasil ditambahkan." });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.put("/api/barang/:id", upload.single("foto"), async (req, res) => {
  try {
    const { id } = req.params;
    const { nama, total_stock, harga, rusak, maintenance } = req.body;

    // Get original details to preserve photo if not updated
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
        id,
      ]
    );

    res.json({ message: "Barang berhasil diperbarui." });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.delete("/api/barang/:id", async (req, res) => {
  try {
    const { id } = req.params;
    await query("DELETE FROM barang WHERE id = ?", [id]);
    res.json({ message: "Barang berhasil dihapus." });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});


// 2. CUSTOMER ENDPOINTS
app.get("/api/customers", async (req, res) => {
  try {
    const list = await query("SELECT * FROM customer ORDER BY id DESC");
    res.json(list);
  } catch (error: any) {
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
  } catch (error: any) {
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
      id,
    ]);

    res.json({ message: "Customer berhasil diperbarui." });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.delete("/api/customers/:id", async (req, res) => {
  try {
    const { id } = req.params;
    await query("DELETE FROM customer WHERE id = ?", [id]);
    res.json({ message: "Customer berhasil dihapus." });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});


// 3. ORDERS (RENTALS) ENDPOINTS
app.get("/api/orders", async (req, res) => {
  try {
    const orders = await query(`
      SELECT o.*, c.nama as customer_nama, c.telepon as customer_telepon, c.alamat as customer_alamat
      FROM orders o
      JOIN customer c ON o.customer_id = c.id
      ORDER BY o.id DESC
    `);

    // Fetch items for each order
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
        items,
      });
    }

    res.json(enrichedOrders);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/orders", async (req, res) => {
  try {
    const { customer_id, tanggal_mulai, tanggal_selesai, status, catatan, items, pay_now, payment_method } = req.body;

    if (!customer_id || !tanggal_mulai || !tanggal_selesai || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "Data order tidak lengkap." });
    }

    // Validate rental duration
    const sDate = new Date(tanggal_mulai);
    const eDate = new Date(tanggal_selesai);
    if (isNaN(sDate.getTime()) || isNaN(eDate.getTime())) {
      return res.status(400).json({ error: "Format tanggal mulai atau selesai tidak valid." });
    }
    if (eDate < sDate) {
      return res.status(400).json({ error: "Tanggal selesai tidak boleh sebelum tanggal mulai (Durasi minimal 1 hari)." });
    }
    const diffTime = eDate.getTime() - sDate.getTime();
    const duration = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) || 1;

    // 1. Validate real-time stock availability for the range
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
          error: `Stok tidak mencukupi untuk "${b.nama}". Hanya ${available} unit yang tersedia pada rentang tanggal tersebut.`,
        });
      }
    }

    // 2. Compute total cost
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
        harga_satuan: Number(b.harga),
      });
    }

    // 3. Insert order
    const orderResult = await query(
      "INSERT INTO orders (customer_id, tanggal_mulai, tanggal_selesai, status, total_harga, catatan) VALUES (?, ?, ?, ?, ?, ?) RETURNING id",
      [customer_id, tanggal_mulai, tanggal_selesai, status || "PENDING", total_harga, catatan || ""]
    );
    const orderId = orderResult[0]?.id;

    // 4. Insert order items
    for (const ci of calculatedItems) {
      await query(
        "INSERT INTO order_items (order_id, barang_id, jumlah, harga_satuan) VALUES (?, ?, ?, ?)",
        [orderId, ci.barang_id, ci.jumlah, ci.harga_satuan]
      );
    }

    // 5. Optionally handle instant payment transaction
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
          `Pembayaran lunas untuk Sewa Order #${orderId} (${duration} hari)`,
        ]
      );
    }

    res.status(201).json({ id: orderId, message: "Order berhasil dibuat." });
  } catch (error: any) {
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
      catatan !== undefined ? catatan : original[0].catatan,
      id,
    ]);

    // If order was cancelled, we can delete the corresponding transaction or keep it.
    // If status updated to COMPLETED, we can check payments or leave financial ledger as-is.
    res.json({ message: "Order berhasil diperbarui." });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.delete("/api/orders/:id", async (req, res) => {
  try {
    const { id } = req.params;
    await query("DELETE FROM orders WHERE id = ?", [id]);
    res.json({ message: "Order berhasil dihapus." });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});


// 4. TRANSACTIONS (CASH FLOW) ENDPOINTS
app.get("/api/transactions", async (req, res) => {
  try {
    const list = await query("SELECT * FROM transactions ORDER BY id DESC");
    res.json(list);
  } catch (error: any) {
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
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.delete("/api/transactions/:id", async (req, res) => {
  try {
    const { id } = req.params;
    await query("DELETE FROM transactions WHERE id = ?", [id]);
    res.json({ message: "Transaksi berhasil dihapus." });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});


// --- INITIALIZE SERVER ---
async function startServer() {
  try {
    // 1. Initialize tables
    await initDb();

    // 2. Set up Vite integration in non-production environments
    if (process.env.NODE_ENV !== "production") {
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: "spa",
      });
      app.use(vite.middlewares);
    } else {
      const distPath = path.join(process.cwd(), "dist");
      app.use(express.static(distPath));
      app.get("*", (req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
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
