import { GoalMetric } from "@prisma/client";
import { NextResponse } from "next/server";

import { getGoalsData, updateGoalValues } from "@/lib/analytics";
import { resolveLocale } from "@/lib/i18n/config";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const data = await getGoalsData(resolveLocale(searchParams.get("language")));
  return NextResponse.json(data);
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as {
      updates?: Array<{ metric: GoalMetric; targetValue: number }>;
    };
    if (!Array.isArray(payload.updates)) {
      return NextResponse.json({ error: "updates must be an array" }, { status: 400 });
    }
    const result = await updateGoalValues(payload.updates);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Update failed",
      },
      { status: 500 },
    );
  }
}
