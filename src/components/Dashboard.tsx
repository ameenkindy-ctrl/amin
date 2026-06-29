import React, { useEffect, useState } from "react";
import { motion } from "motion/react";
import { 
  Package, 
  Users, 
  Calendar, 
  TrendingUp, 
  ArrowUpRight, 
  ArrowDownRight, 
  Wallet,
  Activity,
  Award,
  Clock
} from "lucide-react";
import { DashboardStats } from "../types";

interface DashboardProps {
  onNavigate: (tab: string) => void;
}

export default function Dashboard({ onNavigate }: DashboardProps) {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/dashboard/stats");
      if (!res.ok) throw new Error("Gagal mengambil statistik dashboard");
      const data = await res.json();
      setStats(data);
      setError(null);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const formatRupiah = (amount: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-2xl text-red-700">
        <p className="font-medium text-lg">Error memuat dashboard</p>
        <p className="text-sm mt-1">{error}</p>
        <button 
          onClick={fetchStats}
          className="mt-4 px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-medium rounded-xl text-sm transition-colors"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  const items = [
    {
      title: "Total Barang Unik",
      value: stats?.total_barang ?? 0,
      icon: Package,
      color: "from-blue-500/10 to-blue-500/5 text-blue-600 border-blue-100",
      targetTab: "barang"
    },
    {
      title: "Total Customer",
      value: stats?.total_customer ?? 0,
      icon: Users,
      color: "from-purple-500/10 to-purple-500/5 text-purple-600 border-purple-100",
      targetTab: "customer"
    },
    {
      title: "Total Sewa (Booking)",
      value: stats?.total_orders ?? 0,
      icon: Calendar,
      color: "from-indigo-500/10 to-indigo-500/5 text-indigo-600 border-indigo-100",
      targetTab: "orders"
    },
    {
      title: "Sewa Aktif Hari Ini",
      value: stats?.active_orders_today ?? 0,
      icon: Activity,
      color: "from-amber-500/10 to-amber-500/5 text-amber-600 border-amber-100",
      targetTab: "orders"
    }
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-8"
    >
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-zinc-900 font-sans">
          Dashboard Operasional
        </h2>
        <p className="text-zinc-500 text-sm mt-1">
          Ringkasan real-time kondisi inventaris, pelanggan, pesanan, dan keuangan usaha sewa Anda.
        </p>
      </div>

      {/* Grid Statistik Utama */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {items.map((item, idx) => {
          const Icon = item.icon;
          return (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              onClick={() => onNavigate(item.targetTab)}
              className={`p-6 bg-gradient-to-br ${item.color} border rounded-2xl cursor-pointer hover:shadow-md transition-all duration-300 flex items-center justify-between group`}
            >
              <div className="space-y-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  {item.title}
                </span>
                <p className="text-3xl font-bold font-sans tracking-tight text-zinc-900">
                  {item.value}
                </p>
              </div>
              <div className="p-3 bg-white rounded-xl shadow-xs group-hover:scale-110 transition-transform">
                <Icon className="h-6 w-6" />
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Keuangan Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Ringkasan Kas */}
        <div className="lg:col-span-2 p-8 bg-white border border-zinc-100 rounded-3xl space-y-6 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-zinc-900">Ringkasan Arus Kas</h3>
              <p className="text-xs text-zinc-400">Total akumulasi pembukuan transaksi</p>
            </div>
            <span 
              onClick={() => onNavigate("finance")}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700 cursor-pointer flex items-center gap-1 transition-colors"
            >
              Lihat Kas <ArrowUpRight className="h-3 w-3" />
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-6 bg-emerald-50/50 border border-emerald-100 rounded-2xl flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-emerald-700">Total Pemasukan</span>
                <div className="p-1.5 bg-emerald-100 text-emerald-700 rounded-lg">
                  <ArrowUpRight className="h-4 w-4" />
                </div>
              </div>
              <p className="text-xl font-bold text-emerald-900 font-mono tracking-tight">
                {formatRupiah(stats?.financial.income ?? 0)}
              </p>
            </div>

            <div className="p-6 bg-rose-50/50 border border-rose-100 rounded-2xl flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-rose-700">Total Pengeluaran</span>
                <div className="p-1.5 bg-rose-100 text-rose-700 rounded-lg">
                  <ArrowDownRight className="h-4 w-4" />
                </div>
              </div>
              <p className="text-xl font-bold text-rose-900 font-mono tracking-tight">
                {formatRupiah(stats?.financial.expense ?? 0)}
              </p>
            </div>

            <div className="p-6 bg-slate-50 border border-slate-100 rounded-2xl flex flex-col justify-between sm:col-span-1">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-slate-700">Saldo Akhir</span>
                <div className="p-1.5 bg-slate-200 text-slate-700 rounded-lg">
                  <Wallet className="h-4 w-4" />
                </div>
              </div>
              <p className={`text-xl font-bold font-mono tracking-tight ${
                (stats?.financial.balance ?? 0) >= 0 ? "text-slate-900" : "text-rose-600"
              }`}>
                {formatRupiah(stats?.financial.balance ?? 0)}
              </p>
            </div>
          </div>
        </div>

        {/* Status System / Quick Tips */}
        <div className="p-8 bg-zinc-900 text-white rounded-3xl flex flex-col justify-between shadow-lg relative overflow-hidden">
          <div className="absolute -right-16 -bottom-16 w-48 h-48 bg-indigo-500/10 rounded-full blur-2xl"></div>
          
          <div className="space-y-4">
            <div className="p-3 bg-white/10 w-fit rounded-xl">
              <Award className="h-6 w-6 text-indigo-400" />
            </div>
            <div className="space-y-1">
              <h4 className="text-lg font-bold tracking-tight">Sistem Beroperasi Penuh</h4>
              <p className="text-zinc-400 text-xs">
                Aplikasi ini dikonfigurasi dengan perhitungan ketersediaan barang real-time (Quantity-Based Rental System).
              </p>
            </div>
          </div>

          <div className="space-y-3 mt-6 pt-6 border-t border-white/10 text-xs text-zinc-300">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span>Kalkulasi tumpang-tindih tanggal otomatis aktif</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span>Upload foto disimpan di folder /uploads permanen</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span>Penyimpanan database PostgreSQL siap operasional</span>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
