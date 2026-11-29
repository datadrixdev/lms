import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  AUTH_SYNC_TABLES,
  ensureMongoSynced,
  getAccountByEmail,
  getAccountById,
  getStudentByPhone,
  getStudentByEmail,
  getStudentByAccountId,
  getUserDevices,
} from "@/lib/db";
import { verifyWerkzeugPassword, createSession, DEVICE_COOKIE_NAME } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: "Please provide both email and password." },
        { status: 400 }
      );
    }

    await ensureMongoSynced({ tables: AUTH_SYNC_TABLES, force: true });

    const identifier = email.trim();
    let account = getAccountByEmail(identifier.toLowerCase());

    // If not found by email, check if identifier is a registered phone number
    if (!account) {
      const studentByPhone = getStudentByPhone(identifier);
      if (studentByPhone) {
        if (studentByPhone.account_id) {
          account = getAccountById(studentByPhone.account_id);
        }
        if (!account && studentByPhone.email) {
          account = getAccountByEmail(studentByPhone.email);
        }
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

    // Also find the student record associated with this account
    const student =
      getStudentByAccountId(account.id) ||
      (account.email ? getStudentByEmail(account.email) : undefined);

    // First-time students (must_change_password = 1) authenticate with registered mobile number
    if (!isValid && account.must_change_password) {
      if (student && student.phone && student.phone !== "Pending") {
        const cleanPassDigits = password.replace(/[^0-9]/g, "").slice(-10);
        const cleanStudentDigits = student.phone.replace(/[^0-9]/g, "").slice(-10);
        if (cleanPassDigits.length >= 10 && cleanStudentDigits === cleanPassDigits) {
          isValid = true;
        } else if (password.trim() === student.phone.trim()) {
          isValid = true;
        } else if (
          password.replace(/[^0-9]/g, "") &&
          password.replace(/[^0-9]/g, "") === student.phone.replace(/[^0-9]/g, "")
        ) {
          isValid = true;
        }
      }
    }

    if (!isValid) {
      console.warn(`[AUTH] Failed login for identifier: "${identifier}". Account exists: ${Boolean(account)}, Student exists: ${Boolean(student)}`);
      return NextResponse.json(
        {
          error: account.must_change_password
            ? "Invalid credentials. For first-time login, please enter your registered email and registered mobile number."
            : "Invalid credentials. Please verify your email and password.",
        },
        { status: 401 }
      );
    }

    console.log(`[AUTH] Successful login for: "${identifier}", role: "${account.role}"`);

    await createSession(account);

    let redirectUrl =
      account.role === "admin" ? "/admin/dashboard" : "/dashboard";

    if (account.must_change_password && account.role !== "admin") {
      redirectUrl = "/change-password?first_login=1";
    } else if (account.role === "student") {
      const devices = getUserDevices(account.id);
      const cookieStore = await cookies();
      const token = cookieStore.get(DEVICE_COOKIE_NAME)?.value;
      const existing = token ? devices.find((d) => d.device_token === token) : undefined;
      if (!existing && devices.length >= 3) {
        redirectUrl = "/my-devices";
      }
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
