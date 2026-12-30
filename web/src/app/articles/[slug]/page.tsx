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
import { categoryLabel, formatWibDateOnly, statusLabel } from "@/lib/format";
import { ArticleDetailTabs } from "@/components/ArticleDetailTabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-3 max-w-3xl">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Overview</span>
          </Link>

          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="secondary">{categoryLabel(article.category)}</Badge>
            <Badge variant={article.status === "ready_for_review" ? "success" : "warning"}>
              {statusLabel(article.status)}
            </Badge>
            <Badge variant="outline" className="font-mono text-[11px]">
              {article.triggerType === "scheduled"
                ? `Jadwal Otomatis · ${formatWibDateOnly(article.scheduledDateWib || article.publishedAt)}`
                : `Uji Coba Manual · ${formatWibDateOnly(article.publishedAt)}`}
            </Badge>
          </div>

          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-foreground tracking-tight leading-[1.15]">
            {article.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button asChild variant="dark" size="sm">
            <a href={`/api/articles/${article.slug}/export?format=html`}>
              <Download className="w-3.5 h-3.5" />
              <span>Unduh HTML</span>
            </a>
          </Button>
          <Button asChild variant="outline" size="sm">
            <a href={`/api/articles/${article.slug}/export?format=md`}>
              <Download className="w-3.5 h-3.5" />
              <span>Unduh Markdown</span>
            </a>
          </Button>
        </div>
      </div>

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
