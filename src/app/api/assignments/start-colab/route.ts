import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import {
  ensureMongoSynced,
  getAssignmentById,
  getAssignmentSubmission,
  upsertStartedAssignmentSubmission,
} from "@/lib/db";
import {
  cloneMasterNotebookForStudent,
  extractGoogleFileId,
  getGoogleDriveStatusAsync,
  getGoogleServiceAccountEmail,
} from "@/lib/googleDrive";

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
    if (!assignmentId) {
      return NextResponse.json({ error: "Invalid assignmentId" }, { status: 400 });
    }

    await ensureMongoSynced({
      tables: ["assignments", "assignment_submissions", "app_settings"],
      force: Boolean(process.env.VERCEL),
      maxAgeMs: 2000,
    });

    const assignment = getAssignmentById(assignmentId);
    if (!assignment) {
      return NextResponse.json({ error: "Assignment not found" }, { status: 404 });
    }

    // Fast path: reuse existing personal copy if student already started this assignment
    const existing = getAssignmentSubmission(assignmentId, session.account.id);
    if (existing && existing.colab_url) {
      return NextResponse.json({
        success: true,
        reused: true,
        submission: existing,
        colabUrl: existing.colab_url,
      });
    }

    if (!assignment.resource_link || !extractGoogleFileId(assignment.resource_link)) {
      return NextResponse.json(
        {
          error:
            "This assignment does not have a valid Google Colab / Google Drive master template link yet. Please ask your instructor to attach one.",
        },
        { status: 400 }
      );
    }

    const driveStatus = await getGoogleDriveStatusAsync(Boolean(process.env.VERCEL));
    if (!driveStatus.configured) {
      return NextResponse.json(
        {
          needsSetup: true,
          error:
            "Google Drive auto-cloning is not connected yet. Connect your free @gmail.com Google Drive on Admin Assignments.",
        },
        { status: 503 }
      );
    }

    const studentName =
      session.student?.username || session.account.email.split("@")[0] || `Student ${session.account.id}`;

    const cloned = await cloneMasterNotebookForStudent({
      masterUrl: assignment.resource_link,
      assignmentId: assignment.id,
      assignmentTitle: assignment.title,
      studentName,
      studentEmail: session.account.email,
      accountId: session.account.id,
    });

    const submission = await upsertStartedAssignmentSubmission({
      assignmentId: assignment.id,
      accountId: session.account.id,
      studentName,
      studentEmail: session.account.email,
      colabFileId: cloned.fileId,
      colabUrl: cloned.colabUrl,
    });

    return NextResponse.json({
      success: true,
      created: true,
      submission,
      colabUrl: submission.colab_url,
      serviceAccountEmail: getGoogleServiceAccountEmail(),
    });
  } catch (err: any) {
    console.error("Start Google Colab assignment error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to create your personal Google Colab copy" },
      { status: 500 }
    );
  }
}
