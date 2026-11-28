import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { updateCaseStudy, getCaseStudyById } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { id, dataset_metadata } = body;

    if (!id) {
      return NextResponse.json({ error: "Missing Case Study ID" }, { status: 400 });
    }

    const caseStudy = getCaseStudyById(Number(id));
    if (!caseStudy) {
      return NextResponse.json({ error: "Case study not found" }, { status: 404 });
    }

    updateCaseStudy(Number(id), {
      dataset_metadata: dataset_metadata !== undefined ? dataset_metadata : null,
    });

    return NextResponse.json({
      success: true,
      id: Number(id),
      dataset_metadata,
    });
  } catch (err: any) {
    console.error("Error updating dataset metadata:", err);
    return NextResponse.json({ error: err.message || "Failed to update metadata" }, { status: 500 });
  }
}
