import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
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

  await deleteUserDevice(Number(deviceId), session.account.id);

  const updatedDevices = getUserDevices(session.account.id);
  return NextResponse.json({ success: true, devices: updatedDevices });
}
