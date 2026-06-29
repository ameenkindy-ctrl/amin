import React, { useState } from "react";
import { 
  LayoutDashboard, 
  Package, 
  Users, 
  Calendar, 
  Wallet, 
  Database,
  Building2,
  Menu,
  X,
  Smartphone,
  Check,
  AlertCircle,
  Wifi,
  Globe
} from "lucide-react";
import Dashboard from "./components/Dashboard";
import Inventory from "./components/Inventory";
import Customers from "./components/Customers";
import Orders from "./components/Orders";
import Finance from "./components/Finance";
import BackupRestore from "./components/BackupRestore";

type TabType = "dashboard" | "barang" | "customer" | "orders" | "finance" | "backup";

export default function App() {
  const [activeTab, setActiveTab] = useState<TabType>("dashboard");
  const [restoreKey, setRestoreKey] = useState(0);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Android Settings Modal & Config
  const [isAndroidModalOpen, setIsAndroidModalOpen] = useState(false);
  const [apiBaseUrl, setApiBaseUrl] = useState(() => {
    return localStorage.getItem("API_BASE_URL") || "https://ais-pre-k4h4mejac5k4mow4qudgui-543217730190.asia-southeast1.run.app";
  });
  const [testStatus, setTestStatus] = useState<"idle" | "testing" | "success" | "failed">("idle");
  const [testError, setTestError] = useState("");

  const handleTestConnection = async () => {
    setTestStatus("testing");
    setTestError("");
    try {
      const cleanUrl = apiBaseUrl.replace(/\/+$/, "");
      const res = await fetch(`${cleanUrl}/api/health`, {
        method: "GET",
        headers: { "Content-Type": "application/json" }
      });
      if (res.ok) {
        const data = await res.json();
        if (data.status === "ok") {
          setTestStatus("success");
        } else {
          setTestStatus("failed");
          setTestError("Respons tidak sesuai standar.");
        }
      } else {
        setTestStatus("failed");
        setTestError(`Koneksi gagal dengan status: ${res.status}`);
      }
    } catch (err: any) {
      setTestStatus("failed");
      setTestError(err.message || "Gagal menghubungi server. Pastikan URL benar.");
    }
  };

  const handleSaveBaseUrl = () => {
    localStorage.setItem("API_BASE_URL", apiBaseUrl);
    alert("Konfigurasi API berhasil disimpan! Aplikasi akan dimuat ulang.");
    window.location.reload();
  };

  const handleRestoreSuccess = () => {
    // Increment key to force re-mounting and re-fetching in all views
    setRestoreKey((prev) => prev + 1);
    setActiveTab("dashboard");
  };

  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "barang", label: "Master Barang", icon: Package },
    { id: "customer", label: "Customer", icon: Users },
    { id: "orders", label: "Sewa & Order", icon: Calendar },
    { id: "finance", label: "Buku Kas", icon: Wallet },
    { id: "backup", label: "Backup & Restore", icon: Database },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-zinc-800 font-sans flex flex-col">
      
      {/* Top Professional Header */}
      <header className="bg-zinc-900 text-white shadow-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-600 rounded-xl text-white">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-md sm:text-lg font-extrabold tracking-tight">Sistem Rental Barang</h1>
              <p className="text-[10px] text-zinc-400 font-medium">Quantity-Based Inventory & Billing</p>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id as TabType)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold tracking-tight transition-all duration-300 ${
                    isActive 
                      ? "bg-indigo-600 text-white shadow-xs" 
                      : "text-zinc-300 hover:text-white hover:bg-zinc-800"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              );
            })}
            <div className="w-px h-6 bg-zinc-800 mx-1.5"></div>
            <button
              onClick={() => setIsAndroidModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold tracking-tight transition-all duration-300"
            >
              <Smartphone className="h-4 w-4 text-emerald-100" />
              Android App
            </button>
          </nav>

          {/* Mobile Menu Action & Hamburger Button */}
          <div className="flex items-center gap-2 lg:hidden">
            <button
              onClick={() => setIsAndroidModalOpen(true)}
              className="p-2 text-emerald-400 hover:text-white bg-zinc-800 rounded-xl transition-colors"
              title="Android App Integration"
            >
              <Smartphone className="h-5 w-5" />
            </button>
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 text-zinc-300 hover:text-white bg-zinc-800 rounded-xl transition-colors"
            >
              {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Navigation */}
        {isMobileMenuOpen && (
          <div className="lg:hidden bg-zinc-900 border-t border-zinc-800 px-4 py-2 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id as TabType);
                    setIsMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${
                    isActive 
                      ? "bg-indigo-600 text-white" 
                      : "text-zinc-300 hover:text-white hover:bg-zinc-800"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  {item.label}
                </button>
              );
            })}
            <div className="border-t border-zinc-800 my-2 pt-2">
              <button
                onClick={() => {
                  setIsAndroidModalOpen(true);
                  setIsMobileMenuOpen(false);
                }}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold text-emerald-400 hover:text-white hover:bg-zinc-800 transition-all"
              >
                <Smartphone className="h-5 w-5" />
                Setup Android App
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Operational Stage Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div key={restoreKey} className="h-full">
          {activeTab === "dashboard" && <Dashboard onNavigate={(tab) => setActiveTab(tab as TabType)} />}
          {activeTab === "barang" && <Inventory />}
          {activeTab === "customer" && <Customers />}
          {activeTab === "orders" && <Orders />}
          {activeTab === "finance" && <Finance />}
          {activeTab === "backup" && <BackupRestore onRestoreSuccess={handleRestoreSuccess} />}
        </div>
      </main>

      {/* Humble Corporate Footer */}
      <footer className="bg-white border-t border-zinc-100 py-6 text-center text-xs text-zinc-400 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© 2026 Sistem Rental Barang. Hak Cipta Dilindungi Undang-Undang.</p>
          <div className="flex gap-4 text-[10px] font-semibold text-zinc-400">
            <span>Standard Production Edition</span>
            <span>•</span>
            <span>Auto Save & Real-Time Stock Engine</span>
          </div>
        </div>
      </footer>

      {/* Android Integration Modal */}
      {isAndroidModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-zinc-100 rounded-3xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            {/* Modal Header */}
            <div className="p-6 bg-zinc-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-emerald-600 rounded-xl text-white">
                  <Smartphone className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold tracking-tight">Android Integration Hub</h3>
                  <p className="text-[10px] text-zinc-400 font-medium">Configure Native Client & Build APK</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsAndroidModalOpen(false);
                  setTestStatus("idle");
                }}
                className="p-1.5 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-zinc-400 hover:text-white transition-all cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-6 text-sm">
              
              {/* Runtime Mode Indicator */}
              <div className="p-4 bg-zinc-50 border border-zinc-100 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h4 className="font-bold text-zinc-800 text-xs uppercase tracking-wider">Status Mode Aplikasi</h4>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Mendeteksi lingkungan eksekusi klien saat ini.
                  </p>
                </div>
                {typeof window !== "undefined" && (window.location.origin.includes('localhost') || window.location.origin.startsWith('capacitor://') || (window as any).Capacitor) ? (
                  <span className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-lg border border-emerald-100 font-mono">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    NATIVE ANDROID / CAPACITOR
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-200/50 text-zinc-600 text-xs font-bold rounded-lg border border-zinc-200 font-mono">
                    <span className="w-2 h-2 rounded-full bg-zinc-400"></span>
                    WEB BROWSER PREVIEW
                  </span>
                )}
              </div>

              {/* API Configuration */}
              <div className="space-y-3">
                <div>
                  <h4 className="font-bold text-zinc-800">Alamat API Server (Backend Host)</h4>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Atur domain atau IP address server backend yang akan dihubungi oleh aplikasi Android.
                  </p>
                </div>

                <div className="space-y-3 p-4 border border-zinc-100 rounded-2xl bg-zinc-50/50">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="https://contoh-server-anda.run.app"
                      value={apiBaseUrl}
                      onChange={(e) => setApiBaseUrl(e.target.value)}
                      className="flex-1 px-4 py-2.5 bg-white border border-zinc-200 rounded-xl text-zinc-700 text-xs focus:outline-hidden focus:border-indigo-500 font-mono"
                    />
                    <button
                      onClick={() => setApiBaseUrl("https://ais-pre-k4h4mejac5k4mow4qudgui-543217730190.asia-southeast1.run.app")}
                      className="px-3 py-2 border border-zinc-200 bg-white hover:bg-zinc-100 rounded-xl text-zinc-600 text-xs font-bold transition-all cursor-pointer"
                    >
                      Reset Default
                    </button>
                  </div>

                  {/* Actions & Healthcheck status */}
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-1">
                    <div className="flex gap-2">
                      <button
                        onClick={handleTestConnection}
                        disabled={testStatus === "testing"}
                        className="flex items-center gap-1.5 px-3 py-2 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition-all cursor-pointer"
                      >
                        <Wifi className="h-3.5 w-3.5" />
                        {testStatus === "testing" ? "Menguji..." : "Uji Koneksi"}
                      </button>
                      <button
                        onClick={handleSaveBaseUrl}
                        className="flex items-center gap-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition-all cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Simpan & Gunakan
                      </button>
                    </div>

                    {/* Test status bubble */}
                    <div>
                      {testStatus === "testing" && (
                        <span className="text-xs text-zinc-500 flex items-center gap-1.5">
                          <span className="animate-spin w-3 h-3 border-b border-zinc-500 rounded-full inline-block"></span>
                          Sedang melakukan ping...
                        </span>
                      )}
                      {testStatus === "success" && (
                        <span className="text-xs text-emerald-600 font-bold flex items-center gap-1">
                          <Check className="h-4 w-4" /> Server Terhubung (200 OK)
                        </span>
                      )}
                      {testStatus === "failed" && (
                        <div className="text-right">
                          <span className="text-xs text-rose-600 font-bold flex items-center gap-1">
                            <AlertCircle className="h-4 w-4" /> Koneksi Gagal
                          </span>
                          {testError && <p className="text-[10px] text-rose-500 mt-0.5">{testError}</p>}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Step-by-step Build Guide */}
              <div className="space-y-3 pt-2">
                <h4 className="font-bold text-zinc-800">Panduan Build APK Android (Langkah Lengkap)</h4>
                <div className="border border-zinc-100 rounded-2xl divide-y divide-zinc-100 overflow-hidden text-xs">
                  <div className="p-4 bg-zinc-50/50 flex gap-3">
                    <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">1</span>
                    <div className="space-y-1">
                      <p className="font-bold text-zinc-800">Compile & Build Kode Frontend Web</p>
                      <p className="text-zinc-500 text-[11px]">Build static assets dari React ke dalam folder `/dist` dengan menjalankan perintah:</p>
                      <code className="block bg-zinc-900 text-emerald-400 p-2 rounded-lg font-mono text-[10px] mt-1.5">npm run build</code>
                    </div>
                  </div>

                  <div className="p-4 bg-zinc-50/50 flex gap-3">
                    <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">2</span>
                    <div className="space-y-1">
                      <p className="font-bold text-zinc-800">Sinkronisasi Native Assets (Capacitor Sync)</p>
                      <p className="text-zinc-500 text-[11px]">Salin dan sinkronkan hasil build web terbaru ke dalam project Android native dengan perintah:</p>
                      <code className="block bg-zinc-900 text-emerald-400 p-2 rounded-lg font-mono text-[10px] mt-1.5">npx cap sync android</code>
                    </div>
                  </div>

                  <div className="p-4 bg-zinc-50/50 flex gap-3">
                    <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">3</span>
                    <div className="space-y-1">
                      <p className="font-bold text-zinc-800">Buka di Android Studio & Build APK</p>
                      <p className="text-zinc-500 text-[11px]">Buka project Android di Android Studio IDE lokal Anda dengan perintah:</p>
                      <code className="block bg-zinc-900 text-emerald-400 p-2 rounded-lg font-mono text-[10px] mt-1.5">npx cap open android</code>
                      <p className="text-zinc-500 text-[11px] mt-1.5">
                        Setelah terbuka di Android Studio, pilih menu: <strong className="text-zinc-800 font-bold">Build &gt; Build Bundle(s) / APK(s) &gt; Build APK(s)</strong>. File APK siap dideploy langsung ke HP Anda!
                      </p>
                    </div>
                  </div>
                </div>
              </div>

            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-zinc-50 border-t border-zinc-100 flex justify-end gap-2 shrink-0">
              <button
                onClick={() => {
                  setIsAndroidModalOpen(false);
                  setTestStatus("idle");
                }}
                className="px-4 py-2 border border-zinc-200 bg-white hover:bg-zinc-100 rounded-xl text-zinc-700 text-xs font-bold transition-all cursor-pointer"
              >
                Tutup Panduan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
