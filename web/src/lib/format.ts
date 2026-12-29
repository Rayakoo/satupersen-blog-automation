export const PIPELINE_STEPS = [
  { stepNumber: 1, key: "topic_safety", label: "Pilih Topik & Safety Gatekeeper" },
  { stepNumber: 2, key: "dedup_check", label: "Cek Duplikasi vs Blog Satu Persen" },
  { stepNumber: 3, key: "grounded_research", label: "Riset & Verifikasi Sumber HTTP 200" },
  { stepNumber: 4, key: "write_article", label: "Penulisan Artikel (SEO/AEO/GEO)" },
  { stepNumber: 5, key: "quality_gate", label: "Pemeriksaan Kualitas & Auto-Revisi" },
  { stepNumber: 6, key: "save_article", label: "Simpan Artikel & Hitung Biaya" },
] as const;

export function categoryLabel(cat: string): string {
  switch (cat) {
    case "mental_health":
      return "Kesehatan Mental";
    case "self_development":
      return "Pengembangan Diri & Karier";
    case "corporate_b2b":
      return "Perusahaan & B2B Training";
    default:
      return cat;
  }
}

export function categoryBadgeClass(cat: string): string {
  switch (cat) {
    case "mental_health":
      return "bg-teal-50 text-teal-800 border-teal-200";
    case "self_development":
      return "bg-sky-50 text-sky-800 border-sky-200";
    case "corporate_b2b":
      return "bg-indigo-50 text-indigo-800 border-indigo-200";
    default:
      return "bg-slate-100 text-slate-700 border-slate-200";
  }
}

export function statusLabel(status: string): string {
  const map: Record<string, string> = {
    pending: "Menunggu Jadwal",
    queued: "Dalam Antrean",
    running: "Sedang Berjalan",
    in_progress: "Sedang Diproses",
    completed: "Siap Ditinjau",
    ready_for_review: "Siap Ditinjau",
    held_high_risk: "Ditahan (Risiko Tinggi)",
    held_qa_failed: "Ditahan (QA < 80)",
    skipped_duplicate: "Dilewati (Duplikat)",
    failed: "Gagal (Error Tercatat)",
  };
  return map[status] || status;
}

export function statusBadgeClass(status: string): string {
  switch (status) {
    case "completed":
    case "ready_for_review":
      return "bg-emerald-50 text-emerald-800 border-emerald-200";
    case "running":
    case "queued":
    case "in_progress":
      return "bg-blue-50 text-blue-800 border-blue-200";
    case "held_high_risk":
      return "bg-rose-50 text-rose-800 border-rose-200";
    case "held_qa_failed":
    case "skipped_duplicate":
      return "bg-amber-50 text-amber-800 border-amber-200";
    case "failed":
      return "bg-red-50 text-red-800 border-red-200";
    default:
      return "bg-slate-100 text-slate-700 border-slate-200";
  }
}

export function formatWibDateTime(dateInput: Date | string | null | undefined): string {
  if (!dateInput) return "-";
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return "-";
  return (
    new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(d) + " WIB"
  );
}

export function formatWibDateOnly(dateInput: Date | string | null | undefined): string {
  if (!dateInput) return "-";
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatDuration(ms: number | null | undefined): string {
  if (!ms || ms <= 0) return "-";
  const sec = Math.round(ms / 1000);
  if (sec < 60) return `${sec} dtk`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m} mnt ${s} dtk`;
}

export function formatIdr(amount: number | string | null | undefined): string {
  const n = Number(amount ?? 0);
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(n) ? n : 0);
}

export function formatUsd(amount: number | string | null | undefined): string {
  const n = Number(amount ?? 0);
  return `$${(Number.isFinite(n) ? n : 0).toFixed(4)}`;
}

export function getTodayWibDateString(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
