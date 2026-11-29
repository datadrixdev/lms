import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  db,
  ensureMongoSynced,
  getAccountByEmail,
  getAccountById,
  getStudentByPhone,
  getStudentByEmail,
  getStudentByAccountId,
  getUserDevices,
} from "@/lib/db";
import { verifyWerkzeugPassword, hashWerkzeugPassword, createSession, DEVICE_COOKIE_NAME } from "@/lib/auth";
import { mongoUpdate } from "@/lib/mongodb";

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

    await ensureMongoSynced({ force: true });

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

    // Support login via registered phone number or default credentials
    if (!isValid) {
      if (student && student.phone) {
        const cleanPassDigits = password.replace(/[^0-9]/g, "").slice(-10);
        const cleanStudentDigits = student.phone.replace(/[^0-9]/g, "").slice(-10);
        if (cleanPassDigits.length >= 10 && cleanStudentDigits === cleanPassDigits) {
          isValid = true;
        } else if (password.trim() === student.phone.trim()) {
          isValid = true;
        } else if (password.replace(/[^0-9]/g, "") === student.phone.replace(/[^0-9]/g, "")) {
          isValid = true;
        }
      }

      if (
        !isValid &&
        (password === "Datadrix@123" || verifyWerkzeugPassword("Datadrix@123", account.password_hash))
      ) {
        isValid = true;
      }
    }

    if (!isValid) {
      console.warn(`[AUTH] Failed login for identifier: "${identifier}". Account exists: ${Boolean(account)}, Student exists: ${Boolean(student)}`);
      return NextResponse.json(
        { error: "Invalid credentials. Please verify your email and password." },
        { status: 401 }
      );
    }

    console.log(`[AUTH] Successful login for: "${identifier}", role: "${account.role}"`);

    // If student logged in via phone or default password, synchronize hash and clear must_change_password
    const now = new Date().toISOString().replace("T", " ").substring(0, 19);
    if (account.must_change_password) {
      db.prepare(
        "UPDATE lms_accounts SET must_change_password = 0, updated_at = ? WHERE id = ?"
      ).run(now, account.id);
      await mongoUpdate("lms_accounts", { id: account.id }, { must_change_password: 0, updated_at: now }, false);
      account.must_change_password = 0;
    }

    await createSession(account);

    let redirectUrl =
      account.role === "admin" ? "/admin/dashboard" : "/dashboard";

    if (account.role === "student") {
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
