import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { sendUpgradeInquiryEmail } from "@/lib/email";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const { account, student } = session;
  const name =
    account.role === "admin"
      ? "Datadrix Administrator"
      : student?.username || account.email.split("@")[0];
  const phone = student?.phone && student.phone !== "Pending" ? student.phone : "Not provided";

  return NextResponse.json({
    name,
    email: student?.email || account.email,
    phone,
    course: student?.course || "",
    studentId: student?.student_id || "",
  });
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const body = await req.json();
    const contactWhen = typeof body?.contactWhen === "string" ? body.contactWhen.trim() : "";
    const feedback = typeof body?.feedback === "string" ? body.feedback.trim() : "";
    const message = typeof body?.message === "string" ? body.message.trim() : "";

    if (!contactWhen) {
      return NextResponse.json(
        { error: "Please choose when we should contact you for course enrollment." },
        { status: 400 }
      );
    }

    if (!message) {
      return NextResponse.json(
        { error: "Please enter a brief message about your enrollment request." },
        { status: 400 }
      );
    }

    const { account, student } = session;
    const name =
      account.role === "admin"
        ? "Datadrix Administrator"
        : student?.username || account.email.split("@")[0];
    const email = student?.email || account.email;
    const phone = student?.phone && student.phone !== "Pending" ? student.phone : "Not provided";

    const result = await sendUpgradeInquiryEmail({
      name,
      email,
      phone,
      course: student?.course,
      studentId: student?.student_id,
      contactWhen,
      feedback,
      message,
    });

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || "Unable to send email right now. Please try again." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Your Professional Plan upgrade request has been sent to datadrix@gmail.com.",
    });
  } catch (err) {
    console.error("Upgrade inquiry API error:", err);
    return NextResponse.json(
      { error: "Something went wrong while submitting your request." },
      { status: 500 }
    );
  }
}
