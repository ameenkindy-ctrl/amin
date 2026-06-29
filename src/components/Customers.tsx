import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Users, 
  Plus, 
  Edit2, 
  Trash2, 
  Search, 
  Phone, 
  MapPin, 
  X,
  UserCheck
} from "lucide-react";
import { Customer } from "../types";

export default function Customers() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Form states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [nama, setNama] = useState("");
  const [telepon, setTelepon] = useState("");
  const [alamat, setAlamat] = useState("");
  const [submitLoading, setSubmitLoading] = useState(false);

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/customers");
      if (!res.ok) throw new Error("Gagal mengambil data pelanggan.");
      const data = await res.json();
      setCustomers(data);
      setError(null);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const handleOpenForm = (customer?: Customer) => {
    if (customer) {
      setEditingCustomer(customer);
      setNama(customer.nama);
      setTelepon(customer.telepon);
      setAlamat(customer.alamat);
    } else {
      setEditingCustomer(null);
      setNama("");
      setTelepon("");
      setAlamat("");
    }
    setIsFormOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Apakah Anda yakin ingin menghapus customer ini? Semua data sewa miliknya akan ikut terhapus.")) return;
    try {
      const res = await fetch(`/api/customers/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Gagal menghapus customer.");
      setCustomers(customers.filter((c) => c.id !== id));
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nama || !telepon || !alamat) {
      alert("Harap isi seluruh kolom wajib.");
      return;
    }

    try {
      setSubmitLoading(true);
      const url = editingCustomer ? `/api/customers/${editingCustomer.id}` : "/api/customers";
      const method = editingCustomer ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nama, telepon, alamat }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Gagal menyimpan customer.");
      }

      setIsFormOpen(false);
      fetchCustomers();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmitLoading(false);
    }
  };

  const filteredCustomers = customers.filter((c) =>
    c.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.telepon.includes(searchQuery)
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-zinc-900 font-sans">Data Customer</h2>
          <p className="text-zinc-500 text-sm mt-1">
            Daftar pelanggan aktif untuk operasional sewa alat, meja, kursi, dan perlengkapan pesta lainnya.
          </p>
        </div>
        <button
          onClick={() => handleOpenForm()}
          className="flex items-center gap-2 px-5 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-2xl shadow-xs transition-all duration-300 w-full sm:w-auto justify-center"
        >
          <Plus className="h-5 w-5" />
          Tambah Customer
        </button>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-4 top-3.5 h-5 w-5 text-zinc-400" />
        <input
          type="text"
          placeholder="Cari nama atau telepon customer..."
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
      ) : filteredCustomers.length === 0 ? (
        <div className="text-center py-16 bg-white border border-zinc-100 rounded-3xl">
          <Users className="h-12 w-12 text-zinc-300 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-zinc-700">Belum ada customer</h3>
          <p className="text-zinc-400 text-sm mt-1 max-w-md mx-auto">
            Daftar customer kosong. Silakan tambahkan customer baru melalui tombol di atas.
          </p>
        </div>
      ) : (
        /* Customers Card Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCustomers.map((c) => (
            <motion.div
              key={c.id}
              layout
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="bg-white border border-zinc-100 rounded-3xl p-6 shadow-xs hover:shadow-md hover:border-zinc-200 transition-all flex flex-col justify-between group"
            >
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 font-bold text-lg">
                    {c.nama.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="text-md font-bold text-zinc-900 group-hover:text-indigo-600 transition-colors">
                      {c.nama}
                    </h3>
                    <span className="text-xs text-zinc-400 font-mono">ID Customer: #{c.id}</span>
                  </div>
                </div>

                <div className="space-y-2.5 pt-3 border-t border-zinc-50 text-xs text-zinc-600">
                  <div className="flex items-center gap-2.5">
                    <Phone className="h-4 w-4 text-zinc-400 flex-shrink-0" />
                    <span className="font-mono">{c.telepon}</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <MapPin className="h-4 w-4 text-zinc-400 flex-shrink-0 mt-0.5" />
                    <span>{c.alamat}</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2 pt-5 mt-5 border-t border-zinc-50">
                <button
                  onClick={() => handleOpenForm(c)}
                  className="p-2 text-zinc-600 hover:bg-zinc-100 rounded-lg transition-colors text-xs flex items-center gap-1.5"
                  title="Edit Customer"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(c.id)}
                  className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors text-xs flex items-center gap-1.5"
                  title="Hapus Customer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Hapus
                </button>
              </div>
            </motion.div>
          ))}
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
                  {editingCustomer ? "Edit Customer" : "Tambah Customer Baru"}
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
                  <label className="text-xs font-semibold text-zinc-600">Nama Lengkap *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Budi Santoso"
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white border border-zinc-200 rounded-xl text-zinc-700 text-sm focus:outline-hidden focus:border-indigo-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-600">Nomor Telepon/WA *</label>
                  <input
                    type="tel"
                    required
                    placeholder="Contoh: 081234567890"
                    value={telepon}
                    onChange={(e) => setTelepon(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white border border-zinc-200 rounded-xl text-zinc-700 text-sm focus:outline-hidden focus:border-indigo-500 font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-600">Alamat Lengkap *</label>
                  <textarea
                    required
                    rows={3}
                    placeholder="Contoh: Jl. Merdeka No. 10, Jakarta Selatan"
                    value={alamat}
                    onChange={(e) => setAlamat(e.target.value)}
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
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow-xs transition-colors disabled:bg-indigo-400"
                  >
                    {submitLoading ? "Menyimpan..." : "Simpan Customer"}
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
