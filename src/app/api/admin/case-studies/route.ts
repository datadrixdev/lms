import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { db, deleteCaseStudy, updateCaseStudy, moveCaseStudy } from "@/lib/db";

function convertGDriveLink(url: string): string {
  if (!url) return url;
  const match = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (match && match[1]) {
    return `https://drive.google.com/uc?export=download&id=${match[1]}`;
  }
  return url;
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.account.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const data = await req.json();
    const datasetUrl = convertGDriveLink(data.dataset_gdrive_url);
    const now = new Date().toISOString().replace("T", " ").substring(0, 19);

    const course = data.course || "Data Science & Machine Learning";
    const maxOrder = db.prepare("SELECT MAX(order_index) as max_ord FROM case_studies WHERE course = ?").get(course) as { max_ord: number | null };
    const nextOrder = (maxOrder?.max_ord ?? 0) + 1;

    const stmt = db.prepare(`
      INSERT INTO case_studies (
        title, description, image_url, dataset_gdrive_url, sample_submission_gdrive_url,
        output_file_url, dataset_metadata, min_accuracy_required, evaluation_metric,
        course, category, difficulty, is_active, created_at, created_by_id, overview, order_index
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)
    `);

    stmt.run(
      data.title,
      data.description,
      data.image_url || "/static/images/ecommerce-churn-banner.jpg",
      datasetUrl,
      data.sample_submission_gdrive_url || null,
      data.output_file_url || null,
      data.dataset_metadata || null,
      data.min_accuracy_required,
      data.evaluation_metric,
      course,
      data.category || "Classification",
      data.difficulty || "Intermediate",
      now,
      session.account.id,
      data.overview || null,
      nextOrder
    );

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("Create case study error:", err);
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
    if (!data.id) {
      return NextResponse.json({ error: "Missing Case Study ID" }, { status: 400 });
    }
    const datasetUrl = data.dataset_gdrive_url ? convertGDriveLink(data.dataset_gdrive_url) : undefined;
    updateCaseStudy(Number(data.id), {
      title: data.title,
      description: data.description,
      overview: data.overview,
      image_url: data.image_url,
      dataset_gdrive_url: datasetUrl,
      sample_submission_gdrive_url: data.sample_submission_gdrive_url,
      output_file_url: data.output_file_url,
      dataset_metadata: data.dataset_metadata,
      min_accuracy_required: data.min_accuracy_required,
      evaluation_metric: data.evaluation_metric,
      category: data.category,
      course: data.course,
      difficulty: data.difficulty,
    });
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("Update case study error:", err);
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
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing ID" }, { status: 400 });
    }

    deleteCaseStudy(Number(id));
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
    moveCaseStudy(Number(id), direction, course);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
