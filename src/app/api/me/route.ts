import { NextResponse } from "next/server";
import { getMe } from "@/lib/student/me";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(await getMe(), { headers: { "Cache-Control": "private, no-store" } });
}
