import { NextResponse } from "next/server";
import { cookies, headers } from "next/headers";
import { getSession, syncUserDevice } from "@/lib/auth";
import { deleteUserDevice, getUserDevices } from "@/lib/db";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { deviceId } = await req.json();
  if (!deviceId) {
    return NextResponse.json({ error: "Missing deviceId" }, { status: 400 });
  }

  deleteUserDevice(Number(deviceId), session.account.id);

  try {
    const cookieStore = await cookies();
    const headersList = await headers();
    await syncUserDevice(session.account.id, headersList, cookieStore);
  } catch (err) {
    console.error("Device sync after revoke error:", err);
  }

  const updatedDevices = getUserDevices(session.account.id);
  return NextResponse.json({ success: true, devices: updatedDevices });
}
