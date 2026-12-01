import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { ensureMongoSynced, getAssignmentSubmission, markAssignmentCompleted } from "@/lib/db";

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
    const assignmentId = Number(body?.assignmentId);
    const notes = typeof body?.notes === "string" ? body.notes : null;

    if (!assignmentId) {
      return NextResponse.json({ error: "Invalid assignmentId" }, { status: 400 });
    }

    await ensureMongoSynced({
      tables: ["assignment_submissions"],
      force: Boolean(process.env.VERCEL),
      maxAgeMs: 2000,
    });

    const existing = getAssignmentSubmission(assignmentId, session.account.id);
    if (!existing) {
      return NextResponse.json(
        { error: "Please open your personal Google Colab copy before marking the assignment completed." },
        { status: 400 }
      );
    }

    const updated = await markAssignmentCompleted({
      assignmentId,
      accountId: session.account.id,
      notes,
    });

    return NextResponse.json({
      success: true,
      submission: updated,
    });
  } catch (err: any) {
    console.error("Complete assignment error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to mark assignment completed" },
      { status: 500 }
    );
  }
}
