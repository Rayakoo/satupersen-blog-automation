import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const topics = await prisma.topicQueue.findMany({
      include: {
        targetService: {
          select: { slug: true, name: true, url: true },
        },
      },
      orderBy: [{ status: "asc" }, { priority: "asc" }, { createdAt: "asc" }],
    });
    return NextResponse.json({ topics });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gagal mengambil antrean topik.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const passcode = String(body.passcode || "").trim();
    const expected = (process.env.DEMO_PASSCODE || "satupersen-demo-2026").trim();

    if (!passcode || passcode !== expected) {
      return NextResponse.json({ error: "Password demo salah." }, { status: 401 });
    }

    const topicTitle = String(body.topicTitle || "").trim();
    const primaryKeyword = String(body.primaryKeyword || "").trim();
    const category = String(body.category || "mental_health").trim();
    const searchIntent = String(body.searchIntent || "informational").trim();
    const selectionReason = String(body.selectionReason || "").trim();
    const targetServiceSlug = body.targetServiceSlug ? String(body.targetServiceSlug).trim() : null;

    if (topicTitle.length < 10 || primaryKeyword.length < 3 || selectionReason.length < 10) {
      return NextResponse.json(
        { error: "Judul topik (min 10 karakter), keyword utama, dan alasan pemilihan wajib diisi." },
        { status: 400 }
      );
    }

    if (!["mental_health", "self_development", "corporate_b2b"].includes(category)) {
      return NextResponse.json({ error: "Kategori tidak valid." }, { status: 400 });
    }

    const created = await prisma.topicQueue.create({
      data: {
        topicTitle,
        primaryKeyword,
        category,
        searchIntent: ["informational", "commercial_investigation", "navigational"].includes(searchIntent)
          ? searchIntent
          : "informational",
        selectionReason,
        targetServiceSlug,
        priority: 30,
        status: "pending",
      },
    });

    return NextResponse.json({ topic: created }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gagal menambahkan topik.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
