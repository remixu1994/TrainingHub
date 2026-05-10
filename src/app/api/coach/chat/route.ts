import { NextResponse } from "next/server";

import { getCoachThread, normalizeRangeDays, sendCoachMessage } from "@/lib/ai/coach";
import { resolveLocale, type Locale } from "@/lib/i18n/config";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const threadId = searchParams.get("threadId");
  if (!threadId) {
    return NextResponse.json({ error: "threadId is required" }, { status: 400 });
  }

  const thread = await getCoachThread(threadId);
  if (!thread) {
    return NextResponse.json({ error: "Thread not found" }, { status: 404 });
  }

  return NextResponse.json(thread);
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as {
      threadId?: string;
      analysisRunId?: string;
      rangeDays?: number;
      message?: string;
      language?: Locale;
    };

    if (!payload.message?.trim()) {
      return NextResponse.json({ error: "message is required" }, { status: 400 });
    }

    const result = await sendCoachMessage({
      threadId: payload.threadId,
      analysisRunId: payload.analysisRunId,
      rangeDays: normalizeRangeDays(Number(payload.rangeDays ?? 30)),
      message: payload.message.trim(),
      language: resolveLocale(payload.language),
    });

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "AI chat failed",
      },
      { status: 500 },
    );
  }
}
