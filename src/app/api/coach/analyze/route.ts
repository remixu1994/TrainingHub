import { NextResponse } from "next/server";

import { generateCoachAnalysis, normalizeRangeDays } from "@/lib/ai/coach";
import { resolveLocale, type Locale } from "@/lib/i18n/config";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const payload = (await request.json().catch(() => ({}))) as {
      rangeDays?: number;
      language?: Locale;
    };
    const rangeDays = normalizeRangeDays(Number(payload.rangeDays ?? 30));
    const run = await generateCoachAnalysis(rangeDays, resolveLocale(payload.language));
    return NextResponse.json(run);
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "AI analysis failed",
      },
      { status: 500 },
    );
  }
}
