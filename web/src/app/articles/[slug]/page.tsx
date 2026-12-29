import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  renderMarkdownToHtml,
  type FaqItem,
  type ReferenceItem,
  type InternalLinkItem,
  type ImageAltItem,
} from "@/lib/exporter";
import {
  categoryBadgeClass,
  categoryLabel,
  formatWibDateOnly,
  statusBadgeClass,
  statusLabel,
} from "@/lib/format";
import { ArticleDetailTabs } from "@/components/ArticleDetailTabs";
import { ArrowLeft, Download } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const article = await prisma.article.findUnique({
    where: { slug },
    include: { qaReport: true },
  });

  if (!article) {
    notFound();
  }

  const bodyHtml = renderMarkdownToHtml(article.bodyMarkdown);

  return (
    <div className="space-y-6">
      {/* TOP BAR & EXPORT ACTIONS */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div className="space-y-2.5">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-sp-600"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Overview</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${categoryBadgeClass(
                article.category
              )}`}
            >
              {categoryLabel(article.category)}
            </span>
            <span
              className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${statusBadgeClass(
                article.status
              )}`}
            >
              {statusLabel(article.status)}
            </span>
            <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
              {article.triggerType === "scheduled"
                ? `Jadwal Otomatis · ${formatWibDateOnly(article.scheduledDateWib || article.publishedAt)}`
                : `Uji Coba Manual · ${formatWibDateOnly(article.publishedAt)}`}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-tight">
            {article.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href={`/api/articles/${article.slug}/export?format=html`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sp-500 hover:bg-sp-600 text-white text-xs sm:text-sm font-semibold px-4 py-2.5 shadow-sm transition"
          >
            <Download className="w-4 h-4" />
            <span>Unduh HTML</span>
          </a>
          <a
            href={`/api/articles/${article.slug}/export?format=md`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-xs sm:text-sm font-semibold px-4 py-2.5 transition"
          >
            <Download className="w-4 h-4" />
            <span>Unduh Markdown</span>
          </a>
        </div>
      </div>

      {/* MAIN TABS: BLOG VIEW / QA SCORECARD / JSON-LD */}
      <ArticleDetailTabs
        article={{
          title: article.title,
          seoTitle: article.seoTitle,
          slug: article.slug,
          metaDescription: article.metaDescription,
          primaryKeyword: article.primaryKeyword,
          secondaryKeywords: (article.secondaryKeywords as string[]) || [],
          searchIntent: article.searchIntent,
          directAnswer: article.directAnswer,
          directAnswerWords: article.directAnswerWords,
          keyTakeaways: (article.keyTakeaways as string[]) || [],
          bodyHtml,
          faqs: (article.faqs as unknown as FaqItem[]) || [],
          references: (article.referencesJson as unknown as ReferenceItem[]) || [],
          internalLinks: (article.internalLinks as unknown as InternalLinkItem[]) || [],
          imageAltSuggestions: (article.imageAltSuggestions as unknown as ImageAltItem[]) || [],
          jsonLd: article.jsonLd,
          authorName: article.authorName,
          reviewerPlaceholder: article.reviewerPlaceholder,
          hasCrisisDisclaimer: article.hasCrisisDisclaimer,
          crisisDisclaimerText: article.crisisDisclaimerText,
          publishedDateLabel: formatWibDateOnly(article.publishedAt),
          updatedDateLabel: formatWibDateOnly(article.updatedAt),
          wordCount: article.wordCount,
          readingTimeMinutes: article.readingTimeMinutes,
        }}
        qa={
          article.qaReport
            ? {
                passed: article.qaReport.passed,
                seoScore: article.qaReport.seoScore,
                aeoScore: article.qaReport.aeoScore,
                geoScore: article.qaReport.geoScore,
                overallScore: article.qaReport.overallScore,
                seoReasons: (article.qaReport.seoReasons as string[]) || [],
                aeoReasons: (article.qaReport.aeoReasons as string[]) || [],
                geoReasons: (article.qaReport.geoReasons as string[]) || [],
                criticalFailures: (article.qaReport.criticalFailures as string[]) || [],
                deterministicChecks:
                  (article.qaReport.deterministicChecks as Record<
                    string,
                    Record<string, unknown>
                  >) || {},
                judgeSummary: article.qaReport.judgeSummary,
                revisionAttempt: article.qaReport.revisionAttempt,
              }
            : null
        }
      />
    </div>
  );
}
