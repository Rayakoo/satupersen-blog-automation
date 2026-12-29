"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PlusCircle, CheckCircle2, AlertTriangle } from "lucide-react";

interface ServiceOption {
  slug: string;
  name: string;
  category: string;
}

export function AddTopicForm({ services }: { services: ServiceOption[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [topicTitle, setTopicTitle] = useState("");
  const [primaryKeyword, setPrimaryKeyword] = useState("");
  const [category, setCategory] = useState("mental_health");
  const [searchIntent, setSearchIntent] = useState("informational");
  const [targetServiceSlug, setTargetServiceSlug] = useState(services[0]?.slug || "");
  const [selectionReason, setSelectionReason] = useState("");
  const [passcode, setPasscode] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);
    try {
      const res = await fetch("/api/queue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topicTitle,
          primaryKeyword,
          category,
          searchIntent,
          targetServiceSlug: targetServiceSlug || null,
          selectionReason,
          passcode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menambah topik.");
        return;
      }
      setSuccess(true);
      setTopicTitle("");
      setPrimaryKeyword("");
      setSelectionReason("");
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm sm:text-base font-bold text-slate-900">
            Tambah Topik ke Antrean
          </h2>
          <p className="text-xs text-slate-500">
            Tambahkan topik baru beserta alasan relevansinya terhadap layanan Satu Persen.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-sp-200 bg-sp-50 text-sp-700 hover:bg-sp-100 text-xs font-semibold px-3 py-2"
        >
          <PlusCircle className="w-4 h-4" />
          <span>{open ? "Tutup Form" : "Tambah Topik"}</span>
        </button>
      </div>

      {open && (
        <form onSubmit={handleSubmit} className="mt-5 pt-5 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Judul / Ide Topik</label>
            <input
              type="text"
              required
              value={topicTitle}
              onChange={(e) => setTopicTitle(e.target.value)}
              placeholder="Contoh: Cara Mengelola Kecemasan Sebelum Presentasi Kerja"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Primary Keyword</label>
            <input
              type="text"
              required
              value={primaryKeyword}
              onChange={(e) => setPrimaryKeyword(e.target.value)}
              placeholder="Contoh: cara mengatasi cemas presentasi"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="mental_health">Kesehatan Mental</option>
              <option value="self_development">Pengembangan Diri &amp; Karier</option>
              <option value="corporate_b2b">Perusahaan &amp; B2B Training</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Search Intent</label>
            <select
              value={searchIntent}
              onChange={(e) => setSearchIntent(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="informational">Informational</option>
              <option value="commercial_investigation">Commercial Investigation</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Layanan Satu Persen Terkait</label>
            <select
              value={targetServiceSlug}
              onChange={(e) => setTargetServiceSlug(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              {services.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Alasan Topik Dipilih
            </label>
            <textarea
              required
              rows={2}
              value={selectionReason}
              onChange={(e) => setSelectionReason(e.target.value)}
              placeholder="Jelaskan mengapa topik ini relevan dengan audiens & layanan Satu Persen..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Password Demo</label>
            <input
              type="password"
              required
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Passcode demo"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-sp-500 hover:bg-sp-600 disabled:bg-slate-300 text-white text-sm font-semibold px-5 py-2.5"
            >
              {loading ? "Menyimpan..." : "Simpan ke Antrean"}
            </button>
          </div>

          {error && (
            <div className="md:col-span-2 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {success && (
            <div className="md:col-span-2 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Topik berhasil ditambahkan ke antrean!</span>
            </div>
          )}
        </form>
      )}
    </div>
  );
}
