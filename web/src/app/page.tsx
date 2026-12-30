import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { RunNowPanel } from "@/components/RunNowPanel";
import { SystemExplainer } from "@/components/SystemExplainer";
import {
  categoryLabel,
  formatIdr,
  formatWibDateOnly,
  getTodayWibDateString,
  statusLabel,
} from "@/lib/format";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ArrowUpRight, Clock } from "lucide-react";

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
    <div className="space-y-10">
      {/* EDITORIAL HERO */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-3 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
            <span>Automasi Harian 07:00 WIB</span>
            <span>&middot;</span>
            <span>n8n + Gemini 3.8 Flash + Tavily</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-foreground leading-[1.15]">
            Sistem Automasi Blog Satu Persen
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
            Setiap hari memilih topik baru yang relevan dengan layanan Satu Persen, memfilter duplikasi terhadap katalog blog, memverifikasi sumber kredibel (HTTP 200), menulis dengan standar SEO/AEO/GEO, dan menahannya di status <strong className="text-foreground font-medium">Siap Ditinjau</strong>.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button asChild variant="outline" size="sm">
            <Link href="/queue">Antrean ({pendingTopics.length})</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/runs">Riwayat &amp; Biaya</Link>
          </Button>
        </div>
      </section>

      {/* CLEAN METRIC STRIP */}
      <Card>
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border">
          <div className="p-5">
            <div className="text-xs text-muted-foreground">Jadwal Otomatis</div>
            <div className="font-mono text-2xl font-bold text-foreground mt-1">
              {uniqueScheduledDays}
              <span className="text-sm font-normal text-muted-foreground"> / 3 hari</span>
            </div>
            <div className="text-[11px] text-muted-foreground mt-1">
              {scheduledArticles.length} artikel dari Cron harian
            </div>
          </div>

          <div className="p-5">
            <div className="text-xs text-muted-foreground">Skor QA Rata-Rata</div>
            <div className="font-mono text-2xl font-bold text-foreground mt-1">
              {avgQa > 0 ? `${avgQa}/100` : "—"}
            </div>
            <div className="text-[11px] text-muted-foreground mt-1">
              60% aturan kode + 40% auditor AI
            </div>
          </div>

          <div className="p-5">
            <div className="text-xs text-muted-foreground">Biaya / Artikel</div>
            <div className="font-mono text-2xl font-bold text-foreground mt-1">
              {avgCostIdr > 0 ? formatIdr(avgCostIdr) : "—"}
            </div>
            <div className="text-[11px] text-muted-foreground mt-1">
              Dari log token aktual API
            </div>
          </div>

          <div className="p-5">
            <div className="text-xs text-muted-foreground">Filter Anti-Duplikat</div>
            <div className="font-mono text-2xl font-bold text-foreground mt-1">
              {existingPostsCount.toLocaleString("id-ID")}
            </div>
            <div className="text-[11px] text-muted-foreground mt-1">
              URL blog Satu Persen tersinkron
            </div>
          </div>
        </div>
      </Card>

      {/* SCHEDULED ARTICLES (PRIMARY DELIVERABLE) */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-foreground">
              Artikel Hasil Jadwal Otomatis
            </h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              Dihasilkan murni oleh Cron dari tiga hari berbeda tanpa editan manual, mencakup 3 kategori layanan.
            </p>
          </div>
          <Badge variant="outline" className="font-mono text-[11px] w-fit">
            {scheduledArticles.length} artikel terjadwal
          </Badge>
        </div>

        {scheduledArticles.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="p-10 text-center space-y-2">
              <Clock className="w-5 h-5 text-muted-foreground mx-auto" />
              <p className="text-sm font-medium text-foreground">
                Menunggu eksekusi jadwal otomatis pertama
              </p>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Artikel dari jadwal 30 Des (Kesehatan Mental), 31 Des (Pengembangan Diri), dan 1 Jan (Perusahaan/B2B) akan otomatis tampil di sini.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {scheduledArticles.map((article) => (
              <Link key={article.id} href={`/articles/${article.slug}`} className="group block">
                <Card className="h-full flex flex-col justify-between transition-colors hover:border-foreground/40">
                  <CardContent className="p-5 space-y-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="success" className="font-mono text-[10px]">
                        {formatWibDateOnly(article.scheduledDateWib || article.publishedAt)}
                      </Badge>
                      <Badge variant="secondary" className="text-[11px]">
                        {categoryLabel(article.category)}
                      </Badge>
                    </div>
                    <h3 className="font-serif text-lg font-semibold text-foreground group-hover:underline underline-offset-4 leading-snug line-clamp-2">
                      {article.title}
                    </h3>
                    <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed">
                      {article.directAnswer}
                    </p>
                  </CardContent>
                  <div className="px-5 pb-5 pt-0 space-y-3">
                    <Separator />
                    {article.qaReport && (
                      <div className="flex items-center justify-between font-mono text-[11px] text-muted-foreground">
                        <span>SEO {article.qaReport.seoScore}</span>
                        <span>AEO {article.qaReport.aeoScore}</span>
                        <span>GEO {article.qaReport.geoScore}</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between text-xs">
                      <Badge variant={article.status === "ready_for_review" ? "outline" : "warning"}>
                        {statusLabel(article.status)}
                      </Badge>
                      <span className="font-medium text-foreground inline-flex items-center gap-1">
                        Baca <ArrowUpRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* LIVE RUNNER PANEL */}
      <RunNowPanel
        pendingTopics={pendingTopics}
        initialActiveRunId={activeRun?.id || null}
        manualRunsToday={manualRunsToday}
        maxManualRunsPerDay={maxManualRunsPerDay}
      />

      {/* NON-TECHNICAL EXPLAINER & BEFORE-AFTER TABLE */}
      <SystemExplainer />

      {/* MANUAL DEMO ARTICLES */}
      {manualArticles.length > 0 && (
        <section className="space-y-4">
          <div>
            <h2 className="font-serif text-xl font-semibold text-foreground">
              Artikel Uji Coba Manual
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Dipisahkan dari jadwal otomatis agar bukti 3 hari terjadwal tetap bersih.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {manualArticles.map((article) => (
              <Link key={article.id} href={`/articles/${article.slug}`} className="group block">
                <Card className="h-full flex flex-col justify-between hover:border-foreground/40 transition-colors">
                  <CardContent className="p-5 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline" className="font-mono text-[10px]">
                        Manual &middot; {formatWibDateOnly(article.publishedAt)}
                      </Badge>
                      <Badge variant="secondary" className="text-[11px]">
                        {categoryLabel(article.category)}
                      </Badge>
                    </div>
                    <h3 className="font-serif text-base font-semibold text-foreground group-hover:underline underline-offset-4 leading-snug">
                      {article.title}
                    </h3>
                    <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                      {article.directAnswer}
                    </p>
                  </CardContent>
                  <div className="px-5 pb-4 pt-0 flex items-center justify-between text-xs text-muted-foreground">
                    <span className="font-mono text-[11px]">
                      {article.qaReport
                        ? `SEO ${article.qaReport.seoScore} · AEO ${article.qaReport.aeoScore} · GEO ${article.qaReport.geoScore}`
                        : statusLabel(article.status)}
                    </span>
                    <span className="font-medium text-foreground inline-flex items-center gap-0.5">
                      Buka <ArrowUpRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
