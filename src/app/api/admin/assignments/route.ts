import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createAssignment, deleteAssignment, moveAssignment } from "@/lib/db";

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
      description: data.description,
      due_date: data.due_date,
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
