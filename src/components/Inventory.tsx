import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Package, 
  Plus, 
  Edit2, 
  Trash2, 
  Wrench, 
  AlertTriangle, 
  Image as ImageIcon,
  Check,
  Search,
  Calendar,
  X
} from "lucide-react";
import { Barang } from "../types";

export default function Inventory() {
  const [items, setItems] = useState<Barang[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  
  // Date range for checking stock availability
  const todayStr = new Date().toISOString().split("T")[0];
  const nextWeekStr = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
  const [startDate, setStartDate] = useState(todayStr);
  const [endDate, setEndDate] = useState(nextWeekStr);

  // Form states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Barang | null>(null);
  const [nama, setNama] = useState("");
  const [totalStock, setTotalStock] = useState<number>(0);
  const [harga, setHarga] = useState<number>(0);
  const [rusak, setRusak] = useState<number>(0);
  const [maintenance, setMaintenance] = useState<number>(0);
  const [fotoFile, setFotoFile] = useState<File | null>(null);
  const [fotoPreview, setFotoPreview] = useState<string | null>(null);
  const [submitLoading, setSubmitLoading] = useState(false);

  const fetchItems = async () => {
    try {
      setLoading(true);
      const url = `/api/barang?start=${startDate}&end=${endDate}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Gagal memuat daftar barang.");
      const data = await res.json();
      setItems(data);
      setError(null);
    } catch (err: any) {
      setError(err.message || "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, [startDate, endDate]);

  const handleOpenForm = (item?: Barang) => {
    if (item) {
      setEditingItem(item);
      setNama(item.nama);
      setTotalStock(item.total_stock);
      setHarga(item.harga);
      setRusak(item.rusak);
      setMaintenance(item.maintenance);
      setFotoPreview(item.foto || null);
    } else {
      setEditingItem(null);
      setNama("");
      setTotalStock(0);
      setHarga(0);
      setRusak(0);
      setMaintenance(0);
      setFotoPreview(null);
    }
    setFotoFile(null);
    setIsFormOpen(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFotoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setFotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Apakah Anda yakin ingin menghapus barang ini?")) return;
    try {
      const res = await fetch(`/api/barang/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Gagal menghapus barang.");
      setItems(items.filter((item) => item.id !== id));
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nama || totalStock === undefined || harga === undefined) {
      alert("Harap isi semua kolom wajib.");
      return;
    }

    try {
      setSubmitLoading(true);
      const formData = new FormData();
      formData.append("nama", nama);
      formData.append("total_stock", totalStock.toString());
      formData.append("harga", harga.toString());
      formData.append("rusak", rusak.toString());
      formData.append("maintenance", maintenance.toString());
      if (fotoFile) {
        formData.append("foto", fotoFile);
      }

      const url = editingItem ? `/api/barang/${editingItem.id}` : "/api/barang";
      const method = editingItem ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        body: formData,
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Gagal menyimpan data barang.");
      }

      setIsFormOpen(false);
      fetchItems();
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

  const filteredItems = items.filter((item) =>
    item.nama.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-zinc-900 font-sans">Master Barang & Inventaris</h2>
          <p className="text-zinc-500 text-sm mt-1">
            Kelola stok barang, harga sewa, barang rusak, dan periksa ketersediaan real-time berdasarkan tanggal sewa.
          </p>
        </div>
        <button
          onClick={() => handleOpenForm()}
          className="flex items-center gap-2 px-5 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-2xl shadow-xs transition-all duration-300 w-full sm:w-auto justify-center"
        >
          <Plus className="h-5 w-5" />
          Tambah Barang
        </button>
      </div>

      {/* Date Range Selector to Check Available Inventory */}
      <div className="p-6 bg-slate-50 border border-slate-100 rounded-3xl grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
        <div className="flex items-center gap-2 text-zinc-700">
          <Calendar className="h-5 w-5 text-indigo-600 flex-shrink-0" />
          <span className="font-semibold text-sm">Cek Ketersediaan Rentang Tanggal:</span>
        </div>
        <div className="grid grid-cols-2 gap-2 md:col-span-2">
          <div className="flex flex-col gap-1">
            <label className="text-[10px] uppercase tracking-wider font-semibold text-zinc-400">Tanggal Mulai</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="px-3 py-2 bg-white border border-zinc-200 rounded-xl text-zinc-700 text-sm focus:outline-hidden focus:border-indigo-500 font-mono"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[10px] uppercase tracking-wider font-semibold text-zinc-400">Tanggal Selesai</label>
            <input
              type="date"
              value={endDate}
              min={startDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="px-3 py-2 bg-white border border-zinc-200 rounded-xl text-zinc-700 text-sm focus:outline-hidden focus:border-indigo-500 font-mono"
            />
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-4 top-3.5 h-5 w-5 text-zinc-400" />
        <input
          type="text"
          placeholder="Cari nama barang..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-12 pr-4 py-3 bg-white border border-zinc-200 rounded-2xl text-zinc-700 text-sm focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
        />
      </div>

      {/* Loading & State Handler */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600"></div>
        </div>
      ) : error ? (
        <div className="p-4 bg-red-50 border border-red-100 rounded-2xl text-red-700 text-sm">
          {error}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="text-center py-16 bg-white border border-zinc-100 rounded-3xl">
          <Package className="h-12 w-12 text-zinc-300 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-zinc-700">Belum ada barang</h3>
          <p className="text-zinc-400 text-sm mt-1 max-w-md mx-auto">
            Daftar barang inventaris kosong. Silakan tambahkan barang sewa baru di atas.
          </p>
        </div>
      ) : (
        /* Inventory Items Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredItems.map((item) => {
            const available = item.available ?? 0;
            const reserved = item.reserved ?? 0;
            
            return (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-white border border-zinc-100 rounded-3xl overflow-hidden shadow-xs flex flex-col justify-between hover:border-zinc-200 transition-all group"
              >
                <div>
                  {/* Photo Section */}
                  <div className="h-48 bg-zinc-50 border-b border-zinc-100 relative overflow-hidden flex items-center justify-center">
                    {item.foto ? (
                      <img
                        src={item.foto}
                        alt={item.nama}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="flex flex-col items-center text-zinc-300">
                        <ImageIcon className="h-10 w-10 mb-2" />
                        <span className="text-xs">Tidak ada foto</span>
                      </div>
                    )}
                    <span className="absolute top-4 right-4 px-3 py-1 bg-zinc-900/80 backdrop-blur-xs text-white text-xs font-semibold rounded-full font-mono">
                      {formatRupiah(item.harga)} / hari
                    </span>
                  </div>

                  {/* Body Info */}
                  <div className="p-6 space-y-4">
                    <div>
                      <h3 className="text-lg font-bold text-zinc-900">{item.nama}</h3>
                      <span className="text-xs font-mono text-zinc-400">ID: #{item.id}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="p-3 bg-zinc-50 border border-zinc-100 rounded-xl">
                        <span className="text-zinc-400 block mb-0.5 font-medium">Total Stok</span>
                        <span className="text-lg font-bold text-zinc-800 font-sans">{item.total_stock}</span>
                      </div>
                      
                      <div className="p-3 bg-indigo-50/50 border border-indigo-100 rounded-xl">
                        <span className="text-indigo-600 block mb-0.5 font-medium">Ketersediaan</span>
                        <span className="text-lg font-bold text-indigo-700 font-sans">{available}</span>
                      </div>
                    </div>

                    {/* Breakdown metrics */}
                    <div className="space-y-2 text-xs pt-2 border-t border-zinc-50">
                      <div className="flex justify-between items-center text-zinc-500">
                        <span className="flex items-center gap-1.5">
                          <Check className="h-3.5 w-3.5 text-emerald-500" />
                          Siap Sewa (Stok Bagus)
                        </span>
                        <span className="font-semibold text-zinc-700">
                          {item.total_stock - item.rusak - item.maintenance}
                        </span>
                      </div>

                      <div className="flex justify-between items-center text-zinc-500">
                        <span className="flex items-center gap-1.5">
                          <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                          Barang Rusak
                        </span>
                        <span className={`font-semibold ${item.rusak > 0 ? "text-amber-600" : "text-zinc-700"}`}>
                          {item.rusak}
                        </span>
                      </div>

                      <div className="flex justify-between items-center text-zinc-500">
                        <span className="flex items-center gap-1.5">
                          <Wrench className="h-3.5 w-3.5 text-blue-500" />
                          Sedang Maintenance
                        </span>
                        <span className={`font-semibold ${item.maintenance > 0 ? "text-blue-600" : "text-zinc-700"}`}>
                          {item.maintenance}
                        </span>
                      </div>

                      <div className="flex justify-between items-center text-zinc-500">
                        <span className="flex items-center gap-1.5 text-zinc-400">
                          <Calendar className="h-3.5 w-3.5 text-indigo-400" />
                          Booking Terjadwal
                        </span>
                        <span className="font-semibold text-zinc-500">
                          {reserved}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Actions Footer */}
                <div className="px-6 py-4 bg-zinc-50/70 border-t border-zinc-100 flex items-center justify-end gap-2">
                  <button
                    onClick={() => handleOpenForm(item)}
                    className="p-2 text-zinc-600 hover:bg-zinc-200/50 rounded-lg transition-colors"
                    title="Edit Barang"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                    title="Hapus Barang"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            );
          })}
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
              className="bg-white rounded-3xl w-full max-w-lg shadow-xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="p-6 border-b border-zinc-100 flex items-center justify-between">
                <h3 className="text-xl font-bold text-zinc-900">
                  {editingItem ? "Edit Barang" : "Tambah Barang Baru"}
                </h3>
                <button
                  onClick={() => setIsFormOpen(false)}
                  className="p-2 hover:bg-zinc-100 rounded-full transition-colors"
                >
                  <X className="h-5 w-5 text-zinc-400" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 flex-1">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-600">Nama Barang *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Kursi Plastik Hijau"
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white border border-zinc-200 rounded-xl text-zinc-700 text-sm focus:outline-hidden focus:border-indigo-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-zinc-600">Total Stok *</label>
                    <input
                      type="number"
                      required
                      min="0"
                      value={totalStock}
                      onChange={(e) => setTotalStock(parseInt(e.target.value) || 0)}
                      className="w-full px-4 py-2.5 bg-white border border-zinc-200 rounded-xl text-zinc-700 text-sm focus:outline-hidden focus:border-indigo-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-zinc-600">Harga Sewa / Hari *</label>
                    <input
                      type="number"
                      required
                      min="0"
                      value={harga}
                      onChange={(e) => setHarga(parseInt(e.target.value) || 0)}
                      className="w-full px-4 py-2.5 bg-white border border-zinc-200 rounded-xl text-zinc-700 text-sm focus:outline-hidden focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-zinc-600">Barang Rusak</label>
                    <input
                      type="number"
                      min="0"
                      value={rusak}
                      onChange={(e) => setRusak(parseInt(e.target.value) || 0)}
                      className="w-full px-4 py-2.5 bg-white border border-zinc-200 rounded-xl text-zinc-700 text-sm focus:outline-hidden focus:border-indigo-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-zinc-600">Sedang Maintenance</label>
                    <input
                      type="number"
                      min="0"
                      value={maintenance}
                      onChange={(e) => setMaintenance(parseInt(e.target.value) || 0)}
                      className="w-full px-4 py-2.5 bg-white border border-zinc-200 rounded-xl text-zinc-700 text-sm focus:outline-hidden focus:border-indigo-500"
                    />
                  </div>
                </div>

                {/* Photo Upload Section */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-zinc-600">Foto Barang</label>
                  <div className="flex items-center gap-4">
                    {fotoPreview ? (
                      <div className="relative w-24 h-24 rounded-xl border border-zinc-200 overflow-hidden flex-shrink-0">
                        <img
                          src={fotoPreview}
                          alt="Preview"
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setFotoPreview(null);
                            setFotoFile(null);
                          }}
                          className="absolute top-1 right-1 p-1 bg-rose-600 hover:bg-rose-700 text-white rounded-full transition-colors"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ) : (
                      <div className="w-24 h-24 bg-zinc-50 border border-dashed border-zinc-200 rounded-xl flex items-center justify-center text-zinc-300 flex-shrink-0">
                        <ImageIcon className="h-8 w-8" />
                      </div>
                    )}
                    <div className="flex-1">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="hidden"
                        id="foto-upload"
                      />
                      <label
                        htmlFor="foto-upload"
                        className="inline-block px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-xs font-semibold rounded-lg cursor-pointer transition-colors"
                      >
                        Pilih Gambar
                      </label>
                      <p className="text-[10px] text-zinc-400 mt-1">
                        Disarankan aspek rasio 4:3, format PNG, JPG, JPEG, WEBP maksimal 5MB.
                      </p>
                    </div>
                  </div>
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
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow-xs transition-colors disabled:bg-indigo-400"
                  >
                    {submitLoading ? "Menyimpan..." : "Simpan"}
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
