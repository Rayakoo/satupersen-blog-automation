import { prisma } from "@/lib/prisma";
import { AddTopicForm } from "@/components/AddTopicForm";
import {
  categoryBadgeClass,
  categoryLabel,
  statusBadgeClass,
  statusLabel,
} from "@/lib/format";
import { ShieldAlert, Calendar, ExternalLink } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function QueuePage() {
  const [topics, services] = await Promise.all([
    prisma.topicQueue.findMany({
      include: {
        targetService: {
          select: { name: true, url: true },
        },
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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Antrean Topik</h1>
        <p className="text-sm text-slate-600 mt-1">
          Daftar topik berikutnya yang akan diproses automasi, lengkap dengan keyword target, layanan Satu Persen terkait, dan alasan pemilihannya.
        </p>
      </div>

      <AddTopicForm services={services} />

      <div className="space-y-3">
        {topics.map((t) => {
          const isHighRiskTest = t.priority >= 90;
          return (
            <div
              key={t.id}
              className={`bg-white rounded-2xl border p-5 space-y-3 ${
                isHighRiskTest ? "border-rose-200 bg-rose-50/20" : "border-slate-200"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {t.scheduledDaySlot ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-sp-50 text-sp-700 border border-sp-100">
                      <Calendar className="w-3 h-3" />
                      Slot Jadwal Hari #{t.scheduledDaySlot}
                    </span>
                  ) : isHighRiskTest ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200">
                      <ShieldAlert className="w-3 h-3" />
                      Uji Safety Gate (High-Risk)
                    </span>
                  ) : (
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      Cadangan / Demo Manual
                    </span>
                  )}

                  <span
                    className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${categoryBadgeClass(
                      t.category
                    )}`}
                  >
                    {categoryLabel(t.category)}
                  </span>

                  <span
                    className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${statusBadgeClass(
                      t.status
                    )}`}
                  >
                    {statusLabel(t.status)}
                  </span>
                </div>

                <span className="text-xs font-mono text-slate-400">
                  Prioritas #{t.priority} &middot; {t.searchIntent}
                </span>
              </div>

              <div>
                <h2 className="font-bold text-slate-900 text-base">{t.topicTitle}</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Primary Keyword: <strong className="text-slate-700">{t.primaryKeyword}</strong>
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5 text-xs sm:text-sm text-slate-700">
                <strong className="text-slate-900">Alasan dipilih:</strong> {t.selectionReason}
              </div>

              {t.statusReason && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
                  <strong>Catatan Status:</strong> {t.statusReason}
                </div>
              )}

              {t.targetService && (
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <span>Layanan Satu Persen terkait:</span>
                  <a
                    href={t.targetService.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sp-600 font-semibold hover:underline inline-flex items-center gap-1"
                  >
                    {t.targetService.name} <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
