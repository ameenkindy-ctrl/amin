import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Calendar, 
  Plus, 
  Trash2, 
  Printer, 
  DollarSign, 
  Clock, 
  CheckCircle, 
  AlertCircle,
  XCircle,
  X,
  FileText,
  Search,
  ShoppingCart,
  User,
  MapPin,
  Phone,
  Package,
  Eye
} from "lucide-react";
import { Order, Customer, Barang, OrderItem } from "../types";

const addDaysToDate = (dateStr: string, days: number) => {
  const [year, month, day] = dateStr.split("-").map(Number);
  const d = new Date(year, month - 1, day);
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const rDay = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${rDay}`;
};

const monthsIndonesian = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

const formatIndonesianDate = (ymdStr: string) => {
  if (!ymdStr) return "";
  const parts = ymdStr.split("-");
  if (parts.length !== 3) return ymdStr;
  const year = parseInt(parts[0], 10);
  const monthIdx = parseInt(parts[1], 10) - 1;
  const dateNum = parseInt(parts[2], 10);

  const daysOfWeek = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  const d = new Date(year, monthIdx, dateNum);
  const dayName = daysOfWeek[d.getDay()];
  const monthName = monthsIndonesian[monthIdx];

  return `${dayName}, ${dateNum} ${monthName} ${year}`;
};

export default function Orders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [barangList, setBarangList] = useState<Barang[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // View mode switcher ("list" | "calendar")
  const [viewMode, setViewMode] = useState<"list" | "calendar">("list");

  // Rental Calendar States
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth()); // 0-11
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [calendarSearchQuery, setCalendarSearchQuery] = useState("");

  // Create Order Wizard States
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const todayStr = new Date().toISOString().split("T")[0];
  const nextWeekStr = addDaysToDate(todayStr, 1);
  const [startDate, setStartDate] = useState(todayStr);
  const [endDate, setEndDate] = useState(nextWeekStr);
  const [wizardItems, setWizardItems] = useState<{ barang_id: number; jumlah: number; harga_satuan: number; nama: string; maxAvailable: number }[]>([]);
  const [selectedBarangId, setSelectedBarangId] = useState<string>("");
  const [inputQty, setInputQty] = useState<number>(1);
  const [catatan, setCatatan] = useState("");
  const [payNow, setPayNow] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [wizardLoading, setWizardLoading] = useState(false);

  // Active / Selected Order for Invoice view
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      // Fetch orders
      const ordersRes = await fetch("/api/orders");
      if (!ordersRes.ok) throw new Error("Gagal mengambil data sewa.");
      const ordersData = await ordersRes.json();
      setOrders(ordersData);

      // Fetch customers for checkout dropdown
      const customersRes = await fetch("/api/customers");
      if (customersRes.ok) {
        const customersData = await customersRes.json();
        setCustomers(customersData);
      }

      // Fetch all barang for calculations/calendar
      const barangRes = await fetch("/api/barang");
      if (barangRes.ok) {
        const barangData = await barangRes.json();
        setBarangList(barangData);
      }

      setError(null);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Fetch available barang whenever checkout date range changes
  useEffect(() => {
    if (isWizardOpen && startDate && endDate) {
      fetchAvailableBarang();
    }
  }, [isWizardOpen, startDate, endDate]);

  const fetchAvailableBarang = async () => {
    try {
      const res = await fetch(`/api/barang?start=${startDate}&end=${endDate}`);
      if (res.ok) {
        const data = await res.json();
        setBarangList(data);
      }
    } catch (err) {
      console.error("Gagal memuat barang tersedia:", err);
    }
  };

  const handleOpenWizard = () => {
    setSelectedCustomerId("");
    setStartDate(todayStr);
    setEndDate(nextWeekStr);
    setWizardItems([]);
    setSelectedBarangId("");
    setInputQty(1);
    setCatatan("");
    setPayNow(false);
    setPaymentMethod("CASH");
    setIsWizardOpen(true);
  };

  const handleAddItemToWizard = () => {
    if (!selectedBarangId) return;
    const bId = parseInt(selectedBarangId, 10);
    const item = barangList.find((b) => b.id === bId);
    if (!item) return;

    const available = item.available ?? 0;
    if (inputQty <= 0) {
      alert("Jumlah barang harus minimal 1.");
      return;
    }
    if (inputQty > available) {
      alert(`Stok tidak mencukupi. Tersedia ${available} unit.`);
      return;
    }

    // Check if already in cart
    const existingIdx = wizardItems.findIndex((wi) => wi.barang_id === bId);
    if (existingIdx > -1) {
      const newQty = wizardItems[existingIdx].jumlah + inputQty;
      if (newQty > available) {
        alert(`Total jumlah (${newQty}) melebihi ketersediaan (${available} unit).`);
        return;
      }
      const updated = [...wizardItems];
      updated[existingIdx].jumlah = newQty;
      setWizardItems(updated);
    } else {
      setWizardItems([
        ...wizardItems,
        {
          barang_id: bId,
          jumlah: inputQty,
          harga_satuan: item.harga,
          nama: item.nama,
          maxAvailable: available
        }
      ]);
    }

    setSelectedBarangId("");
    setInputQty(1);
  };

  const handleRemoveItemFromWizard = (index: number) => {
    setWizardItems(wizardItems.filter((_, idx) => idx !== index));
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomerId) {
      alert("Harap pilih customer.");
      return;
    }
    const duration = calculateTotalDuration(startDate, endDate);
    if (duration < 1) {
      alert("Durasi peminjaman harus minimal 1 hari.");
      return;
    }
    if (wizardItems.length === 0) {
      alert("Keranjang belanja kosong. Harap tambahkan barang sewa.");
      return;
    }

    try {
      setWizardLoading(true);
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_id: parseInt(selectedCustomerId, 10),
          tanggal_mulai: startDate,
          tanggal_selesai: endDate,
          status: "PENDING",
          catatan,
          items: wizardItems.map((wi) => ({
            barang_id: wi.barang_id,
            jumlah: wi.jumlah,
          })),
          pay_now: payNow,
          payment_method: paymentMethod,
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Gagal membuat sewa.");
      }

      setIsWizardOpen(false);
      fetchData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setWizardLoading(false);
    }
  };

  const handleUpdateStatus = async (orderId: number, currentStatus: string, newStatus: string) => {
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error("Gagal memperbarui status order.");
      
      // Update local state
      setOrders(orders.map((o) => o.id === orderId ? { ...o, status: newStatus as any } : o));
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDeleteOrder = async (id: number) => {
    if (!window.confirm("Apakah Anda yakin ingin menghapus transaksi sewa ini? Data inventaris yang terbooking akan otomatis dilepaskan kembali.")) return;
    try {
      const res = await fetch(`/api/orders/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Gagal menghapus sewa.");
      setOrders(orders.filter((o) => o.id !== id));
    } catch (err: any) {
      alert(err.message);
    }
  };

  const formatRupiah = (amount: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const calculateTotalDuration = (start: string, end: string) => {
    if (!start || !end) return 1;
    const sDate = new Date(start);
    const eDate = new Date(end);
    if (isNaN(sDate.getTime()) || isNaN(eDate.getTime())) return 1;
    if (eDate < sDate) return 0;
    const diffTime = eDate.getTime() - sDate.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) || 1;
    return diffDays;
  };

  const getCalendarDays = (year: number, month: number) => {
    const firstDayOfMonth = new Date(year, month, 1);
    const startDayOfWeek = firstDayOfMonth.getDay();
    const startDate = new Date(firstDayOfMonth);
    startDate.setDate(1 - startDayOfWeek);

    const days: Date[] = [];
    for (let i = 0; i < 42; i++) {
      days.push(new Date(startDate));
      startDate.setDate(startDate.getDate() + 1);
    }
    return days;
  };

  const formatDateToYMD = (date: Date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };

  const getDayReservations = (ymd: string) => {
    const dayReservations: { orderId: number; customerNama: string; status: string; items: { barangId: number; barangNama: string; jumlah: number }[] }[] = [];
    const itemReservedCounts: Record<number, number> = {};

    orders.forEach((order) => {
      if (order.status === "CANCELLED") return;
      if (order.tanggal_mulai <= ymd && order.tanggal_selesai >= ymd) {
        const orderItems = order.items || [];
        dayReservations.push({
          orderId: order.id,
          customerNama: order.customer_nama || "Customer",
          status: order.status,
          items: orderItems.map((item) => ({
            barangId: item.barang_id,
            barangNama: item.barang_nama || "Barang",
            jumlah: item.jumlah,
          })),
        });

        orderItems.forEach((item) => {
          itemReservedCounts[item.barang_id] = (itemReservedCounts[item.barang_id] || 0) + item.jumlah;
        });
      }
    });

    return { dayReservations, itemReservedCounts };
  };

  const filteredOrders = orders.filter((o) =>
    o.customer_nama?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    o.id.toString() === searchQuery
  );

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PENDING":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 text-amber-700 text-xs font-semibold rounded-full border border-amber-100">
            <Clock className="h-3.5 w-3.5" /> Booking (Pending)
          </span>
        );
      case "ACTIVE":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-50 text-indigo-700 text-xs font-semibold rounded-full border border-indigo-100">
            <Calendar className="h-3.5 w-3.5 animate-pulse" /> Aktif / Disewa
          </span>
        );
      case "COMPLETED":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-700 text-xs font-semibold rounded-full border border-emerald-100">
            <CheckCircle className="h-3.5 w-3.5" /> Selesai / Kembali
          </span>
        );
      case "CANCELLED":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-rose-50 text-rose-700 text-xs font-semibold rounded-full border border-rose-100">
            <XCircle className="h-3.5 w-3.5" /> Dibatalkan
          </span>
        );
      default:
        return null;
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-zinc-900 font-sans">Sewa & Booking (Order)</h2>
          <p className="text-zinc-500 text-sm mt-1">
            Manajemen persewaan barang, ketersediaan, penjadwalan, invoice, dan pelacakan status pengembalian.
          </p>
        </div>
        <button
          onClick={handleOpenWizard}
          className="flex items-center gap-2 px-5 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-2xl shadow-xs transition-all duration-300 w-full sm:w-auto justify-center"
        >
          <Plus className="h-5 w-5" />
          Sewa Baru (Checkout)
        </button>
      </div>

      {/* Tab Navigation */}
      <div className="flex border-b border-zinc-200">
        <button
          onClick={() => setViewMode("list")}
          className={`flex items-center gap-2 px-6 py-3 border-b-2 font-semibold text-sm transition-all duration-200 ${
            viewMode === "list"
              ? "border-indigo-600 text-indigo-600 font-bold"
              : "border-transparent text-zinc-500 hover:text-zinc-800 hover:border-zinc-300"
          }`}
        >
          <FileText className="h-4 w-4" />
          Daftar Sewa & Order
        </button>
        <button
          onClick={() => setViewMode("calendar")}
          className={`flex items-center gap-2 px-6 py-3 border-b-2 font-semibold text-sm transition-all duration-200 ${
            viewMode === "calendar"
              ? "border-indigo-600 text-indigo-600 font-bold"
              : "border-transparent text-zinc-500 hover:text-zinc-800 hover:border-zinc-300"
          }`}
        >
          <Calendar className="h-4 w-4" />
          Kalender Penyewaan & Ketersediaan
        </button>
      </div>

      {viewMode === "list" ? (
        <>
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-4 top-3.5 h-5 w-5 text-zinc-400" />
            <input
              type="text"
              placeholder="Cari ID sewa (#12) atau nama customer..."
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
          ) : filteredOrders.length === 0 ? (
            <div className="text-center py-16 bg-white border border-zinc-100 rounded-3xl">
              <Calendar className="h-12 w-12 text-zinc-300 mx-auto mb-3" />
              <h3 className="text-lg font-bold text-zinc-700">Belum ada sewa terdaftar</h3>
              <p className="text-zinc-400 text-sm mt-1 max-w-md mx-auto">
                Daftar persewaan kosong. Silakan buat transaksi sewa baru menggunakan tombol di atas.
              </p>
            </div>
          ) : (
            /* Orders Table / List */
            <div className="space-y-4">
              {filteredOrders.map((order) => {
                const duration = calculateTotalDuration(order.tanggal_mulai, order.tanggal_selesai);
                return (
                  <motion.div
                    key={order.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="bg-white border border-zinc-100 rounded-3xl p-6 shadow-xs hover:border-zinc-200 transition-all space-y-4"
                  >
                    {/* Header row */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-zinc-50">
                      <div className="space-y-1">
                        <div className="flex items-center gap-3">
                          <span className="font-bold text-lg text-zinc-950 font-sans">Sewa #{order.id}</span>
                          {getStatusBadge(order.status)}
                        </div>
                        <div className="text-xs text-zinc-400 flex flex-wrap gap-x-4 gap-y-1 font-mono">
                          <span>Mulai: {order.tanggal_mulai}</span>
                          <span>Selesai: {order.tanggal_selesai} ({duration} hari)</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {/* Status Transitions */}
                        {order.status === "PENDING" && (
                          <button
                            onClick={() => handleUpdateStatus(order.id, "PENDING", "ACTIVE")}
                            className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg transition-colors"
                          >
                            Set Aktif (Keluar)
                          </button>
                        )}
                        {order.status === "ACTIVE" && (
                          <button
                            onClick={() => handleUpdateStatus(order.id, "ACTIVE", "COMPLETED")}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg transition-colors"
                          >
                            Set Kembali (Selesai)
                          </button>
                        )}
                        {order.status !== "CANCELLED" && order.status !== "COMPLETED" && (
                          <button
                            onClick={() => handleUpdateStatus(order.id, order.status, "CANCELLED")}
                            className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-semibold rounded-lg transition-colors"
                          >
                            Batalkan
                          </button>
                        )}
                        <button
                          onClick={() => setSelectedOrder(order)}
                          className="p-2 border border-zinc-200 hover:bg-zinc-50 rounded-lg text-zinc-600 transition-colors flex items-center gap-1.5 text-xs font-semibold"
                          title="Lihat Invoice"
                        >
                          <Eye className="h-4 w-4" /> Invoice
                        </button>
                        <button
                          onClick={() => handleDeleteOrder(order.id)}
                          className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          title="Hapus Transaksi"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {/* Body row: Customer & Items */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-sm">
                      {/* Customer Info */}
                      <div className="p-4 bg-zinc-50 rounded-2xl space-y-2">
                        <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-400">Penyewa / Customer</span>
                        <div className="space-y-1">
                          <p className="font-bold text-zinc-800 flex items-center gap-1.5">
                            <User className="h-4 w-4 text-zinc-400" /> {order.customer_nama}
                          </p>
                          <p className="text-xs text-zinc-500 flex items-center gap-1.5">
                            <Phone className="h-3.5 w-3.5 text-zinc-400" /> {order.customer_telepon}
                          </p>
                          <p className="text-xs text-zinc-500 flex items-start gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-zinc-400 mt-0.5" /> {order.customer_alamat}
                          </p>
                        </div>
                      </div>

                      {/* Items List */}
                      <div className="lg:col-span-2 space-y-2">
                        <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-400">Rincian Barang</span>
                        <div className="space-y-2">
                          {order.items?.map((item, idx) => (
                            <div key={idx} className="flex items-center justify-between p-3 bg-zinc-50 border border-zinc-100 rounded-xl text-xs">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg bg-zinc-200 flex items-center justify-center text-zinc-500 overflow-hidden">
                                  {item.barang_foto ? (
                                    <img src={item.barang_foto} alt={item.barang_nama} className="w-full h-full object-cover" />
                                  ) : (
                                    <Package className="h-4 w-4" />
                                  )}
                                </div>
                                <div>
                                  <p className="font-bold text-zinc-800">{item.barang_nama}</p>
                                  <span className="text-zinc-400 font-mono text-[10px]">{formatRupiah(item.harga_satuan)} / unit / hari</span>
                                </div>
                              </div>
                              <div className="text-right font-mono">
                                <p className="font-bold text-zinc-800">{item.jumlah} unit</p>
                                <p className="text-zinc-500 text-[10px]">
                                  Total: {formatRupiah(item.harga_satuan * item.jumlah * duration)}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Footer notes & Price */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-4 border-t border-zinc-50">
                      <div className="text-xs text-zinc-500 max-w-lg">
                        {order.catatan ? (
                          <p><strong className="text-zinc-700">Catatan:</strong> {order.catatan}</p>
                        ) : (
                          <span className="italic text-zinc-300">Tidak ada catatan</span>
                        )}
                      </div>
                      <div className="text-right">
                        <span className="text-xs text-zinc-400 block font-medium">Grand Total Sewa</span>
                        <span className="text-xl font-extrabold text-indigo-700 font-mono tracking-tight">
                          {formatRupiah(order.total_harga * duration)}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        /* --- RENTAL CALENDAR VIEW --- */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Monthly Calendar Grid */}
          <div className="lg:col-span-7 bg-white border border-zinc-100 rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-zinc-900">
                  {monthsIndonesian[currentMonth]} {currentYear}
                </h3>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Gunakan tombol navigasi untuk mengubah bulan sewa.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    if (currentMonth === 0) {
                      setCurrentMonth(11);
                      setCurrentYear((prev) => prev - 1);
                    } else {
                      setCurrentMonth((prev) => prev - 1);
                    }
                  }}
                  className="p-2 border border-zinc-200 hover:bg-zinc-50 rounded-xl text-zinc-600 transition-colors cursor-pointer text-sm font-bold"
                  title="Bulan Sebelumnya"
                >
                  &larr;
                </button>
                <button
                  onClick={() => {
                    const now = new Date();
                    setCurrentMonth(now.getMonth());
                    setCurrentYear(now.getFullYear());
                    setSelectedCalendarDate(now.toISOString().split("T")[0]);
                  }}
                  className="px-3 py-2 border border-zinc-200 hover:bg-zinc-50 rounded-xl text-zinc-600 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  Hari Ini
                </button>
                <button
                  onClick={() => {
                    if (currentMonth === 11) {
                      setCurrentMonth(0);
                      setCurrentYear((prev) => prev + 1);
                    } else {
                      setCurrentMonth((prev) => prev + 1);
                    }
                  }}
                  className="p-2 border border-zinc-200 hover:bg-zinc-50 rounded-xl text-zinc-600 transition-colors cursor-pointer text-sm font-bold"
                  title="Bulan Berikutnya"
                >
                  &rarr;
                </button>
              </div>
            </div>

            {/* Grid of Weekdays */}
            <div className="grid grid-cols-7 gap-1 text-center font-bold text-xs text-zinc-400 py-2 border-b border-zinc-50">
              {["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"].map((day) => (
                <div key={day} className="py-1">{day}</div>
              ))}
            </div>

            {/* Grid of Calendar Days */}
            <div className="grid grid-cols-7 gap-1.5">
              {getCalendarDays(currentYear, currentMonth).map((date, idx) => {
                const ymd = formatDateToYMD(date);
                const isCurrentMonth = date.getMonth() === currentMonth;
                const isToday = ymd === todayStr;
                const isSelected = ymd === selectedCalendarDate;
                
                // Calculate rentals on this date
                const { itemReservedCounts } = getDayReservations(ymd);
                const totalRentedItems = Object.values(itemReservedCounts).reduce((a, b) => a + b, 0);

                return (
                  <button
                    key={idx}
                    onClick={() => setSelectedCalendarDate(ymd)}
                    className={`min-h-[76px] p-2 flex flex-col items-start justify-between border rounded-2xl transition-all duration-200 text-left relative overflow-hidden group cursor-pointer ${
                      isSelected
                        ? "bg-indigo-600 border-indigo-600 text-white shadow-md ring-2 ring-indigo-100 z-10"
                        : isToday
                        ? "bg-zinc-50/50 border-indigo-200 text-zinc-900"
                        : isCurrentMonth
                        ? "bg-white border-zinc-100 text-zinc-800 hover:bg-zinc-50/75 hover:border-zinc-200"
                        : "bg-zinc-50/30 border-zinc-50 text-zinc-300"
                    }`}
                  >
                    <div className="flex justify-between w-full">
                      <span className={`text-xs font-semibold ${isSelected ? "text-white" : isCurrentMonth ? "text-zinc-700 font-bold" : "text-zinc-400"}`}>
                        {date.getDate()}
                      </span>
                      {isToday && !isSelected && (
                        <span className="w-1.5 h-1.5 bg-indigo-600 rounded-full" title="Hari Ini" />
                      )}
                    </div>

                    {totalRentedItems > 0 && (
                      <div className="w-full text-[9px] mt-2 font-mono">
                        <span className={`inline-block py-0.5 px-1.5 rounded-lg font-bold tracking-tight text-[9px] ${
                          isSelected 
                            ? "bg-indigo-500/50 text-white" 
                            : "bg-indigo-50 text-indigo-700 border border-indigo-100"
                        }`}>
                          {totalRentedItems} unit
                        </span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Detail Panel of Selected Day */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-zinc-100 rounded-3xl p-6 shadow-xs space-y-5">
              <div className="flex justify-between items-start gap-4 pb-4 border-b border-zinc-50">
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-indigo-600">
                    Ketersediaan Hari Terpilih
                  </span>
                  <h3 className="text-md sm:text-lg font-extrabold text-zinc-900 mt-1">
                    {formatIndonesianDate(selectedCalendarDate)}
                  </h3>
                </div>
                <button
                  onClick={() => {
                    setStartDate(selectedCalendarDate);
                    setEndDate(addDaysToDate(selectedCalendarDate, 1));
                    handleOpenWizard();
                  }}
                  className="flex items-center gap-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Sewa Baru
                </button>
              </div>

              {/* Items Availability Section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-zinc-700">Ketersediaan Barang</span>
                  <span className="text-[10px] font-medium text-zinc-400">Tersedia / Total Stok</span>
                </div>

                {/* Micro search */}
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
                  <input
                    type="text"
                    placeholder="Cari barang..."
                    value={calendarSearchQuery}
                    onChange={(e) => setCalendarSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-zinc-700 text-xs focus:outline-hidden focus:border-indigo-500 transition-all"
                  />
                </div>

                {/* List of items */}
                <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
                  {(() => {
                    const { itemReservedCounts } = getDayReservations(selectedCalendarDate);
                    const filteredBarang = barangList.filter((b) =>
                      b.nama.toLowerCase().includes(calendarSearchQuery.toLowerCase())
                    );

                    if (filteredBarang.length === 0) {
                      return (
                        <p className="text-center text-xs text-zinc-400 py-4 italic">
                          Tidak ada barang ditemukan.
                        </p>
                      );
                    }

                    return filteredBarang.map((barang) => {
                      const reservedCount = itemReservedCounts[barang.id] || 0;
                      const outCount = (barang.rusak || 0) + (barang.maintenance || 0);
                      const netAvailable = Math.max(0, barang.total_stock - outCount - reservedCount);
                      const usableStock = Math.max(1, barang.total_stock - outCount);
                      const bookedPct = Math.min(100, (reservedCount / usableStock) * 100);

                      return (
                        <div
                          key={barang.id}
                          className="p-3 bg-zinc-50 border border-zinc-100 rounded-2xl space-y-1.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="font-bold text-xs text-zinc-800">{barang.nama}</p>
                              <p className="text-[10px] text-zinc-500 font-medium mt-0.5 font-mono">
                                Sisa <strong className="text-indigo-600 font-bold">{netAvailable}</strong> dari {barang.total_stock} unit (Maint/Rusak: {outCount})
                              </p>
                            </div>
                            {netAvailable === 0 ? (
                              <span className="text-[9px] bg-rose-50 text-rose-700 font-extrabold px-1.5 py-0.5 rounded-md border border-rose-100 uppercase">
                                Full Booked
                              </span>
                            ) : reservedCount > 0 ? (
                              <span className="text-[9px] bg-amber-50 text-amber-700 font-extrabold px-1.5 py-0.5 rounded-md border border-amber-100 uppercase">
                                Disewa {reservedCount}
                              </span>
                            ) : (
                              <span className="text-[9px] bg-emerald-50 text-emerald-700 font-extrabold px-1.5 py-0.5 rounded-md border border-emerald-100 uppercase">
                                Tersedia
                              </span>
                            )}
                          </div>

                          {/* Progress bar */}
                          <div className="w-full bg-zinc-200 h-1.5 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                netAvailable === 0
                                  ? "bg-rose-500"
                                  : reservedCount > 0
                                  ? "bg-amber-500"
                                  : "bg-emerald-500"
                              }`}
                              style={{ width: `${100 - bookedPct}%` }}
                            />
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>

              {/* Active Bookings for This Day */}
              <div className="space-y-3 pt-4 border-t border-zinc-100">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-zinc-700">Daftar Penyewa Hari Ini</span>
                  <span className="text-[10px] font-semibold text-zinc-400">
                    {getDayReservations(selectedCalendarDate).dayReservations.length} Order Aktif
                  </span>
                </div>

                <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                  {(() => {
                    const { dayReservations } = getDayReservations(selectedCalendarDate);

                    if (dayReservations.length === 0) {
                      return (
                        <p className="text-xs text-zinc-400 italic py-4 text-center">
                          Tidak ada penyewaan aktif pada tanggal ini.
                        </p>
                      );
                    }

                    return dayReservations.map((resv, idx) => {
                      const originalOrder = orders.find((o) => o.id === resv.orderId);
                      return (
                        <div
                          key={idx}
                          className="p-3 border border-zinc-100 hover:border-zinc-200 bg-white rounded-2xl flex flex-col gap-2 shadow-xs transition-all"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-zinc-900">
                              Sewa #{resv.orderId} - {resv.customerNama}
                            </span>
                            {originalOrder && getStatusBadge(originalOrder.status)}
                          </div>

                          <div className="text-[11px] text-zinc-500 leading-relaxed font-mono">
                            {resv.items.map((item) => (
                              <div key={item.barangId} className="flex justify-between font-medium">
                                <span>&bull; {item.barangNama}</span>
                                <span className="font-bold text-zinc-700">{item.jumlah} Unit</span>
                              </div>
                            ))}
                          </div>

                          {originalOrder && (
                            <button
                              onClick={() => setSelectedOrder(originalOrder)}
                              className="w-full mt-1 flex items-center justify-center gap-1.5 py-1 bg-zinc-50 hover:bg-zinc-100 text-zinc-700 text-[10px] font-bold rounded-lg border border-zinc-200 transition-colors cursor-pointer"
                            >
                              <Eye className="h-3 w-3" />
                              Lihat Invoice Lengkap
                            </button>
                          )}
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- WIZARD (CREATE ORDER) MODAL --- */}
      <AnimatePresence>
        {isWizardOpen && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl w-full max-w-4xl shadow-xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="p-6 border-b border-zinc-100 flex items-center justify-between">
                <h3 className="text-xl font-bold text-zinc-900 flex items-center gap-2">
                  <ShoppingCart className="h-5 w-5 text-indigo-600" /> Sewa & Booking Checkout
                </h3>
                <button
                  onClick={() => setIsWizardOpen(false)}
                  className="p-2 hover:bg-zinc-100 rounded-full transition-colors"
                >
                  <X className="h-5 w-5 text-zinc-400" />
                </button>
              </div>

              <form onSubmit={handleCreateOrder} className="p-6 overflow-y-auto space-y-6 flex-1 grid grid-cols-1 lg:grid-cols-5 gap-6">
                
                {/* Left Side: Parameters Form */}
                <div className="lg:col-span-2 space-y-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-zinc-600">Pilih Customer *</label>
                    <select
                      required
                      value={selectedCustomerId}
                      onChange={(e) => setSelectedCustomerId(e.target.value)}
                      className="w-full px-4 py-2.5 bg-white border border-zinc-200 rounded-xl text-zinc-700 text-sm focus:outline-hidden focus:border-indigo-500"
                    >
                      <option value="">-- Pilih Customer --</option>
                      {customers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nama} ({c.telepon})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-zinc-600">Tanggal Mulai *</label>
                      <input
                        type="date"
                        required
                        value={startDate}
                        min={todayStr}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (!val) return;
                          const currentDuration = calculateTotalDuration(startDate, endDate);
                          setStartDate(val);
                          setEndDate(addDaysToDate(val, currentDuration));
                        }}
                        className="w-full px-4 py-2.5 bg-white border border-zinc-200 rounded-xl text-zinc-700 text-sm focus:outline-hidden focus:border-indigo-500 font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-zinc-600">Durasi (Hari) *</label>
                      <input
                        type="number"
                        required
                        min={1}
                        value={calculateTotalDuration(startDate, endDate)}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          if (isNaN(val) || val < 1) return;
                          setEndDate(addDaysToDate(startDate, val));
                        }}
                        className="w-full px-4 py-2.5 bg-white border border-zinc-200 rounded-xl text-zinc-700 text-sm focus:outline-hidden focus:border-indigo-500 font-mono font-bold text-indigo-700 bg-indigo-50/30"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-zinc-600">Tanggal Selesai *</label>
                      <input
                        type="date"
                        required
                        value={endDate}
                        min={startDate}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (!val) return;
                          if (val < startDate) {
                            alert("Tanggal selesai tidak boleh sebelum tanggal mulai.");
                            return;
                          }
                          setEndDate(val);
                        }}
                        className="w-full px-4 py-2.5 bg-white border border-zinc-200 rounded-xl text-zinc-700 text-sm focus:outline-hidden focus:border-indigo-500 font-mono"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-zinc-600">Catatan Penyewaan</label>
                    <textarea
                      placeholder="Catatan tambahan (lokasi pengiriman, request khusus...)"
                      rows={2}
                      value={catatan}
                      onChange={(e) => setCatatan(e.target.value)}
                      className="w-full px-4 py-2.5 bg-white border border-zinc-200 rounded-xl text-zinc-700 text-sm focus:outline-hidden focus:border-indigo-500"
                    ></textarea>
                  </div>

                  {/* Payment Trigger */}
                  <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl space-y-3">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={payNow}
                        onChange={(e) => setPayNow(e.target.checked)}
                        className="h-4 w-4 text-indigo-600 border-zinc-300 rounded-md focus:ring-indigo-500"
                      />
                      <span className="text-xs font-bold text-zinc-700">Bayar Lunas Sekarang</span>
                    </label>

                    {payNow && (
                      <div className="space-y-1">
                        <label className="text-[10px] uppercase font-bold text-zinc-400">Metode Pembayaran</label>
                        <select
                          value={paymentMethod}
                          onChange={(e) => setPaymentMethod(e.target.value)}
                          className="w-full px-3 py-1.5 bg-white border border-zinc-200 rounded-lg text-zinc-700 text-xs focus:outline-hidden focus:border-indigo-500 font-semibold"
                        >
                          <option value="CASH">CASH / TUNAI</option>
                          <option value="TRANSFER">TRANSFER BANK</option>
                        </select>
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Side: Add items & Cart */}
                <div className="lg:col-span-3 flex flex-col justify-between border-t lg:border-t-0 lg:border-l border-zinc-100 pt-6 lg:pt-0 lg:pl-6">
                  <div className="space-y-4 flex-1">
                    <h4 className="text-sm font-bold text-zinc-800">Tambahkan Barang Sewa</h4>

                    {/* Selector item row */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                      <div className="sm:col-span-2 space-y-1">
                        <label className="text-[10px] uppercase font-bold text-zinc-400">Barang (Cek Ketersediaan Real-Time)</label>
                        <select
                          value={selectedBarangId}
                          onChange={(e) => setSelectedBarangId(e.target.value)}
                          className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-xl text-zinc-700 text-sm focus:outline-hidden focus:border-indigo-500"
                        >
                          <option value="">-- Pilih Barang --</option>
                          {barangList.map((b) => {
                            const available = b.available ?? 0;
                            return (
                              <option key={b.id} value={b.id} disabled={available === 0}>
                                {b.nama} (Tersedia: {available} unit) - {formatRupiah(b.harga)}
                              </option>
                            );
                          })}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] uppercase font-bold text-zinc-400">Jumlah</label>
                        <div className="flex gap-2">
                          <input
                            type="number"
                            min="1"
                            value={inputQty}
                            onChange={(e) => setInputQty(parseInt(e.target.value) || 1)}
                            className="w-full px-3 py-1.5 bg-white border border-zinc-200 rounded-xl text-zinc-700 text-sm focus:outline-hidden focus:border-indigo-500"
                          />
                          <button
                            type="button"
                            onClick={handleAddItemToWizard}
                            className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold"
                          >
                            Tambah
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Cart list */}
                    <div className="space-y-2 mt-4 max-h-56 overflow-y-auto pr-1">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-400 block">Keranjang Belanja</span>
                      {wizardItems.length === 0 ? (
                        <div className="text-center py-8 bg-zinc-50 border border-dashed border-zinc-100 rounded-2xl text-zinc-400 text-xs">
                          Belum ada barang di dalam keranjang belanja.
                        </div>
                      ) : (
                        wizardItems.map((wi, idx) => (
                          <div key={idx} className="flex items-center justify-between p-3 bg-zinc-50 border border-zinc-100 rounded-xl text-xs">
                            <div>
                              <p className="font-bold text-zinc-800">{wi.nama}</p>
                              <span className="text-zinc-400 text-[10px] font-mono">
                                {wi.jumlah} unit x {formatRupiah(wi.harga_satuan)} / hari
                              </span>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="font-mono font-bold text-zinc-800">
                                {formatRupiah(wi.jumlah * wi.harga_satuan * calculateTotalDuration(startDate, endDate))}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleRemoveItemFromWizard(idx)}
                                className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Summary Footer of Checkout Form */}
                  <div className="pt-4 border-t border-zinc-100 mt-6 space-y-4">
                    <div className="flex justify-between items-center bg-indigo-50 p-4 rounded-2xl">
                      <div>
                        <span className="text-xs font-bold text-indigo-700">Durasi Sewa</span>
                        <p className="text-zinc-600 text-xs font-semibold">{calculateTotalDuration(startDate, endDate)} Hari</p>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-bold text-indigo-700">Estimasi Total Biaya</span>
                        <p className="text-xl font-extrabold text-indigo-900 font-mono tracking-tight">
                          {formatRupiah(
                            wizardItems.reduce((acc, curr) => acc + (curr.jumlah * curr.harga_satuan), 0) * 
                            calculateTotalDuration(startDate, endDate)
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex justify-end gap-3">
                      <button
                        type="button"
                        onClick={() => setIsWizardOpen(false)}
                        className="px-4 py-2.5 border border-zinc-200 hover:bg-zinc-50 text-zinc-600 text-sm font-semibold rounded-xl transition-colors"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        disabled={wizardLoading}
                        className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow-xs transition-colors disabled:bg-indigo-400"
                      >
                        {wizardLoading ? "Membuat..." : "Buat Order Sewa"}
                      </button>
                    </div>
                  </div>
                </div>

              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- INVOICE VIEW MODAL --- */}
      <AnimatePresence>
        {selectedOrder && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4 print:bg-white print:p-0 print:static print:h-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl w-full max-w-2xl shadow-xl overflow-hidden flex flex-col max-h-[90vh] print:shadow-none print:rounded-none print:w-full print:max-w-none print:max-h-none"
            >
              {/* Invoice Action Bar (Hidden in Print) */}
              <div className="p-4 bg-zinc-50 border-b border-zinc-100 flex items-center justify-between print:hidden">
                <span className="text-sm font-bold text-zinc-700 flex items-center gap-1">
                  <FileText className="h-4 w-4" /> Invoice Transaksi #{selectedOrder.id}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handlePrint}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors"
                  >
                    <Printer className="h-4 w-4" /> Cetak / PDF
                  </button>
                  <button
                    onClick={() => setSelectedOrder(null)}
                    className="p-2 hover:bg-zinc-200 text-zinc-500 rounded-lg transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Printable Area */}
              <div className="p-8 space-y-6 overflow-y-auto flex-1 print:p-0 font-sans text-zinc-800">
                {/* Brand Header */}
                <div className="flex justify-between items-start">
                  <div>
                    <h1 className="text-2xl font-black text-zinc-900 tracking-tight">SISTEM RENTAL BARANG</h1>
                    <p className="text-xs text-zinc-500">Penyewaan Kursi, Meja, Tenda, & Alat Event Skala Besar</p>
                  </div>
                  <div className="text-right">
                    <span className="inline-block px-3 py-1 bg-zinc-950 text-white text-xs font-bold rounded-lg uppercase">
                      INVOICE
                    </span>
                    <p className="text-xs text-zinc-400 mt-1.5 font-mono">#{selectedOrder.id}</p>
                  </div>
                </div>

                <hr className="border-zinc-100" />

                {/* Details Billing */}
                <div className="grid grid-cols-2 gap-6 text-xs">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">Penerima Sewa (Customer)</span>
                    <p className="font-bold text-zinc-900 text-sm">{selectedOrder.customer_nama}</p>
                    <p className="text-zinc-500 mt-0.5">{selectedOrder.customer_telepon}</p>
                    <p className="text-zinc-500 mt-0.5">{selectedOrder.customer_alamat}</p>
                  </div>
                  <div className="text-right space-y-1">
                    <span className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">Rincian Tanggal</span>
                    <p className="text-zinc-700">Mulai: <strong className="text-zinc-900">{selectedOrder.tanggal_mulai}</strong></p>
                    <p className="text-zinc-700">Selesai: <strong className="text-zinc-900">{selectedOrder.tanggal_selesai}</strong></p>
                    <p className="text-zinc-700">Durasi: <strong className="text-zinc-900">
                      {calculateTotalDuration(selectedOrder.tanggal_mulai, selectedOrder.tanggal_selesai)} Hari
                    </strong></p>
                    <p className="text-zinc-700">Status: <strong className="text-zinc-900">{selectedOrder.status}</strong></p>
                  </div>
                </div>

                {/* Table Items */}
                <div className="space-y-2">
                  <div className="grid grid-cols-5 text-[10px] font-bold uppercase text-zinc-400 border-b border-zinc-100 pb-2">
                    <span className="col-span-2">Barang</span>
                    <span className="text-right">Harga / Unit / Hari</span>
                    <span className="text-right">Jumlah</span>
                    <span className="text-right">Subtotal</span>
                  </div>

                  <div className="space-y-2 pt-2">
                    {selectedOrder.items?.map((item, idx) => (
                      <div key={idx} className="grid grid-cols-5 text-xs items-center py-1">
                        <span className="col-span-2 font-bold text-zinc-900">{item.barang_nama}</span>
                        <span className="text-right font-mono text-zinc-500">{formatRupiah(item.harga_satuan)}</span>
                        <span className="text-right font-semibold text-zinc-700">{item.jumlah} Unit</span>
                        <span className="text-right font-mono font-bold text-zinc-900">
                          {formatRupiah(item.harga_satuan * item.jumlah * calculateTotalDuration(selectedOrder.tanggal_mulai, selectedOrder.tanggal_selesai))}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <hr className="border-zinc-100" />

                {/* Total Calc */}
                <div className="flex justify-between items-start pt-2">
                  <div className="text-xs text-zinc-500 max-w-sm">
                    <p className="font-bold text-zinc-700">Syarat & Ketentuan:</p>
                    <p className="mt-1 leading-relaxed">
                      Barang yang disewa menjadi tanggung jawab sepenuhnya penyewa selama rentang waktu penyewaan. Kerusakan/kehilangan akan dikenakan denda sesuai kesepakatan.
                    </p>
                  </div>
                  <div className="text-right space-y-1.5">
                    <span className="text-xs font-semibold text-zinc-400 block">Total Pembayaran</span>
                    <span className="text-2xl font-black text-indigo-700 font-mono tracking-tight block">
                      {formatRupiah(selectedOrder.total_harga * calculateTotalDuration(selectedOrder.tanggal_mulai, selectedOrder.tanggal_selesai))}
                    </span>
                    <span className="inline-block text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-100 font-bold px-2.5 py-0.5 rounded-full uppercase">
                      LUNAS
                    </span>
                  </div>
                </div>

                {/* Footer Signature */}
                <div className="pt-16 grid grid-cols-2 text-center text-xs">
                  <div>
                    <p className="text-zinc-400">Penerima,</p>
                    <div className="h-16"></div>
                    <p className="font-bold border-t border-dashed border-zinc-200 pt-1.5 mx-8">{selectedOrder.customer_nama}</p>
                  </div>
                  <div>
                    <p className="text-zinc-400">Petugas Admin,</p>
                    <div className="h-16"></div>
                    <p className="font-bold border-t border-dashed border-zinc-200 pt-1.5 mx-8">Bagian Operasional</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
