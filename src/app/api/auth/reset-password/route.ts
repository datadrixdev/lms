import { NextResponse } from "next/server";
import crypto from "crypto";
import {
  RESET_SYNC_TABLES,
  ensureMongoSynced,
  getValidPasswordResetToken,
  markPasswordResetTokenUsed,
  resetAccountPassword,
  getAccountByStudentId,
  getAccountById,
  getAccountByEmail,
} from "@/lib/db";
import { hashWerkzeugPassword, createSession } from "@/lib/auth";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const token = searchParams.get("token");
  if (!token) {
    return NextResponse.json({ valid: false, error: "Missing token." }, { status: 400 });
  }

  await ensureMongoSynced({ tables: RESET_SYNC_TABLES, force: true });
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const tokenRecord = getValidPasswordResetToken(tokenHash);

  if (!tokenRecord) {
    return NextResponse.json(
      { valid: false, error: "This password reset link is invalid or has expired." },
      { status: 400 }
    );
  }

  return NextResponse.json({ valid: true });
}

export async function POST(req: Request) {
  try {
    const { token, newPassword, confirmPassword } = await req.json();

    if (!token || !newPassword || !confirmPassword) {
      return NextResponse.json(
        { error: "Token and password fields are required." },
        { status: 400 }
      );
    }

    // Verify token validity
    await ensureMongoSynced({ tables: RESET_SYNC_TABLES, force: true });
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const tokenRecord = getValidPasswordResetToken(tokenHash);

    if (!tokenRecord) {
      return NextResponse.json(
        { error: "This password reset token is invalid, expired, or has already been used." },
        { status: 400 }
      );
    }

    // Validate password complexity
    if (newPassword.length < 12) {
      return NextResponse.json(
        { error: "Password must be at least 12 characters in length." },
        { status: 400 }
      );
    }
    if (!/[A-Z]/.test(newPassword)) {
      return NextResponse.json(
        { error: "Password must include at least one uppercase letter." },
        { status: 400 }
      );
    }
    if (!/[a-z]/.test(newPassword)) {
      return NextResponse.json(
        { error: "Password must include at least one lowercase letter." },
        { status: 400 }
      );
    }
    if (!/[0-9]/.test(newPassword)) {
      return NextResponse.json(
        { error: "Password must include at least one numeric digit." },
        { status: 400 }
      );
    }
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(newPassword)) {
      return NextResponse.json(
        { error: "Password must include at least one special symbol (!@#$%^&*)." },
        { status: 400 }
      );
    }

    if (newPassword === "Datadrix@123") {
      return NextResponse.json(
        { error: "You cannot reuse the default system password. Please choose a personalized password." },
        { status: 400 }
      );
    }

    if (newPassword !== confirmPassword) {
      return NextResponse.json(
        { error: "New password and confirmation do not match." },
        { status: 400 }
      );
    }

    // Find account
    let account = tokenRecord.account_id
      ? getAccountById(tokenRecord.account_id)
      : (tokenRecord.student_id ? getAccountByStudentId(tokenRecord.student_id) : undefined);

    if (!account) {
      return NextResponse.json(
        { error: "Associated account could not be found." },
        { status: 404 }
      );
    }

    // Update password hash and mark token consumed
    const newHash = hashWerkzeugPassword(newPassword);
    await resetAccountPassword(account.id, newHash);
    await markPasswordResetTokenUsed(tokenHash);

    // Auto-login user directly into their portal
    const loggedInAccount = {
      ...account,
      must_change_password: 0,
      password_hash: newHash,
    };
    await createSession(loggedInAccount);

    return NextResponse.json({
      success: true,
      message: "Password reset successfully! Redirecting to your learning portal...",
      redirectUrl: account.role === "admin" ? "/admin/dashboard" : "/dashboard",
    });
  } catch (err: any) {
    console.error("Reset password error:", err);
    return NextResponse.json(
      { error: "An unexpected error occurred while resetting password." },
      { status: 500 }
    );
  }
}
