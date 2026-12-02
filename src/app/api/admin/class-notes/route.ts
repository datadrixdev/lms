import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createClassNote, deleteClassNote, moveClassNote, updateClassNoteModuleName } from "@/lib/db";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.account.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const data = await req.json();
    await createClassNote({
      title: data.title,
      course: data.course,
      module_name: data.module_name || "General Module",
      content: data.content || data.title,
      resource_link: data.resource_link || null,
      pdf_filename: data.pdf_filename || "",
      page_count: Number(data.page_count) || 1,
      file_size_mb: Number(data.file_size_mb) || 1.0,
      created_by_id: session.account.id,
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("Create class note error:", err);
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

    await deleteClassNote(id);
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
    await moveClassNote(Number(id), direction, course);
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
    const id = Number(body?.id);
    const moduleName = typeof body?.module_name === "string" ? body.module_name.trim() : "";
    if (!id || !moduleName) {
      return NextResponse.json({ error: "Missing id or module_name" }, { status: 400 });
    }
    await updateClassNoteModuleName(id, moduleName);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
