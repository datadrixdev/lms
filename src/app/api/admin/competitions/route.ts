import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import {
  createKnowledgeProblem,
  updateKnowledgeProblem,
  deleteKnowledgeProblem,
  getKnowledgeProblemById,
} from "@/lib/db";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const data = await req.json();
    const newId = await createKnowledgeProblem({
      ...data,
      created_by_id: session.account.id,
    });
    return NextResponse.json({ success: true, id: newId });
  } catch (err: any) {
    console.error("Create competition problem error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  const session = await getSession();
  if (!session || session.account.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const data = await req.json();
    const { id, ...rest } = data;
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

    await updateKnowledgeProblem(Number(id), rest);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("Update competition problem error:", err);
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

    await deleteKnowledgeProblem(id);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
