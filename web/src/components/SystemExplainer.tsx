"use client";

import { useState } from "react";
import {
  ShieldCheck,
  SearchCheck,
  BookOpenCheck,
  PenTool,
  ClipboardCheck,
  Save,
  ArrowRight,
  CheckCircle2,
  XCircle,
  ChevronDown,
  Sparkles,
} from "lucide-react";

const FLOW_STEPS = [
  {
    num: "1",
    title: "Pilih Topik & Filter Risiko",
    desc: "Ambil topik baru yang relevan dengan layanan Satu Persen. Topik bunuh diri / menyakiti diri langsung ditahan otomatis untuk manusia.",
    icon: ShieldCheck,
    color: "bg-rose-50 text-rose-700 border-rose-200",
  },
  {
    num: "2",
    title: "Cek Anti-Duplikasi",
    desc: "Membandingkan topik baru terhadap 6.135 URL blog Satu Persen yang sudah ada agar tidak membahas topik yang dobel.",
    icon: SearchCheck,
    color: "bg-amber-50 text-amber-700 border-amber-200",
  },
  {
    num: "3",
    title: "Riset Sumber HTTP 200",
    desc: "Mencari referensi kredibel (WHO, APA, PubMed, Kemenkes, HBR, SHRM) dan mengecek setiap link benar-benar bisa dibuka.",
    icon: BookOpenCheck,
    color: "bg-sky-50 text-sky-700 border-sky-200",
  },
  {
    num: "4",
    title: "Tulis Sesuai Karakter",
    desc: "Menulis artikel bergaya Satu Persen (#HidupSeutuhnya), menyuntikkan [menunggu peninjau dari Satu Persen] & disclaimer krisis 119.",
    icon: PenTool,
    color: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  {
    num: "5",
    title: "Quality Gate Ganda",
    desc: "Dinilai oleh aturan kode objektif (60%) + editor AI (40%) untuk SEO, AEO, GEO. Jika skor < 80, otomatis direvisi hingga 2×.",
    icon: ClipboardCheck,
    color: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  {
    num: "6",
    title: "Siap Ditinjau & Hitung Biaya",
    desc: "Artikel disimpan berstatus 'Siap Ditinjau' lengkap dengan skor, ekspor HTML/Markdown, dan catatan biaya token riil.",
    icon: Save,
    color: "bg-teal-50 text-teal-700 border-teal-200",
  },
];

const AUDIT_COMPARISON = [
  {
    area: "SEO — Judul Google vs Judul Halaman",
    before: "Pada artikel overthinking, judul di Google berbeda dengan H1 di halaman.",
    after: "Judul Google (<title>), H1 halaman, dan og:title dipaksa 100% sinkron oleh kode QA.",
  },
  {
    area: "SEO — Struktur Heading & Meta Description",
    before: "Ditemukan H2 duplikat (artikel Palangkaraya) dan meta description terpotong elipsis '…'.",
    after: "Cek otomatis anti-H2 duplikat, hierarki rapi H1→H2→H3, dan meta description utuh 120–165 karakter.",
  },
  {
    area: "AEO — Jawaban Langsung di Awal",
    before: "Artikel B2B dimulai dengan basa-basi kota, belum langsung menjawab pertanyaan pembaca.",
    after: "Paragraf pembuka wajib tepat 40–60 kata (dihitung otomatis) + kotak Key Takeaways + min. 3 H2 pertanyaan.",
  },
  {
    area: "AEO — FAQ & Structured Data (JSON-LD)",
    before: "Artikel B2B belum punya FAQ; di artikel overthinking tag internal CMS bocor ke schema publik.",
    after: "Wajib 4–5 FAQ mandiri + JSON-LD bersih (@graph: BlogPosting + FAQPage + Organization + reviewedBy).",
  },
  {
    area: "GEO — Sumber Kredibel & Anti-Halusinasi",
    before: "Artikel B2B minim referensi eksternal; artikel pembanding malah menautkan ke kompetitor.",
    after: "100% referensi diverifikasi hidup (HTTP 200) dari jurnal/lembaga otoritatif; internal link hanya dari whitelist layanan Satu Persen.",
  },
  {
    area: "Keamanan Konten Kesehatan Mental",
    before: "Belum mencantumkan nama peninjau; disclaimer 119 hanya di footer global situs.",
    after: "Suntik otomatis '[menunggu peninjau dari Satu Persen]', kotak disclaimer 119/Healing119 di dalam artikel, dan blokir topik bunuh diri/self-harm.",
  },
];

export function SystemExplainer() {
  const [showDetails, setShowDetails] = useState(true);

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <button
        type="button"
        onClick={() => setShowDetails((v) => !v)}
        className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left bg-slate-50/70 hover:bg-slate-50 transition border-b border-slate-100"
      >
        <div className="flex items-center gap-2.5">
          <Sparkles className="w-4 h-4 text-sp-600 shrink-0" />
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900">
              Cara Kerja Automasi &amp; Standar Peningkatan vs Blog Satu Persen Sekarang
            </h2>
            <p className="text-xs text-slate-500">
              Ringkasan visual non-teknis: 6 langkah otomatis + perbandingan temuan audit sebelum &amp; sesudah.
            </p>
          </div>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
            showDetails ? "rotate-180" : ""
          }`}
        />
      </button>

      {showDetails && (
        <div className="p-6 space-y-8">
          {/* 6-STEP VISUAL FLOW */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Alur Otomatis Harian (Setiap 07:00 WIB — Tanpa Edit Manual)
              </h3>
              <span className="text-[11px] text-slate-500 hidden sm:inline">
                Jika 1 tahap error → Error Handler mencatat &amp; jadwal besok tetap jalan
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {FLOW_STEPS.map((step, i) => {
                const Icon = step.icon;
                return (
                  <div
                    key={step.num}
                    className="relative rounded-xl border border-slate-200 bg-slate-50/40 p-4 flex items-start gap-3"
                  >
                    <div
                      className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${step.color}`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-extrabold text-slate-400">
                          TAHAP {step.num}
                        </span>
                        {i < FLOW_STEPS.length - 1 && (
                          <ArrowRight className="w-3 h-3 text-slate-300 hidden lg:inline" />
                        )}
                      </div>
                      <div className="text-sm font-bold text-slate-900 mt-0.5">{step.title}</div>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">{step.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* BEFORE VS AFTER AUDIT TABLE */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Dasar Standar Kualitas: Temuan Audit Blog Satu Persen vs Standar Automasi Ini
            </h3>
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-semibold w-1/4">Area Standar</th>
                    <th className="px-4 py-3 font-semibold w-[37.5%]">Temuan di Blog Sekarang (Before)</th>
                    <th className="px-4 py-3 font-semibold w-[37.5%]">Standar Otomatis di Sistem Ini (After)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {AUDIT_COMPARISON.map((row, idx) => (
                    <tr key={idx} className="align-top">
                      <td className="px-4 py-3 font-semibold text-slate-900">{row.area}</td>
                      <td className="px-4 py-3 text-slate-600">
                        <div className="flex items-start gap-2">
                          <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                          <span>{row.before}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-800 bg-emerald-50/30">
                        <div className="flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{row.after}</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
