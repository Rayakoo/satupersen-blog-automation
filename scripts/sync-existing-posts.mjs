/**
 * Polite Sitemap Sync for Satu Persen Blog (existing_posts)
 * - Checks robots.txt first
 * - Waits 1.5s before requesting sitemap.xml
 * - Extracts all /blog/<slug> URLs (excludes /blog/tag/* and /blog/author*)
 * - Outputs a safe idempotent SQL file (sql/existing_posts_seed.sql) so you can
 *   bulk-load 6,000+ posts into PostgreSQL in <1 second, or use n8n sync workflow.
 *
 * Usage: node scripts/sync-existing-posts.mjs
 */

import fs from "node:fs";
import path from "node:path";

const USER_AGENT = "SatuPersenBlogAutomationDemo/1.0 (+educational-assignment; polite-crawl)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function slugToTitle(slug) {
  return slug
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

function sqlEscape(str) {
  return `'${String(str).replace(/'/g, "''")}'`;
}

async function main() {
  console.log("[1/3] Checking https://satupersen.net/robots.txt ...");
  const robotsRes = await fetch("https://satupersen.net/robots.txt", {
    headers: { "User-Agent": USER_AGENT },
  });
  if (!robotsRes.ok) {
    throw new Error(`Failed to fetch robots.txt: HTTP ${robotsRes.status}`);
  }
  const robotsText = await robotsRes.text();
  if (/Disallow:\s*\/blog\/?$/im.test(robotsText)) {
    throw new Error("robots.txt disallows /blog. Aborting politely.");
  }
  const sitemapMatch = robotsText.match(/Sitemap:\s*(\S+)/i);
  const sitemapUrl = sitemapMatch ? sitemapMatch[1].trim() : "https://satupersen.net/sitemap.xml";
  console.log(`      Allowed. Sitemap: ${sitemapUrl}`);

  await sleep(1500);

  console.log(`[2/3] Fetching ${sitemapUrl} ...`);
  const smRes = await fetch(sitemapUrl, {
    headers: { "User-Agent": USER_AGENT },
  });
  if (!smRes.ok) {
    throw new Error(`Failed to fetch sitemap: HTTP ${smRes.status}`);
  }
  const xml = await smRes.text();
  const locs = [...xml.matchAll(/<loc>(.*?)<\/loc>/gi)].map((m) => m[1].trim());

  const seen = new Set();
  const posts = [];
  for (const url of locs) {
    if (!url.includes("/blog/")) continue;
    const match = url.match(/\/blog\/([^/?#]+)\/?$/i);
    if (!match) continue;
    const slug = match[1].toLowerCase();
    if (["tag", "author", "category", "page"].includes(slug)) continue;
    if (url.includes("/blog/tag/") || url.includes("/blog/author/")) continue;
    if (seen.has(slug)) continue;
    seen.add(slug);
    posts.push({
      url: url.replace(/\/$/, ""),
      slug,
      inferred_title: slugToTitle(slug),
    });
  }

  console.log(`[3/3] Extracted ${posts.length} unique blog articles.`);

  const outDir = path.resolve("sql");
  fs.mkdirSync(outDir, { recursive: true });
  const outFile = path.join(outDir, "existing_posts_seed.sql");

  const chunks = [];
  chunks.push("-- Auto-generated from https://satupersen.net/sitemap.xml (polite crawl)");
  chunks.push(`-- Total unique blog posts: ${posts.length}`);
  chunks.push("BEGIN;");

  const batchSize = 250;
  for (let i = 0; i < posts.length; i += batchSize) {
    const batch = posts.slice(i, i + batchSize);
    const values = batch
      .map(
        (p) =>
          `(${sqlEscape(p.url)}, ${sqlEscape(p.slug)}, ${sqlEscape(p.inferred_title)}, 'satupersen_sitemap', NOW())`
      )
      .join(",\n");
    chunks.push(
      `INSERT INTO existing_posts (url, slug, inferred_title, source, last_seen_at)\nVALUES\n${values}\nON CONFLICT (slug) DO UPDATE SET url = EXCLUDED.url, last_seen_at = NOW();`
    );
  }
  chunks.push("COMMIT;\n");

  fs.writeFileSync(outFile, chunks.join("\n\n"), "utf8");
  console.log(`Saved SQL bulk-upsert file to: ${outFile}`);
}

main().catch((err) => {
  console.error("Sync failed:", err);
  process.exit(1);
});
