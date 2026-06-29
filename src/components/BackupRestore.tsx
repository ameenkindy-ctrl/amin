import React, { useState } from "react";
import { motion } from "motion/react";
import { 
  Database, 
  Download, 
  Upload, 
  Check, 
  AlertTriangle, 
  RefreshCw,
  FileCode
} from "lucide-react";

interface BackupRestoreProps {
  onRestoreSuccess: () => void;
}

export default function BackupRestore({ onRestoreSuccess }: BackupRestoreProps) {
  const [backupLoading, setBackupLoading] = useState(false);
  const [restoreLoading, setRestoreLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleBackup = async () => {
    try {
      setBackupLoading(true);
      setSuccessMessage(null);
      setErrorMessage(null);

      const res = await fetch("/api/db/backup");
      if (!res.ok) throw new Error("Gagal mengunduh backup dari server.");
      const data = await res.json();

      // Trigger download
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(data, null, 2));
      const downloadAnchor = document.createElement("a");
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `backup_rental_${new Date().toISOString().split("T")[0]}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();

      setSuccessMessage("Database berhasil di-backup dan diunduh ke komputer Anda.");
    } catch (err: any) {
      setErrorMessage(err.message || "Terjadi kesalahan saat mengunduh backup.");
    } finally {
      setBackupLoading(false);
    }
  };

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!window.confirm("PERINGATAN: Memulihkan database akan menghapus seluruh data transaksi, customer, dan barang yang ada saat ini dan menggantinya dengan data dari file backup. Apakah Anda yakin?")) {
      e.target.value = ""; // reset file input
      return;
    }

    try {
      setRestoreLoading(true);
      setSuccessMessage(null);
      setErrorMessage(null);

      // Read file content
      const reader = new FileReader();
      reader.onload = async (event) => {
        try {
          const content = event.target?.result as string;
          const backupJson = JSON.parse(content);

          const res = await fetch("/api/db/restore", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(backupJson),
          });

          if (!res.ok) {
            const errData = await res.json();
            throw new Error(errData.error || "Gagal memulihkan database.");
          }

          setSuccessMessage("Database berhasil dipulihkan secara penuh (Restore Sukses)!");
          onRestoreSuccess();
        } catch (innerErr: any) {
          setErrorMessage(innerErr.message || "Format file backup tidak valid.");
        } finally {
          setRestoreLoading(false);
          e.target.value = ""; // clear input
        }
      };

      reader.readAsText(file);
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal memproses file.");
      setRestoreLoading(false);
      e.target.value = "";
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6 max-w-3xl"
    >
      <div>
        <h2 className="text-3xl font-bold text-zinc-900 font-sans flex items-center gap-2">
          <Database className="h-8 w-8 text-indigo-600" /> Backup & Restore Database
        </h2>
        <p className="text-zinc-500 text-sm mt-1">
          Simpan seluruh data operasional usaha Anda ke dalam file cadangan lokal secara aman, atau pulihkan data dari file cadangan sebelumnya.
        </p>
      </div>

      {/* Success/Error Alerts */}
      {successMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-start gap-3 text-emerald-800 text-sm">
          <Check className="h-5 w-5 text-emerald-600 flex-shrink-0 mt-0.5" />
          <p className="font-semibold">{successMessage}</p>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl flex items-start gap-3 text-rose-800 text-sm">
          <AlertTriangle className="h-5 w-5 text-rose-600 flex-shrink-0 mt-0.5" />
          <p className="font-semibold">{errorMessage}</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Backup Card */}
        <div className="bg-white border border-zinc-100 rounded-3xl p-8 space-y-6 shadow-2xs flex flex-col justify-between">
          <div className="space-y-3">
            <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600">
              <Download className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold text-zinc-900">Backup Database</h3>
            <p className="text-zinc-500 text-xs leading-relaxed">
              Mengunduh seluruh isi database (Barang, Pelanggan, Order, Item Order, dan Kas Keuangan) ke dalam bentuk file format <strong>JSON</strong> terenkripsi. File ini dapat Anda simpan secara berkala sebagai jaminan keamanan data.
            </p>
          </div>

          <button
            onClick={handleBackup}
            disabled={backupLoading}
            className="w-full flex items-center justify-center gap-2 px-5 py-3.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-bold rounded-2xl shadow-xs transition-colors"
          >
            {backupLoading ? (
              <>
                <RefreshCw className="h-5 w-5 animate-spin" /> Memproses...
              </>
            ) : (
              <>
                <Download className="h-5 w-5" /> Download File Backup
              </>
            )}
          </button>
        </div>

        {/* Restore Card */}
        <div className="bg-white border border-zinc-100 rounded-3xl p-8 space-y-6 shadow-2xs flex flex-col justify-between border-dashed">
          <div className="space-y-3">
            <div className="w-12 h-12 bg-rose-50 rounded-2xl flex items-center justify-center text-rose-600">
              <Upload className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold text-zinc-900">Restore Database</h3>
            <p className="text-zinc-500 text-xs leading-relaxed">
              Memulihkan database dari file backup JSON lokal yang telah diunduh sebelumnya. Tindakan ini akan <strong>menimpa / menggantikan seluruh data yang ada saat ini</strong> secara permanen. Pastikan Anda telah membuat backup data aktif terlebih dahulu.
            </p>
          </div>

          <div>
            <input
              type="file"
              accept=".json"
              onChange={handleRestore}
              disabled={restoreLoading}
              className="hidden"
              id="db-restore-upload"
            />
            <label
              htmlFor="db-restore-upload"
              className={`w-full flex items-center justify-center gap-2 px-5 py-3.5 border border-zinc-200 hover:bg-zinc-50 cursor-pointer text-zinc-700 font-bold rounded-2xl shadow-2xs transition-all ${
                restoreLoading ? "opacity-50 pointer-events-none" : ""
              }`}
            >
              {restoreLoading ? (
                <>
                  <RefreshCw className="h-5 w-5 animate-spin" /> Memulihkan...
                </>
              ) : (
                <>
                  <FileCode className="h-5 w-5" /> Upload File Backup (JSON)
                </>
              )}
            </label>
          </div>
        </div>

      </div>

      <div className="p-6 bg-slate-50 border border-slate-100 rounded-2xl text-xs text-zinc-500 leading-relaxed">
        <h4 className="font-bold text-zinc-700 mb-1 flex items-center gap-1">
          <AlertTriangle className="h-4 w-4 text-amber-500" /> Informasi Penting
        </h4>
        <p>
          Sistem rental ini dirancang dengan arsitektur quantity-based yang persisten. Semua foto barang tersimpan permanen di folder <code className="bg-slate-200 px-1 py-0.5 rounded font-mono">uploads/</code>. Jika memulihkan database dari mesin lain, pastikan folder upload foto tersebut juga dipindahkan secara manual agar tautan gambar pada barang tetap sinkron.
        </p>
      </div>
    </motion.div>
  );
}
