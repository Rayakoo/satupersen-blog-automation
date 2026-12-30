import { prisma } from "@/lib/prisma";
import { AddTopicForm } from "@/components/AddTopicForm";
import { categoryLabel, statusLabel } from "@/lib/format";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ShieldAlert, Calendar, ExternalLink } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function QueuePage() {
  const [topics, services] = await Promise.all([
    prisma.topicQueue.findMany({
      include: {
        targetService: { select: { name: true, url: true } },
      },
      orderBy: [{ priority: "asc" }, { createdAt: "asc" }],
    }),
    prisma.spService.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: { slug: true, name: true, category: true },
    }),
  ]);

  return (
    <div className="space-y-8">
      <div className="space-y-1.5">
        <h1 className="font-serif text-3xl font-semibold text-foreground">Antrean Topik</h1>
        <p className="text-sm text-muted-foreground">
          Daftar topik berikutnya yang akan diproses automasi, lengkap dengan keyword target, layanan Satu Persen terkait, dan alasan pemilihannya.
        </p>
      </div>

      <AddTopicForm services={services} />

      <div className="space-y-3">
        {topics.map((t) => {
          const isHighRiskTest = t.priority >= 90;
          return (
            <Card key={t.id} className={isHighRiskTest ? "border-rose-200" : undefined}>
              <CardContent className="p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {t.scheduledDaySlot ? (
                      <Badge variant="default" className="gap-1 font-mono text-[10px]">
                        <Calendar className="w-3 h-3" />
                        Slot Jadwal Hari #{t.scheduledDaySlot}
                      </Badge>
                    ) : isHighRiskTest ? (
                      <Badge variant="destructive" className="gap-1 text-[11px]">
                        <ShieldAlert className="w-3 h-3" />
                        Uji Safety Gate (High-Risk)
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-[11px]">
                        Cadangan / Demo Manual
                      </Badge>
                    )}

                    <Badge variant="secondary">{categoryLabel(t.category)}</Badge>

                    <Badge
                      variant={
                        t.status === "completed"
                          ? "success"
                          : t.status === "held_high_risk"
                          ? "destructive"
                          : t.status === "skipped_duplicate" || t.status === "held_qa_failed"
                          ? "warning"
                          : "outline"
                      }
                    >
                      {statusLabel(t.status)}
                    </Badge>
                  </div>

                  <span className="font-mono text-[11px] text-muted-foreground">
                    P{t.priority} &middot; {t.searchIntent}
                  </span>
                </div>

                <div>
                  <h2 className="font-serif text-lg font-semibold text-foreground leading-snug">
                    {t.topicTitle}
                  </h2>
                  <p className="text-xs text-muted-foreground mt-1">
                    Primary Keyword: <strong className="text-foreground font-medium">{t.primaryKeyword}</strong>
                  </p>
                </div>

                <div className="rounded-md bg-muted/45 border border-border px-3.5 py-2.5 text-xs sm:text-sm text-foreground/90 leading-relaxed">
                  <strong className="text-foreground font-semibold">Alasan dipilih:</strong> {t.selectionReason}
                </div>

                {t.statusReason && (
                  <div className="rounded-md bg-amber-50 border border-amber-200 px-3.5 py-2 text-xs text-amber-950">
                    <strong>Catatan Status:</strong> {t.statusReason}
                  </div>
                )}

                {t.targetService && (
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <span>Layanan terkait:</span>
                    <a
                      href={t.targetService.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-foreground font-medium underline underline-offset-4 decoration-border hover:decoration-foreground inline-flex items-center gap-1"
                    >
                      {t.targetService.name} <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
