import { NextResponse } from "next/server";

import { getAnalyticsData } from "@/lib/analytics";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const range = Number(searchParams.get("range") ?? "30");
  const data = await getAnalyticsData([7, 30, 90].includes(range) ? range : 30);
  return NextResponse.json(data);
}
