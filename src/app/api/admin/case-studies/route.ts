import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import {
  createCaseStudy,
  deleteCaseStudy,
  updateCaseStudy,
  moveCaseStudy,
} from "@/lib/db";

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
    const course = data.course || "Data Science & Machine Learning";

    const newId = await createCaseStudy({
      title: data.title,
      description: data.description,
      image_url: data.image_url || "https://res.cloudinary.com/dellsmpan/image/upload/v1795974824/datadrixhttps://res.cloudinary.com/dellsmpan/image/upload/v1795974824/datadrix/images/ecommerce-churn-banner.jpg",
      dataset_gdrive_url: datasetUrl,
      sample_submission_gdrive_url: data.sample_submission_gdrive_url || null,
      output_file_url: data.output_file_url || null,
      dataset_metadata: data.dataset_metadata || null,
      min_accuracy_required: data.min_accuracy_required,
      evaluation_metric: data.evaluation_metric,
      course,
      category: data.category || "Classification",
      difficulty: data.difficulty || "Intermediate",
      created_by_id: session.account.id,
      overview: data.overview || null,
    });

    return NextResponse.json({ success: true, id: newId });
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
    await updateCaseStudy(Number(data.id), {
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

    await deleteCaseStudy(Number(id));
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
    const { id, direction, course, min_accuracy_required } = body;
    if (min_accuracy_required !== undefined) {
      await updateCaseStudy(Number(id), { min_accuracy_required: String(min_accuracy_required).trim() });
      return NextResponse.json({ success: true });
    }
    await moveCaseStudy(Number(id), direction, course);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
