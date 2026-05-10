import { NextResponse } from "next/server";

import { syncUserFromXunjiApi } from "@/lib/xunji/online-sync";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const payload = (await request.json().catch(() => ({}))) as { rangeDays?: number };
    const rangeDays = [7, 30, 90].includes(Number(payload.rangeDays))
      ? Number(payload.rangeDays)
      : 30;
    const result = await syncUserFromXunjiApi("sun", rangeDays);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Sync failed",
      },
      { status: 500 },
    );
  }
}
