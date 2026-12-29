import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const run = await prisma.automationRun.findUnique({
      where: { id },
      include: {
        topic: {
          select: {
            id: true,
            topicTitle: true,
            category: true,
            primaryKeyword: true,
            status: true,
            statusReason: true,
          },
        },
        logs: {
          orderBy: { createdAt: "asc" },
        },
        article: {
          select: {
            id: true,
            slug: true,
            title: true,
            status: true,
          },
        },
        qaReports: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: {
            passed: true,
            seoScore: true,
            aeoScore: true,
            geoScore: true,
            overallScore: true,
          },
        },
      },
    });

    if (!run) {
      return NextResponse.json({ error: "Run tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({
      id: run.id,
      triggerType: run.triggerType,
      status: run.status,
      currentStep: run.currentStep,
      stepNumber: run.stepNumber,
      totalSteps: run.totalSteps,
      isRunning: run.isRunning,
      retryCount: run.retryCount,
      modelWriter: run.modelWriter,
      totalTokens: run.totalTokens,
      estimatedCostUsd: Number(run.estimatedCostUsd),
      estimatedCostIdr: Number(run.estimatedCostIdr),
      durationMs: run.durationMs,
      errorNode: run.errorNode,
      errorMessage: run.errorMessage,
      startedAt: run.startedAt,
      finishedAt: run.finishedAt,
      topic: run.topic,
      article: run.article,
      qaSummary: run.qaReports[0] || null,
      logs: run.logs,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gagal memuat status run.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
