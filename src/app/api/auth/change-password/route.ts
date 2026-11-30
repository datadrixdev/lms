import { NextResponse } from "next/server";
import { getSession, verifyWerkzeugPassword, hashWerkzeugPassword, createSession } from "@/lib/auth";
import { updateAccountPassword, getAccountById } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { currentPassword, newPassword, confirmPassword, firstLogin } = await req.json();

    const isFirstTime = Boolean(firstLogin) || Boolean(session.account.must_change_password);

    if (!isFirstTime) {
      if (!currentPassword) {
        return NextResponse.json(
          { error: "Current password is required." },
          { status: 400 }
        );
      }
      // Verify current password
      const isCurrentValid = verifyWerkzeugPassword(
        currentPassword,
        session.account.password_hash
      );
      if (!isCurrentValid) {
        return NextResponse.json(
          { error: "Current password is incorrect." },
          { status: 400 }
        );
      }
    }

    if (!newPassword || !confirmPassword) {
      return NextResponse.json(
        { error: "Please enter your new password and confirm it." },
        { status: 400 }
      );
    }

    // Check policy requirements
    if (newPassword.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters in length." },
        { status: 400 }
      );
    }

    if (newPassword !== confirmPassword) {
      return NextResponse.json(
        { error: "New password and confirmation do not match." },
        { status: 400 }
      );
    }

    if (isFirstTime && session.student?.phone && session.student.phone !== "Pending") {
      const cleanStudentPhone = session.student.phone.replace(/[^0-9]/g, "");
      const cleanInputPass = newPassword.replace(/[^0-9]/g, "");
      if (
        newPassword.trim() === session.student.phone.trim() ||
        (cleanStudentPhone.length >= 10 &&
          (cleanInputPass === cleanStudentPhone || cleanInputPass === cleanStudentPhone.slice(-10)))
      ) {
        return NextResponse.json(
          { error: "Please choose a personalized password instead of reusing your registered mobile number." },
          { status: 400 }
        );
      }
    }

    const newHash = hashWerkzeugPassword(newPassword);
    await updateAccountPassword(session.account.id, newHash);

    // Refresh session so mustChangePassword flag is cleared
    const updatedAccount = getAccountById(session.account.id) || {
      ...session.account,
      must_change_password: 0,
      password_hash: newHash,
    };
    updatedAccount.must_change_password = 0;
    updatedAccount.password_hash = newHash;
    await createSession(updatedAccount);

    return NextResponse.json({
      success: true,
      message: "Password created successfully! Welcome to your learning portal.",
      redirectUrl: session.account.role === "admin" ? "/admin/dashboard" : "/dashboard",
    });
  } catch (err: any) {
    console.error("Change password error:", err);
    return NextResponse.json(
      { error: "An unexpected error occurred while updating password." },
      { status: 500 }
    );
  }
}
