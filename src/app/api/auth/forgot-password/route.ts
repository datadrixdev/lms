import { NextResponse } from "next/server";
import crypto from "crypto";
import {
  RESET_SYNC_TABLES,
  ensureMongoSynced,
  getAccountByEmail,
  getStudentByEmail,
  createPasswordResetToken,
} from "@/lib/db";
import { sendPasswordResetEmail } from "@/lib/email";
import { withBasePath } from "@/lib/basePath";

export async function POST(req: Request) {
  try {
    const { email, phone } = await req.json();

    if (!email || !email.trim()) {
      return NextResponse.json(
        { error: "Registered email address is required." },
        { status: 400 }
      );
    }

    await ensureMongoSynced({ tables: RESET_SYNC_TABLES, force: true });

    const cleanEmail = email.trim().toLowerCase();
    const account = getAccountByEmail(cleanEmail);

    // If account doesn't exist, return a generic message to prevent account enumeration
    if (!account) {
      return NextResponse.json({
        success: true,
        message: "If an account exists with this email, a password reset link has been dispatched.",
      });
    }

    let recipientName = cleanEmail.split("@")[0];
    let studentId: number | null = account.student_id || null;

    if (account.student_id) {
      const student = getStudentByEmail(cleanEmail);
      if (student) {
        recipientName = student.username || recipientName;
        studentId = student.id;

        // If phone was provided, verify it matches
        if (phone && phone.trim()) {
          const inputPhone = phone.replace(/[^0-9]/g, "").slice(-10);
          const studentPhone = (student.phone || "").replace(/[^0-9]/g, "").slice(-10);
          if (studentPhone && inputPhone && studentPhone !== inputPhone) {
            return NextResponse.json(
              { error: "The mobile number provided does not match our registration records." },
              { status: 400 }
            );
          }
        }
      }
    }

    // Generate single-use cryptographic token
    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");

    // Timeout (default 30 mins)
    const timeout = Number(process.env.PASSWORD_RESET_TIMEOUT_MINUTES) || 30;
    await createPasswordResetToken(account.id, studentId, tokenHash, timeout);

    // Build reset link
    const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || "localhost:5000";
    const proto = req.headers.get("x-forwarded-proto") || (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
    const rawBaseUrl = process.env.APP_BASE_URL && !process.env.APP_BASE_URL.includes("localhost")
      ? process.env.APP_BASE_URL
      : (host.includes("datadrix.com") || host.includes("vercel.app") ? "https://www.datadrix.com" : `${proto}://${host}`);
    const baseUrl = rawBaseUrl.replace(/\/+$/, "");
    const resetPath = baseUrl.endsWith("/lms")
      ? `/reset-password?token=${rawToken}`
      : withBasePath(`/reset-password?token=${rawToken}`);

    const resetUrl = `${baseUrl}${resetPath}`;

    // Send email (or local fallback)
    await sendPasswordResetEmail(cleanEmail, recipientName, resetUrl);

    return NextResponse.json({
      success: true,
      message: "If an account exists with this email, a password reset link has been dispatched.",
    });
  } catch (err: any) {
    console.error("Forgot password error:", err);
    return NextResponse.json(
      { error: "An unexpected error occurred while processing your request." },
      { status: 500 }
    );
  }
}
