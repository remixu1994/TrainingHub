import { GoalMetric } from "@prisma/client";
import { NextResponse } from "next/server";

import { getGoalsData, updateGoalValues } from "@/lib/analytics";

export const dynamic = "force-dynamic";

export async function GET() {
  const data = await getGoalsData();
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
        error: error instanceof Error ? error.message : "更新失败",
      },
      { status: 500 },
    );
  }
}
