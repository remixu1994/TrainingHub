import { NextResponse } from "next/server";

import { upsertXunjiAndRefresh } from "@/lib/xunji/online-sync";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const payload = (await request.json().catch(() => ({}))) as { res?: string[] };
    const result = await upsertXunjiAndRefresh(payload.res ?? []);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Xunji upsert failed" },
      { status: 400 },
    );
  }
}
