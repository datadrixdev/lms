import { NextResponse } from "next/server";
import { getSession, hashWerkzeugPassword } from "@/lib/auth";
import {
  ADMIN_STUDENT_SYNC_TABLES,
  db,
  ensureMongoSynced,
  toggleStudentStatus,
  deleteStudent,
  getAllStudents,
  StudentRecord,
  LMSAccountRecord,
  generateUniqueStudentId,
} from "@/lib/db";
import { mongoInsert, mongoUpdate } from "@/lib/mongodb";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  const session = await getSession();
  if (!session || session.account.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await ensureMongoSynced({ tables: ADMIN_STUDENT_SYNC_TABLES, maxAgeMs: 30000 });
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

    const synced = await ensureMongoSynced({ tables: ADMIN_STUDENT_SYNC_TABLES, force: true });
    if (process.env.VERCEL && !synced) {
      return NextResponse.json(
        {
          error:
            "Unable to connect to MongoDB Atlas cloud database. Please ensure MongoDB Atlas Network Access allows connections before creating or modifying students.",
        },
        { status: 503 }
      );
    }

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
        const accRes = stmt.run(s.id, s.email, defaultPasswordHash, now, now);
        await mongoInsert("lms_accounts", {
          id: Number(accRes.lastInsertRowid),
          student_id: s.id,
          email: s.email,
          password_hash: defaultPasswordHash,
          role: "student",
          must_change_password: 1,
          is_active_account: 1,
          failed_login_attempts: 0,
          created_at: now,
          updated_at: now,
        });
      }

      return NextResponse.json({
        success: true,
        message: `Synchronization complete! ${unprovisioned.length} unprovisioned student accounts were created.`,
        count: unprovisioned.length,
      });
    }

    const now = new Date().toISOString().replace("T", " ").substring(0, 19);
    const cleanEmail = (data.email || "").trim().toLowerCase();
    let cleanStudentId = (data.student_id || "").trim().toUpperCase();
    if (!cleanStudentId || !/^DD[A-Z0-9]{8}$/.test(cleanStudentId)) {
      cleanStudentId = generateUniqueStudentId();
    }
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

      await mongoUpdate("students", { id: existingStudent.id }, {
        student_id: cleanStudentId || existingStudent.student_id,
        username: data.username || existingStudent.username,
        email: cleanEmail,
        phone: data.phone || existingStudent.phone,
        course: data.course || existingStudent.course,
        start_date: data.start_date || existingStudent.start_date,
        duration: data.duration || existingStudent.duration,
        student_type: targetType,
        is_active: 1,
        updated_at: now,
      });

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
            must_change_password = 1,
            is_active_account = 1,
            failed_login_attempts = 0,
            locked_until = NULL,
            updated_at = ?
          WHERE id = ?
        `).run(existingStudent.id, defaultPasswordHash, now, existingAccount.id);

        await mongoUpdate("lms_accounts", { id: existingAccount.id }, {
          student_id: existingStudent.id,
          password_hash: defaultPasswordHash,
          must_change_password: 1,
          is_active_account: 1,
          failed_login_attempts: 0,
          locked_until: null,
          updated_at: now,
        });
      } else {
        const accRes = db.prepare(`
          INSERT INTO lms_accounts (
            student_id, email, password_hash, role, must_change_password,
            is_active_account, failed_login_attempts, created_at, updated_at
          ) VALUES (?, ?, ?, 'student', 1, 1, 0, ?, ?)
        `).run(existingStudent.id, cleanEmail, defaultPasswordHash, now, now);

        await mongoInsert("lms_accounts", {
          id: Number(accRes.lastInsertRowid),
          student_id: existingStudent.id,
          email: cleanEmail,
          password_hash: defaultPasswordHash,
          role: "student",
          must_change_password: 1,
          is_active_account: 1,
          failed_login_attempts: 0,
          created_at: now,
          updated_at: now,
        });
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

    try {
      await mongoInsert("students", {
        id: studentId,
        student_id: cleanStudentId,
        username: data.username,
        email: cleanEmail,
        phone: data.phone,
        course: data.course,
        start_date: data.start_date,
        duration: data.duration,
        is_active: 1,
        created_at: now,
        updated_at: now,
        student_type: targetType,
      });

      if (existingAccount) {
        db.prepare(`
          UPDATE lms_accounts SET
            student_id = ?,
            password_hash = ?,
            must_change_password = 1,
            is_active_account = 1,
            failed_login_attempts = 0,
            locked_until = NULL,
            updated_at = ?
          WHERE id = ?
        `).run(studentId, defaultPasswordHash, now, existingAccount.id);

        await mongoUpdate("lms_accounts", { id: existingAccount.id }, {
          student_id: studentId,
          password_hash: defaultPasswordHash,
          must_change_password: 1,
          is_active_account: 1,
          failed_login_attempts: 0,
          locked_until: null,
          updated_at: now,
        });
      } else {
        const accountStmt = db.prepare(`
          INSERT INTO lms_accounts (
            student_id, email, password_hash, role, must_change_password,
            is_active_account, failed_login_attempts, created_at, updated_at
          ) VALUES (?, ?, ?, 'student', 1, 1, 0, ?, ?)
        `);

        const accRes = accountStmt.run(studentId, cleanEmail, defaultPasswordHash, now, now);

        await mongoInsert("lms_accounts", {
          id: Number(accRes.lastInsertRowid),
          student_id: studentId,
          email: cleanEmail,
          password_hash: defaultPasswordHash,
          role: "student",
          must_change_password: 1,
          is_active_account: 1,
          failed_login_attempts: 0,
          created_at: now,
          updated_at: now,
        });
      }
    } catch (mongoErr) {
      db.prepare("DELETE FROM students WHERE id = ?").run(studentId);
      throw mongoErr;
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

    await ensureMongoSynced({ tables: ADMIN_STUDENT_SYNC_TABLES, force: true });
    const success = await toggleStudentStatus(Number(id));
    if (!success) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const session = await getSession();
  if (!session || session.account.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    let id: number | null = null;
    try {
      const body = await req.json();
      if (body && body.id) id = Number(body.id);
    } catch {
      // Fallback to query parameter
    }

    if (!id) {
      const url = new URL(req.url);
      const paramId = url.searchParams.get("id");
      if (paramId) id = Number(paramId);
    }

    if (!id) {
      return NextResponse.json({ error: "Missing student ID" }, { status: 400 });
    }

    await ensureMongoSynced({ tables: ADMIN_STUDENT_SYNC_TABLES, force: true });
    const success = await deleteStudent(id);
    if (!success) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("DELETE student error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
