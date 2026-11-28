import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getUserCaseStudySubmissions } from "@/lib/db";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const subs = getUserCaseStudySubmissions(session.account.id);
    return NextResponse.json({
      success: true,
      submissions: subs,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
