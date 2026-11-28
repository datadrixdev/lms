import { NextResponse } from "next/server";
import { getSession, hashWerkzeugPassword } from "@/lib/auth";
import { db, toggleStudentStatus, getAllStudents, StudentRecord, LMSAccountRecord } from "@/lib/db";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  const session = await getSession();
  if (!session || session.account.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const students = getAllStudents();
    return NextResponse.json({ success: true, students });
  } catch (err: any) {
    console.error("GET students error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.account.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const data = await req.json();

    // Check if this is a sync accounts action
    if (data.action === "sync") {
      const unprovisioned = db.prepare(`
        SELECT s.* FROM students s
        LEFT JOIN lms_accounts a ON a.student_id = s.id
        WHERE a.id IS NULL
      `).all() as StudentRecord[];

      const now = new Date().toISOString().replace("T", " ").substring(0, 19);
      const defaultPasswordHash = hashWerkzeugPassword("Datadrix@123");

      const stmt = db.prepare(`
        INSERT INTO lms_accounts (
          student_id, email, password_hash, role, must_change_password,
          is_active_account, failed_login_attempts, created_at, updated_at
        ) VALUES (?, ?, ?, 'student', 1, 1, 0, ?, ?)
      `);

      for (const s of unprovisioned) {
        stmt.run(s.id, s.email, defaultPasswordHash, now, now);
      }

      return NextResponse.json({
        success: true,
        message: `Synchronization complete! ${unprovisioned.length} unprovisioned student accounts were created.`,
        count: unprovisioned.length,
      });
    }

    const now = new Date().toISOString().replace("T", " ").substring(0, 19);
    const cleanEmail = (data.email || "").trim().toLowerCase();
    const cleanStudentId = (data.student_id || "").trim();
    const cleanPhoneDigits = (data.phone || "").replace(/[^0-9]/g, "").slice(-10);
    const initialPassword = cleanPhoneDigits || (data.phone || "").trim().replace(/\s+/g, "") || "Datadrix@123";
    const defaultPasswordHash = hashWerkzeugPassword(initialPassword);
    const targetType = data.student_type || "professional";

    // Check if student already exists by email or student_id
    const existingStudent = db.prepare(`
      SELECT * FROM students
      WHERE LOWER(email) = ? OR LOWER(student_id) = ?
    `).get(cleanEmail, cleanStudentId.toLowerCase()) as StudentRecord | undefined;

    if (existingStudent) {
      // Update existing student record to specified tier (e.g. professional)
      db.prepare(`
        UPDATE students SET
          student_id = ?,
          username = ?,
          email = ?,
          phone = ?,
          course = ?,
          start_date = ?,
          duration = ?,
          student_type = ?,
          is_active = 1,
          updated_at = ?
        WHERE id = ?
      `).run(
        cleanStudentId || existingStudent.student_id,
        data.username || existingStudent.username,
        cleanEmail,
        data.phone || existingStudent.phone,
        data.course || existingStudent.course,
        data.start_date || existingStudent.start_date,
        data.duration || existingStudent.duration,
        targetType,
        now,
        existingStudent.id
      );

      // Check if account already exists for this email or student
      const existingAccount = db.prepare(`
        SELECT * FROM lms_accounts
        WHERE LOWER(email) = ? OR student_id = ?
      `).get(cleanEmail, existingStudent.id) as LMSAccountRecord | undefined;

      if (existingAccount) {
        db.prepare(`
          UPDATE lms_accounts SET
            student_id = ?,
            password_hash = ?,
            must_change_password = 0,
            is_active_account = 1,
            failed_login_attempts = 0,
            locked_until = NULL,
            updated_at = ?
          WHERE id = ?
        `).run(existingStudent.id, defaultPasswordHash, now, existingAccount.id);
      } else {
        db.prepare(`
          INSERT INTO lms_accounts (
            student_id, email, password_hash, role, must_change_password,
            is_active_account, failed_login_attempts, created_at, updated_at
          ) VALUES (?, ?, ?, 'student', 0, 1, 0, ?, ?)
        `).run(existingStudent.id, cleanEmail, defaultPasswordHash, now, now);
      }

      return NextResponse.json({ success: true, studentId: existingStudent.id, updated: true });
    }

    // Student does not exist; check if account exists with this email
    const existingAccount = db.prepare(`
      SELECT * FROM lms_accounts WHERE LOWER(email) = ?
    `).get(cleanEmail) as LMSAccountRecord | undefined;

    const studentStmt = db.prepare(`
      INSERT INTO students (
        student_id, username, email, phone, course, start_date, duration,
        is_active, created_at, updated_at, student_type
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
    `);

    const result = studentStmt.run(
      cleanStudentId,
      data.username,
      cleanEmail,
      data.phone,
      data.course,
      data.start_date,
      data.duration,
      now,
      now,
      targetType
    );

    const studentId = Number(result.lastInsertRowid);

    if (existingAccount) {
      db.prepare(`
        UPDATE lms_accounts SET
          student_id = ?,
          password_hash = ?,
          must_change_password = 0,
          is_active_account = 1,
          failed_login_attempts = 0,
          locked_until = NULL,
          updated_at = ?
        WHERE id = ?
      `).run(studentId, defaultPasswordHash, now, existingAccount.id);
    } else {
      const accountStmt = db.prepare(`
        INSERT INTO lms_accounts (
          student_id, email, password_hash, role, must_change_password,
          is_active_account, failed_login_attempts, created_at, updated_at
        ) VALUES (?, ?, ?, 'student', 0, 1, 0, ?, ?)
      `);

      accountStmt.run(studentId, cleanEmail, defaultPasswordHash, now, now);
    }

    return NextResponse.json({ success: true, studentId });
  } catch (err: any) {
    console.error("Register student error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session || session.account.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await req.json();
    if (!id) {
      return NextResponse.json({ error: "Missing student ID" }, { status: 400 });
    }

    const success = toggleStudentStatus(Number(id));
    if (!success) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
