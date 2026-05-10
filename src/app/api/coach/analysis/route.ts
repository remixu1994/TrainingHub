import { NextResponse } from "next/server";

import { getLatestAnalysis, normalizeRangeDays } from "@/lib/ai/coach";
import { resolveLocale } from "@/lib/i18n/config";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rangeDays = normalizeRangeDays(Number(searchParams.get("rangeDays") ?? "30"));
  const language = resolveLocale(searchParams.get("language"));
  const data = await getLatestAnalysis(rangeDays, language);
  return NextResponse.json(data);
}
