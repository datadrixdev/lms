import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import {
  createAssignment,
  deleteAssignment,
  ensureMongoSynced,
  getAssignmentSubmissionCounts,
  getSubmissionsForAssignment,
  gradeAssignmentSubmission,
  moveAssignment,
  updateAssignmentCategory,
  updateAssignmentResourceLink,
} from "@/lib/db";
import { getGoogleDriveStatusAsync, getGoogleServiceAccountEmail } from "@/lib/googleDrive";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session || session.account.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await ensureMongoSynced({
      tables: ["assignments", "assignment_submissions", "app_settings"],
      force: Boolean(process.env.VERCEL),
      maxAgeMs: 2000,
    });

    const { searchParams } = new URL(req.url);
    const assignmentId = Number(searchParams.get("assignmentId"));
    const driveStatus = await getGoogleDriveStatusAsync(Boolean(process.env.VERCEL));

    if (assignmentId) {
      const submissions = getSubmissionsForAssignment(assignmentId);
      return NextResponse.json({
        submissions,
        driveConfigured: driveStatus.configured,
        serviceAccountEmail: getGoogleServiceAccountEmail(),
        driveStatus,
      });
    }

    return NextResponse.json({
      counts: getAssignmentSubmissionCounts(),
      driveConfigured: driveStatus.configured,
      serviceAccountEmail: getGoogleServiceAccountEmail(),
      driveStatus,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.account.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const data = await req.json();
    createAssignment({
      title: data.title,
      course: data.course,
      category: typeof data.category === "string" && data.category.trim() ? data.category.trim() : "Data Cleaning",
      description: data.description,
      due_date:
        typeof data.due_date === "string" && data.due_date.trim()
          ? data.due_date.trim()
          : new Date().toISOString().slice(0, 10),
      total_points: Number(data.total_points) || 100,
      resource_link: data.resource_link || null,
      created_by_id: session.account.id,
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("Create assignment error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const session = await getSession();
  if (!session || session.account.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const id = Number(searchParams.get("id"));
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

    deleteAssignment(id);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session || session.account.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { id, direction, course } = body;
    moveAssignment(Number(id), direction, course);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  const session = await getSession();
  if (!session || session.account.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();

    if (body.action === "grade_submission") {
      const submissionId = Number(body.submissionId);
      if (!submissionId) {
        return NextResponse.json({ error: "Missing submissionId" }, { status: 400 });
      }
      const rawScore = body.score;
      const score = rawScore === "" || rawScore === null || rawScore === undefined ? null : Number(rawScore);
      const updated = await gradeAssignmentSubmission({
        submissionId,
        score: score !== null && !Number.isNaN(score) ? score : null,
        feedback: typeof body.feedback === "string" ? body.feedback : null,
      });
      if (!updated) {
        return NextResponse.json({ error: "Submission not found" }, { status: 404 });
      }
      return NextResponse.json({ success: true, submission: updated });
    }

    if (body.action === "update_resource_link") {
      const id = Number(body.id);
      if (!id) {
        return NextResponse.json({ error: "Missing assignment id" }, { status: 400 });
      }
      await updateAssignmentResourceLink(id, typeof body.resource_link === "string" ? body.resource_link : null);
      return NextResponse.json({ success: true });
    }

    if (body.action === "update_category") {
      const id = Number(body.id);
      if (!id || typeof body.category !== "string") {
        return NextResponse.json({ error: "Missing assignment id or category" }, { status: 400 });
      }
      await updateAssignmentCategory(id, body.category);
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
