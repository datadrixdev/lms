import { NextResponse } from "next/server";
import { cookies, headers } from "next/headers";
import { getSession, syncUserDevice } from "@/lib/auth";
import { getUserDevices } from "@/lib/db";

const NO_STORE_FREE_HEADERS = {
  "Cache-Control": "private, no-cache, max-age=0, must-revalidate",
};

export async function POST() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE_FREE_HEADERS });
  }

  try {
    const cookieStore = await cookies();
    const headersList = await headers();
    const syncResult = await syncUserDevice(session.account.id, headersList, cookieStore);
    const devices = getUserDevices(session.account.id);

    return NextResponse.json(
      {
        success: true,
        ...syncResult,
        devices,
      },
      { headers: NO_STORE_FREE_HEADERS }
    );
  } catch (err: any) {
    console.error("Device sync error:", err);
    return NextResponse.json({ error: err.message }, { status: 500, headers: NO_STORE_FREE_HEADERS });
  }
}

export async function GET() {
  return POST();
}
