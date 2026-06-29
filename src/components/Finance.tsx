import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  TrendingUp, 
  ArrowUpRight, 
  ArrowDownRight, 
  Plus, 
  Search, 
  Trash2, 
  Wallet,
  X,
  PlusCircle,
  MinusCircle
} from "lucide-react";
import { Transaction } from "../types";

export default function Finance() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Statistics
  const [incomeSum, setIncomeSum] = useState(0);
  const [expenseSum, setExpenseSum] = useState(0);

  // Form states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [tipe, setTipe] = useState<"INCOME" | "EXPENSE">("INCOME");
  const [jumlah, setJumlah] = useState<number>(0);
  const [tanggal, setTanggal] = useState(new Date().toISOString().split("T")[0]);
  const [metode, setMetode] = useState("CASH");
  const [keterangan, setKeterangan] = useState("");
  const [submitLoading, setSubmitLoading] = useState(false);

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/transactions");
      if (!res.ok) throw new Error("Gagal memuat kas keuangan.");
      const data = await res.json();
      setTransactions(data);

      // Compute statistics
      let inc = 0;
      let exp = 0;
      data.forEach((t: Transaction) => {
        if (t.tipe === "INCOME") {
          inc += Number(t.jumlah);
        } else {
          exp += Number(t.jumlah);
        }
      });
      setIncomeSum(inc);
      setExpenseSum(exp);
      setError(null);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  const handleOpenForm = (selectedTipe: "INCOME" | "EXPENSE") => {
    setTipe(selectedTipe);
    setJumlah(0);
    setTanggal(new Date().toISOString().split("T")[0]);
    setMetode("CASH");
    setKeterangan("");
    setIsFormOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Apakah Anda yakin ingin menghapus catatan transaksi keuangan ini?")) return;
    try {
      const res = await fetch(`/api/transactions/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Gagal menghapus transaksi.");
      
      // Refresh
      fetchTransactions();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (jumlah <= 0 || !keterangan) {
      alert("Harap isi jumlah nominal dan keterangan transaksi.");
      return;
    }

    try {
      setSubmitLoading(true);
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tipe,
          jumlah,
          tanggal,
          metode,
          keterangan,
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Gagal mencatatkan transaksi.");
      }

      setIsFormOpen(false);
      fetchTransactions();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmitLoading(false);
    }
  };

  const formatRupiah = (amount: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const filteredTransactions = transactions.filter((t) =>
    t.keterangan.toLowerCase().includes(searchQuery.toLowerCase()) ||
    t.metode.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-zinc-900 font-sans">Buku Kas & Keuangan</h2>
          <p className="text-zinc-500 text-sm mt-1">
            Pantau arus kas masuk dari pelunasan sewa dan kas keluar untuk pemeliharaan inventaris atau operasional.
          </p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <button
            onClick={() => handleOpenForm("INCOME")}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-xs shadow-xs transition-all w-full sm:w-auto justify-center"
          >
            <PlusCircle className="h-4 w-4" /> Catat Pemasukan
          </button>
          <button
            onClick={() => handleOpenForm("EXPENSE")}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-xl text-xs shadow-xs transition-all w-full sm:w-auto justify-center"
          >
            <MinusCircle className="h-4 w-4" /> Catat Pengeluaran
          </button>
        </div>
      </div>

      {/* Finance Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 bg-emerald-50/40 border border-emerald-100 rounded-2xl flex items-center gap-4 shadow-2xs">
          <div className="p-3 bg-emerald-100 text-emerald-700 rounded-xl">
            <ArrowUpRight className="h-6 w-6" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-emerald-700 block tracking-wider">Total Pemasukan</span>
            <span className="text-xl font-bold text-emerald-900 font-mono tracking-tight">{formatRupiah(incomeSum)}</span>
          </div>
        </div>

        <div className="p-6 bg-rose-50/40 border border-rose-100 rounded-2xl flex items-center gap-4 shadow-2xs">
          <div className="p-3 bg-rose-100 text-rose-700 rounded-xl">
            <ArrowDownRight className="h-6 w-6" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-rose-700 block tracking-wider">Total Pengeluaran</span>
            <span className="text-xl font-bold text-rose-900 font-mono tracking-tight">{formatRupiah(expenseSum)}</span>
          </div>
        </div>

        <div className="p-6 bg-slate-50 border border-slate-100 rounded-2xl flex items-center gap-4 shadow-2xs">
          <div className="p-3 bg-slate-200 text-slate-700 rounded-xl">
            <Wallet className="h-6 w-6" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-600 block tracking-wider">Saldo Kas Akhir</span>
            <span className={`text-xl font-bold font-mono tracking-tight ${incomeSum - expenseSum >= 0 ? "text-slate-900" : "text-rose-600"}`}>
              {formatRupiah(incomeSum - expenseSum)}
            </span>
          </div>
        </div>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-4 top-3.5 h-5 w-5 text-zinc-400" />
        <input
          type="text"
          placeholder="Cari transaksi berdasarkan keterangan..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-12 pr-4 py-3 bg-white border border-zinc-200 rounded-2xl text-zinc-700 text-sm focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
        />
      </div>

      {/* Loading & Lists */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600"></div>
        </div>
      ) : error ? (
        <div className="p-4 bg-red-50 border border-red-100 rounded-2xl text-red-700 text-sm">
          {error}
        </div>
      ) : filteredTransactions.length === 0 ? (
        <div className="text-center py-16 bg-white border border-zinc-100 rounded-3xl">
          <TrendingUp className="h-12 w-12 text-zinc-300 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-zinc-700">Belum ada transaksi</h3>
          <p className="text-zinc-400 text-sm mt-1 max-w-md mx-auto">
            Pembukuan kas kosong. Pemasukan sewa akan tercatat otomatis di sini jika "Bayar Lunas" dicentang ketika checkout.
          </p>
        </div>
      ) : (
        /* Transactions Ledger Table */
        <div className="bg-white border border-zinc-100 rounded-3xl overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-zinc-700">
              <thead className="bg-zinc-50 border-b border-zinc-100 text-[10px] font-bold uppercase text-zinc-400">
                <tr>
                  <th className="px-6 py-4">Tanggal</th>
                  <th className="px-6 py-4">Tipe</th>
                  <th className="px-6 py-4">Keterangan</th>
                  <th className="px-6 py-4">Metode</th>
                  <th className="px-6 py-4 text-right">Nominal</th>
                  <th className="px-6 py-4 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-50">
                {filteredTransactions.map((t) => (
                  <tr key={t.id} className="hover:bg-zinc-50/50 transition-colors">
                    <td className="px-6 py-4 text-xs font-mono text-zinc-500 whitespace-nowrap">{t.tanggal}</td>
                    <td className="px-6 py-4">
                      {t.tipe === "INCOME" ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold text-xs px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-100">
                          Masuk
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-rose-700 font-semibold text-xs px-2 py-0.5 rounded-full bg-rose-50 border border-rose-100">
                          Keluar
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-zinc-800">
                      <div>
                        <p className="font-medium text-xs sm:text-sm">{t.keterangan}</p>
                        {t.order_id && (
                          <span className="text-[10px] text-zinc-400 font-mono">ID Sewa Terkait: #{t.order_id}</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-xs font-bold text-zinc-500 font-mono">{t.metode}</span>
                    </td>
                    <td className={`px-6 py-4 text-right font-bold font-mono ${t.tipe === "INCOME" ? "text-emerald-600" : "text-rose-600"}`}>
                      {t.tipe === "INCOME" ? "+" : "-"}{formatRupiah(t.jumlah)}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <button
                        onClick={() => handleDelete(t.id)}
                        className="p-1.5 text-zinc-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors inline-block"
                        title="Hapus Catatan"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Form Dialog Backdrop */}
      <AnimatePresence>
        {isFormOpen && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl w-full max-w-md shadow-xl overflow-hidden flex flex-col"
            >
              <div className="p-6 border-b border-zinc-100 flex items-center justify-between">
                <h3 className="text-xl font-bold text-zinc-900">
                  {tipe === "INCOME" ? "Catat Arus Kas Masuk" : "Catat Arus Kas Keluar"}
                </h3>
                <button
                  onClick={() => setIsFormOpen(false)}
                  className="p-2 hover:bg-zinc-100 rounded-full transition-colors"
                >
                  <X className="h-5 w-5 text-zinc-400" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-600">Nominal Transaksi (Rupiah) *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="Nominal Rupiah"
                    value={jumlah || ""}
                    onChange={(e) => setJumlah(parseInt(e.target.value) || 0)}
                    className="w-full px-4 py-2.5 bg-white border border-zinc-200 rounded-xl text-zinc-700 text-sm focus:outline-hidden focus:border-indigo-500 font-mono font-bold"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-zinc-600">Tanggal *</label>
                    <input
                      type="date"
                      required
                      value={tanggal}
                      onChange={(e) => setTanggal(e.target.value)}
                      className="w-full px-4 py-2.5 bg-white border border-zinc-200 rounded-xl text-zinc-700 text-sm focus:outline-hidden focus:border-indigo-500 font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-zinc-600">Metode Bayar *</label>
                    <select
                      value={metode}
                      onChange={(e) => setMetode(e.target.value)}
                      className="w-full px-4 py-2.5 bg-white border border-zinc-200 rounded-xl text-zinc-700 text-sm focus:outline-hidden focus:border-indigo-500"
                    >
                      <option value="CASH">CASH / TUNAI</option>
                      <option value="TRANSFER">TRANSFER BANK</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-600">Keterangan Transaksi *</label>
                  <textarea
                    required
                    rows={3}
                    placeholder={tipe === "INCOME" ? "Contoh: Pembayaran DP Pelanggan x" : "Contoh: Beli cat besi perawatan tiang tenda"}
                    value={keterangan}
                    onChange={(e) => setKeterangan(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white border border-zinc-200 rounded-xl text-zinc-700 text-sm focus:outline-hidden focus:border-indigo-500"
                  ></textarea>
                </div>

                {/* Form Action Footer */}
                <div className="pt-4 border-t border-zinc-100 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsFormOpen(false)}
                    className="px-4 py-2.5 border border-zinc-200 hover:bg-zinc-50 text-zinc-600 text-sm font-semibold rounded-xl transition-colors"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={submitLoading}
                    className={`px-5 py-2.5 text-white text-sm font-semibold rounded-xl shadow-xs transition-colors disabled:opacity-50 ${
                      tipe === "INCOME" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-rose-600 hover:bg-rose-700"
                    }`}
                  >
                    {submitLoading ? "Menyimpan..." : "Simpan Transaksi"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
