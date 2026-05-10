import { NextResponse } from "next/server";

import { getCoachStatus } from "@/lib/ai/coach";

export const dynamic = "force-dynamic";

export async function GET() {
  const status = await getCoachStatus();
  return NextResponse.json(status);
}
