import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { buildExportHtml, buildExportMarkdown } from "@/lib/exporter";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const { searchParams } = new URL(request.url);
    const format = (searchParams.get("format") || "html").toLowerCase();

    const article = await prisma.article.findUnique({
      where: { slug },
      include: { qaReport: true },
    });

    if (!article) {
      return NextResponse.json({ error: "Artikel tidak ditemukan." }, { status: 404 });
    }

    if (format === "md" || format === "markdown") {
      const md = buildExportMarkdown(article);
      return new NextResponse(md, {
        status: 200,
        headers: {
          "Content-Type": "text/markdown; charset=utf-8",
          "Content-Disposition": `attachment; filename="${article.slug}.md"`,
          "X-Robots-Tag": "noindex, nofollow",
        },
      });
    }

    const html = buildExportHtml(article);
    return new NextResponse(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Disposition": `attachment; filename="${article.slug}.html"`,
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gagal mengekspor artikel.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
