import { NextResponse } from "next/server";

import { getWorkoutList } from "@/lib/analytics";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const page = Number(searchParams.get("page") ?? "1");
  const pageSize = Number(searchParams.get("pageSize") ?? "12");
  const query = searchParams.get("q") ?? "";
  const sessionType = searchParams.get("type") ?? "ALL";
  const data = await getWorkoutList({
    page,
    pageSize,
    query,
    sessionType,
  });
  return NextResponse.json(data);
}
