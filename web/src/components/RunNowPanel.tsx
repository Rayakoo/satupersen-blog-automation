"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Play,
  Lock,
  CheckCircle2,
  Circle,
  Loader2,
  AlertTriangle,
  ShieldAlert,
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import {
  PIPELINE_STEPS,
  categoryLabel,
  formatDuration,
  formatIdr,
  statusLabel,
} from "@/lib/format";

interface PendingTopic {
  id: string;
  topicTitle: string;
  category: string;
  priority: number;
  scheduledDaySlot: number | null;
}

interface RunLogItem {
  id: string;
  stepNumber: number;
  stepKey: string;
  stepLabel: string;
  status: string;
  message: string;
  createdAt: string;
}

interface LiveRunStatus {
  id: string;
  status: string;
  currentStep: string;
  stepNumber: number;
  totalSteps: number;
  isRunning: boolean;
  retryCount: number;
  durationMs: number | null;
  estimatedCostIdr: number;
  estimatedCostUsd: number;
  errorNode: string | null;
  errorMessage: string | null;
  topic: { id: string; topicTitle: string; category: string } | null;
  article: { slug: string; title: string; status: string } | null;
  qaSummary: {
    passed: boolean;
    seoScore: number;
    aeoScore: number;
    geoScore: number;
    overallScore: number;
  } | null;
  logs: RunLogItem[];
}

export function RunNowPanel({
  pendingTopics,
  initialActiveRunId,
  manualRunsToday,
  maxManualRunsPerDay,
}: {
  pendingTopics: PendingTopic[];
  initialActiveRunId: string | null;
  manualRunsToday: number;
  maxManualRunsPerDay: number;
}) {
  const router = useRouter();
  const defaultTopic =
    pendingTopics.find((t) => t.scheduledDaySlot === null && t.priority < 90) ||
    pendingTopics[0];

  const [selectedTopicId, setSelectedTopicId] = useState<string>(defaultTopic?.id || "");
  const [passcode, setPasscode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeRunId, setActiveRunId] = useState<string | null>(initialActiveRunId);
  const [liveRun, setLiveRun] = useState<LiveRunStatus | null>(null);

  const pollRun = useCallback(async (runId: string) => {
    try {
      const res = await fetch(`/api/runs/${runId}`, { cache: "no-store" });
      if (!res.ok) return;
      const data: LiveRunStatus = await res.json();
      setLiveRun(data);
      if (!data.isRunning) {
        router.refresh();
      }
    } catch {
      // Ignore transient polling error
    }
  }, [router]);

  useEffect(() => {
    if (!activeRunId) return;
    pollRun(activeRunId);
    const interval = setInterval(() => {
      if (liveRun && !liveRun.isRunning && liveRun.id === activeRunId) {
        clearInterval(interval);
        return;
      }
      pollRun(activeRunId);
    }, 2000);
    return () => clearInterval(interval);
  }, [activeRunId, liveRun?.isRunning, liveRun?.id, pollRun]);

  async function handleTrigger(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/runs/trigger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          passcode,
          topicId: selectedTopicId || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Gagal memicu automasi.");
        if (data.activeRunId) {
          setActiveRunId(data.activeRunId);
        }
        return;
      }
      setLiveRun(null);
      setActiveRunId(data.runId);
    } catch {
      setErrorMsg("Gagal terhubung ke server mini app.");
    } finally {
      setSubmitting(false);
    }
  }

  const isRunningNow = Boolean(liveRun?.isRunning);
  const remainingQuota = Math.max(0, maxManualRunsPerDay - manualRunsToday);

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-6 py-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gradient-to-r from-sp-50/70 to-white">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Jalankan Sekarang (Live Demo)
            </h2>
            <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">
              Kuota manual hari ini: {remainingQuota}/{maxManualRunsPerDay}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Picu 1 kali proses lengkap dari pemilihan topik hingga artikel siap ditinjau secara real-time.
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <Lock className="w-3.5 h-3.5 text-sp-600" />
          <span>Dilindungi passcode &amp; rate limit harian</span>
        </div>
      </div>

      <div className="p-6 space-y-6">
        <form onSubmit={handleTrigger} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-6">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Pilih Topik dari Antrean
            </label>
            <select
              value={selectedTopicId}
              onChange={(e) => setSelectedTopicId(e.target.value)}
              disabled={isRunningNow || submitting}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sp-500/30 focus:border-sp-500"
            >
              {pendingTopics.length === 0 ? (
                <option value="">(Tidak ada topik pending — tambah di Antrean Topik)</option>
              ) : (
                pendingTopics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.priority >= 90
                      ? "[UJI SAFETY HIGH-RISK] "
                      : t.scheduledDaySlot
                      ? `[Slot Jadwal Hari #${t.scheduledDaySlot}] `
                      : "[Cadangan Demo] "}
                    {t.topicTitle} ({categoryLabel(t.category)})
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Password Demo
            </label>
            <input
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Masukkan passcode..."
              required
              disabled={isRunningNow || submitting}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sp-500/30 focus:border-sp-500"
            />
          </div>

          <div className="md:col-span-3">
            <button
              type="submit"
              disabled={isRunningNow || submitting || pendingTopics.length === 0}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-sp-500 hover:bg-sp-600 disabled:bg-slate-300 text-white font-semibold text-sm px-4 py-2.5 shadow-sm transition"
            >
              {submitting || isRunningNow ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{isRunningNow ? "Sedang Berjalan..." : "Memulai..."}</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  <span>Jalankan Sekarang</span>
                </>
              )}
            </button>
          </div>
        </form>

        {errorMsg && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* LIVE 6-STEP PROGRESS STEPPER */}
        {liveRun && (
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Progres Live Pipeline
                  </span>
                  <span
                    className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                      liveRun.isRunning
                        ? "bg-blue-50 text-blue-700 border-blue-200"
                        : liveRun.status === "completed"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : liveRun.status === "held_high_risk"
                        ? "bg-rose-50 text-rose-800 border-rose-200"
                        : "bg-amber-50 text-amber-800 border-amber-200"
                    }`}
                  >
                    {statusLabel(liveRun.status)}
                  </span>
                </div>
                <p className="text-sm font-semibold text-slate-900 mt-1">
                  {liveRun.topic?.topicTitle || "Memuat topik..."}
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-600">
                {liveRun.durationMs ? <span>Durasi: <strong>{formatDuration(liveRun.durationMs)}</strong></span> : null}
                {liveRun.estimatedCostIdr > 0 ? (
                  <span>Biaya: <strong>{formatIdr(liveRun.estimatedCostIdr)}</strong></span>
                ) : null}
                {liveRun.isRunning && (
                  <span className="inline-flex items-center gap-1 text-blue-600">
                    <RefreshCw className="w-3 h-3 animate-spin" /> polling 2 dtk
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {PIPELINE_STEPS.map((step) => {
                const stepLogs = liveRun.logs.filter((l) => l.stepNumber === step.stepNumber);
                const latestLog = stepLogs[stepLogs.length - 1];
                const isDone =
                  latestLog?.status === "completed" ||
                  (!liveRun.isRunning && liveRun.status === "completed" && step.stepNumber <= liveRun.stepNumber);
                const isHeldOrFailed = latestLog?.status === "held" || latestLog?.status === "failed";
                const isActive =
                  liveRun.isRunning && liveRun.stepNumber === step.stepNumber && !isDone && !isHeldOrFailed;

                return (
                  <div
                    key={step.key}
                    className={`rounded-xl border p-3.5 bg-white transition ${
                      isHeldOrFailed
                        ? "border-rose-300 bg-rose-50/40"
                        : isActive
                        ? "border-sp-500 ring-2 ring-sp-500/15"
                        : isDone
                        ? "border-emerald-200"
                        : "border-slate-200 opacity-75"
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="mt-0.5 shrink-0">
                        {isHeldOrFailed ? (
                          <ShieldAlert className="w-4 h-4 text-rose-600" />
                        ) : isDone ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        ) : isActive ? (
                          <Loader2 className="w-4 h-4 text-sp-600 animate-spin" />
                        ) : (
                          <Circle className="w-4 h-4 text-slate-300" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-800">
                          {step.stepNumber}. {step.label}
                        </div>
                        <p className="text-[11px] text-slate-600 mt-1 leading-relaxed break-words">
                          {latestLog?.message || (isActive ? "Sedang memproses..." : "Menunggu tahap sebelumnya")}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {!liveRun.isRunning && liveRun.article && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-emerald-900">
                    Artikel selesai dibuat: {liveRun.article.title}
                  </p>
                  {liveRun.qaSummary && (
                    <p className="text-xs text-emerald-800 mt-0.5">
                      Skor QA — SEO: <strong>{liveRun.qaSummary.seoScore}</strong> &middot; AEO:{" "}
                      <strong>{liveRun.qaSummary.aeoScore}</strong> &middot; GEO:{" "}
                      <strong>{liveRun.qaSummary.geoScore}</strong>
                    </p>
                  )}
                </div>
                <Link
                  href={`/articles/${liveRun.article.slug}`}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-4 py-2 shrink-0"
                >
                  <span>Lihat Artikel &amp; QA Scorecard</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}

            {!liveRun.isRunning && !liveRun.article && liveRun.errorMessage && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-xs sm:text-sm text-rose-900">
                <strong>Catatan Sistem:</strong> {liveRun.errorMessage}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
