import Link from "next/link";
import { prisma } from "@/lib/prisma";
import {
  formatDuration,
  formatIdr,
  formatUsd,
  formatWibDateTime,
  statusLabel,
} from "@/lib/format";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ExternalLink, AlertCircle, Info } from "lucide-react";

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
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-serif text-3xl font-semibold text-foreground">
            Riwayat Eksekusi &amp; Biaya
          </h1>
          <p className="text-sm text-muted-foreground">
            Catatan lengkap jadwal otomatis maupun manual, status, durasi, pemakaian token, dan estimasi biaya aktual.
          </p>
        </div>
        <Card className="px-4 py-2.5 shrink-0">
          <div className="text-[11px] text-muted-foreground">Total Biaya Tercatat ({runs.length} run)</div>
          <div className="font-mono text-base font-bold text-foreground">
            {formatIdr(totalCostIdr)}{" "}
            <span className="text-xs font-normal text-muted-foreground">({formatUsd(totalCostUsd)})</span>
          </div>
        </Card>
      </div>

      <Alert variant="muted">
        <Info className="h-4 w-4" />
        <AlertTitle>Transparansi Penghitungan Biaya</AlertTitle>
        <AlertDescription>
          Jumlah token diambil langsung dari <code className="font-mono">usageMetadata</code> resmi API Gemini setiap kali eksekusi selesai. Meski lingkungan demo berjalan di <em>Free Tier</em> (Rp0 riil), biaya disimulasikan memakai tarif komersial <em>Paid Tier</em> resmi (<strong>Gemini 3.8 Flash</strong> $0,75/1M input &amp; $3,75/1M output; <strong>Gemini 3.5 Flash-Lite</strong> $0,30/1M input &amp; $2,50/1M output; <strong>Tavily Search</strong> $0,005/query; kurs Rp16.200/USD) agar realistis untuk produksi Satu Persen.
        </AlertDescription>
      </Alert>

      {runs.length === 0 ? (
        <Card className="p-10 text-center text-sm text-muted-foreground">
          Belum ada riwayat eksekusi. Jalankan demo manual dari Overview atau tunggu jadwal harian 07:00 WIB.
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Waktu (WIB)</TableHead>
                <TableHead>Trigger</TableHead>
                <TableHead>Topik &amp; Hasil</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Durasi</TableHead>
                <TableHead>Token &amp; Biaya</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {runs.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="whitespace-nowrap font-mono text-xs text-muted-foreground">
                    {formatWibDateTime(r.startedAt)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <Badge variant={r.triggerType === "scheduled" ? "success" : "outline"}>
                      {r.triggerType === "scheduled" ? "Jadwal Otomatis" : "Manual"}
                    </Badge>
                  </TableCell>
                  <TableCell className="max-w-md space-y-1.5">
                    <div className="font-medium text-foreground text-sm">
                      {r.topic?.topicTitle || "(Topik tidak terikat)"}
                    </div>
                    {r.article && (
                      <Link
                        href={`/articles/${r.article.slug}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-foreground underline underline-offset-4 decoration-primary decoration-2"
                      >
                        Buka artikel: {r.article.slug} <ExternalLink className="w-3 h-3" />
                      </Link>
                    )}
                    {r.errorMessage && (
                      <div className="text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-md px-2.5 py-1.5 flex items-start gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>
                          {r.errorNode ? `[${r.errorNode}] ` : ""}
                          {r.errorMessage}
                        </span>
                      </div>
                    )}
                    {r.logs.length > 0 && (
                      <details className="text-xs text-muted-foreground">
                        <summary className="cursor-pointer hover:text-foreground font-medium">
                          Lihat {r.logs.length} log langkah
                        </summary>
                        <ul className="mt-2 space-y-1 pl-3 border-l border-border">
                          {r.logs.map((l) => (
                            <li key={l.id}>
                              <strong className="text-foreground font-medium">
                                [{l.stepNumber}] {l.stepLabel}:
                              </strong>{" "}
                              {l.message}
                            </li>
                          ))}
                        </ul>
                      </details>
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <Badge
                      variant={
                        r.status === "completed"
                          ? "success"
                          : r.status === "held_high_risk" || r.status === "failed"
                          ? "destructive"
                          : r.status === "skipped_duplicate" || r.status === "held_qa_failed"
                          ? "warning"
                          : "outline"
                      }
                    >
                      {statusLabel(r.status)}
                    </Badge>
                    {r.retryCount > 0 && (
                      <div className="font-mono text-[11px] text-muted-foreground mt-1">
                        Revisi: {r.retryCount}×
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap font-mono text-xs text-muted-foreground">
                    {formatDuration(r.durationMs)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs">
                    <div className="font-mono font-bold text-foreground">
                      {formatIdr(Number(r.estimatedCostIdr))}
                    </div>
                    <div className="font-mono text-[11px] text-muted-foreground">
                      {formatUsd(Number(r.estimatedCostUsd))} &middot;{" "}
                      {r.totalTokens.toLocaleString("id-ID")} tok
                    </div>
                    <details className="mt-1 text-[11px] text-muted-foreground">
                      <summary className="cursor-pointer hover:text-foreground font-medium">
                        Rincian token
                      </summary>
                      <div className="mt-1.5 space-y-0.5 bg-muted/50 border border-border rounded-md p-2 font-mono text-[11px] text-foreground">
                        <div>Input: {r.promptTokens.toLocaleString("id-ID")}</div>
                        <div>Output+think: {r.completionTokens.toLocaleString("id-ID")}</div>
                        <div>Tavily: {r.searchApiCalls}× query</div>
                        {r.modelWriter && (
                          <div className="pt-1 border-t border-border text-[10px] text-muted-foreground">
                            {r.modelWriter}
                            {r.modelFast ? ` · ${r.modelFast}` : ""}
                          </div>
                        )}
                      </div>
                    </details>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
