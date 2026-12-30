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
  ArrowUpRight,
  RefreshCw,
} from "lucide-react";
import {
  PIPELINE_STEPS,
  categoryLabel,
  formatDuration,
  formatIdr,
  statusLabel,
} from "@/lib/format";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";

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

  const pollRun = useCallback(
    async (runId: string) => {
      try {
        const res = await fetch(`/api/runs/${runId}`, { cache: "no-store" });
        if (!res.ok) return;
        const data: LiveRunStatus = await res.json();
        setLiveRun(data);
        if (!data.isRunning) {
          router.refresh();
        }
      } catch {}
    },
    [router]
  );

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
        if (data.activeRunId) setActiveRunId(data.activeRunId);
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
    <Card>
      <CardHeader className="pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base">Jalankan Sekarang</CardTitle>
            <CardDescription className="mt-1">
              Picu 1 kali proses lengkap dari pemilihan topik hingga artikel siap ditinjau dengan progres real-time.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Badge variant="outline" className="font-mono text-[11px]">
              Kuota hari ini: {remainingQuota}/{maxManualRunsPerDay}
            </Badge>
            <Badge variant="secondary" className="gap-1 text-[11px]">
              <Lock className="w-3 h-3" />
              Passcode
            </Badge>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        <form onSubmit={handleTrigger} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-6 space-y-1.5">
            <Label htmlFor="topic-select">Pilih Topik dari Antrean</Label>
            <select
              id="topic-select"
              value={selectedTopicId}
              onChange={(e) => setSelectedTopicId(e.target.value)}
              disabled={isRunningNow || submitting}
              className="flex h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              {pendingTopics.length === 0 ? (
                <option value="">(Tidak ada topik pending — tambah di Antrean Topik)</option>
              ) : (
                pendingTopics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.priority >= 90
                      ? "[UJI SAFETY HIGH-RISK] "
                      : t.scheduledDaySlot
                      ? `[Slot Jadwal #${t.scheduledDaySlot}] `
                      : "[Cadangan Demo] "}
                    {t.topicTitle} ({categoryLabel(t.category)})
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="md:col-span-3 space-y-1.5">
            <Label htmlFor="demo-passcode">Password Demo</Label>
            <Input
              id="demo-passcode"
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Masukkan passcode"
              required
              disabled={isRunningNow || submitting}
            />
          </div>

          <div className="md:col-span-3">
            <Button
              type="submit"
              variant="dark"
              disabled={isRunningNow || submitting || pendingTopics.length === 0}
              className="w-full"
            >
              {submitting || isRunningNow ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{isRunningNow ? "Berjalan..." : "Memulai..."}</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Jalankan Sekarang</span>
                </>
              )}
            </Button>
          </div>
        </form>

        {errorMsg && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Tidak dapat memicu automasi</AlertTitle>
            <AlertDescription>{errorMsg}</AlertDescription>
          </Alert>
        )}

        {liveRun && (
          <div className="rounded-lg border border-border bg-muted/35 p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                    Progres Live Pipeline
                  </span>
                  <Badge
                    variant={
                      liveRun.isRunning
                        ? "default"
                        : liveRun.status === "completed"
                        ? "success"
                        : liveRun.status === "held_high_risk"
                        ? "destructive"
                        : "warning"
                    }
                  >
                    {statusLabel(liveRun.status)}
                  </Badge>
                </div>
                <p className="text-sm font-semibold text-foreground">
                  {liveRun.topic?.topicTitle || "Memuat topik..."}
                </p>
              </div>

              <div className="flex items-center gap-3 font-mono text-xs text-muted-foreground">
                {liveRun.durationMs ? <span>{formatDuration(liveRun.durationMs)}</span> : null}
                {liveRun.estimatedCostIdr > 0 ? <span>{formatIdr(liveRun.estimatedCostIdr)}</span> : null}
                {liveRun.isRunning && (
                  <span className="inline-flex items-center gap-1 text-foreground">
                    <RefreshCw className="w-3 h-3 animate-spin" /> live
                  </span>
                )}
              </div>
            </div>

            <Separator />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {PIPELINE_STEPS.map((step) => {
                const stepLogs = liveRun.logs.filter((l) => l.stepNumber === step.stepNumber);
                const latestLog = stepLogs[stepLogs.length - 1];
                const isDone =
                  latestLog?.status === "completed" ||
                  (!liveRun.isRunning &&
                    liveRun.status === "completed" &&
                    step.stepNumber <= liveRun.stepNumber);
                const isHeldOrFailed = latestLog?.status === "held" || latestLog?.status === "failed";
                const isActive =
                  liveRun.isRunning && liveRun.stepNumber === step.stepNumber && !isDone && !isHeldOrFailed;

                return (
                  <div
                    key={step.key}
                    className={`rounded-md border p-3 bg-card transition-colors ${
                      isHeldOrFailed
                        ? "border-rose-300 bg-rose-50/40"
                        : isActive
                        ? "border-foreground"
                        : isDone
                        ? "border-border"
                        : "border-border/60 opacity-65"
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="mt-0.5 shrink-0">
                        {isHeldOrFailed ? (
                          <ShieldAlert className="w-4 h-4 text-rose-700" />
                        ) : isDone ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                        ) : isActive ? (
                          <Loader2 className="w-4 h-4 text-foreground animate-spin" />
                        ) : (
                          <Circle className="w-4 h-4 text-muted-foreground/40" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-foreground">
                          <span className="font-mono text-muted-foreground mr-1">0{step.stepNumber}</span>
                          {step.label}
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed break-words">
                          {latestLog?.message || (isActive ? "Sedang memproses..." : "Menunggu")}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {!liveRun.isRunning && liveRun.article && (
              <Alert variant="success" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <AlertTitle>Artikel selesai: {liveRun.article.title}</AlertTitle>
                  {liveRun.qaSummary && (
                    <AlertDescription className="font-mono text-xs mt-1">
                      SEO {liveRun.qaSummary.seoScore} &middot; AEO {liveRun.qaSummary.aeoScore} &middot; GEO{" "}
                      {liveRun.qaSummary.geoScore}
                    </AlertDescription>
                  )}
                </div>
                <Button asChild size="sm" variant="dark" className="shrink-0">
                  <Link href={`/articles/${liveRun.article.slug}`}>
                    <span>Buka Artikel</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </Button>
              </Alert>
            )}

            {!liveRun.isRunning && !liveRun.article && liveRun.errorMessage && (
              <Alert variant="destructive">
                <ShieldAlert className="h-4 w-4" />
                <AlertTitle>Dihentikan oleh Sistem</AlertTitle>
                <AlertDescription>{liveRun.errorMessage}</AlertDescription>
              </Alert>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
