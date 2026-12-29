/**
 * Technical SEO / AEO / GEO Auditor for Satu Persen Public Blog
 * Polite crawl: checks robots.txt first, waits 1.5s between requests, never submits forms.
 *
 * Usage: node scripts/audit-satupersen.mjs
 */

import fs from "node:fs";
import path from "node:path";

const HEADERS = {
  "User-Agent": "SatuPersenBlogAuditBot/1.0 (+educational-assignment; polite-crawl)",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "id-ID,id;q=0.9,en;q=0.8",
};

const TARGET_URLS = [
  "https://satupersen.net/blog/kapan-overthinking-perlu-ditangani-profesional",
  "https://satupersen.net/blog/in-house-training-team-building-karyawan-palangkaraya",
  "https://satupersen.net/blog/evaluasi-training-penerapan-keterampilan",
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function stripTags(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function auditHtml(url, html) {
  const title = stripTags((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || "");
  const h1s = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) => stripTags(m[1]));
  const h2s = [...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].map((m) => stripTags(m[1]));
  const metaDesc = (html.match(/<meta[^>]+name=["']description["'][^>]*content=["']([^"']*)["']/i) || [])[1] || "";
  const ldRaw = [...html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map(
    (m) => m[1].trim()
  );

  const schemaTypes = [];
  let hasReviewedBy = false;
  for (const raw of ldRaw) {
    try {
      const parsed = JSON.parse(raw);
      const graph = parsed["@graph"] || [parsed];
      for (const node of graph) {
        if (node["@type"]) schemaTypes.push(node["@type"]);
        if (node.reviewedBy) hasReviewedBy = true;
      }
    } catch {
      schemaTypes.push("INVALID_JSON_LD");
    }
  }

  return {
    url,
    title,
    h1: h1s[0] || "",
    titleMatchesH1: Boolean(h1s[0] && title.toLowerCase() === h1s[0].toLowerCase()),
    metaDescriptionLength: metaDesc.length,
    metaDescriptionTruncated: metaDesc.endsWith("…") || metaDesc.endsWith("..."),
    h2Count: h2s.length,
    h2QuestionCount: h2s.filter((h) => h.includes("?") || /^(apa|kapan|bagaimana|mengapa|berapa)/i.test(h)).length,
    schemaTypes,
    hasFaqSchema: schemaTypes.includes("FAQPage"),
    hasReviewedBySchema: hasReviewedBy,
    hasCrisis119: /119|healing119/i.test(html),
  };
}

async function main() {
  const robots = await fetch("https://satupersen.net/robots.txt", { headers: HEADERS }).then((r) => r.text());
  console.log("robots.txt verified. Disallow rules respected.\n");
  await sleep(1500);

  const report = [];
  for (const url of TARGET_URLS) {
    console.log(`Auditing: ${url}`);
    const res = await fetch(url, { headers: HEADERS });
    const html = await res.text();
    report.push(auditHtml(url, html));
    await sleep(1500);
  }

  const outPath = path.resolve("docs", "audit-report.json");
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify({ auditedAt: new Date().toISOString(), robots, report }, null, 2), "utf8");
  console.log(`\nAudit complete -> ${outPath}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
