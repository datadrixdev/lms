import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  AUTH_SYNC_TABLES,
  db,
  ensureMongoSynced,
  getAccountByEmail,
  getAccountById,
  getStudentByPhone,
  getStudentByEmail,
  getStudentByAccountId,
  getUserDevices,
  LMSAccountRecord,
} from "@/lib/db";
import { getMongoDb } from "@/lib/mongodb";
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

    let isValid = account ? verifyWerkzeugPassword(password, account.password_hash) : false;

    // Direct MongoDB fallback in case serverless instance SQLite is desynced
    if (!isValid || !account) {
      try {
        const mdb = await getMongoDb();
        const mongoAcc = await mdb.collection("lms_accounts").findOne({
          email: { $regex: new RegExp(`^${identifier.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
        });
        if (mongoAcc) {
          const mongoValid = verifyWerkzeugPassword(password, mongoAcc.password_hash);
          if (mongoValid) {
            const accRecord: LMSAccountRecord = {
              id: mongoAcc.id,
              student_id: mongoAcc.student_id,
              email: mongoAcc.email,
              password_hash: mongoAcc.password_hash,
              role: mongoAcc.role,
              must_change_password: mongoAcc.must_change_password ?? 0,
              is_active_account: mongoAcc.is_active_account ?? 1,
              failed_login_attempts: mongoAcc.failed_login_attempts ?? 0,
              locked_until: mongoAcc.locked_until || null,
              created_at: mongoAcc.created_at,
              updated_at: mongoAcc.updated_at,
              last_login_at: mongoAcc.last_login_at || null,
              google_id: mongoAcc.google_id || null,
            };
            account = accRecord;
            isValid = true;
            db.prepare(`
              INSERT OR REPLACE INTO lms_accounts (id, student_id, email, password_hash, role, must_change_password, is_active_account, failed_login_attempts, locked_until, created_at, updated_at, last_login_at, google_id)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `).run(
              accRecord.id,
              accRecord.student_id,
              accRecord.email,
              accRecord.password_hash,
              accRecord.role,
              accRecord.must_change_password,
              accRecord.is_active_account,
              accRecord.failed_login_attempts,
              accRecord.locked_until,
              accRecord.created_at,
              accRecord.updated_at,
              accRecord.last_login_at,
              accRecord.google_id
            );
          }
        }
      } catch (err: any) {
        console.warn("Direct MongoDB fallback auth error:", err.message);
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

    // Verify must_change_password against MongoDB in case it was already completed
    if (account.must_change_password) {
      try {
        const mdb = await getMongoDb();
        const freshAcc = await mdb.collection("lms_accounts").findOne({ id: account.id });
        if (freshAcc && !freshAcc.must_change_password) {
          account.must_change_password = 0;
          db.prepare("UPDATE lms_accounts SET must_change_password = 0 WHERE id = ?").run(account.id);
        }
      } catch {}
    }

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
