import Link from "next/link";
import { prisma } from "@/lib/prisma";
import {
  formatDuration,
  formatIdr,
  formatUsd,
  formatWibDateTime,
  statusBadgeClass,
  statusLabel,
} from "@/lib/format";
import { ExternalLink, AlertCircle } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function RunsPage() {
  const runs = await prisma.automationRun.findMany({
    include: {
      topic: { select: { topicTitle: true, category: true } },
      article: { select: { slug: true, title: true } },
      logs: { orderBy: { createdAt: "asc" } },
    },
    orderBy: { startedAt: "desc" },
    take: 50,
  });

  const totalCostIdr = runs.reduce((acc, r) => acc + Number(r.estimatedCostIdr), 0);
  const totalCostUsd = runs.reduce((acc, r) => acc + Number(r.estimatedCostUsd), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Riwayat Eksekusi &amp; Biaya</h1>
          <p className="text-sm text-slate-600 mt-1">
            Catatan lengkap kapan automasi berjalan (Jadwal vs Manual), status berhasil/ditahan/gagal, durasi, pemakaian token, dan perkiraan biaya aktual.
          </p>
        </div>
        <div className="rounded-xl bg-white border border-slate-200 px-4 py-2.5 text-xs">
          <div className="text-slate-500">Total Biaya Tercatat ({runs.length} run)</div>
          <div className="text-base font-extrabold text-slate-900">
            {formatIdr(totalCostIdr)}{" "}
            <span className="text-xs font-medium text-slate-500">({formatUsd(totalCostUsd)})</span>
          </div>
        </div>
      </div>

      <div className="rounded-2xl bg-sp-50/70 border border-sp-100 p-4 text-xs text-slate-700 leading-relaxed">
        <strong className="text-slate-900">Transparansi Penghitungan Biaya:</strong>{" "}
        Jumlah token diambil langsung dari <code>usageMetadata</code> resmi API Gemini setiap kali eksekusi selesai (bukan angka tebakan). Meski lingkungan demo berjalan pada <em>Free Tier</em> (Rp0 riil), biaya di bawah disimulasikan memakai tarif komersial <em>Paid Tier</em> resmi (<strong>Gemini 3.8 Flash</strong> $0,75/1M input &amp; $3,75/1M output; <strong>Gemini 3.5 Flash-Lite</strong> $0,30/1M input &amp; $2,50/1M output; <strong>Tavily Search</strong> $0,005/query; kurs Rp16.200/USD) agar realistis untuk skala produksi Satu Persen.
      </div>

      {runs.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          Belum ada riwayat eksekusi. Jalankan demo manual dari Dashboard atau tunggu jadwal harian 07:00 WIB.
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-semibold">Waktu (WIB)</th>
                  <th className="px-4 py-3 font-semibold">Trigger</th>
                  <th className="px-4 py-3 font-semibold">Topik &amp; Hasil</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Durasi</th>
                  <th className="px-4 py-3 font-semibold">Token &amp; Biaya</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {runs.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70 align-top">
                    <td className="px-4 py-3.5 whitespace-nowrap text-xs text-slate-600">
                      {formatWibDateTime(r.startedAt)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                          r.triggerType === "scheduled"
                            ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                            : "bg-slate-100 text-slate-700 border-slate-200"
                        }`}
                      >
                        {r.triggerType === "scheduled" ? "Jadwal Otomatis" : "Manual"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 max-w-md space-y-1.5">
                      <div className="font-semibold text-slate-900">
                        {r.topic?.topicTitle || "(Topik tidak terikat)"}
                      </div>
                      {r.article && (
                        <Link
                          href={`/articles/${r.article.slug}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-sp-600 hover:underline"
                        >
                          Buka artikel: {r.article.slug} <ExternalLink className="w-3 h-3" />
                        </Link>
                      )}
                      {r.errorMessage && (
                        <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5 flex items-start gap-1.5">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span>
                            {r.errorNode ? `[${r.errorNode}] ` : ""}
                            {r.errorMessage}
                          </span>
                        </div>
                      )}
                      {r.logs.length > 0 && (
                        <details className="text-xs text-slate-500">
                          <summary className="cursor-pointer hover:text-slate-800 font-medium">
                            Lihat {r.logs.length} log langkah
                          </summary>
                          <ul className="mt-2 space-y-1 pl-3 border-l-2 border-slate-200">
                            {r.logs.map((l) => (
                              <li key={l.id}>
                                <strong className="text-slate-700">
                                  [{l.stepNumber}] {l.stepLabel}:
                                </strong>{" "}
                                {l.message}
                              </li>
                            ))}
                          </ul>
                        </details>
                      )}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${statusBadgeClass(
                          r.status
                        )}`}
                      >
                        {statusLabel(r.status)}
                      </span>
                      {r.retryCount > 0 && (
                        <div className="text-[11px] text-amber-700 mt-1">
                          Auto-revisi: {r.retryCount}x
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-xs text-slate-700">
                      {formatDuration(r.durationMs)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-xs">
                      <div className="font-bold text-slate-900">
                        {formatIdr(Number(r.estimatedCostIdr))}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {formatUsd(Number(r.estimatedCostUsd))} &middot;{" "}
                        {r.totalTokens.toLocaleString("id-ID")} tok
                      </div>
                      <details className="mt-1 text-[11px] text-slate-500">
                        <summary className="cursor-pointer hover:text-sp-600 font-medium">
                          Rincian token &amp; API
                        </summary>
                        <div className="mt-1.5 space-y-0.5 bg-slate-50 border border-slate-200 rounded-lg p-2 text-[11px] text-slate-700">
                          <div>Input tokens: <strong>{r.promptTokens.toLocaleString("id-ID")}</strong></div>
                          <div>Output + thinking: <strong>{r.completionTokens.toLocaleString("id-ID")}</strong></div>
                          <div>Tavily Search: <strong>{r.searchApiCalls}× query</strong></div>
                          {r.modelWriter && (
                            <div className="pt-1 border-t border-slate-200 text-[10px] font-mono text-slate-500">
                              Writer: {r.modelWriter}
                              {r.modelFast ? ` · Fast: ${r.modelFast}` : ""}
                            </div>
                          )}
                        </div>
                      </details>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
