import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getTodayWibDateString } from "@/lib/format";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const passcode = String(body.passcode || "").trim();
    const topicId = body.topicId ? String(body.topicId).trim() : null;

    const expectedPasscode = (process.env.DEMO_PASSCODE || "satupersen-demo-2026").trim();
    if (!passcode || passcode !== expectedPasscode) {
      return NextResponse.json(
        { error: "Password demo salah. Gunakan passcode yang tertera di dokumen pengumpulan." },
        { status: 401 }
      );
    }

    // Release any stale lock older than 10 minutes automatically
    const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
    await prisma.automationRun.updateMany({
      where: { isRunning: true, startedAt: { lt: tenMinutesAgo } },
      data: {
        isRunning: false,
        status: "failed",
        errorMessage: "Timeout lock dilepas otomatis (>10 menit tanpa pembaruan).",
        finishedAt: new Date(),
      },
    });

    // Prevent concurrent runs
    const activeRun = await prisma.automationRun.findFirst({
      where: { isRunning: true },
      orderBy: { startedAt: "desc" },
    });
    if (activeRun) {
      return NextResponse.json(
        {
          error: "Masih ada proses automasi yang sedang berjalan. Tunggu hingga selesai.",
          activeRunId: activeRun.id,
        },
        { status: 409 }
      );
    }

    // Daily manual rate limit (WIB)
    const todayWib = getTodayWibDateString();
    const maxDaily = Number(process.env.MAX_MANUAL_RUNS_PER_DAY || 5);
    const manualCountToday = await prisma.automationRun.count({
      where: {
        triggerType: "manual",
        scheduledDateWib: new Date(`${todayWib}T00:00:00.000Z`),
      },
    });

    if (manualCountToday >= maxDaily) {
      return NextResponse.json(
        {
          error: `Batas pemakaian manual harian tercapai (${manualCountToday}/${maxDaily} run hari ini) untuk melindungi kuota API.`,
        },
        { status: 429 }
      );
    }

    // Validate topic availability
    let targetTopic = null;
    if (topicId) {
      targetTopic = await prisma.topicQueue.findFirst({
        where: { id: topicId, status: "pending" },
      });
      if (!targetTopic) {
        return NextResponse.json(
          { error: "Topik yang dipilih tidak ditemukan atau sudah diproses." },
          { status: 400 }
        );
      }
    } else {
      targetTopic =
        (await prisma.topicQueue.findFirst({
          where: { status: "pending", scheduledDaySlot: null, priority: { lt: 90 } },
          orderBy: [{ priority: "asc" }, { createdAt: "asc" }],
        })) ||
        (await prisma.topicQueue.findFirst({
          where: { status: "pending", priority: { lt: 90 } },
          orderBy: [{ priority: "asc" }, { createdAt: "asc" }],
        }));

      if (!targetTopic) {
        return NextResponse.json(
          { error: "Tidak ada topik pending yang tersedia di antrean. Tambahkan topik baru di tab Antrean Topik." },
          { status: 400 }
        );
      }
    }

    // Create AutomationRun row before triggering n8n
    const run = await prisma.automationRun.create({
      data: {
        topicId: targetTopic.id,
        triggerType: "manual",
        scheduledDateWib: new Date(`${todayWib}T00:00:00.000Z`),
        status: "queued",
        currentStep: "queued",
        stepNumber: 0,
        totalSteps: 6,
        isRunning: true,
      },
    });

    await prisma.runLog.create({
      data: {
        runId: run.id,
        stepNumber: 0,
        stepKey: "queued",
        stepLabel: "Pemicu Manual Mini App",
        status: "started",
        message: `Memicu workflow n8n untuk topik "${targetTopic.topicTitle}".`,
      },
    });

    const webhookUrl = process.env.N8N_WEBHOOK_URL;
    if (!webhookUrl) {
      await prisma.automationRun.update({
        where: { id: run.id },
        data: {
          status: "failed",
          isRunning: false,
          errorMessage: "N8N_WEBHOOK_URL belum dikonfigurasi di server.",
          finishedAt: new Date(),
        },
      });
      return NextResponse.json(
        { error: "N8N_WEBHOOK_URL belum dikonfigurasi di environment server." },
        { status: 500 }
      );
    }

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (process.env.N8N_WEBHOOK_SECRET) {
      headers["x-webhook-secret"] = process.env.N8N_WEBHOOK_SECRET;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const n8nRes = await fetch(webhookUrl, {
        method: "POST",
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          runId: run.id,
          topicId: targetTopic.id,
          triggerType: "manual",
        }),
      });
      if (!n8nRes.ok) {
        const errText = await n8nRes.text().catch(() => "");
        throw new Error(`n8n mengembalikan HTTP ${n8nRes.status}: ${errText.slice(0, 200)}`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal menghubungi webhook n8n.";
      await prisma.automationRun.update({
        where: { id: run.id },
        data: {
          status: "failed",
          isRunning: false,
          errorNode: "mini_app_webhook_call",
          errorMessage: msg,
          finishedAt: new Date(),
        },
      });
      await prisma.runLog.create({
        data: {
          runId: run.id,
          stepNumber: 0,
          stepKey: "queued",
          stepLabel: "Pemicu Manual Mini App",
          status: "failed",
          message: msg,
        },
      });
      return NextResponse.json({ error: msg, runId: run.id }, { status: 502 });
    } finally {
      clearTimeout(timer);
    }

    return NextResponse.json(
      {
        accepted: true,
        runId: run.id,
        topicTitle: targetTopic.topicTitle,
        remainingManualQuotaToday: Math.max(0, maxDaily - (manualCountToday + 1)),
      },
      { status: 202 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Terjadi kesalahan internal.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
