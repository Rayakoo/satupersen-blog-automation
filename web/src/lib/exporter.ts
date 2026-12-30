import { marked } from "marked";
import type { Article, QaReport } from "@prisma/client";
import { categoryLabel, formatWibDateOnly } from "./format";

export interface FaqItem {
  question: string;
  answer: string;
}

export interface ReferenceItem {
  sourceId?: string;
  title: string;
  publisher?: string;
  url: string;
  supportedClaim?: string;
}

export interface InternalLinkItem {
  anchorText: string;
  url: string;
  reason?: string;
}

export interface ImageAltItem {
  placement?: string;
  altText: string;
  caption?: string;
}

function escapeHtml(input: string): string {
  return String(input || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function yamlStr(input: string): string {
  return JSON.stringify(String(input || ""));
}

export function linkifyInlineCitations(html: string): string {
  return String(html || "").replace(/\[S(\d+)\]/g, (_match, num) => {
    const n = Number(num);
    if (!Number.isFinite(n) || n < 1) return _match;
    return `<a href="#ref-${n}" title="Lihat Referensi ${n}" class="no-underline text-muted-foreground hover:text-foreground font-mono text-[11px] align-super ml-0.5">[${n}]</a>`;
  });
}

export function renderMarkdownToHtml(markdown: string): string {
  const rawHtml = marked.parse(markdown || "", { gfm: true, breaks: false, async: false }) as string;
  return linkifyInlineCitations(rawHtml);
}

export function buildExportMarkdown(article: Article & { qaReport?: QaReport | null }): string {
  const takeaways = (article.keyTakeaways as string[] | null) || [];
  const faqs = (article.faqs as unknown as FaqItem[] | null) || [];
  const refs = (article.referencesJson as unknown as ReferenceItem[] | null) || [];
  const secondary = (article.secondaryKeywords as string[] | null) || [];
  const alts = (article.imageAltSuggestions as unknown as ImageAltItem[] | null) || [];

  const lines: string[] = [
    "---",
    `title: ${yamlStr(article.title)}`,
    `seo_title: ${yamlStr(article.seoTitle)}`,
    `slug: ${yamlStr(article.slug)}`,
    `meta_description: ${yamlStr(article.metaDescription)}`,
    `category: ${yamlStr(article.category)}`,
    `primary_keyword: ${yamlStr(article.primaryKeyword)}`,
    `secondary_keywords: ${JSON.stringify(secondary)}`,
    `search_intent: ${yamlStr(article.searchIntent)}`,
    `author: ${yamlStr(article.authorName)}`,
    `reviewer: ${yamlStr(article.reviewerPlaceholder)}`,
    `status: ${yamlStr(article.status)}`,
    `trigger_type: ${yamlStr(article.triggerType)}`,
    `published_at: ${yamlStr(article.publishedAt.toISOString())}`,
    `updated_at: ${yamlStr(article.updatedAt.toISOString())}`,
    `direct_answer_words: ${article.directAnswerWords}`,
    `qa_scores: { seo: ${article.qaReport?.seoScore ?? 0}, aeo: ${article.qaReport?.aeoScore ?? 0}, geo: ${article.qaReport?.geoScore ?? 0} }`,
    `robots: "noindex, nofollow"`,
    "---",
    "",
    `# ${article.title}`,
    "",
    `> **Ringkasan Jawaban (${article.directAnswerWords} kata):** ${article.directAnswer}`,
    "",
  ];

  if (takeaways.length > 0) {
    lines.push("## Key Takeaways", "");
    for (const item of takeaways) {
      lines.push(`- ${item}`);
    }
    lines.push("");
  }

  if (alts.length > 0) {
    lines.push("<!-- Saran Visual & Alt Text -->");
    for (const img of alts) {
      lines.push(`<!-- [${img.placement || "ilustrasi"}] alt="${img.altText}" | caption="${img.caption || ""}" -->`);
    }
    lines.push("");
  }

  lines.push(article.bodyMarkdown, "");

  if (faqs.length > 0) {
    lines.push("## Pertanyaan yang Sering Ditanyakan (FAQ)", "");
    for (const faq of faqs) {
      lines.push(`### ${faq.question}`, "", faq.answer, "");
    }
  }

  if (refs.length > 0) {
    lines.push("## Referensi Terverifikasi", "");
    refs.forEach((r, idx) => {
      lines.push(`${idx + 1}. [${r.title}](${r.url})${r.publisher ? ` — *${r.publisher}*` : ""}`);
    });
    lines.push("");
  }

  lines.push(
    "---",
    `**Penulis:** ${article.authorName}  `,
    `**Peninjau:** ${article.reviewerPlaceholder}  `,
    `**Terbit:** ${formatWibDateOnly(article.publishedAt)} | **Diperbarui:** ${formatWibDateOnly(article.updatedAt)}`,
    ""
  );

  if (article.hasCrisisDisclaimer && article.crisisDisclaimerText) {
    lines.push(`> **Disclaimer Krisis Kesehatan Mental:** ${article.crisisDisclaimerText}`, "");
  }

  lines.push(
    "## Structured Data (JSON-LD)",
    "",
    "```json",
    JSON.stringify(article.jsonLd, null, 2),
    "```",
    ""
  );

  return lines.join("\n");
}

export function buildExportHtml(article: Article & { qaReport?: QaReport | null }): string {
  const takeaways = (article.keyTakeaways as string[] | null) || [];
  const faqs = (article.faqs as unknown as FaqItem[] | null) || [];
  const refs = (article.referencesJson as unknown as ReferenceItem[] | null) || [];
  const alts = (article.imageAltSuggestions as unknown as ImageAltItem[] | null) || [];
  const bodyHtml = renderMarkdownToHtml(article.bodyMarkdown);
  const jsonLdScript = JSON.stringify(article.jsonLd, null, 2).replace(/<\/script>/gi, "<\\/script>");

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(article.seoTitle)}</title>
  <meta name="description" content="${escapeHtml(article.metaDescription)}" />
  <meta name="robots" content="noindex, nofollow" />
  <meta property="og:type" content="article" />
  <meta property="og:title" content="${escapeHtml(article.seoTitle)}" />
  <meta property="og:description" content="${escapeHtml(article.metaDescription)}" />
  <meta property="article:published_time" content="${escapeHtml(article.publishedAt.toISOString())}" />
  <meta property="article:modified_time" content="${escapeHtml(article.updatedAt.toISOString())}" />
  <script type="application/ld+json">
${jsonLdScript}
  </script>
  <style>
    body { font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; color: #1e293b; background: #f8fafc; line-height: 1.75; margin: 0; padding: 32px 16px; }
    article { max-width: 780px; margin: 0 auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 40px; }
    .badge { display: inline-block; font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 999px; background: #eef7ff; color: #135d96; margin-right: 8px; }
    .demo-badge { background: #fef3c7; color: #92400e; }
    h1 { font-size: 2rem; line-height: 1.25; margin: 16px 0 12px; color: #0f172a; }
    .meta { font-size: 14px; color: #64748b; margin-bottom: 24px; }
    .direct-answer { background: #f0f9ff; border-left: 4px solid #1a75bb; padding: 18px 20px; border-radius: 0 12px 12px 0; margin: 20px 0; font-size: 1.05rem; }
    .takeaways { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px 24px; margin: 24px 0; }
    .takeaways h2 { margin-top: 0; font-size: 1.1rem; }
    .content h2 { font-size: 1.45rem; margin-top: 32px; color: #0f172a; }
    .content h3 { font-size: 1.15rem; margin-top: 22px; color: #1e293b; }
    .content table { width: 100%; border-collapse: collapse; margin: 20px 0; font-size: 14px; }
    .content th, .content td { border: 1px solid #cbd5e1; padding: 10px 12px; text-align: left; }
    .content th { background: #f1f5f9; }
    .faq-item { border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px 20px; margin-bottom: 12px; }
    .faq-item h3 { margin: 0 0 8px; font-size: 1.05rem; }
    .refs { font-size: 14px; color: #334155; }
    .refs li { margin-bottom: 8px; }
    .content a[href^="#ref-"] { font-size: 11px; vertical-align: super; text-decoration: none; color: #475569; font-weight: 600; margin-left: 2px; }
    .crisis { background: #fff1f2; border: 1px solid #fecdd3; color: #9f1239; border-radius: 12px; padding: 16px 20px; margin-top: 28px; font-size: 14px; }
    figure { margin: 24px 0; padding: 16px; border: 1px dashed #cbd5e1; border-radius: 10px; background: #f8fafc; font-size: 13px; color: #475569; }
  </style>
</head>
<body>
  <article>
    <div>
      <span class="badge demo-badge">DEMO AUTOMASI — TIDAK DITERBITKAN KE SATUPERSEN.NET</span>
      <span class="badge">${escapeHtml(categoryLabel(article.category))}</span>
    </div>
    <h1>${escapeHtml(article.title)}</h1>
    <div class="meta">
      Ditulis oleh <strong>${escapeHtml(article.authorName)}</strong> &middot;
      Peninjau: <strong>${escapeHtml(article.reviewerPlaceholder)}</strong><br/>
      Terbit: ${escapeHtml(formatWibDateOnly(article.publishedAt))} &middot;
      Diperbarui: ${escapeHtml(formatWibDateOnly(article.updatedAt))} &middot;
      Estimasi baca: ${article.readingTimeMinutes} menit
    </div>

    <div class="direct-answer">
      <strong>Jawaban Singkat:</strong> ${escapeHtml(article.directAnswer)}
    </div>

    ${
      takeaways.length > 0
        ? `<section class="takeaways"><h2>Key Takeaways</h2><ul>${takeaways
            .map((t) => `<li>${escapeHtml(t)}</li>`)
            .join("")}</ul></section>`
        : ""
    }

    ${
      alts.length > 0
        ? `<figure><strong>Saran Gambar (${escapeHtml(alts[0].placement || "Hero")}):</strong><br/>Alt text: "${escapeHtml(
            alts[0].altText
          )}"${alts[0].caption ? `<figcaption>${escapeHtml(alts[0].caption)}</figcaption>` : ""}</figure>`
        : ""
    }

    <div class="content">
      ${bodyHtml}
    </div>

    ${
      faqs.length > 0
        ? `<section><h2>Pertanyaan yang Sering Ditanyakan (FAQ)</h2>${faqs
            .map(
              (f) =>
                `<div class="faq-item"><h3>${escapeHtml(f.question)}</h3><p>${escapeHtml(f.answer)}</p></div>`
            )
            .join("")}</section>`
        : ""
    }

    ${
      refs.length > 0
        ? `<section class="refs"><h2>Referensi Terverifikasi</h2><ol>${refs
            .map(
              (r, idx) =>
                `<li id="ref-${idx + 1}"><a href="${escapeHtml(r.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(
                  r.title
                )}</a>${r.publisher ? ` (${escapeHtml(r.publisher)})` : ""}</li>`
            )
            .join("")}</ol></section>`
        : ""
    }

    ${
      article.hasCrisisDisclaimer && article.crisisDisclaimerText
        ? `<aside class="crisis"><strong>Disclaimer Krisis Kesehatan Mental:</strong> ${escapeHtml(
            article.crisisDisclaimerText
          )}</aside>`
        : ""
    }
  </article>
</body>
</html>`;
}
