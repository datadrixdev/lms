import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { ensureMongoSynced, getMcqShortDoneMap, setMcqShortDone } from "@/lib/db";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.deviceLocked) {
    return NextResponse.json({ error: "Device locked" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const shortId = Number(body?.shortId);
    const done = Boolean(body?.done);

    if (!Number.isInteger(shortId) || shortId <= 0) {
      return NextResponse.json({ error: "Invalid shortId" }, { status: 400 });
    }

    await ensureMongoSynced({
      tables: ["mcq_short_progress"],
      force: Boolean(process.env.VERCEL),
      maxAgeMs: 5000,
    });

    const completedAt = await setMcqShortDone(session.account.id, shortId, done);
    const doneMap = getMcqShortDoneMap(session.account.id);

    return NextResponse.json({
      success: true,
      shortId,
      done,
      completedAt,
      doneMap,
    });
  } catch (err: any) {
    console.error("MCQ short progress error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to update MCQ Short progress" },
      { status: 500 }
    );
  }
}
