import { NextResponse } from "next/server";
import { cookies, headers } from "next/headers";
import { getSession, syncUserDevice } from "@/lib/auth";
import { getUserDevices } from "@/lib/db";

export async function POST() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const cookieStore = await cookies();
    const headersList = await headers();
    const syncResult = await syncUserDevice(session.account.id, headersList, cookieStore);
    const devices = getUserDevices(session.account.id);

    return NextResponse.json({
      success: true,
      ...syncResult,
      devices,
    });
  } catch (err: any) {
    console.error("Device sync error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function GET() {
  return POST();
}
