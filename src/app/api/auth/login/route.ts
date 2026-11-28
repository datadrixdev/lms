import { NextResponse } from "next/server";
import {
  getAccountByEmail,
  getAccountById,
  getStudentByPhone,
  getStudentByAccountId,
} from "@/lib/db";
import { verifyWerkzeugPassword, createSession } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: "Please provide both email and password." },
        { status: 400 }
      );
    }

    const identifier = email.trim();
    let account = getAccountByEmail(identifier.toLowerCase());

    // If not found by email, check if identifier is a registered phone number
    if (!account) {
      const studentByPhone = getStudentByPhone(identifier);
      if (studentByPhone && studentByPhone.account_id) {
        account = getAccountById(studentByPhone.account_id);
      }
    }

    if (!account) {
      return NextResponse.json(
        { error: "Invalid credentials. Please verify your email and password." },
        { status: 401 }
      );
    }

    if (!account.is_active_account) {
      return NextResponse.json(
        { error: "Your LMS account is inactive. Please contact the administrator." },
        { status: 403 }
      );
    }

    let isValid = verifyWerkzeugPassword(password, account.password_hash);

    // If not valid directly and user has must_change_password flag:
    // Support initial login via their registered mobile number or default credentials
    if (!isValid && Boolean(account.must_change_password)) {
      const student = getStudentByAccountId(account.id);
      if (student && student.phone) {
        const cleanPass = password.replace(/[^0-9]/g, "");
        const cleanStudentPhone = student.phone.replace(/[^0-9]/g, "");
        if (cleanPass.length >= 10 && cleanStudentPhone.endsWith(cleanPass.slice(-10))) {
          isValid = true;
        }
      }
      if (!isValid && (password === "Datadrix@123" || verifyWerkzeugPassword("Datadrix@123", account.password_hash))) {
        isValid = true;
      }
    }

    if (!isValid) {
      return NextResponse.json(
        { error: "Invalid credentials. Please verify your email and password." },
        { status: 401 }
      );
    }

    await createSession(account);

    let redirectUrl =
      account.role === "admin" ? "/admin/dashboard" : "/dashboard";

    if (account.must_change_password) {
      redirectUrl = "/change-password?first_login=1";
    }

    return NextResponse.json({ success: true, redirectUrl });
  } catch (err: any) {
    console.error("Login route error:", err);
    return NextResponse.json(
      { error: "An unexpected error occurred during login." },
      { status: 500 }
    );
  }
}
