import { NextResponse } from "next/server";
import { getSession, createSession } from "@/lib/auth";
import { updateStudentCourseAndPhone } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized. Please sign in." }, { status: 401 });
    }

    const { course, phone } = await req.json();

    if (!course || typeof course !== "string" || !course.trim()) {
      return NextResponse.json({ error: "Please select a valid course." }, { status: 400 });
    }

    if (!phone || typeof phone !== "string" || !phone.trim() || phone.trim() === "Pending") {
      return NextResponse.json({ error: "Please provide a valid mobile number." }, { status: 400 });
    }

    // Update student record in database
    if (session.student) {
      await updateStudentCourseAndPhone(session.student.id, course.trim(), phone.trim());
    }

    // Refresh JWT session with needsOnboarding set to false
    await createSession(session.account, false);

    return NextResponse.json({
      success: true,
      redirectUrl: session.account.role === "admin" ? "/admin/dashboard" : "/dashboard",
    });
  } catch (err: any) {
    console.error("Complete profile API error:", err);
    return NextResponse.json({ error: "Failed to update profile. Server error." }, { status: 500 });
  }
}
