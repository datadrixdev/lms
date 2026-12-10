import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createMcqShort, deleteMcqShort, ensureMongoSynced, getMcqShorts, updateMcqShort } from "@/lib/db";
import { extractYouTubeVideoId, normalizeMcqCategory } from "@/app/mcq-shorts/categories";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  await ensureMongoSynced({ tables: ["mcq_shorts"], maxAgeMs: 15000 });
  return NextResponse.json({ success: true, shorts: getMcqShorts() });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.account.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const title = String(body?.title || "").trim();
    const category = normalizeMcqCategory(String(body?.category || ""));
    const youtubeUrl = String(body?.youtube_url || "").trim();
    const description = body?.description ? String(body.description).trim() : null;
    const videoId = extractYouTubeVideoId(youtubeUrl);

    if (!title) {
      return NextResponse.json({ error: "Title is required." }, { status: 400 });
    }
    if (!category) {
      return NextResponse.json({ error: "Please choose a valid MCQ Shorts category." }, { status: 400 });
    }
    if (!videoId) {
      return NextResponse.json(
        { error: "Please enter a valid YouTube Shorts or YouTube video URL." },
        { status: 400 }
      );
    }

    await createMcqShort({
      title,
      category,
      youtube_url: youtubeUrl,
      video_id: videoId,
      description,
      created_by_id: session.account.id,
    });

    return NextResponse.json({ success: true, shorts: getMcqShorts() });
  } catch (err: any) {
    console.error("Create MCQ Short error:", err);
    return NextResponse.json({ error: err?.message || "Failed to add MCQ Short." }, { status: 500 });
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
    const title = String(body?.title || "").trim();
    const category = normalizeMcqCategory(String(body?.category || ""));
    const youtubeUrl = String(body?.youtube_url || "").trim();
    const description = body?.description ? String(body.description).trim() : null;
    const videoId = extractYouTubeVideoId(youtubeUrl);

    if (!id || !title || !category || !videoId) {
      return NextResponse.json({ error: "Invalid update payload or YouTube URL." }, { status: 400 });
    }

    await updateMcqShort(id, {
      title,
      category,
      youtube_url: youtubeUrl,
      video_id: videoId,
      description,
    });

    return NextResponse.json({ success: true, shorts: getMcqShorts() });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Failed to update MCQ Short." }, { status: 500 });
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
    if (!id) {
      return NextResponse.json({ error: "Missing id" }, { status: 400 });
    }

    await deleteMcqShort(id);
    return NextResponse.json({ success: true, shorts: getMcqShorts() });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Failed to delete MCQ Short." }, { status: 500 });
  }
}
