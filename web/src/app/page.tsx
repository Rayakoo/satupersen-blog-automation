import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { RunNowPanel } from "@/components/RunNowPanel";
import { SystemExplainer } from "@/components/SystemExplainer";
import {
  categoryBadgeClass,
  categoryLabel,
  formatIdr,
  formatWibDateOnly,
  getTodayWibDateString,
  statusBadgeClass,
  statusLabel,
} from "@/lib/format";
import {
  CalendarCheck,
  Sparkles,
  Database,
  Coins,
  ArrowRight,
  Clock,
  ShieldCheck,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const todayWib = getTodayWibDateString();
  const maxManualRunsPerDay = Number(process.env.MAX_MANUAL_RUNS_PER_DAY || 5);

  const [
    articles,
    pendingTopics,
    existingPostsCount,
    activeRun,
    manualRunsToday,
    completedRuns,
  ] = await Promise.all([
    prisma.article.findMany({
      include: {
        qaReport: true,
        run: {
          select: {
            estimatedCostIdr: true,
            estimatedCostUsd: true,
            durationMs: true,
          },
        },
      },
      orderBy: [{ createdAt: "desc" }],
    }),
    prisma.topicQueue.findMany({
      where: { status: "pending" },
      orderBy: [{ priority: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        topicTitle: true,
        category: true,
        priority: true,
        scheduledDaySlot: true,
      },
    }),
    prisma.existingPost.count(),
    prisma.automationRun.findFirst({
      where: { isRunning: true },
      orderBy: { startedAt: "desc" },
      select: { id: true },
    }),
    prisma.automationRun.count({
      where: {
        triggerType: "manual",
        scheduledDateWib: new Date(`${todayWib}T00:00:00.000Z`),
      },
    }),
    prisma.automationRun.findMany({
      where: { status: "completed" },
      select: { estimatedCostIdr: true },
    }),
  ]);

  const scheduledArticles = articles.filter((a) => a.triggerType === "scheduled");
  const manualArticles = articles.filter((a) => a.triggerType === "manual");
  const uniqueScheduledDays = new Set(
    scheduledArticles
      .map((a) => (a.scheduledDateWib ? a.scheduledDateWib.toISOString().slice(0, 10) : null))
      .filter(Boolean)
  ).size;

  const qaScores = articles
    .map((a) => a.qaReport?.overallScore)
    .filter((v): v is number => typeof v === "number");
  const avgQa =
    qaScores.length > 0
      ? Math.round(qaScores.reduce((acc, v) => acc + v, 0) / qaScores.length)
      : 0;

  const avgCostIdr =
    completedRuns.length > 0
      ? completedRuns.reduce((acc, r) => acc + Number(r.estimatedCostIdr), 0) /
        completedRuns.length
      : 0;

  return (
    <div className="space-y-8">
      {/* HERO HEADER */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sp-700 bg-sp-50 border border-sp-100 px-3 py-1 rounded-full">
            <Sparkles className="w-3.5 h-3.5" />
            Automasi Harian 07:00 WIB &middot; n8n + Gemini 3.8 Flash + Tavily
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-3 tracking-tight">
            Dashboard Automasi Blog Satu Persen
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
            Setiap hari sistem memilih topik relevan, mengecek duplikasi terhadap katalog blog Satu Persen, memverifikasi sumber kredibel (HTTP 200), menulis artikel sesuai standar SEO/AEO/GEO, lalu memeriksanya sebelum berstatus <strong>&ldquo;siap ditinjau&rdquo;</strong>.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/queue"
            className="rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700"
          >
            Lihat Antrean ({pendingTopics.length})
          </Link>
          <Link
            href="/runs"
            className="rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700"
          >
            Riwayat &amp; Biaya
          </Link>
        </div>
      </section>

      {/* KPI SUMMARY CARDS */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Jadwal Otomatis</span>
            <CalendarCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-2">
            {uniqueScheduledDays} <span className="text-sm font-semibold text-slate-400">/ 3 hari</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {scheduledArticles.length} artikel dari Cron harian 07:00 WIB
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Skor QA Rata-Rata</span>
            <ShieldCheck className="w-4 h-4 text-sp-500" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-2">
            {avgQa > 0 ? `${avgQa}/100` : "-"}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Gabungan Rule-Based + LLM-as-Judge
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Rata-Rata Biaya / Artikel</span>
            <Coins className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-2">
            {avgCostIdr > 0 ? formatIdr(avgCostIdr) : "-"}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Dihitung dari log token aktual Gemini + Tavily
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Katalog Anti-Duplikat</span>
            <Database className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-2">
            {existingPostsCount.toLocaleString("id-ID")}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            URL blog Satu Persen tersinkron dari sitemap
          </p>
        </div>
      </section>

      {/* NON-TECHNICAL VISUAL EXPLAINER & AUDIT STANDARD */}
      <SystemExplainer />

      {/* LIVE TRIGGER PANEL */}
      <RunNowPanel
        pendingTopics={pendingTopics}
        initialActiveRunId={activeRun?.id || null}
        manualRunsToday={manualRunsToday}
        maxManualRunsPerDay={maxManualRunsPerDay}
      />

      {/* SCHEDULED ARTICLES SECTION (PRIMARY DELIVERABLE) */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              Artikel Hasil Jadwal Otomatis (3 Hari Berbeda)
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              Dihasilkan murni oleh jadwal harian 07:00 WIB tanpa editan manual, mencakup 3 kategori layanan Satu Persen.
            </p>
          </div>
        </div>

        {scheduledArticles.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center">
            <Clock className="w-7 h-7 text-slate-400 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-700">
              Menunggu eksekusi jadwal otomatis pertama (07:00 WIB)
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Artikel dari Cron 30 Des (Kesehatan Mental), 31 Des (Pengembangan Diri), dan 1 Jan (Perusahaan/B2B) akan tampil otomatis di sini.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {scheduledArticles.map((article) => (
              <Link
                key={article.id}
                href={`/articles/${article.slug}`}
                className="group bg-white rounded-2xl border border-slate-200 hover:border-sp-500 hover:shadow-md transition p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                      Jadwal {formatWibDateOnly(article.scheduledDateWib || article.publishedAt)}
                    </span>
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${categoryBadgeClass(
                        article.category
                      )}`}
                    >
                      {categoryLabel(article.category)}
                    </span>
                  </div>
                  <h3 className="font-bold text-slate-900 group-hover:text-sp-600 transition leading-snug line-clamp-2">
                    {article.title}
                  </h3>
                  <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                    {article.directAnswer}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-2">
                  {article.qaReport && (
                    <div className="flex items-center justify-between text-[11px] font-semibold">
                      <span className="text-slate-500">QA Scorecard:</span>
                      <div className="flex gap-1.5">
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                          SEO {article.qaReport.seoScore}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                          AEO {article.qaReport.aeoScore}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                          GEO {article.qaReport.geoScore}
                        </span>
                      </div>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-xs">
                    <span
                      className={`font-semibold px-2 py-0.5 rounded-full border text-[11px] ${statusBadgeClass(
                        article.status
                      )}`}
                    >
                      {statusLabel(article.status)}
                    </span>
                    <span className="text-sp-600 font-semibold inline-flex items-center gap-1">
                      Baca &amp; Ekspor <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* MANUAL / DEMO RUN ARTICLES */}
      {manualArticles.length > 0 && (
        <section className="space-y-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Artikel Hasil Uji Coba Manual (&ldquo;Jalankan Sekarang&rdquo;)
            </h2>
            <p className="text-xs text-slate-500">
              Dipisahkan dari artikel terjadwal agar bukti 3 hari jadwal otomatis tetap jelas.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {manualArticles.map((article) => (
              <Link
                key={article.id}
                href={`/articles/${article.slug}`}
                className="group bg-white rounded-2xl border border-slate-200 hover:border-sp-500 p-5 flex flex-col justify-between gap-3 transition"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                      Manual &middot; {formatWibDateOnly(article.publishedAt)}
                    </span>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${categoryBadgeClass(
                        article.category
                      )}`}
                    >
                      {categoryLabel(article.category)}
                    </span>
                  </div>
                  <h3 className="font-bold text-sm text-slate-900 group-hover:text-sp-600 leading-snug">
                    {article.title}
                  </h3>
                  <p className="text-xs text-slate-600 line-clamp-2">{article.directAnswer}</p>
                </div>
                <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100">
                  <span className="text-slate-500">
                    {article.qaReport
                      ? `SEO ${article.qaReport.seoScore} · AEO ${article.qaReport.aeoScore} · GEO ${article.qaReport.geoScore}`
                      : statusLabel(article.status)}
                  </span>
                  <span className="text-sp-600 font-semibold">Buka →</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
