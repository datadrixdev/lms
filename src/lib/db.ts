import Database from "better-sqlite3";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { after } from "next/server";
import { mongoInsert, mongoUpdate, mongoDelete, mongoDeleteMany, getMongoDb } from "./mongodb";

// Locate the SQLite database in the data/ directory
const defaultDbPath = path.join(process.cwd(), "data", "datadrix_lms.db");
let dbPath = process.env.DATABASE_PATH || defaultDbPath;

if (process.env.VERCEL) {
  const tmpDir = "/tmp";
  const tmpPath = path.join(tmpDir, "datadrix_lms.db");
  try {
    if (!fs.existsSync(tmpPath)) {
      const candidates = [
        dbPath,
        path.join(process.cwd(), "data", "datadrix_lms.db"),
        path.resolve("./data/datadrix_lms.db"),
      ];
      let copied = false;
      for (const candidate of candidates) {
        if (fs.existsSync(candidate)) {
          fs.copyFileSync(candidate, tmpPath);
          copied = true;
          break;
        }
      }
      if (!copied) {
        console.warn("Source database not found in candidates:", candidates);
      }
    }
    dbPath = tmpPath;
  } catch (err) {
    console.error("Error setting up /tmp SQLite DB:", err);
  }
}

export const db = new Database(dbPath, {
  // verbose: console.log
});
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");
db.pragma("synchronous = NORMAL");
db.pragma("temp_store = MEMORY");
db.pragma("cache_size = -16000");

export const ALL_SYNC_TABLES = [
  "students",
  "lms_accounts",
  "assignments",
  "assignment_submissions",
  "class_notes",
  "knowledge_problems",
  "user_devices",
  "case_studies",
  "case_study_submissions",
  "password_reset_tokens",
  "app_settings",
  "mcq_shorts",
  "mcq_short_progress",
] as const;

export const AUTH_SYNC_TABLES = ["students", "lms_accounts", "user_devices"];
export const ADMIN_STUDENT_SYNC_TABLES = ["students", "lms_accounts"];
export const RESET_SYNC_TABLES = ["students", "lms_accounts", "password_reset_tokens"];

const tableLastSyncAt: Record<string, number> = {};
const tableSyncInFlight = new Map<string, Promise<boolean>>();
const tableColumnsCache = new Map<string, string[]>();
const CATALOG_SWR_TABLES = new Set(["assignments", "class_notes", "knowledge_problems", "case_studies", "mcq_shorts"]);

function getCachedTableColumns(table: string): string[] {
  const cached = tableColumnsCache.get(table);
  if (cached) return cached;
  const cols = (
    db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]
  ).map((c) => c.name);
  if (cols.length > 0) {
    tableColumnsCache.set(table, cols);
  }
  return cols;
}

function scheduleBackgroundSync(tables: string[]) {
  const run = () => syncDatabaseFromMongo(false, tables).catch(() => {});
  try {
    after(run);
  } catch {
    void run();
  }
}

export async function syncDatabaseFromMongo(force = false, tables?: string[]): Promise<boolean> {
  const staleTables = tables && tables.length > 0 ? tables : [...ALL_SYNC_TABLES];

  if (staleTables.length === 0) {
    return true;
  }

  // Wait for any already in-flight sync covering requested tables first
  const activePromises: Promise<boolean>[] = [];
  const toFetch: string[] = [];
  for (const t of staleTables) {
    if (force) {
      tableSyncInFlight.delete(t);
      toFetch.push(t);
    } else {
      const existing = tableSyncInFlight.get(t);
      if (existing) {
        activePromises.push(existing);
      } else {
        toFetch.push(t);
      }
    }
  }

  if (toFetch.length === 0) {
    const results = await Promise.all(activePromises);
    return results.every(Boolean);
  }

  let batchPromise: Promise<boolean>;
  batchPromise = (async () => {
    try {
      const mdb = await getMongoDb();

      // Fetch all requested collections from MongoDB in parallel
      const fetched = await Promise.all(
        toFetch.map(async (table) => ({
          table,
          docs: await mdb.collection(table).find({}).toArray(),
        }))
      );

      db.pragma("foreign_keys = OFF");

      const applySyncTx = db.transaction((entries: { table: string; docs: any[] }[]) => {
        for (const { table, docs } of entries) {
          // Guard: if MongoDB lms_accounts is completely empty, keep bundled admin/local fallback rows intact
          if (table === "lms_accounts" && (!docs || docs.length === 0)) {
            continue;
          }

          db.prepare(`DELETE FROM ${table}`).run();
          if (docs && docs.length > 0) {
            const tableCols = getCachedTableColumns(table);
            const docKeys = Array.from(
              new Set(docs.flatMap((d) => Object.keys(d).filter((k) => k !== "_id")))
            );
            const keys = tableCols.length > 0
              ? docKeys.filter((k) => tableCols.includes(k))
              : docKeys;

            if (keys.length > 0) {
              const placeholders = keys.map(() => "?").join(", ");
              const stmt = db.prepare(`INSERT OR REPLACE INTO ${table} (${keys.join(", ")}) VALUES (${placeholders})`);
              for (const item of docs) {
                const values = keys.map((k) => (item[k] === undefined ? null : item[k]));
                stmt.run(...values);
              }
            }
          }

          try {
            db.prepare("DELETE FROM sqlite_sequence WHERE name = ?").run(table);
            db.prepare(
              `INSERT INTO sqlite_sequence (name, seq) SELECT ?, COALESCE(MAX(id), 0) FROM ${table}`
            ).run(table);
          } catch {
            // Ignore tables without sqlite_sequence entry
          }
        }
      });

      applySyncTx(fetched);
      db.pragma("foreign_keys = ON");

      const now = Date.now();
      for (const t of toFetch) {
        tableLastSyncAt[t] = now;
      }
      return true;
    } catch (err: any) {
      try {
        db.pragma("foreign_keys = ON");
      } catch {}
      console.warn("MongoDB Atlas sync notice:", err.message);
      return false;
    } finally {
      for (const t of toFetch) {
        tableSyncInFlight.delete(t);
      }
    }
  })();

  for (const t of toFetch) {
    tableSyncInFlight.set(t, batchPromise);
  }

  const results = await Promise.all([...activePromises, batchPromise]);
  return results.every(Boolean);
}

export async function ensureMongoSynced(options?: {
  force?: boolean;
  maxAgeMs?: number;
  tables?: string[];
}): Promise<boolean> {
  if (!process.env.MONGODB_URI && !process.env.VERCEL) {
    return false;
  }
  const force = Boolean(options?.force);
  const maxAgeMs = options?.maxAgeMs ?? 15000;
  const targetTables = options?.tables && options.tables.length > 0 ? options.tables : [...ALL_SYNC_TABLES];

  if (force) {
    return syncDatabaseFromMongo(true, targetTables);
  }

  const now = Date.now();
  const stale = targetTables.filter((t) => !tableLastSyncAt[t] || now - tableLastSyncAt[t] >= maxAgeMs);
  if (stale.length === 0) {
    return true;
  }

  // On cold start: catalog tables that already have bundled seed rows render immediately (0ms) and refresh via after().
  // Auth/submission tables block only on cold start or empty local cache so personal records stay up to date.
  const needsBlockingSync = stale.some((t) => {
    try {
      const row = db.prepare(`SELECT 1 AS ok FROM ${t} LIMIT 1`).get();
      if (!row) return true;
    } catch {
      return true;
    }
    return !CATALOG_SWR_TABLES.has(t) && !tableLastSyncAt[t];
  });

  if (needsBlockingSync) {
    return syncDatabaseFromMongo(false, stale);
  }

  // Mark synced attempt timestamp immediately to avoid redundant background triggers inside maxAgeMs
  for (const t of stale) {
    if (!tableLastSyncAt[t]) {
      tableLastSyncAt[t] = now;
    }
  }
  scheduleBackgroundSync(stale);
  return true;
}

// Ensure case_studies has order_index
try {
  const caseStudiesColumns = db.prepare("PRAGMA table_info(case_studies)").all() as { name: string }[];
  if (!caseStudiesColumns.some(c => c.name === "order_index")) {
    db.exec("ALTER TABLE case_studies ADD COLUMN order_index INTEGER NOT NULL DEFAULT 0");
  }
} catch (e) {
  // table might not exist yet
}

// Ensure assignments has category
try {
  const assignmentColumns = db.prepare("PRAGMA table_info(assignments)").all() as { name: string }[];
  if (!assignmentColumns.some(c => c.name === "category")) {
    db.exec("ALTER TABLE assignments ADD COLUMN category TEXT");
  }
} catch (e) {
  // table might not exist yet
}

// Ensure knowledge_problems has problem_level (Basic | Advance)
try {
  const kpColumns = db.prepare("PRAGMA table_info(knowledge_problems)").all() as { name: string }[];
  if (!kpColumns.some(c => c.name === "problem_level")) {
    db.exec("ALTER TABLE knowledge_problems ADD COLUMN problem_level TEXT");
  }
} catch (e) {
  // table might not exist yet
}

// Ensure password_reset_tokens table exists with account_id and nullable student_id
db.exec(`
  CREATE TABLE IF NOT EXISTS password_reset_tokens (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    account_id INTEGER NOT NULL,
    student_id INTEGER,
    token_hash VARCHAR(128) NOT NULL UNIQUE,
    expires_at DATETIME NOT NULL,
    used_at DATETIME,
    created_at DATETIME NOT NULL,
    FOREIGN KEY(account_id) REFERENCES lms_accounts (id) ON DELETE CASCADE,
    FOREIGN KEY(student_id) REFERENCES students (id) ON DELETE CASCADE
  );
  CREATE INDEX IF NOT EXISTS idx_prt_hash ON password_reset_tokens(token_hash);
`);

// Ensure case_study_submissions table exists
db.exec(`
  CREATE TABLE IF NOT EXISTS case_study_submissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    account_id INTEGER NOT NULL,
    case_study_id INTEGER NOT NULL,
    model_name TEXT NOT NULL,
    problem_type TEXT NOT NULL,
    target_metric TEXT NOT NULL,
    target_score REAL NOT NULL,
    formatted_score TEXT NOT NULL,
    passed_benchmark INTEGER NOT NULL DEFAULT 0,
    rank INTEGER NOT NULL DEFAULT 1,
    metrics_json TEXT NOT NULL,
    created_at DATETIME NOT NULL,
    FOREIGN KEY(account_id) REFERENCES lms_accounts(id),
    FOREIGN KEY(case_study_id) REFERENCES case_studies(id)
  );
`);

// Ensure assignment_submissions table exists for per-student Google Colab notebook copies
db.exec(`
  CREATE TABLE IF NOT EXISTS assignment_submissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    assignment_id INTEGER NOT NULL,
    account_id INTEGER NOT NULL,
    student_name TEXT NOT NULL,
    student_email TEXT NOT NULL,
    colab_file_id TEXT,
    colab_url TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'in_progress',
    notes TEXT,
    score INTEGER,
    feedback TEXT,
    started_at DATETIME NOT NULL,
    submitted_at DATETIME,
    updated_at DATETIME NOT NULL,
    UNIQUE(assignment_id, account_id),
    FOREIGN KEY(assignment_id) REFERENCES assignments(id) ON DELETE CASCADE,
    FOREIGN KEY(account_id) REFERENCES lms_accounts(id) ON DELETE CASCADE
  );
  CREATE INDEX IF NOT EXISTS idx_asgn_sub_account ON assignment_submissions(account_id);
  CREATE INDEX IF NOT EXISTS idx_asgn_sub_assignment ON assignment_submissions(assignment_id);

  CREATE TABLE IF NOT EXISTS app_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at DATETIME NOT NULL
  );

  CREATE TABLE IF NOT EXISTS mcq_shorts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    youtube_url TEXT NOT NULL,
    video_id TEXT NOT NULL,
    description TEXT,
    order_index INTEGER NOT NULL DEFAULT 0,
    created_by_id INTEGER,
    created_at DATETIME NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_mcq_shorts_cat_order ON mcq_shorts(category, order_index, id);

  CREATE TABLE IF NOT EXISTS mcq_short_progress (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    account_id INTEGER NOT NULL,
    short_id INTEGER NOT NULL,
    completed_at DATETIME NOT NULL,
    UNIQUE(account_id, short_id)
  );
  CREATE INDEX IF NOT EXISTS idx_mcq_short_progress_account ON mcq_short_progress(account_id);
`);

// Ensure hot lookup indexes exist for fast SQLite reads on SSR & API routes
try {
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_students_account_id ON students(account_id);
    CREATE INDEX IF NOT EXISTS idx_students_course ON students(course);
    CREATE INDEX IF NOT EXISTS idx_lms_accounts_email ON lms_accounts(email);
    CREATE INDEX IF NOT EXISTS idx_lms_accounts_student_id ON lms_accounts(student_id);
    CREATE INDEX IF NOT EXISTS idx_class_notes_course_order ON class_notes(course, order_index, id);
    CREATE INDEX IF NOT EXISTS idx_assignments_course_order ON assignments(course, order_index, id);
    CREATE INDEX IF NOT EXISTS idx_knowledge_problems_topic ON knowledge_problems(topic);
    CREATE INDEX IF NOT EXISTS idx_user_devices_account_token ON user_devices(account_id, device_token);
    CREATE INDEX IF NOT EXISTS idx_case_study_sub_account ON case_study_submissions(account_id, case_study_id);
  `);
} catch {
  // Ignore if optional tables are not yet initialized
}

export interface StudentRecord {
  id: number;
  student_id: string;
  username: string;
  email: string;
  phone: string;
  course: string;
  start_date: string;
  duration: string;
  is_active: number;
  created_at: string;
  updated_at: string;
  student_type: string;
  account_id?: number | null;
  must_change_password?: number | null;
  is_active_account?: number | null;
}

export interface LMSAccountRecord {
  id: number;
  student_id: number | null;
  email: string;
  password_hash: string;
  role: string;
  must_change_password: number;
  is_active_account: number;
  failed_login_attempts: number;
  locked_until: string | null;
  created_at: string;
  updated_at: string;
  last_login_at: string | null;
  google_id: string | null;
}

export interface UserDeviceRecord {
  id: number;
  account_id: number;
  device_token: string;
  device_name: string;
  device_type: string;
  browser: string | null;
  os: string | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
  last_active_at: string;
}

export interface CaseStudyRecord {
  id: number;
  title: string;
  description: string;
  image_url: string | null;
  dataset_gdrive_url: string;
  sample_submission_gdrive_url: string | null;
  dataset_metadata: string | null;
  min_accuracy_required: string;
  evaluation_metric: string;
  course: string;
  category: string;
  difficulty: string;
  is_active: number;
  created_at: string;
  created_by_id: number | null;
  output_file_url: string | null;
  overview: string | null;
  order_index?: number;
}

export interface AssignmentRecord {
  id: number;
  title: string;
  course: string;
  category?: string | null;
  description: string;
  due_date: string;
  total_points: number;
  resource_link: string | null;
  created_at: string;
  created_by_id: number | null;
  order_index: number;
}

export interface AssignmentSubmissionRecord {
  id: number;
  assignment_id: number;
  account_id: number;
  student_name: string;
  student_email: string;
  colab_file_id: string | null;
  colab_url: string;
  status: string;
  notes: string | null;
  score: number | null;
  feedback: string | null;
  started_at: string;
  submitted_at: string | null;
  updated_at: string;
}

export interface ClassNoteRecord {
  id: number;
  title: string;
  course: string;
  module_name: string | null;
  content: string;
  resource_link: string | null;
  created_at: string;
  created_by_id: number | null;
  pdf_filename: string | null;
  page_count: number;
  file_size_mb: number;
  order_index: number;
}

export interface KnowledgeProblemRecord {
  id: number;
  title: string;
  category: string;
  course: string;
  difficulty: string;
  problem_statement: string;
  constraints: string | null;
  sample_input_output: string | null;
  solution_code: string;
  solution_language: string;
  complexity_analysis: string | null;
  explanation_text: string;
  video_url: string | null;
  video_title: string | null;
  video_duration: string | null;
  created_at: string;
  created_by_id: number | null;
  python_code: string | null;
  sub_section?: string | null;
  problem_level?: string | null;
}

// Queries
export function getAccountByEmail(email: string): LMSAccountRecord | undefined {
  return db
    .prepare("SELECT * FROM lms_accounts WHERE LOWER(email) = LOWER(?)")
    .get(email) as LMSAccountRecord | undefined;
}

export function getAccountById(id: number): LMSAccountRecord | undefined {
  return db
    .prepare("SELECT * FROM lms_accounts WHERE id = ?")
    .get(id) as LMSAccountRecord | undefined;
}

export function getStudentByAccountId(accountId: number): StudentRecord | undefined {
  const account = getAccountById(accountId);
  if (!account || !account.student_id) return undefined;
  return db
    .prepare("SELECT * FROM students WHERE id = ?")
    .get(account.student_id) as StudentRecord | undefined;
}

export function getStudentByEmail(email: string): StudentRecord | undefined {
  return db
    .prepare("SELECT * FROM students WHERE LOWER(email) = LOWER(?)")
    .get(email) as StudentRecord | undefined;
}

export function getStudentByPhone(phone: string): (StudentRecord & { account_id?: number }) | undefined {
  const cleanPhone = phone.replace(/[^0-9]/g, "").slice(-10);
  if (!cleanPhone || cleanPhone.length < 10) return undefined;
  
  const all = db.prepare(`
    SELECT s.*, COALESCE(a.id, a2.id) as account_id
    FROM students s
    LEFT JOIN lms_accounts a ON a.student_id = s.id
    LEFT JOIN lms_accounts a2 ON LOWER(a2.email) = LOWER(s.email) AND a.id IS NULL
  `).all() as (StudentRecord & { account_id?: number })[];
  
  return all.find((s) => (s.phone || "").replace(/[^0-9]/g, "").endsWith(cleanPhone));
}

export function getUserDevices(accountId: number): UserDeviceRecord[] {
  return db
    .prepare("SELECT * FROM user_devices WHERE account_id = ? ORDER BY last_active_at DESC")
    .all(accountId) as UserDeviceRecord[];
}

export function getDeviceByToken(accountId: number, token: string): UserDeviceRecord | undefined {
  return db
    .prepare("SELECT * FROM user_devices WHERE account_id = ? AND device_token = ?")
    .get(accountId, token) as UserDeviceRecord | undefined;
}

export async function registerUserDevice(
  accountId: number,
  token: string,
  name: string,
  type: string,
  browser: string,
  os: string,
  ip: string,
  ua: string
) {
  const now = new Date().toISOString().replace("T", " ").substring(0, 19);
  const result = db
    .prepare(
      `INSERT INTO user_devices (account_id, device_token, device_name, device_type, browser, os, ip_address, user_agent, created_at, last_active_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(accountId, token, name, type, browser, os, ip, ua, now, now);

  await mongoInsert("user_devices", {
    id: Number(result.lastInsertRowid),
    account_id: accountId,
    device_token: token,
    device_name: name,
    device_type: type,
    browser,
    os,
    ip_address: ip,
    user_agent: ua,
    created_at: now,
    last_active_at: now,
  }, false);

  return result;
}

export async function deleteUserDevice(deviceId: number, accountId: number) {
  try {
    await mongoDelete("user_devices", {
      $or: [{ id: Number(deviceId) }, { id: String(deviceId) }],
      account_id: { $in: [Number(accountId), String(accountId)] },
    });
  } catch (err) {
    console.error("MongoDB deleteUserDevice error:", err);
  }
  return db
    .prepare("DELETE FROM user_devices WHERE id = ? AND account_id = ?")
    .run(deviceId, accountId);
}

export async function updateLastActiveDevice(deviceId: number) {
  const existing = db
    .prepare("SELECT last_active_at FROM user_devices WHERE id = ?")
    .get(deviceId) as { last_active_at?: string } | undefined;
  const lastMs = existing?.last_active_at
    ? Date.parse(existing.last_active_at.replace(" ", "T") + "Z")
    : 0;
  if (lastMs && Date.now() - lastMs < 5 * 60 * 1000) {
    return;
  }
  const now = new Date().toISOString().replace("T", " ").substring(0, 19);
  await mongoUpdate("user_devices", { id: deviceId }, { last_active_at: now }, false);
  return db
    .prepare("UPDATE user_devices SET last_active_at = ? WHERE id = ?")
    .run(now, deviceId);
}

export function getAssignments(course?: string): AssignmentRecord[] {
  if (course && course.trim()) {
    const trimmed = course.trim();
    const exact = db
      .prepare("SELECT * FROM assignments WHERE course = ? ORDER BY order_index ASC, id ASC")
      .all(trimmed) as AssignmentRecord[];
    if (exact.length > 0) return exact;

    const loose = db
      .prepare("SELECT * FROM assignments WHERE (LOWER(course) LIKE LOWER(?) OR LOWER(?) LIKE '%' || LOWER(course) || '%') ORDER BY order_index ASC, id ASC")
      .all(`%${trimmed}%`, trimmed) as AssignmentRecord[];
    if (loose.length > 0) return loose;
  }
  return db
    .prepare("SELECT * FROM assignments ORDER BY order_index ASC, id ASC")
    .all() as AssignmentRecord[];
}

export function getAssignmentById(id: number): AssignmentRecord | null {
  const row = db.prepare("SELECT * FROM assignments WHERE id = ?").get(id) as AssignmentRecord | undefined;
  return row || null;
}

export function getAssignmentSubmissionsForAccount(accountId: number): AssignmentSubmissionRecord[] {
  return db
    .prepare("SELECT * FROM assignment_submissions WHERE account_id = ? ORDER BY updated_at DESC")
    .all(accountId) as AssignmentSubmissionRecord[];
}

export function getAssignmentSubmission(assignmentId: number, accountId: number): AssignmentSubmissionRecord | null {
  const row = db
    .prepare("SELECT * FROM assignment_submissions WHERE assignment_id = ? AND account_id = ?")
    .get(assignmentId, accountId) as AssignmentSubmissionRecord | undefined;
  return row || null;
}

export async function upsertStartedAssignmentSubmission(params: {
  assignmentId: number;
  accountId: number;
  studentName: string;
  studentEmail: string;
  colabFileId: string | null;
  colabUrl: string;
}): Promise<AssignmentSubmissionRecord> {
  const existing = getAssignmentSubmission(params.assignmentId, params.accountId);
  const now = new Date().toISOString().replace("T", " ").substring(0, 19);

  if (existing) {
    db.prepare(
      "UPDATE assignment_submissions SET colab_file_id = COALESCE(?, colab_file_id), colab_url = ?, updated_at = ? WHERE id = ?"
    ).run(params.colabFileId, params.colabUrl, now, existing.id);
    const updated = getAssignmentSubmission(params.assignmentId, params.accountId)!;
    if (process.env.MONGODB_URI || process.env.VERCEL) {
      await mongoInsert("assignment_submissions", updated);
    }
    return updated;
  }

  const res = db.prepare(`
    INSERT INTO assignment_submissions (
      assignment_id, account_id, student_name, student_email,
      colab_file_id, colab_url, status, started_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, 'in_progress', ?, ?)
  `).run(
    params.assignmentId,
    params.accountId,
    params.studentName,
    params.studentEmail,
    params.colabFileId,
    params.colabUrl,
    now,
    now
  );

  const created =
    getAssignmentSubmission(params.assignmentId, params.accountId) ||
    ({
      id: Number(res.lastInsertRowid),
      assignment_id: params.assignmentId,
      account_id: params.accountId,
      student_name: params.studentName,
      student_email: params.studentEmail,
      colab_file_id: params.colabFileId,
      colab_url: params.colabUrl,
      status: "in_progress",
      notes: null,
      score: null,
      feedback: null,
      started_at: now,
      submitted_at: null,
      updated_at: now,
    } as AssignmentSubmissionRecord);

  if (process.env.MONGODB_URI || process.env.VERCEL) {
    await mongoInsert("assignment_submissions", created);
  }
  return created;
}

export async function markAssignmentCompleted(params: {
  assignmentId: number;
  accountId: number;
  notes?: string | null;
}): Promise<AssignmentSubmissionRecord | null> {
  const existing = getAssignmentSubmission(params.assignmentId, params.accountId);
  if (!existing) return null;

  const now = new Date().toISOString().replace("T", " ").substring(0, 19);
  const nextStatus = existing.status === "graded" ? "graded" : "submitted";

  db.prepare(`
    UPDATE assignment_submissions
    SET status = ?, notes = COALESCE(?, notes), submitted_at = COALESCE(submitted_at, ?), updated_at = ?
    WHERE id = ?
  `).run(nextStatus, params.notes?.trim() || null, now, now, existing.id);

  const updated = getAssignmentSubmission(params.assignmentId, params.accountId);
  if (updated && (process.env.MONGODB_URI || process.env.VERCEL)) {
    await mongoInsert("assignment_submissions", updated);
  }
  return updated;
}

export function getSubmissionsForAssignment(assignmentId: number): AssignmentSubmissionRecord[] {
  return db
    .prepare("SELECT * FROM assignment_submissions WHERE assignment_id = ? ORDER BY submitted_at DESC, started_at DESC")
    .all(assignmentId) as AssignmentSubmissionRecord[];
}

export function getAssignmentSubmissionCounts(): Record<number, { total: number; submitted: number }> {
  const rows = db
    .prepare(`
      SELECT assignment_id,
             COUNT(*) as total,
             SUM(CASE WHEN status IN ('submitted', 'graded') THEN 1 ELSE 0 END) as submitted
      FROM assignment_submissions
      GROUP BY assignment_id
    `)
    .all() as { assignment_id: number; total: number; submitted: number }[];

  const map: Record<number, { total: number; submitted: number }> = {};
  for (const r of rows) {
    map[r.assignment_id] = { total: Number(r.total) || 0, submitted: Number(r.submitted) || 0 };
  }
  return map;
}

export async function updateAssignmentResourceLink(id: number, resourceLink: string | null) {
  const nextVal = resourceLink?.trim() || null;
  const res = db
    .prepare("UPDATE assignments SET resource_link = ? WHERE id = ?")
    .run(nextVal, id);
  if (process.env.MONGODB_URI || process.env.VERCEL) {
    await mongoUpdate("assignments", { id }, { resource_link: nextVal });
  }
  return res;
}

export async function updateAssignmentCategory(id: number, category: string) {
  const nextCat = category.trim() || "Data Cleaning";
  const res = db
    .prepare("UPDATE assignments SET category = ? WHERE id = ?")
    .run(nextCat, id);
  if (process.env.MONGODB_URI || process.env.VERCEL) {
    await mongoUpdate("assignments", { id }, { category: nextCat });
  }
  return res;
}

export async function gradeAssignmentSubmission(params: {
  submissionId: number;
  score: number | null;
  feedback?: string | null;
}): Promise<AssignmentSubmissionRecord | null> {
  const existing = db
    .prepare("SELECT * FROM assignment_submissions WHERE id = ?")
    .get(params.submissionId) as AssignmentSubmissionRecord | undefined;
  if (!existing) return null;

  const now = new Date().toISOString().replace("T", " ").substring(0, 19);
  db.prepare(`
    UPDATE assignment_submissions
    SET score = ?, feedback = ?, status = 'graded', updated_at = ?
    WHERE id = ?
  `).run(params.score, params.feedback?.trim() || null, now, params.submissionId);

  const updated = db
    .prepare("SELECT * FROM assignment_submissions WHERE id = ?")
    .get(params.submissionId) as AssignmentSubmissionRecord;

  if (updated && (process.env.MONGODB_URI || process.env.VERCEL)) {
    await mongoInsert("assignment_submissions", updated);
  }
  return updated;
}

export function getAppSetting<T = unknown>(key: string): T | null {
  try {
    const row = db
      .prepare("SELECT value FROM app_settings WHERE key = ?")
      .get(key) as { value: string } | undefined;
    if (!row?.value) return null;
    return JSON.parse(row.value) as T;
  } catch {
    return null;
  }
}

export async function setAppSetting(key: string, value: unknown) {
  const now = new Date().toISOString().replace("T", " ").substring(0, 19);
  const serialized = JSON.stringify(value);
  db.prepare(`
    INSERT INTO app_settings (key, value, updated_at)
    VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
  `).run(key, serialized, now);

  if (process.env.MONGODB_URI || process.env.VERCEL) {
    await mongoInsert("app_settings", {
      _id: key,
      key,
      value: serialized,
      updated_at: now,
    });
  }
}

export async function deleteAppSetting(key: string) {
  db.prepare("DELETE FROM app_settings WHERE key = ?").run(key);
  if (process.env.MONGODB_URI || process.env.VERCEL) {
    await mongoDelete("app_settings", { _id: key });
  }
}

export function getClassNotes(course?: string): ClassNoteRecord[] {
  if (course && course.trim()) {
    const trimmed = course.trim();
    const exact = db
      .prepare("SELECT * FROM class_notes WHERE course = ? ORDER BY order_index ASC, id ASC")
      .all(trimmed) as ClassNoteRecord[];
    if (exact.length > 0) return exact;

    const loose = db
      .prepare("SELECT * FROM class_notes WHERE (LOWER(course) LIKE LOWER(?) OR LOWER(?) LIKE '%' || LOWER(course) || '%') ORDER BY order_index ASC, id ASC")
      .all(`%${trimmed}%`, trimmed) as ClassNoteRecord[];
    if (loose.length > 0) return loose;
  }
  return db
    .prepare("SELECT * FROM class_notes ORDER BY order_index ASC, id ASC")
    .all() as ClassNoteRecord[];
}

export function getCaseStudies(course?: string): CaseStudyRecord[] {
  if (course && course.trim()) {
    const trimmed = course.trim();
    const exact = db
      .prepare("SELECT * FROM case_studies WHERE course = ? AND is_active = 1 ORDER BY order_index ASC, id ASC")
      .all(trimmed) as CaseStudyRecord[];
    if (exact.length > 0) return exact;

    const loose = db
      .prepare("SELECT * FROM case_studies WHERE (LOWER(course) LIKE LOWER(?) OR LOWER(?) LIKE '%' || LOWER(course) || '%') AND is_active = 1 ORDER BY order_index ASC, id ASC")
      .all(`%${trimmed}%`, trimmed) as CaseStudyRecord[];
    if (loose.length > 0) return loose;
  }
  return db
    .prepare("SELECT * FROM case_studies WHERE is_active = 1 ORDER BY order_index ASC, id ASC")
    .all() as CaseStudyRecord[];
}

export function getAllCaseStudies(): CaseStudyRecord[] {
  return db
    .prepare("SELECT * FROM case_studies ORDER BY order_index ASC, id ASC")
    .all() as CaseStudyRecord[];
}

export function getCaseStudyById(id: number): CaseStudyRecord | undefined {
  return db
    .prepare("SELECT * FROM case_studies WHERE id = ?")
    .get(id) as CaseStudyRecord | undefined;
}

export function getKnowledgeProblems(category?: string): KnowledgeProblemRecord[] {
  if (category) {
    return db
      .prepare("SELECT * FROM knowledge_problems WHERE category = ? ORDER BY id ASC")
      .all(category) as KnowledgeProblemRecord[];
  }
  return db
    .prepare("SELECT * FROM knowledge_problems ORDER BY id ASC")
    .all() as KnowledgeProblemRecord[];
}

export function getAllStudents(): StudentRecord[] {
  return db
    .prepare(`
      SELECT s.*, 
             COALESCE(a.id, a2.id) as account_id, 
             COALESCE(a.must_change_password, a2.must_change_password, 0) as must_change_password, 
             COALESCE(a.is_active_account, a2.is_active_account, 1) as is_active_account
      FROM students s
      LEFT JOIN lms_accounts a ON a.student_id = s.id
      LEFT JOIN lms_accounts a2 ON LOWER(a2.email) = LOWER(s.email) AND a.id IS NULL
      ORDER BY s.id DESC
    `)
    .all() as StudentRecord[];
}

export function getAccountByGoogleId(googleId: string): LMSAccountRecord | undefined {
  return db
    .prepare("SELECT * FROM lms_accounts WHERE google_id = ?")
    .get(googleId) as LMSAccountRecord | undefined;
}

export async function linkGoogleAccount(accountId: number, googleId: string) {
  const now = new Date().toISOString().replace("T", " ").substring(0, 19);
  await mongoUpdate("lms_accounts", { id: accountId }, { google_id: googleId, updated_at: now });
  return db
    .prepare("UPDATE lms_accounts SET google_id = ?, updated_at = ? WHERE id = ?")
    .run(googleId, now, accountId);
}

export async function updateStudentCourseAndPhone(studentId: number, course: string, phone: string) {
  const now = new Date().toISOString().replace("T", " ").substring(0, 19);
  await mongoUpdate("students", { id: studentId }, { course, phone, updated_at: now });
  return db
    .prepare("UPDATE students SET course = ?, phone = ?, updated_at = ? WHERE id = ?")
    .run(course, phone, now, studentId);
}

export function generateUniqueStudentId(): string {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const numbers = "23456789";
  const allChars = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

  while (true) {
    const chars: string[] = [];
    // 3 guaranteed letters
    for (let i = 0; i < 3; i++) {
      chars.push(letters[crypto.randomInt(0, letters.length)]);
    }
    // 3 guaranteed numbers
    for (let i = 0; i < 3; i++) {
      chars.push(numbers[crypto.randomInt(0, numbers.length)]);
    }
    // 2 random characters
    for (let i = 0; i < 2; i++) {
      chars.push(allChars[crypto.randomInt(0, allChars.length)]);
    }
    // Shuffle
    for (let i = chars.length - 1; i > 0; i--) {
      const j = crypto.randomInt(0, i + 1);
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }

    const candidate = `DD${chars.join("")}`;
    const existing = db.prepare("SELECT id FROM students WHERE student_id = ?").get(candidate);
    if (!existing) {
      return candidate;
    }
  }
}

/**
 * CERTIFICATE ID RULE (Mandatory across all systems):
 * Formula: Certificate ID = student_id + [3-digit random number]
 * e.g., DD4M7K9P2X + 784 = DD4M7K9P2X784
 */
export function generateCertificateId(studentId?: string | null, seed?: string): string {
  const baseId = studentId || "DD8A3F9X2K";
  if (seed) {
    let hash = 0;
    const str = `${baseId}_${seed}`;
    for (let i = 0; i < str.length; i++) {
      hash = (hash * 31 + str.charCodeAt(i)) % 900;
    }
    const num = 100 + Math.abs(hash);
    return `${baseId}${num}`;
  }
  const random3Digits = crypto.randomInt(100, 1000);
  return `${baseId}${random3Digits}`;
}

export async function createGoogleStudentAndAccount(
  googleId: string,
  email: string,
  name: string,
  passwordHash: string
): Promise<{ accountId: number; studentId: number }> {
  const now = new Date().toISOString().replace("T", " ").substring(0, 19);
  const studentCode = generateUniqueStudentId();

  const studentResult = db
    .prepare(
      `INSERT INTO students (
        student_id, username, email, phone, course, start_date, duration,
        is_active, created_at, updated_at, student_type
      ) VALUES (?, ?, ?, 'Pending', 'Data Science & Machine Learning', ?, '3 Months', 1, ?, ?, 'free')`
    )
    .run(studentCode, name || email.split("@")[0], email, now.split(" ")[0], now, now);

  const studentId = Number(studentResult.lastInsertRowid);

  const accountResult = db
    .prepare(
      `INSERT INTO lms_accounts (
        student_id, email, password_hash, role, must_change_password,
        is_active_account, failed_login_attempts, created_at, updated_at, google_id
      ) VALUES (?, ?, ?, 'student', 0, 1, 0, ?, ?, ?)`
    )
    .run(studentId, email, passwordHash, now, now, googleId);

  const accountId = Number(accountResult.lastInsertRowid);

  await mongoInsert("students", {
    id: studentId,
    student_id: studentCode,
    username: name || email.split("@")[0],
    email,
    phone: "Pending",
    course: "Data Science & Machine Learning",
    start_date: now.split(" ")[0],
    duration: "3 Months",
    is_active: 1,
    created_at: now,
    updated_at: now,
    student_type: "free",
  });

  await mongoInsert("lms_accounts", {
    id: accountId,
    student_id: studentId,
    email,
    password_hash: passwordHash,
    role: "student",
    must_change_password: 0,
    is_active_account: 1,
    failed_login_attempts: 0,
    created_at: now,
    updated_at: now,
    google_id: googleId,
  });

  return { accountId, studentId };
}

export async function updateAccountPassword(accountId: number, passwordHash: string): Promise<void> {
  const now = new Date().toISOString().replace("T", " ").substring(0, 19);
  await mongoUpdate("lms_accounts", { id: accountId }, {
    password_hash: passwordHash,
    must_change_password: 0,
    updated_at: now,
  });
  db.prepare(
    "UPDATE lms_accounts SET password_hash = ?, must_change_password = 0, updated_at = ? WHERE id = ?"
  ).run(passwordHash, now, accountId);
  tableLastSyncAt["lms_accounts"] = 0;
}

export interface PasswordResetTokenRecord {
  id: number;
  account_id: number;
  student_id: number | null;
  token_hash: string;
  expires_at: string;
  used_at: string | null;
  created_at: string;
}

export async function createPasswordResetToken(
  accountId: number,
  studentId: number | null,
  tokenHash: string,
  timeoutMinutes = 30
) {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + timeoutMinutes * 60 * 1000);
  const nowStr = now.toISOString().replace("T", " ").substring(0, 19);
  const expiresStr = expiresAt.toISOString().replace("T", " ").substring(0, 19);

  const res = db.prepare(`
    INSERT INTO password_reset_tokens (account_id, student_id, token_hash, expires_at, used_at, created_at)
    VALUES (?, ?, ?, ?, NULL, ?)
  `).run(accountId, studentId || null, tokenHash, expiresStr, nowStr);

  await mongoInsert("password_reset_tokens", {
    id: Number(res.lastInsertRowid),
    account_id: accountId,
    student_id: studentId || null,
    token_hash: tokenHash,
    expires_at: expiresStr,
    used_at: null,
    created_at: nowStr,
  });

  return res;
}

export function getValidPasswordResetToken(tokenHash: string): PasswordResetTokenRecord | undefined {
  const nowStr = new Date().toISOString().replace("T", " ").substring(0, 19);
  return db.prepare(`
    SELECT * FROM password_reset_tokens
    WHERE token_hash = ? AND used_at IS NULL AND datetime(expires_at) > datetime(?)
  `).get(tokenHash, nowStr) as PasswordResetTokenRecord | undefined;
}

export async function markPasswordResetTokenUsed(tokenHash: string) {
  const nowStr = new Date().toISOString().replace("T", " ").substring(0, 19);
  await mongoUpdate("password_reset_tokens", { token_hash: tokenHash }, { used_at: nowStr });
  return db.prepare(`
    UPDATE password_reset_tokens SET used_at = ? WHERE token_hash = ?
  `).run(nowStr, tokenHash);
}

export async function resetAccountPassword(accountId: number, passwordHash: string): Promise<void> {
  const now = new Date().toISOString().replace("T", " ").substring(0, 19);
  await mongoUpdate("lms_accounts", { id: accountId }, {
    password_hash: passwordHash,
    must_change_password: 0,
    failed_login_attempts: 0,
    locked_until: null,
    updated_at: now,
  });
  db.prepare(`
    UPDATE lms_accounts
    SET password_hash = ?, must_change_password = 0, failed_login_attempts = 0, locked_until = NULL, updated_at = ?
    WHERE id = ?
  `).run(passwordHash, now, accountId);
  tableLastSyncAt["lms_accounts"] = 0;
}

export function getAccountByStudentId(studentId: number): LMSAccountRecord | undefined {
  return db.prepare("SELECT * FROM lms_accounts WHERE student_id = ?").get(studentId) as LMSAccountRecord | undefined;
}

export function createAssignment(data: {
  title: string;
  course: string;
  category?: string | null;
  description: string;
  due_date: string;
  total_points: number;
  resource_link?: string | null;
  created_by_id?: number | null;
}) {
  const maxOrder = db.prepare("SELECT MAX(order_index) as max_ord FROM assignments WHERE course = ?").get(data.course) as { max_ord: number | null };
  const nextOrder = (maxOrder?.max_ord ?? 0) + 1;
  const now = new Date().toISOString().replace("T", " ").substring(0, 19);
  const category = data.category?.trim() || "Data Cleaning";

  const res = db.prepare(`
    INSERT INTO assignments (title, course, category, description, due_date, total_points, resource_link, created_at, created_by_id, order_index)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    data.title,
    data.course,
    category,
    data.description,
    data.due_date,
    data.total_points,
    data.resource_link || null,
    now,
    data.created_by_id || null,
    nextOrder
  );

  mongoInsert("assignments", {
    id: Number(res.lastInsertRowid),
    title: data.title,
    course: data.course,
    category,
    description: data.description,
    due_date: data.due_date,
    total_points: data.total_points,
    resource_link: data.resource_link || null,
    created_at: now,
    created_by_id: data.created_by_id || null,
    order_index: nextOrder,
  });

  return res;
}

export function deleteAssignment(id: number) {
  mongoDelete("assignments", { id });
  return db.prepare("DELETE FROM assignments WHERE id = ?").run(id);
}

export function moveAssignment(id: number, direction: "up" | "down", course?: string) {
  let items = db.prepare(
    "SELECT id, order_index FROM assignments " +
    (course && course !== "all" ? "WHERE course = ? " : "") +
    "ORDER BY order_index ASC, id ASC"
  ).all(...(course && course !== "all" ? [course] : [])) as { id: number; order_index: number }[];

  const idx = items.findIndex(it => it.id === id);
  if (idx === -1) return false;

  const targetIdx = direction === "up" ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= items.length) return false;

  const cur = items[idx];
  const target = items[targetIdx];

  db.prepare("UPDATE assignments SET order_index = ? WHERE id = ?").run(target.order_index, cur.id);
  db.prepare("UPDATE assignments SET order_index = ? WHERE id = ?").run(cur.order_index, target.id);
  return true;
}

export async function createClassNote(data: {
  title: string;
  course: string;
  module_name: string;
  content: string;
  resource_link?: string | null;
  pdf_filename?: string | null;
  page_count?: number;
  file_size_mb?: number;
  created_by_id?: number | null;
}) {
  const maxOrder = db.prepare("SELECT MAX(order_index) as max_ord FROM class_notes WHERE course = ?").get(data.course) as { max_ord: number | null };
  const nextOrder = (maxOrder?.max_ord ?? 0) + 1;
  const now = new Date().toISOString().replace("T", " ").substring(0, 19);

  const res = db.prepare(`
    INSERT INTO class_notes (title, course, module_name, content, resource_link, pdf_filename, page_count, file_size_mb, created_at, created_by_id, order_index)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    data.title,
    data.course,
    data.module_name,
    data.content,
    data.resource_link || null,
    data.pdf_filename || null,
    data.page_count || 12,
    data.file_size_mb || 3.5,
    now,
    data.created_by_id || null,
    nextOrder
  );

  await mongoInsert("class_notes", {
    id: Number(res.lastInsertRowid),
    title: data.title,
    course: data.course,
    module_name: data.module_name,
    content: data.content,
    resource_link: data.resource_link || null,
    pdf_filename: data.pdf_filename || null,
    page_count: data.page_count || 12,
    file_size_mb: data.file_size_mb || 3.5,
    created_at: now,
    created_by_id: data.created_by_id || null,
    order_index: nextOrder,
  });

  return res;
}

export async function deleteClassNote(id: number) {
  await mongoDelete("class_notes", { id });
  return db.prepare("DELETE FROM class_notes WHERE id = ?").run(id);
}

export interface McqShortRecord {
  id: number;
  title: string;
  category: string;
  youtube_url: string;
  video_id: string;
  description: string | null;
  order_index: number;
  created_by_id: number | null;
  created_at: string;
}

export function getMcqShorts(category?: string): McqShortRecord[] {
  if (category && category.trim()) {
    return db
      .prepare("SELECT * FROM mcq_shorts WHERE LOWER(category) = LOWER(?) ORDER BY order_index ASC, id DESC")
      .all(category.trim()) as McqShortRecord[];
  }
  return db
    .prepare("SELECT * FROM mcq_shorts ORDER BY order_index ASC, id DESC")
    .all() as McqShortRecord[];
}

export async function createMcqShort(data: {
  title: string;
  category: string;
  youtube_url: string;
  video_id: string;
  description?: string | null;
  created_by_id?: number | null;
}) {
  const maxOrder = db
    .prepare("SELECT MAX(order_index) as max_ord FROM mcq_shorts WHERE LOWER(category) = LOWER(?)")
    .get(data.category) as { max_ord: number | null } | undefined;
  const nextOrder = (maxOrder?.max_ord ?? 0) + 1;
  const now = new Date().toISOString().replace("T", " ").substring(0, 19);

  const res = db
    .prepare(
      `INSERT INTO mcq_shorts (title, category, youtube_url, video_id, description, order_index, created_by_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      data.title,
      data.category,
      data.youtube_url,
      data.video_id,
      data.description || null,
      nextOrder,
      data.created_by_id || null,
      now
    );

  await mongoInsert("mcq_shorts", {
    id: Number(res.lastInsertRowid),
    title: data.title,
    category: data.category,
    youtube_url: data.youtube_url,
    video_id: data.video_id,
    description: data.description || null,
    order_index: nextOrder,
    created_by_id: data.created_by_id || null,
    created_at: now,
  });

  return res;
}

export async function updateMcqShort(
  id: number,
  data: {
    title: string;
    category: string;
    youtube_url: string;
    video_id: string;
    description?: string | null;
  }
) {
  await mongoUpdate(
    "mcq_shorts",
    { id },
    {
      title: data.title,
      category: data.category,
      youtube_url: data.youtube_url,
      video_id: data.video_id,
      description: data.description || null,
    }
  );
  return db
    .prepare(
      `UPDATE mcq_shorts
       SET title = ?, category = ?, youtube_url = ?, video_id = ?, description = ?
       WHERE id = ?`
    )
    .run(data.title, data.category, data.youtube_url, data.video_id, data.description || null, id);
}

export async function deleteMcqShort(id: number) {
  await Promise.all([
    mongoDelete("mcq_shorts", { id }),
    mongoDelete("mcq_short_progress", { short_id: id }),
  ]);
  db.prepare("DELETE FROM mcq_short_progress WHERE short_id = ?").run(id);
  return db.prepare("DELETE FROM mcq_shorts WHERE id = ?").run(id);
}

export function getMcqShortDoneMap(accountId: number): Record<number, string> {
  const rows = db
    .prepare("SELECT short_id, completed_at FROM mcq_short_progress WHERE account_id = ?")
    .all(accountId) as { short_id: number; completed_at: string }[];
  const map: Record<number, string> = {};
  for (const row of rows) {
    map[row.short_id] = row.completed_at;
  }
  return map;
}

export async function setMcqShortDone(accountId: number, shortId: number, done: boolean): Promise<string | null> {
  if (!done) {
    await mongoDelete("mcq_short_progress", { account_id: accountId, short_id: shortId });
    db.prepare("DELETE FROM mcq_short_progress WHERE account_id = ? AND short_id = ?").run(
      accountId,
      shortId
    );
    return null;
  }

  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO mcq_short_progress (account_id, short_id, completed_at)
     VALUES (?, ?, ?)
     ON CONFLICT(account_id, short_id) DO UPDATE SET completed_at = excluded.completed_at`
  ).run(accountId, shortId, now);

  const row = db
    .prepare("SELECT id, completed_at FROM mcq_short_progress WHERE account_id = ? AND short_id = ?")
    .get(accountId, shortId) as { id: number; completed_at: string } | undefined;

  if (row) {
    await mongoDelete("mcq_short_progress", { account_id: accountId, short_id: shortId });
    await mongoInsert("mcq_short_progress", {
      id: row.id,
      account_id: accountId,
      short_id: shortId,
      completed_at: row.completed_at,
    });
    return row.completed_at;
  }
  return now;
}

export async function moveClassNote(id: number, direction: "up" | "down", course?: string) {
  let items = db.prepare(
    "SELECT id, order_index FROM class_notes " +
    (course && course !== "all" ? "WHERE course = ? " : "") +
    "ORDER BY order_index ASC, id ASC"
  ).all(...(course && course !== "all" ? [course] : [])) as { id: number; order_index: number }[];

  const idx = items.findIndex(it => it.id === id);
  if (idx === -1) return false;

  const targetIdx = direction === "up" ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= items.length) return false;

  const cur = items[idx];
  const target = items[targetIdx];

  db.prepare("UPDATE class_notes SET order_index = ? WHERE id = ?").run(target.order_index, cur.id);
  db.prepare("UPDATE class_notes SET order_index = ? WHERE id = ?").run(cur.order_index, target.id);

  await mongoUpdate("class_notes", { id: cur.id }, { order_index: target.order_index }, false);
  await mongoUpdate("class_notes", { id: target.id }, { order_index: cur.order_index }, false);
  return true;
}

export async function updateClassNoteModuleName(id: number, moduleName: string) {
  const nextModule = moduleName.trim() || "General Module";
  const res = db
    .prepare("UPDATE class_notes SET module_name = ? WHERE id = ?")
    .run(nextModule, id);
  await mongoUpdate("class_notes", { id }, { module_name: nextModule }, false);
  tableLastSyncAt["class_notes"] = 0;
  return res;
}

export async function createKnowledgeProblem(data: Partial<KnowledgeProblemRecord>) {
  const now = new Date().toISOString().replace("T", " ").substring(0, 19);
  const info = db.prepare(`
    INSERT INTO knowledge_problems (
      title, category, course, difficulty, problem_statement, constraints,
      sample_input_output, solution_code, solution_language, complexity_analysis,
      explanation_text, video_url, video_title, video_duration, created_at, created_by_id, python_code, sub_section, problem_level
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    data.title,
    data.category,
    data.course || "All Courses",
    data.difficulty || "Medium",
    data.problem_statement,
    data.constraints || null,
    data.sample_input_output || null,
    data.solution_code || "",
    data.solution_language || "python",
    data.complexity_analysis || null,
    data.explanation_text || "",
    data.video_url || null,
    data.video_title || null,
    data.video_duration || null,
    now,
    data.created_by_id || null,
    data.python_code || null,
    data.sub_section || null,
    data.problem_level || null
  );

  const newId = Number(info.lastInsertRowid);
  await mongoInsert("knowledge_problems", {
    id: newId,
    title: data.title,
    category: data.category,
    course: data.course || "All Courses",
    difficulty: data.difficulty || "Medium",
    problem_statement: data.problem_statement,
    constraints: data.constraints || null,
    sample_input_output: data.sample_input_output || null,
    solution_code: data.solution_code || "",
    solution_language: data.solution_language || "python",
    complexity_analysis: data.complexity_analysis || null,
    explanation_text: data.explanation_text || "",
    video_url: data.video_url || null,
    video_title: data.video_title || null,
    video_duration: data.video_duration || null,
    created_at: now,
    created_by_id: data.created_by_id || null,
    python_code: data.python_code || null,
    sub_section: data.sub_section || null,
    problem_level: data.problem_level || null,
  });

  tableLastSyncAt["knowledge_problems"] = 0;
  return newId;
}

export async function updateKnowledgeProblem(id: number, data: Partial<KnowledgeProblemRecord>) {
  await mongoUpdate("knowledge_problems", { id }, {
    ...data,
  });

  tableLastSyncAt["knowledge_problems"] = 0;

  return db.prepare(`
    UPDATE knowledge_problems SET
      title = ?, category = ?, course = ?, difficulty = ?, problem_statement = ?,
      constraints = ?, sample_input_output = ?, solution_code = ?, solution_language = ?,
      complexity_analysis = ?, explanation_text = ?, video_url = ?, video_title = ?,
      video_duration = ?, python_code = ?, sub_section = ?, problem_level = ?
    WHERE id = ?
  `).run(
    data.title,
    data.category,
    data.course,
    data.difficulty,
    data.problem_statement,
    data.constraints || null,
    data.sample_input_output || null,
    data.solution_code || "",
    data.solution_language || "python",
    data.complexity_analysis || null,
    data.explanation_text || "",
    data.video_url || null,
    data.video_title || null,
    data.video_duration || null,
    data.python_code || null,
    data.sub_section || null,
    data.problem_level || null,
    id
  );
}

export async function deleteKnowledgeProblem(id: number) {
  await mongoDelete("knowledge_problems", { id });
  tableLastSyncAt["knowledge_problems"] = 0;
  return db.prepare("DELETE FROM knowledge_problems WHERE id = ?").run(id);
}

export function getKnowledgeProblemById(id: number): KnowledgeProblemRecord | undefined {
  return db.prepare("SELECT * FROM knowledge_problems WHERE id = ?").get(id) as KnowledgeProblemRecord | undefined;
}

export async function toggleStudentStatus(id: number): Promise<boolean> {
  const cur = db.prepare("SELECT is_active FROM students WHERE id = ?").get(id) as { is_active: number } | undefined;
  if (!cur) return false;
  const newStatus = cur.is_active === 1 ? 0 : 1;
  await mongoUpdate("students", { id }, { is_active: newStatus });
  db.prepare("UPDATE students SET is_active = ? WHERE id = ?").run(newStatus, id);
  return true;
}

export async function deleteStudent(id: number): Promise<boolean> {
  const student = db.prepare("SELECT * FROM students WHERE id = ?").get(id) as StudentRecord | undefined;
  if (!student) return false;

  const accounts = db.prepare(`
    SELECT id FROM lms_accounts
    WHERE (student_id = ? OR LOWER(email) = LOWER(?)) AND role != 'admin'
  `).all(id, student.email) as { id: number }[];
  const accountIds = accounts.map((a) => a.id);

  // Sync deletion to MongoDB Atlas first so production fails loudly before mutating /tmp
  await mongoDelete("students", { id });
  await mongoDeleteMany("lms_accounts", { student_id: id });
  if (accountIds.length > 0) {
    await mongoDeleteMany("user_devices", { account_id: { $in: accountIds } });
    await mongoDeleteMany("case_study_submissions", { account_id: { $in: accountIds } });
  }
  await mongoDeleteMany("password_reset_tokens", { student_id: id });

  const transaction = db.transaction((studentId: number) => {
    for (const acc of accounts) {
      db.prepare("DELETE FROM case_study_submissions WHERE account_id = ?").run(acc.id);
      db.prepare("DELETE FROM user_devices WHERE account_id = ?").run(acc.id);
      db.prepare("DELETE FROM password_reset_tokens WHERE account_id = ?").run(acc.id);
      db.prepare("DELETE FROM lms_accounts WHERE id = ?").run(acc.id);
    }

    db.prepare("DELETE FROM password_reset_tokens WHERE student_id = ?").run(studentId);
    db.prepare("DELETE FROM students WHERE id = ?").run(studentId);
  });

  transaction(id);
  return true;
}

export async function createCaseStudy(data: {
  title: string;
  description: string;
  image_url?: string | null;
  dataset_gdrive_url: string;
  sample_submission_gdrive_url?: string | null;
  output_file_url?: string | null;
  dataset_metadata?: string | null;
  min_accuracy_required: string;
  evaluation_metric: string;
  course: string;
  category?: string | null;
  difficulty?: string | null;
  created_by_id: number;
  overview?: string | null;
}) {
  const now = new Date().toISOString().replace("T", " ").substring(0, 19);
  const maxOrder = db.prepare("SELECT MAX(order_index) as max_ord FROM case_studies WHERE course = ?").get(data.course) as { max_ord: number | null };
  const nextOrder = (maxOrder?.max_ord ?? 0) + 1;

  const stmt = db.prepare(`
    INSERT INTO case_studies (
      title, description, image_url, dataset_gdrive_url, sample_submission_gdrive_url,
      output_file_url, dataset_metadata, min_accuracy_required, evaluation_metric,
      course, category, difficulty, is_active, created_at, created_by_id, overview, order_index
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)
  `);

  const info = stmt.run(
    data.title,
    data.description,
    data.image_url || "/images/ecommerce-churn-banner.jpg",
    data.dataset_gdrive_url,
    data.sample_submission_gdrive_url || null,
    data.output_file_url || null,
    data.dataset_metadata || null,
    data.min_accuracy_required,
    data.evaluation_metric,
    data.course,
    data.category || "Classification",
    data.difficulty || "Intermediate",
    now,
    data.created_by_id,
    data.overview || null,
    nextOrder
  );

  const newId = Number(info.lastInsertRowid);
  await mongoInsert("case_studies", {
    id: newId,
    title: data.title,
    description: data.description,
    image_url: data.image_url || "/images/ecommerce-churn-banner.jpg",
    dataset_gdrive_url: data.dataset_gdrive_url,
    sample_submission_gdrive_url: data.sample_submission_gdrive_url || null,
    output_file_url: data.output_file_url || null,
    dataset_metadata: data.dataset_metadata || null,
    min_accuracy_required: data.min_accuracy_required,
    evaluation_metric: data.evaluation_metric,
    course: data.course,
    category: data.category || "Classification",
    difficulty: data.difficulty || "Intermediate",
    is_active: 1,
    created_at: now,
    created_by_id: data.created_by_id,
    overview: data.overview || null,
    order_index: nextOrder,
  });

  return newId;
}

export async function deleteCaseStudy(id: number) {
  await mongoDelete("case_studies", { id });
  await mongoDeleteMany("case_study_submissions", { case_study_id: id });

  const deleteSubmissions = db.prepare("DELETE FROM case_study_submissions WHERE case_study_id = ?");
  const deleteCase = db.prepare("DELETE FROM case_studies WHERE id = ?");

  const transaction = db.transaction((caseId: number) => {
    deleteSubmissions.run(caseId);
    return deleteCase.run(caseId);
  });

  return transaction(id);
}

export async function moveCaseStudy(id: number, direction: "up" | "down", course?: string) {
  let items = db.prepare(
    "SELECT id, order_index FROM case_studies " +
    (course && course !== "all" ? "WHERE course = ? " : "") +
    "ORDER BY order_index ASC, id ASC"
  ).all(...(course && course !== "all" ? [course] : [])) as { id: number; order_index: number }[];

  const idx = items.findIndex(it => it.id === id);
  if (idx === -1) return false;

  const targetIdx = direction === "up" ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= items.length) return false;

  const cur = items[idx];
  const target = items[targetIdx];

  await mongoUpdate("case_studies", { id: cur.id }, { order_index: target.order_index }, false);
  await mongoUpdate("case_studies", { id: target.id }, { order_index: cur.order_index }, false);

  db.prepare("UPDATE case_studies SET order_index = ? WHERE id = ?").run(target.order_index, cur.id);
  db.prepare("UPDATE case_studies SET order_index = ? WHERE id = ?").run(cur.order_index, target.id);
  return true;
}

export interface CaseStudySubmissionRecord {
  id: number;
  account_id: number;
  case_study_id: number;
  model_name: string;
  problem_type: string;
  target_metric: string;
  target_score: number;
  formatted_score: string;
  passed_benchmark: number;
  rank: number;
  metrics_json: string;
  created_at: string;
}

export function saveCaseStudySubmission(data: {
  account_id: number;
  case_study_id: number;
  model_name: string;
  problem_type: string;
  target_metric: string;
  target_score: number;
  formatted_score: string;
  passed_benchmark: boolean;
  rank: number;
  metrics_json: string;
}) {
  const now = new Date().toISOString().replace("T", " ").substring(0, 19);
  const res = db.prepare(`
    INSERT INTO case_study_submissions (
      account_id, case_study_id, model_name, problem_type,
      target_metric, target_score, formatted_score, passed_benchmark,
      rank, metrics_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    data.account_id,
    data.case_study_id,
    data.model_name,
    data.problem_type,
    data.target_metric,
    data.target_score,
    data.formatted_score,
    data.passed_benchmark ? 1 : 0,
    data.rank,
    data.metrics_json,
    now
  );

  mongoInsert("case_study_submissions", {
    id: Number(res.lastInsertRowid),
    ...data,
    passed_benchmark: data.passed_benchmark ? 1 : 0,
    created_at: now,
  });

  return res;
}

export function getUserCaseStudySubmissions(accountId: number): CaseStudySubmissionRecord[] {
  return db.prepare(`
    SELECT * FROM case_study_submissions
    WHERE account_id = ?
    ORDER BY id DESC
  `).all(accountId) as CaseStudySubmissionRecord[];
}

export interface EarnedCaseStudyCertificate {
  case_study_id: number;
  case_study_title: string;
  course: string;
  domain: string;
  target_metric: string;
  target_score: number;
  formatted_score: string;
  score_display: string;
  passed_benchmark: number;
  attempts_count: number;
  issue_date: string;
  created_at: string;
}

export function getUserEarnedCaseStudyCertificates(accountId: number): EarnedCaseStudyCertificate[] {
  const submissions = db.prepare(`
    SELECT * FROM case_study_submissions
    WHERE account_id = ?
    ORDER BY id ASC
  `).all(accountId) as CaseStudySubmissionRecord[];

  if (!submissions || submissions.length === 0) return [];

  const caseStudies = db.prepare(`
    SELECT id, title, course, evaluation_metric, min_accuracy_required
    FROM case_studies
  `).all() as CaseStudyRecord[];

  const csMap = new Map<number, CaseStudyRecord>();
  for (const cs of caseStudies) {
    csMap.set(cs.id, cs);
  }

  // Group submissions by case_study_id and determine best / overwritten benchmark score
  const map = new Map<number, {
    bestSub: CaseStudySubmissionRecord;
    attemptsCount: number;
    cs: CaseStudyRecord | undefined;
  }>();

  for (const sub of submissions) {
    const existing = map.get(sub.case_study_id);
    if (!existing) {
      map.set(sub.case_study_id, {
        bestSub: sub,
        attemptsCount: 1,
        cs: csMap.get(sub.case_study_id),
      });
    } else {
      existing.attemptsCount += 1;
      const currentBest = existing.bestSub;

      const newPassed = Boolean(sub.passed_benchmark);
      const oldPassed = Boolean(currentBest.passed_benchmark);

      const metric = (sub.target_metric || "").toLowerCase();
      const lowerIsBetter = ["error", "loss", "mae", "mse", "rmse", "mape"].some((kw) =>
        metric.includes(kw)
      );

      const normalize = (val: number, m: string) => {
        const ml = m.toLowerCase();
        if (
          val > 1 &&
          (ml.includes("accuracy") ||
            ml.includes("f1") ||
            ml.includes("precision") ||
            ml.includes("recall") ||
            ml.includes("auc") ||
            ml.includes("roc"))
        ) {
          return val / 100;
        }
        return val;
      };

      const normNew = normalize(sub.target_score, sub.target_metric || "");
      const normOld = normalize(currentBest.target_score, currentBest.target_metric || "");

      let isHigher = false;
      if (lowerIsBetter) {
        isHigher = normNew < normOld;
      } else {
        isHigher = normNew > normOld;
      }

      if (newPassed && !oldPassed) {
        existing.bestSub = sub;
      } else if (!newPassed && oldPassed) {
        // Keep old passing attempt
      } else if (isHigher) {
        // Achieved higher score than previous benchmark -> overwrite!
        existing.bestSub = sub;
      } else if (normNew === normOld) {
        // Equal score -> take latest
        existing.bestSub = sub;
      }
    }
  }

  const result: EarnedCaseStudyCertificate[] = [];
  for (const [csId, item] of map.entries()) {
    const { bestSub, attemptsCount, cs } = item;
    const title = cs?.title || `Case Study #${csId}`;
    const course = cs?.course || "Data Science & Machine Learning";

    let scoreDisplay = bestSub.formatted_score || String(bestSub.target_score);
    const metric = bestSub.target_metric || cs?.evaluation_metric || "Accuracy";
    if (!scoreDisplay.toLowerCase().includes(metric.toLowerCase())) {
      scoreDisplay = `${scoreDisplay} ${metric}`;
    }
    if (!scoreDisplay.toLowerCase().includes("benchmark")) {
      scoreDisplay = `${scoreDisplay} Benchmark`;
    }

    let issueDate = "Recently";
    try {
      const d = new Date(bestSub.created_at);
      if (!isNaN(d.getTime())) {
        issueDate = d.toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
          year: "numeric",
        });
      }
    } catch {}

    result.push({
      case_study_id: csId,
      case_study_title: title,
      course,
      domain: course,
      target_metric: metric,
      target_score: bestSub.target_score,
      formatted_score: bestSub.formatted_score,
      score_display: scoreDisplay,
      passed_benchmark: bestSub.passed_benchmark,
      attempts_count: attemptsCount,
      issue_date: issueDate,
      created_at: bestSub.created_at,
    });
  }

  result.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  return result;
}

export function getCaseStudyLeaderboard(caseStudyId: number) {
  return db.prepare(`
    SELECT 
      css.*,
      COALESCE(s.username, a.email) as user_name
    FROM case_study_submissions css
    JOIN lms_accounts a ON css.account_id = a.id
    LEFT JOIN students s ON a.student_id = s.id
    WHERE css.case_study_id = ?
    ORDER BY css.id DESC
  `).all(caseStudyId);
}

export async function updateCaseStudy(id: number, data: Partial<CaseStudyRecord>) {
  const numId = Number(id);
  let current = getCaseStudyById(numId);
  if (!current) {
    await ensureMongoSynced({ tables: ["case_studies"], maxAgeMs: 5000 });
    current = getCaseStudyById(numId);
  }

  // Filter out any undefined fields so MongoDB receives a clean valid $set document
  const mongoSet: Record<string, any> = {};
  for (const [k, v] of Object.entries(data)) {
    if (v !== undefined) {
      mongoSet[k] = v;
    }
  }

  if (Object.keys(mongoSet).length > 0) {
    await mongoUpdate("case_studies", { id: numId }, mongoSet, true);
  }

  // Force cache invalidation so next read pulls fresh data from cloud
  tableLastSyncAt["case_studies"] = 0;

  if (current) {
    return db.prepare(`
      UPDATE case_studies SET
        title = ?,
        description = ?,
        image_url = ?,
        dataset_gdrive_url = ?,
        sample_submission_gdrive_url = ?,
        output_file_url = ?,
        dataset_metadata = ?,
        min_accuracy_required = ?,
        evaluation_metric = ?,
        course = ?,
        category = ?,
        difficulty = ?,
        overview = ?
      WHERE id = ?
    `).run(
      data.title !== undefined ? data.title : current.title,
      data.description !== undefined ? data.description : current.description,
      data.image_url !== undefined ? data.image_url : current.image_url,
      data.dataset_gdrive_url !== undefined ? data.dataset_gdrive_url : current.dataset_gdrive_url,
      data.sample_submission_gdrive_url !== undefined ? data.sample_submission_gdrive_url : current.sample_submission_gdrive_url,
      data.output_file_url !== undefined ? data.output_file_url : current.output_file_url,
      data.dataset_metadata !== undefined ? data.dataset_metadata : current.dataset_metadata,
      data.min_accuracy_required !== undefined ? data.min_accuracy_required : current.min_accuracy_required,
      data.evaluation_metric !== undefined ? data.evaluation_metric : current.evaluation_metric,
      data.course !== undefined ? data.course : current.course,
      data.category !== undefined ? data.category : current.category,
      data.difficulty !== undefined ? data.difficulty : current.difficulty,
      data.overview !== undefined ? data.overview : current.overview,
      numId
    );
  }

  return true;
}


