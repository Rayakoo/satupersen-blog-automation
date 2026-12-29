import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ ok: true, service: "satupersen-blog-demo" });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "DB connection error";
    return NextResponse.json({ ok: false, error: msg }, { status: 503 });
  }
}
