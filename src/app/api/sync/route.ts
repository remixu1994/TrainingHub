import { NextResponse } from "next/server";

import { syncUserFromDirectory } from "@/lib/xunji/importer";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const result = await syncUserFromDirectory("sun");
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "同步失败",
      },
      { status: 500 },
    );
  }
}
