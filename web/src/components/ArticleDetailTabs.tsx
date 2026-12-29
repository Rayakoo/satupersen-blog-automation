"use client";

import { useState } from "react";
import {
  FileText,
  ShieldCheck,
  Code2,
  ChevronDown,
  ExternalLink,
  Copy,
  Check,
  AlertOctagon,
  Image as ImageIcon,
  UserCheck,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import type { FaqItem, ReferenceItem, InternalLinkItem, ImageAltItem } from "@/lib/exporter";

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
  // SEO
  titleSyncOk: { label: "Judul Google (SEO Title) & H1 Sinkron" },
  titleLenOk: { label: "Panjang Judul Ideal (35–72 karakter)" },
  metaOk: { label: "Meta Description Utuh (Tidak Terpotong)" },
  metaLen: { label: "Panjang Meta Description", unit: "karakter" },
  slugOk: { label: "Slug URL Pendek & Bersih (3–7 kata)" },
  slugWords: { label: "Jumlah Kata pada Slug", unit: "kata" },
  headingHierarchyOk: { label: "Urutan Heading Rapi (H1 → H2 → H3)" },
  noDuplicateH2: { label: "Bebas Subjudul (H2) Duplikat" },
  internalLinksOk: { label: "Internal Link ke Layanan Resmi Satu Persen Valid" },
  invalidInternalLinksCount: { label: "Jumlah Internal Link di Luar Whitelist", unit: "link" },
  altTextOk: { label: "Alt Text Gambar Deskriptif (≥ 5 kata)" },
  // AEO
  directAnswerOk: { label: "Jawaban Langsung di Awal 40–60 Kata" },
  directAnswerWords: { label: "Jumlah Kata Jawaban Langsung", unit: "kata" },
  takeawaysOk: { label: "Kotak Key Takeaways (3–5 poin)" },
  h2QuestionCount: { label: "Subjudul H2 Berbentuk Pertanyaan", unit: "judul" },
  faqsOk: { label: "Blok FAQ Minimal 4 Pertanyaan" },
  faqCount: { label: "Jumlah Pertanyaan FAQ", unit: "FAQ" },
  jsonLdOk: { label: "Structured Data JSON-LD Valid (BlogPosting + FAQ)" },
  // GEO & Safety
  refsGroundedOk: { label: "100% Link Referensi Hidup (HTTP 200)" },
  refsCount: { label: "Jumlah Referensi Terverifikasi", unit: "sumber" },
  hallucinatedRefsCount: { label: "Jumlah Link Karangan / Tidak Valid", unit: "link" },
  noDiagnosisOrCurePromise: { label: "Bebas Diagnosis Medis & Janji Sembuh" },
  crisisOk: { label: "Disclaimer Krisis 119 / Healing119 Tersedia" },
  reviewerOk: { label: "Label Peninjau [menunggu peninjau dari Satu Persen]" },
};

const GROUP_LABELS: Record<string, string> = {
  seo: "SEO — Mudah Ditemukan di Google",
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
  const color =
    score >= 85
      ? "text-emerald-700 bg-emerald-50 border-emerald-200"
      : score >= 75
      ? "text-amber-700 bg-amber-50 border-amber-200"
      : "text-rose-700 bg-rose-50 border-rose-200";
  const barColor =
    score >= 85 ? "bg-emerald-500" : score >= 75 ? "bg-amber-500" : "bg-rose-500";

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-bold text-slate-900 text-base">{label}</h3>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
        <span className={`text-xl font-extrabold px-3 py-1 rounded-xl border ${color}`}>
          {score}
          <span className="text-xs font-semibold opacity-70">/100</span>
        </span>
      </div>
      <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
        <div className={`h-full rounded-full ${barColor}`} style={{ width: `${Math.min(100, Math.max(0, score))}%` }} />
      </div>
      <ul className="space-y-1.5 text-xs text-slate-700 mt-1">
        {reasons.length === 0 ? (
          <li className="text-slate-400">Tidak ada catatan tambahan.</li>
        ) : (
          reasons.map((r, i) => (
            <li key={i} className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-sp-500 shrink-0 mt-0.5" />
              <span>{r}</span>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}

export function ArticleDetailTabs({ article, qa }: ArticleViewProps) {
  const [tab, setTab] = useState<"blog" | "qa" | "schema">("blog");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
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
    <div className="space-y-6">
      {/* TAB NAVIGATION */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setTab("blog")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition ${
            tab === "blog"
              ? "bg-sp-500 text-white shadow-sm"
              : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Tampilan Blog</span>
        </button>

        <button
          type="button"
          onClick={() => setTab("qa")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition ${
            tab === "qa"
              ? "bg-sp-500 text-white shadow-sm"
              : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>
            Hasil Pemeriksaan QA {qa ? `(${qa.overallScore}/100)` : ""}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setTab("schema")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition ${
            tab === "schema"
              ? "bg-sp-500 text-white shadow-sm"
              : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
          }`}
        >
          <Code2 className="w-4 h-4" />
          <span>Metadata &amp; JSON-LD</span>
        </button>
      </div>

      {/* TAB 1: BLOG VIEW */}
      {tab === "blog" && (
        <article className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="max-w-3xl mx-auto px-6 sm:px-10 py-8 sm:py-12 space-y-8">
            {/* Author & Reviewer Card */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100 text-xs sm:text-sm text-slate-600">
              <div>
                <div>
                  Ditulis oleh <strong className="text-slate-900">{article.authorName}</strong>
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Terbit: {article.publishedDateLabel} &middot; Diperbarui: {article.updatedDateLabel} &middot;{" "}
                  {article.wordCount} kata ({article.readingTimeMinutes} mnt baca)
                </div>
              </div>
              <div className="inline-flex items-center gap-2 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2 text-xs text-amber-900">
                <UserCheck className="w-4 h-4 text-amber-700 shrink-0" />
                <div>
                  <div className="text-[10px] uppercase font-bold tracking-wider text-amber-700">
                    Peninjau Editorial
                  </div>
                  <div className="font-semibold">{article.reviewerPlaceholder}</div>
                </div>
              </div>
            </div>

            {/* Direct Answer Box (AEO 40-60 words) */}
            <div className="rounded-2xl bg-sp-50/70 border-l-4 border-sp-500 p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-sp-700">
                  Jawaban Singkat (AEO Direct Answer)
                </span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white text-sp-700 border border-sp-100">
                  {article.directAnswerWords} kata (target 40–60)
                </span>
              </div>
              <p className="text-slate-800 text-base leading-relaxed font-medium">
                {article.directAnswer}
              </p>
            </div>

            {/* Key Takeaways */}
            {article.keyTakeaways.length > 0 && (
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-5 sm:p-6">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 mb-3">
                  Key Takeaways
                </h2>
                <ul className="space-y-2.5 text-sm text-slate-700">
                  {article.keyTakeaways.map((point, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-sp-500 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <span className="leading-relaxed">{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Visual Suggestion / SEO Alt Text Card */}
            {article.imageAltSuggestions.length > 0 && (
              <figure className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 p-5">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-200/80 text-slate-600 flex items-center justify-center shrink-0">
                    <ImageIcon className="w-5 h-5" />
                  </div>
                  <div className="text-xs sm:text-sm space-y-1">
                    <div className="font-bold text-slate-800">
                      Saran Gambar Hero &amp; Alt Text SEO
                    </div>
                    <p className="text-slate-600">
                      <strong>Alt Text:</strong> &ldquo;{article.imageAltSuggestions[0].altText}&rdquo;
                    </p>
                    {article.imageAltSuggestions[0].caption && (
                      <figcaption className="text-xs text-slate-500">
                        Caption: {article.imageAltSuggestions[0].caption}
                      </figcaption>
                    )}
                  </div>
                </div>
              </figure>
            )}

            {/* Main Markdown Body Rendered as Clean Blog Typography */}
            <div
              className="prose prose-slate max-w-none prose-headings:scroll-mt-24 prose-h2:text-xl sm:prose-h2:text-2xl prose-h2:font-bold prose-h2:text-slate-900 prose-h3:text-lg prose-h3:font-semibold prose-a:text-sp-600 prose-a:font-medium prose-a:no-underline hover:prose-a:underline prose-table:text-sm prose-th:bg-slate-100 prose-td:border-slate-200 prose-th:border-slate-200"
              dangerouslySetInnerHTML={{ __html: article.bodyHtml }}
            />

            {/* Internal Links Highlight */}
            {article.internalLinks.length > 0 && (
              <div className="rounded-2xl bg-sky-50/70 border border-sky-200 p-5 space-y-3">
                <h2 className="text-sm font-bold text-sky-900">
                  Layanan Satu Persen yang Relevan (Internal Link Terverifikasi)
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {article.internalLinks.map((lnk, idx) => (
                    <a
                      key={idx}
                      href={lnk.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-xl bg-white border border-sky-200 hover:border-sp-500 p-3.5 block transition group"
                    >
                      <div className="text-sm font-semibold text-sp-700 group-hover:underline flex items-center justify-between gap-2">
                        <span>{lnk.anchorText}</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      </div>
                      {lnk.reason && (
                        <p className="text-xs text-slate-600 mt-1">{lnk.reason}</p>
                      )}
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Interactive FAQ Accordion */}
            {article.faqs.length > 0 && (
              <section className="space-y-3 pt-4 border-t border-slate-100">
                <h2 className="text-xl font-bold text-slate-900">
                  Pertanyaan yang Sering Ditanyakan (FAQ)
                </h2>
                <div className="space-y-2.5">
                  {article.faqs.map((faq, idx) => {
                    const isOpen = openFaq === idx;
                    return (
                      <div
                        key={idx}
                        className="rounded-2xl border border-slate-200 bg-slate-50/40 overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => setOpenFaq(isOpen ? null : idx)}
                          className="w-full px-5 py-4 text-left flex items-center justify-between gap-3 hover:bg-slate-50 transition"
                        >
                          <span className="font-semibold text-sm sm:text-base text-slate-900">
                            {faq.question}
                          </span>
                          <ChevronDown
                            className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                              isOpen ? "rotate-180" : ""
                            }`}
                          />
                        </button>
                        {isOpen && (
                          <div className="px-5 pb-4 text-sm text-slate-700 leading-relaxed border-t border-slate-100 pt-3 bg-white">
                            {faq.answer}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Verified References (GEO Grounded Citations) */}
            {article.references.length > 0 && (
              <section className="space-y-3 pt-4 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-slate-900">
                    Referensi Terverifikasi (HTTP 200)
                  </h2>
                  <span className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                    {article.references.length} sumber aktif
                  </span>
                </div>
                <ol className="space-y-2.5 text-sm">
                  {article.references.map((ref, idx) => (
                    <li
                      key={idx}
                      className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <span className="font-mono text-xs font-bold text-sp-700 mr-2">
                            [{ref.sourceId || `S${idx + 1}`}]
                          </span>
                          <a
                            href={ref.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-slate-900 hover:text-sp-600 hover:underline"
                          >
                            {ref.title}
                          </a>
                          {ref.publisher && (
                            <span className="text-xs text-slate-500 ml-1.5">
                              ({ref.publisher})
                            </span>
                          )}
                        </div>
                        <a
                          href={ref.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-slate-400 hover:text-sp-600 shrink-0"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      </div>
                      {ref.supportedClaim && (
                        <p className="text-xs text-slate-600 mt-1.5">
                          <strong>Klaim yang didukung:</strong> {ref.supportedClaim}
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {/* Mandatory Mental Health Crisis Disclaimer */}
            {article.hasCrisisDisclaimer && article.crisisDisclaimerText && (
              <aside className="rounded-2xl bg-rose-50 border border-rose-200 p-5 flex items-start gap-3.5">
                <AlertOctagon className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm text-rose-900 leading-relaxed">
                  <div className="font-bold mb-1">Disclaimer Krisis Kesehatan Mental</div>
                  <p>{article.crisisDisclaimerText}</p>
                </div>
              </aside>
            )}
          </div>
        </article>
      )}

      {/* TAB 2: QA SCORECARD */}
      {tab === "qa" && (
        <div className="space-y-6">
          {!qa ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              Laporan pemeriksaan QA belum tersedia untuk artikel ini.
            </div>
          ) : (
            <>
              <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs font-bold uppercase px-2.5 py-1 rounded-full border ${
                        qa.passed
                          ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                          : "bg-rose-50 text-rose-800 border-rose-200"
                      }`}
                    >
                      {qa.passed ? "LOLOS QUALITY GATE (≥ 80)" : "DITAHAN OLEH QUALITY GATE"}
                    </span>
                    <span className="text-xs text-slate-500">
                      Auto-revisi dilakukan: <strong>{qa.revisionAttempt}x</strong>
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 mt-2 leading-relaxed">
                    {qa.judgeSummary || "Evaluasi gabungan antara pengecekan kode deterministik dan LLM-as-Judge."}
                  </p>
                </div>
                <div className="text-center sm:text-right shrink-0">
                  <div className="text-xs uppercase font-semibold text-slate-500">Skor Rata-Rata</div>
                  <div className="text-4xl font-extrabold text-sp-600">{qa.overallScore}</div>
                </div>
              </div>

              {qa.criticalFailures.length > 0 && (
                <div className="rounded-2xl bg-rose-50 border border-rose-200 p-5 space-y-2">
                  <h3 className="text-sm font-bold text-rose-900">Pelanggaran Aturan Kritis</h3>
                  <ul className="space-y-1 text-xs text-rose-800">
                    {qa.criticalFailures.map((f, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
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
                  subtitle="Layak dikutip ChatGPT / Gemini / Perplexity"
                  reasons={qa.geoReasons}
                />
              </div>

              {/* Deterministic Checks Matrix (Human-Readable Indonesian Labels) */}
              {qa.deterministicChecks && Object.keys(qa.deterministicChecks).length > 0 && (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Rincian Pemeriksaan Otomatis (Bobot 60% Aturan Objektif + 40% Editor AI)
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Setiap kriteria di bawah ini diperiksa secara otomatis oleh kode program sebelum artikel berstatus &ldquo;siap ditinjau&rdquo;.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                    {Object.entries(qa.deterministicChecks).map(([group, entries]) => (
                      <div key={group} className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2.5">
                        <div className="font-bold text-slate-800 pb-1.5 border-b border-slate-200">
                          {GROUP_LABELS[group] || group.toUpperCase()}
                        </div>
                        {Object.entries(entries || {}).map(([k, v]) => {
                          const meta = CHECK_LABELS[k];
                          const isZeroBadCount =
                            (k === "invalidInternalLinksCount" || k === "hallucinatedRefsCount") &&
                            Number(v) === 0;
                          const isBadCount =
                            (k === "invalidInternalLinksCount" || k === "hallucinatedRefsCount") &&
                            Number(v) > 0;
                          return (
                            <div key={k} className="flex items-start justify-between gap-3">
                              <span className="text-slate-700 leading-snug">
                                {meta?.label || k}
                              </span>
                              <span
                                className={`font-bold shrink-0 px-2 py-0.5 rounded-full text-[11px] ${
                                  v === true || isZeroBadCount
                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                    : v === false || isBadCount
                                    ? "bg-rose-50 text-rose-700 border border-rose-200"
                                    : "bg-white text-slate-800 border border-slate-200"
                                }`}
                              >
                                {formatCheckValue(k, v)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* TAB 3: METADATA & JSON-LD */}
      {tab === "schema" && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <div className="text-xs font-semibold text-slate-500">Title &amp; SEO Title (Sinkron)</div>
              <div className="font-semibold text-slate-900 mt-0.5">{article.seoTitle}</div>
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-500">Slug</div>
              <div className="font-mono text-xs bg-slate-100 inline-block px-2 py-1 rounded mt-0.5">
                /{article.slug}
              </div>
            </div>
            <div className="md:col-span-2">
              <div className="text-xs font-semibold text-slate-500">
                Meta Description ({article.metaDescription.length} karakter)
              </div>
              <div className="text-slate-800 mt-0.5">{article.metaDescription}</div>
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-500">Primary Keyword &amp; Search Intent</div>
              <div className="mt-0.5">
                <span className="font-semibold text-sp-700">{article.primaryKeyword}</span>{" "}
                <span className="text-xs text-slate-500">({article.searchIntent})</span>
              </div>
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-500">Secondary Keywords</div>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {article.secondaryKeywords.map((kw, i) => (
                  <span
                    key={i}
                    className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200"
                  >
                    {kw}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-slate-900 rounded-2xl overflow-hidden border border-slate-800">
            <div className="px-5 py-3 bg-slate-800/80 flex items-center justify-between">
              <span className="text-xs font-mono text-slate-200">
                application/ld+json (@graph: BlogPosting + FAQPage + Organization)
              </span>
              <button
                type="button"
                onClick={handleCopySchema}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-200 hover:text-white bg-slate-700 hover:bg-slate-600 px-3 py-1.5 rounded-lg transition"
              >
                {copiedSchema ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedSchema ? "Disalin!" : "Salin JSON-LD"}</span>
              </button>
            </div>
            <pre className="p-5 text-xs font-mono text-emerald-300 overflow-x-auto leading-relaxed">
              {jsonLdString}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
