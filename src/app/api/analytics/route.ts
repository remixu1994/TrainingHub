import { NextResponse } from "next/server";

import { getAnalyticsData } from "@/lib/analytics";
import { resolveLocale } from "@/lib/i18n/config";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const range = Number(searchParams.get("range") ?? "30");
  const language = resolveLocale(searchParams.get("language"));
  const data = await getAnalyticsData([7, 30, 90].includes(range) ? range : 30, language);
  return NextResponse.json(data);
}
