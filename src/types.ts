export interface Barang {
  id: number;
  nama: string;
  total_stock: number;
  harga: number;
  rusak: number;
  maintenance: number;
  foto: string | null;
  reserved?: number; // computed dynamically
  available?: number; // computed dynamically
}

export interface Customer {
  id: number;
  nama: string;
  telepon: string;
  alamat: string;
}

export interface OrderItem {
  id?: number;
  order_id?: number;
  barang_id: number;
  jumlah: number;
  harga_satuan: number;
  barang_nama?: string;
  barang_foto?: string | null;
}

export interface Order {
  id: number;
  customer_id: number;
  tanggal_mulai: string;
  tanggal_selesai: string;
  status: "PENDING" | "ACTIVE" | "COMPLETED" | "CANCELLED";
  total_harga: number;
  catatan: string | null;
  created_at: string;
  customer_nama?: string;
  customer_telepon?: string;
  customer_alamat?: string;
  items?: OrderItem[];
}

export interface Transaction {
  id: number;
  order_id: number | null;
  tipe: "INCOME" | "EXPENSE";
  jumlah: number;
  tanggal: string;
  metode: string;
  keterangan: string;
}

export interface DashboardStats {
  total_barang: number;
  total_customer: number;
  total_orders: number;
  active_orders_today: number;
  financial: {
    income: number;
    expense: number;
    balance: number;
  };
}
