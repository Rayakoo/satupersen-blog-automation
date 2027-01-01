"use client";

import { useState } from "react";
import {
  FileText,
  ShieldCheck,
  Code2,
  ExternalLink,
  Copy,
  Check,
  AlertOctagon,
  Image as ImageIcon,
  UserCheck,
  CheckCircle2,
  XCircle,
  MinusCircle,
} from "lucide-react";
import type { FaqItem, ReferenceItem, InternalLinkItem, ImageAltItem } from "@/lib/exporter";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface QaViewData {
  passed: boolean;
  seoScore: number;
  aeoScore: number;
  geoScore: number;
  overallScore: number;
  seoReasons: string[];
  aeoReasons: string[];
  geoReasons: string[];
  criticalFailures: string[];
  deterministicChecks: Record<string, Record<string, unknown>>;
  judgeSummary: string | null;
  revisionAttempt: number;
}

interface ArticleViewProps {
  article: {
    title: string;
    seoTitle: string;
    slug: string;
    metaDescription: string;
    primaryKeyword: string;
    secondaryKeywords: string[];
    searchIntent: string;
    directAnswer: string;
    directAnswerWords: number;
    keyTakeaways: string[];
    bodyHtml: string;
    faqs: FaqItem[];
    references: ReferenceItem[];
    internalLinks: InternalLinkItem[];
    imageAltSuggestions: ImageAltItem[];
    jsonLd: unknown;
    authorName: string;
    reviewerPlaceholder: string;
    hasCrisisDisclaimer: boolean;
    crisisDisclaimerText: string | null;
    publishedDateLabel: string;
    updatedDateLabel: string;
    wordCount: number;
    readingTimeMinutes: number;
  };
  qa: QaViewData | null;
}

const CHECK_LABELS: Record<string, { label: string; unit?: string }> = {
  titleSyncOk: { label: "Judul Google (SEO Title) & H1 Sinkron" },
  titleLenOk: { label: "Panjang Judul Ideal (35–72 karakter)" },
  metaOk: { label: "Meta Description Utuh (Tidak Terpotong)" },
  metaLen: { label: "Panjang Meta Description", unit: "karakter" },
  slugOk: { label: "Slug URL Pendek & Bersih (3–7 kata)" },
  slugWords: { label: "Jumlah Kata pada Slug", unit: "kata" },
  headingHierarchyOk: { label: "Urutan Heading Rapi (H1 → H2 → H3)" },
  noDuplicateH2: { label: "Bebas Subjudul (H2) Duplikat" },
  internalLinksOk: { label: "Internal Link ke Layanan Resmi Satu Persen Valid" },
  invalidInternalLinksCount: { label: "Link Internal di Luar Whitelist", unit: "link" },
  altTextOk: { label: "Alt Text Gambar Deskriptif (≥ 5 kata)" },
  directAnswerOk: { label: "Jawaban Langsung di Awal 40–60 Kata" },
  directAnswerWords: { label: "Jumlah Kata Jawaban Langsung", unit: "kata" },
  takeawaysOk: { label: "Kotak Key Takeaways (3–5 poin)" },
  h2QuestionCount: { label: "Subjudul H2 Berbentuk Pertanyaan", unit: "judul" },
  faqsOk: { label: "Blok FAQ Minimal 4 Pertanyaan" },
  faqCount: { label: "Jumlah Pertanyaan FAQ", unit: "FAQ" },
  jsonLdOk: { label: "Structured Data JSON-LD Valid" },
  refsGroundedOk: { label: "100% Link Referensi Hidup (HTTP 200)" },
  refsCount: { label: "Jumlah Referensi Terverifikasi", unit: "sumber" },
  hallucinatedRefsCount: { label: "Link Karangan / Tidak Valid", unit: "link" },
  noDiagnosisOrCurePromise: { label: "Bebas Diagnosis Medis & Janji Sembuh" },
  crisisOk: { label: "Disclaimer Krisis 119 / Healing119 Tersedia" },
  reviewerOk: { label: "Label Peninjau [menunggu peninjau dari Satu Persen]" },
};

const GROUP_LABELS: Record<string, string> = {
  seo: "SEO — Pencarian Google",
  aeo: "AEO — Jawaban Langsung & Schema",
  geo: "GEO & Keamanan — Sumber Kredibel",
};

function formatCheckValue(key: string, value: unknown): string {
  if (typeof value === "boolean") {
    return value ? "LOLOS" : "PERLU PERBAIKAN";
  }
  const unit = CHECK_LABELS[key]?.unit;
  return unit ? `${String(value)} ${unit}` : String(value);
}

function ScoreCard({
  label,
  score,
  subtitle,
  reasons,
}: {
  label: string;
  score: number;
  subtitle: string;
  reasons: string[];
}) {
  const indicatorClass =
    score >= 85 ? "bg-emerald-600" : score >= 75 ? "bg-amber-600" : "bg-rose-600";

  const deductions = reasons.filter(
    (r) =>
      /^\[\-\d+/.test(r.trim()) ||
      /(belum|kurang|tidak sinkron|bermasalah|perlu perbaikan|di luar|terlarang|kaku)/i.test(r)
  );
  const strengths = reasons.filter((r) => !deductions.includes(r));
  const missingPoints = Math.max(0, 100 - score);

  return (
    <Card className="flex flex-col">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <CardTitle className="text-base">{label}</CardTitle>
            <CardDescription className="text-xs mt-0.5">{subtitle}</CardDescription>
          </div>
          <span className="font-mono text-xl font-bold text-foreground">
            {score}
            <span className="text-xs font-normal text-muted-foreground">/100</span>
          </span>
        </div>
        <Progress value={score} indicatorClassName={indicatorClass} className="mt-3" />
      </CardHeader>
      <CardContent className="pt-2 space-y-4">
        <div className="space-y-2">
          <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            Kekuatan Terpenuhi
          </div>
          <ul className="space-y-1.5 text-xs">
            {strengths.length === 0 ? (
              <li className="text-muted-foreground">Tidak ada catatan tambahan.</li>
            ) : (
              strengths.map((r, i) => (
                <li key={i} className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                  <span className="text-foreground/90 leading-relaxed">{r}</span>
                </li>
              ))
            )}
          </ul>
        </div>

        {(deductions.length > 0 || missingPoints > 0) && (
          <div className="rounded-md bg-amber-50/70 border border-amber-200/80 p-3 space-y-1.5">
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-amber-900 font-semibold">
              <span>Poin Pengurang &amp; Catatan Perbaikan</span>
              {missingPoints > 0 && <span>-{missingPoints} poin</span>}
            </div>
            <ul className="space-y-1.5 text-xs text-amber-950">
              {deductions.length > 0 ? (
                deductions.map((d, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <MinusCircle className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{d}</span>
                  </li>
                ))
              ) : (
                <li className="flex items-start gap-2">
                  <MinusCircle className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">
                    Pengurangan {missingPoints} poin dari evaluasi editorial AI (ruang penyempurnaan gaya bahasa, kedalaman contoh lokal, atau ketajaman referensi sebelum tayang).
                  </span>
                </li>
              )}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function ArticleDetailTabs({ article, qa }: ArticleViewProps) {
  const [copiedSchema, setCopiedSchema] = useState(false);
  const jsonLdString = JSON.stringify(article.jsonLd, null, 2);

  async function handleCopySchema() {
    try {
      await navigator.clipboard.writeText(jsonLdString);
      setCopiedSchema(true);
      setTimeout(() => setCopiedSchema(false), 2000);
    } catch {}
  }

  return (
    <Tabs defaultValue="blog" className="w-full">
      <TabsList className="w-full sm:w-auto justify-start overflow-x-auto">
        <TabsTrigger value="blog">
          <FileText className="w-3.5 h-3.5" />
          <span>Tampilan Blog</span>
        </TabsTrigger>
        <TabsTrigger value="qa">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Hasil Pemeriksaan QA {qa ? `(${qa.overallScore}/100)` : ""}</span>
        </TabsTrigger>
        <TabsTrigger value="schema">
          <Code2 className="w-3.5 h-3.5" />
          <span>Metadata &amp; JSON-LD</span>
        </TabsTrigger>
      </TabsList>

      {/* TAB 1: BLOG VIEW (Authentic Satu Persen Blog Layout) */}
      <TabsContent value="blog">
        <Card className="overflow-hidden shadow-none border-border">
          <article className="max-w-[740px] mx-auto px-5 sm:px-10 py-8 sm:py-12 space-y-7">
            {/* Satu Persen Post Full Header */}
            <header className="space-y-4 pb-6 border-b border-border">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="default" className="font-semibold">
                  {article.primaryKeyword}
                </Badge>
                <Badge variant="outline" className="font-mono text-[11px]">
                  {article.wordCount} kata &middot; {article.readingTimeMinutes} menit baca
                </Badge>
              </div>

              <h1 className="text-2xl sm:text-[2rem] font-extrabold text-foreground tracking-tight leading-[1.25]">
                {article.title}
              </h1>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 text-xs sm:text-sm text-muted-foreground">
                <div className="space-y-0.5">
                  <div className="font-semibold text-foreground">{article.authorName}</div>
                  <div className="text-xs text-muted-foreground">
                    Terbit {article.publishedDateLabel} &middot; Diperbarui {article.updatedDateLabel}
                  </div>
                </div>

                <div className="inline-flex items-center gap-2 rounded-lg bg-accent/70 border border-border px-3 py-1.5 text-xs w-fit">
                  <UserCheck className="w-4 h-4 text-foreground shrink-0" />
                  <div>
                    <span className="text-muted-foreground">Peninjau: </span>
                    <strong className="text-foreground font-semibold">{article.reviewerPlaceholder}</strong>
                  </div>
                </div>
              </div>
            </header>

            {/* Featured Hero Visual Suggestion (like Ghost featured image) */}
            {article.imageAltSuggestions.length > 0 && (
              <figure className="rounded-xl border border-border bg-muted/40 overflow-hidden">
                <div className="px-5 py-6 flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-lg bg-card border border-border flex items-center justify-center shrink-0">
                    <ImageIcon className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <div className="text-xs sm:text-sm space-y-1">
                    <div className="font-semibold text-foreground">
                      Saran Gambar Utama (Alt Text SEO)
                    </div>
                    <p className="text-muted-foreground leading-relaxed">
                      &ldquo;{article.imageAltSuggestions[0].altText}&rdquo;
                    </p>
                    {article.imageAltSuggestions[0].caption && (
                      <figcaption className="text-xs text-muted-foreground/80 pt-0.5">
                        {article.imageAltSuggestions[0].caption}
                      </figcaption>
                    )}
                  </div>
                </div>
              </figure>
            )}

            {/* Direct Answer Lead Paragraph (AEO 40-60 words — above the fold like Satu Persen latest articles) */}
            <div className="rounded-xl bg-accent/50 border-l-4 border-primary px-5 py-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-primary-foreground">
                  Ringkasan Jawaban (AEO)
                </span>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {article.directAnswerWords} kata
                </span>
              </div>
              <p className="text-foreground text-[15px] sm:text-base leading-[1.8] font-medium">
                {article.directAnswer}
              </p>
            </div>

            {/* Key Takeaways Box */}
            {article.keyTakeaways.length > 0 && (
              <section className="rounded-xl border border-border bg-muted/25 p-5 sm:p-6 space-y-3">
                <h2 className="text-base font-bold text-foreground">Key Takeaways</h2>
                <ul className="space-y-2.5 text-sm text-foreground/90">
                  {article.keyTakeaways.map((point, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <span className="w-5 h-5 rounded-full bg-primary text-primary-foreground font-mono text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <span className="leading-relaxed">{point}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Main Article Body (Satu Persen Manrope readability) */}
            <div
              className="prose prose-stone max-w-none prose-headings:font-bold prose-headings:tracking-tight prose-h2:text-[1.45rem] prose-h2:mt-9 prose-h2:mb-3 prose-h3:text-lg prose-h3:mt-6 prose-p:text-[15.5px] prose-p:leading-[1.85] prose-li:leading-[1.8] prose-a:text-foreground prose-a:font-semibold prose-a:underline prose-a:decoration-primary prose-a:decoration-2 prose-a:underline-offset-4 hover:prose-a:opacity-80 prose-table:text-sm prose-th:bg-muted/60"
              dangerouslySetInnerHTML={{ __html: article.bodyHtml }}
            />

            {/* Satu Persen Service CTA Banner (Placed right before FAQ, matching satupersen.net/blog) */}
            {article.internalLinks.length > 0 && (
              <section className="rounded-xl border border-border bg-accent/60 p-5 sm:p-6 space-y-3">
                <div className="flex items-center gap-2.5">
                  <img
                    src="/satupersen-logo.svg"
                    alt="Satu Persen"
                    className="h-5 w-auto"
                  />
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Layanan Satu Persen yang Relevan
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {article.internalLinks.map((lnk, idx) => (
                    <a
                      key={idx}
                      href={lnk.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg bg-card border border-border hover:border-foreground/40 p-4 block transition-colors group"
                    >
                      <div className="text-sm font-bold text-foreground group-hover:underline flex items-center justify-between gap-2">
                        <span>{lnk.anchorText}</span>
                        <ExternalLink className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                      </div>
                      {lnk.reason && (
                        <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                          {lnk.reason}
                        </p>
                      )}
                    </a>
                  ))}
                </div>
              </section>
            )}

            {/* FAQ Section (Pertanyaan yang sering ditanyakan — placed after CTA banner like satupersen.net/blog) */}
            {article.faqs.length > 0 && (
              <section className="space-y-3 pt-4 border-t border-border">
                <h2 className="text-xl sm:text-2xl font-bold text-foreground tracking-tight">
                  Pertanyaan yang sering ditanyakan
                </h2>
                <Accordion
                  type="single"
                  collapsible
                  defaultValue="faq-0"
                  className="border-t border-border"
                >
                  {article.faqs.map((faq, idx) => (
                    <AccordionItem key={idx} value={`faq-${idx}`}>
                      <AccordionTrigger className="text-sm sm:text-[15.5px] font-semibold">
                        {faq.question}
                      </AccordionTrigger>
                      <AccordionContent className="text-sm text-foreground/85 leading-[1.75]">
                        {faq.answer}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </section>
            )}

            {/* Verified References (placed right after FAQ like satupersen.net/blog) */}
            {article.references.length > 0 && (
              <section className="space-y-3 pt-4 border-t border-border">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg sm:text-xl font-bold text-foreground">Referensi</h2>
                  <Badge variant="success" className="font-mono text-[11px]">
                    {article.references.length} sumber HTTP 200
                  </Badge>
                </div>
                <ol className="space-y-2.5 text-sm">
                  {article.references.map((ref, idx) => (
                    <li
                      key={idx}
                      id={`ref-${idx + 1}`}
                      className="scroll-mt-24 rounded-lg border border-border bg-muted/20 p-3.5 space-y-1 target:ring-2 target:ring-primary"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <span className="font-mono text-xs font-semibold text-muted-foreground mr-2">
                            [{idx + 1}]
                          </span>
                          <a
                            href={ref.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium text-foreground underline underline-offset-4 decoration-border hover:decoration-foreground"
                          >
                            {ref.title}
                          </a>
                          {ref.publisher && (
                            <span className="text-xs text-muted-foreground ml-1.5">
                              ({ref.publisher})
                            </span>
                          )}
                        </div>
                        <a
                          href={ref.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-muted-foreground hover:text-foreground shrink-0"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                      {ref.supportedClaim && (
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          <strong className="text-foreground font-medium">Klaim didukung:</strong>{" "}
                          {ref.supportedClaim}
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {/* Crisis Disclaimer Block (placed at bottom matching satupersen.net/blog) */}
            {article.hasCrisisDisclaimer && article.crisisDisclaimerText && (
              <section className="rounded-xl bg-rose-50/90 border border-rose-200 p-5 space-y-1.5">
                <div className="flex items-center gap-2 text-rose-900 font-bold text-sm">
                  <AlertOctagon className="h-4 w-4 text-rose-700 shrink-0" />
                  <span>Disclaimer</span>
                </div>
                <p className="text-xs sm:text-sm text-rose-950 leading-relaxed">
                  {article.crisisDisclaimerText}{" "}
                  <a
                    href="tel:119"
                    className="font-bold underline underline-offset-2 text-rose-900"
                  >
                    Hubungi 119 (tekan 8 / Healing119)
                  </a>
                </p>
              </section>
            )}
          </article>
        </Card>
      </TabsContent>

      {/* TAB 2: QA SCORECARD */}
      <TabsContent value="qa" className="space-y-6">
        {!qa ? (
          <Card className="p-8 text-center text-sm text-muted-foreground">
            Laporan pemeriksaan QA belum tersedia untuk artikel ini.
          </Card>
        ) : (
          <>
            <Card>
              <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={qa.passed ? "success" : "destructive"}>
                      {qa.passed ? "LOLOS QUALITY GATE (≥ 80)" : "DITAHAN QUALITY GATE"}
                    </Badge>
                    <span className="font-mono text-xs text-muted-foreground">
                      Auto-revisi: {qa.revisionAttempt}×
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {qa.judgeSummary ||
                      "Evaluasi gabungan antara 60% aturan kode deterministik dan 40% auditor AI."}
                  </p>
                </div>
                <div className="sm:text-right shrink-0">
                  <div className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                    Skor Rata-Rata
                  </div>
                  <div className="font-mono text-4xl font-bold text-foreground">{qa.overallScore}</div>
                </div>
              </CardContent>
            </Card>

            {qa.criticalFailures.length > 0 && (
              <Alert variant="destructive">
                <XCircle className="h-4 w-4" />
                <AlertTitle>Pelanggaran Aturan Kritis</AlertTitle>
                <AlertDescription>
                  <ul className="list-disc pl-4 space-y-1 mt-1">
                    {qa.criticalFailures.map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <ScoreCard
                label="SEO"
                score={qa.seoScore}
                subtitle="Mudah ditemukan di Google"
                reasons={qa.seoReasons}
              />
              <ScoreCard
                label="AEO"
                score={qa.aeoScore}
                subtitle="Jawaban langsung & structured data"
                reasons={qa.aeoReasons}
              />
              <ScoreCard
                label="GEO"
                score={qa.geoScore}
                subtitle="Layak dikutip AI (ChatGPT, Gemini, Perplexity)"
                reasons={qa.geoReasons}
              />
            </div>

            {qa.deterministicChecks && Object.keys(qa.deterministicChecks).length > 0 && (
              <Card>
                <CardHeader className="pb-4">
                  <CardTitle className="text-sm">
                    Rincian Pemeriksaan Otomatis (40% Aturan Objektif + 60% Editor AI)
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Semua indikator diperiksa oleh kode program sebelum artikel berstatus Siap Ditinjau.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                    {Object.entries(qa.deterministicChecks).map(([group, entries]) => (
                      <div
                        key={group}
                        className="rounded-md bg-muted/35 border border-border p-4 space-y-2.5"
                      >
                        <div className="font-semibold text-foreground pb-2 border-b border-border">
                          {GROUP_LABELS[group] || group.toUpperCase()}
                        </div>
                        {Object.entries(entries || {}).map(([k, v]) => {
                          const meta = CHECK_LABELS[k];
                          const isZeroBad =
                            (k === "invalidInternalLinksCount" || k === "hallucinatedRefsCount") &&
                            Number(v) === 0;
                          const isBad =
                            (k === "invalidInternalLinksCount" || k === "hallucinatedRefsCount") &&
                            Number(v) > 0;
                          return (
                            <div key={k} className="flex items-start justify-between gap-2">
                              <span className="text-muted-foreground leading-snug">
                                {meta?.label || k}
                              </span>
                              <Badge
                                variant={
                                  v === true || isZeroBad
                                    ? "success"
                                    : v === false || isBad
                                    ? "destructive"
                                    : "outline"
                                }
                                className="shrink-0 font-mono text-[10px]"
                              >
                                {formatCheckValue(k, v)}
                              </Badge>
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </TabsContent>

      {/* TAB 3: METADATA & JSON-LD */}
      <TabsContent value="schema" className="space-y-6">
        <Card>
          <CardContent className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
            <div>
              <div className="text-xs text-muted-foreground">Title &amp; SEO Title (Sinkron)</div>
              <div className="font-medium text-foreground mt-1">{article.seoTitle}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Slug URL</div>
              <div className="font-mono text-xs bg-muted inline-block px-2 py-1 rounded mt-1">
                /{article.slug}
              </div>
            </div>
            <div className="md:col-span-2">
              <div className="text-xs text-muted-foreground">
                Meta Description ({article.metaDescription.length} karakter)
              </div>
              <div className="text-foreground mt-1 leading-relaxed">{article.metaDescription}</div>
            </div>
            <Separator className="md:col-span-2" />
            <div>
              <div className="text-xs text-muted-foreground">Primary Keyword &amp; Search Intent</div>
              <div className="mt-1">
                <span className="font-medium text-foreground">{article.primaryKeyword}</span>{" "}
                <span className="font-mono text-xs text-muted-foreground">({article.searchIntent})</span>
              </div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Secondary Keywords</div>
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {article.secondaryKeywords.map((kw, i) => (
                  <Badge key={i} variant="secondary">
                    {kw}
                  </Badge>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="overflow-hidden border-foreground/15">
          <div className="px-4 py-2.5 bg-foreground text-background flex items-center justify-between gap-2">
            <span className="font-mono text-xs">
              application/ld+json &middot; BlogPosting + FAQPage + Organization
            </span>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={handleCopySchema}
              className="h-7 text-xs"
            >
              {copiedSchema ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedSchema ? "Disalin" : "Salin JSON-LD"}</span>
            </Button>
          </div>
          <pre className="p-5 text-xs font-mono bg-stone-950 text-stone-200 overflow-x-auto leading-relaxed">
            {jsonLdString}
          </pre>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
