import { NextResponse } from "next/server";

import { getXunjiDay } from "@/lib/xunji/online-sync";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date");
    if (!date) {
      return NextResponse.json({ error: "date is required" }, { status: 400 });
    }
    const result = await getXunjiDay(date);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to read Xunji day" },
      { status: 400 },
    );
  }
}
