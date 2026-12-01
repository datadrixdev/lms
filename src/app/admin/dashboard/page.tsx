import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import {
  db,
  StudentRecord,
  AssignmentRecord,
  ClassNoteRecord,
  KnowledgeProblemRecord,
  ensureMongoSynced,
} from "@/lib/db";

function formatDateMed(dateStr: string | null | undefined): string {
  if (!dateStr) return "";
  const parts = dateStr.split(" ")[0].split("-");
  if (parts.length === 3) {
    const year = parts[0];
    const monthIndex = parseInt(parts[1], 10) - 1;
    const day = parts[2].padStart(2, "0");
    const months = [
      "Jan", "Feb", "Mar", "Apr", "May", "Jun",
      "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
    ];
    if (months[monthIndex]) {
      return `${months[monthIndex]} ${day}, ${year}`;
    }
  }
  return dateStr;
}

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function AdminDashboardPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  if (session.account.role !== "admin") {
    redirect("/dashboard");
  }

  const { account, student } = session;

  await ensureMongoSynced({
    tables: ["students", "assignments", "class_notes", "knowledge_problems", "case_studies", "lms_accounts"],
    maxAgeMs: 60000,
  });

  // Exact Python database queries
  const studentsCount = (
    db.prepare("SELECT COUNT(*) as count FROM students").get() as { count: number }
  ).count;
  const assignmentsCount = (
    db.prepare("SELECT COUNT(*) as count FROM assignments").get() as { count: number }
  ).count;
  const notesCount = (
    db.prepare("SELECT COUNT(*) as count FROM class_notes").get() as { count: number }
  ).count;
  const problemsCount = (
    db.prepare("SELECT COUNT(*) as count FROM knowledge_problems").get() as { count: number }
  ).count;

  const recentStudents = db
    .prepare("SELECT * FROM students ORDER BY created_at DESC, id DESC LIMIT 5")
    .all() as StudentRecord[];

  const recentAssignments = db
    .prepare("SELECT * FROM assignments ORDER BY created_at DESC, id DESC LIMIT 5")
    .all() as AssignmentRecord[];

  const recentNotes = db
    .prepare("SELECT * FROM class_notes ORDER BY created_at DESC, id DESC LIMIT 5")
    .all() as ClassNoteRecord[];

  const recentProblems = db
    .prepare("SELECT * FROM knowledge_problems ORDER BY created_at DESC, id DESC LIMIT 5")
    .all() as KnowledgeProblemRecord[];

  const displayName = student?.username || account.email.split("@")[0].toUpperCase();

  return (
    <div>
      {/* Admin Header */}
      <div className="welcome-banner mb-4">
        <div>
          <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
            <h1 className="welcome-title mb-0">Datadrix Admin Portal</h1>
            <span
              className="badge bg-primary text-white rounded-pill px-2.5 py-1"
              style={{ fontSize: "0.725rem", fontWeight: 700, letterSpacing: "0.04em" }}
            >
              ACADEMIC ADMINISTRATION
            </span>
          </div>
          <p className="welcome-subtitle mb-2">
            Centralized academic administration, assignment publishing, and student enrollment controls.
          </p>
          <div className="welcome-meta-chips">
            <div className="meta-chip">
              <i className="bi bi-shield-check text-primary"></i>
              <span>
                Logged in as: <strong>{displayName}</strong>
              </span>
            </div>
            <div className="meta-chip">
              <i className="bi bi-envelope text-primary"></i>
              <span>{account.email}</span>
            </div>
            <div
              className="meta-chip"
              style={{ backgroundColor: "#ecfdf5", color: "#047857", borderColor: "#a7f3d0" }}
            >
              <i className="bi bi-patch-check-fill"></i>
              <span>Session: Active Administrator</span>
            </div>
          </div>
        </div>
      </div>

      {/* Academic Operations & Option Hub (Comprehensive 4-Card Control Center) */}
      <div className="card border shadow-sm rounded-4 mb-4">
        <div className="card-header bg-white border-bottom p-3">
          <h2 className="h6 fw-bold text-dark mb-0 d-flex align-items-center gap-2">
            <i className="bi bi-grid-3x3-gap-fill text-primary"></i>
            Administrative Operations &amp; Academic Controls
          </h2>
        </div>
        <div className="card-body p-3">
          <div className="row g-3">
            {/* Option Card 1: Assignment Management */}
            <div className="col-md-6 col-xl-3">
              <div className="p-3 bg-light rounded-3 border h-100 d-flex flex-column justify-content-between">
                <div className="d-flex align-items-center gap-2.5 mb-3">
                  <div
                    className="rounded-3 p-2 d-flex align-items-center justify-content-center"
                    style={{
                      backgroundColor: "#eff6ff",
                      color: "#2563eb",
                      width: "40px",
                      height: "40px",
                      fontSize: "1.15rem",
                    }}
                  >
                    <i className="bi bi-clipboard-data-fill"></i>
                  </div>
                  <div>
                    <h3 className="fs-6 fw-bold text-dark mb-0">Assignments</h3>
                    <small className="text-muted">{assignmentsCount} Published Items</small>
                  </div>
                </div>
                <div className="d-flex gap-2 mt-auto">
                  <Link href="/assignments" className="btn btn-sm btn-primary flex-fill fw-semibold">
                    <i className="bi bi-plus-circle me-1"></i> Add
                  </Link>
                  <Link href="/assignments" className="btn btn-sm btn-outline-secondary flex-fill fw-semibold">
                    View All
                  </Link>
                </div>
              </div>
            </div>

            {/* Option Card 2: Class Notes & Study Decks */}
            <div className="col-md-6 col-xl-3">
              <div className="p-3 bg-light rounded-3 border h-100 d-flex flex-column justify-content-between">
                <div className="d-flex align-items-center gap-2.5 mb-3">
                  <div
                    className="rounded-3 p-2 d-flex align-items-center justify-content-center"
                    style={{
                      backgroundColor: "#f5f3ff",
                      color: "#7c3aed",
                      width: "40px",
                      height: "40px",
                      fontSize: "1.15rem",
                    }}
                  >
                    <i className="bi bi-file-earmark-slides-fill"></i>
                  </div>
                  <div>
                    <h3 className="fs-6 fw-bold text-dark mb-0">Class Notes</h3>
                    <small className="text-muted">{notesCount} Uploaded</small>
                  </div>
                </div>
                <div className="d-flex gap-2 mt-auto">
                  <Link href="/learning-materials" className="btn btn-sm btn-primary flex-fill fw-semibold">
                    <i className="bi bi-file-earmark-plus me-1"></i> Add
                  </Link>
                  <Link
                    href="/learning-materials"
                    className="btn btn-sm btn-outline-secondary flex-fill fw-semibold"
                  >
                    View All
                  </Link>
                </div>
              </div>
            </div>

            {/* Option Card 3: Student Enrollment & Professional Accounts */}
            <div className="col-md-6 col-xl-3">
              <div className="p-3 bg-light rounded-3 border h-100 d-flex flex-column justify-content-between">
                <div className="d-flex align-items-center gap-2.5 mb-3">
                  <div
                    className="rounded-3 p-2 d-flex align-items-center justify-content-center"
                    style={{
                      backgroundColor: "#ecfdf5",
                      color: "#059669",
                      width: "40px",
                      height: "40px",
                      fontSize: "1.15rem",
                    }}
                  >
                    <i className="bi bi-person-lines-fill"></i>
                  </div>
                  <div>
                    <h3 className="fs-6 fw-bold text-dark mb-0">Professional Users</h3>
                    <small className="text-muted">{studentsCount} Total Students</small>
                  </div>
                </div>
                <div className="d-flex gap-2 mt-auto">
                  <Link
                    href="/admin/students/register"
                    className="btn btn-sm btn-primary flex-fill fw-semibold"
                  >
                    <i className="bi bi-person-plus-fill me-1"></i> Add
                  </Link>
                  <Link
                    href="/admin/students"
                    className="btn btn-sm btn-outline-secondary flex-fill fw-semibold"
                  >
                    View All
                  </Link>
                </div>
              </div>
            </div>

            {/* Option Card 4: Knowledge Hub Arena */}
            <div className="col-md-6 col-xl-3">
              <div className="p-3 bg-light rounded-3 border h-100 d-flex flex-column justify-content-between">
                <div className="d-flex align-items-center gap-2.5 mb-3">
                  <div
                    className="rounded-3 p-2 d-flex align-items-center justify-content-center"
                    style={{
                      backgroundColor: "#eff6ff",
                      color: "#2563eb",
                      width: "40px",
                      height: "40px",
                      fontSize: "1.15rem",
                    }}
                  >
                    <i className="bi bi-lightbulb-fill"></i>
                  </div>
                  <div>
                    <h3 className="fs-6 fw-bold text-dark mb-0">Knowledge Hub</h3>
                    <small className="text-muted">{problemsCount} Challenges</small>
                  </div>
                </div>
                <div className="d-flex gap-2 mt-auto">
                  <Link href="/admin/knowledge-hub/add" className="btn btn-sm btn-primary flex-fill fw-semibold">
                    <i className="bi bi-plus-circle me-1"></i> Add
                  </Link>
                  <Link href="/admin/knowledge-hub" className="btn btn-sm btn-outline-secondary flex-fill fw-semibold">
                    View All
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Data Sections: Assignments & Students */}
      <div className="row g-4 mb-4">
        {/* Recent Assignments */}
        <div className="col-lg-6">
          <div className="card border shadow-sm rounded-4 h-100">
            <div className="card-header bg-white border-bottom p-3 d-flex justify-content-between align-items-center">
              <h2 className="h6 fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                <i className="bi bi-clipboard-check text-primary"></i>
                Active Assignments &amp; Problem Sets
              </h2>
              <Link href="/assignments" className="btn btn-sm btn-outline-secondary">
                View All
              </Link>
            </div>
            <div className="card-body p-0">
              {recentAssignments && recentAssignments.length > 0 ? (
                <div className="list-group list-group-flush">
                  {recentAssignments.map((a) => (
                    <div key={a.id} className="list-group-item p-3 d-flex justify-content-between align-items-center">
                      <div className="pe-2">
                        <div className="fw-semibold text-dark">{a.title}</div>
                        <small className="text-muted d-block mt-0.5">
                          <span className="badge bg-primary-subtle text-primary border border-primary-subtle py-0">
                            {a.course}
                          </span>
                          {" \u2022 "}Due: {formatDateMed(a.due_date)}
                        </small>
                      </div>
                      <span className="badge bg-light text-dark border flex-shrink-0">
                        {a.total_points} pts
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-4 text-center text-muted">
                  <i className="bi bi-clipboard-x fs-2 text-secondary mb-2 d-block"></i>
                  <p className="mb-2">No assignments published yet.</p>
                  <Link href="/assignments" className="btn btn-sm btn-outline-primary">
                    Publish First Assignment
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Recent Registered Students */}
        <div className="col-lg-6">
          <div className="card border shadow-sm rounded-4 h-100">
            <div className="card-header bg-white border-bottom p-3 d-flex justify-content-between align-items-center">
              <h2 className="h6 fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                <i className="bi bi-people text-primary"></i>
                Recent Enrolled Students
              </h2>
              <Link href="/admin/students" className="btn btn-sm btn-outline-secondary">
                View All
              </Link>
            </div>
            <div className="card-body p-0">
              {recentStudents && recentStudents.length > 0 ? (
                <div className="list-group list-group-flush">
                  {recentStudents.map((s) => {
                    const isProfessional = s.student_type === "professional";
                    return (
                      <div key={s.id} className="list-group-item p-3 d-flex justify-content-between align-items-center">
                        <div className="pe-2">
                          <div className="fw-semibold text-dark">
                            {s.username} <small className="text-muted">({s.student_id})</small>
                          </div>
                          <small className="text-muted d-block mt-0.5">
                            {s.email} &bull;{" "}
                            <span className="badge bg-light text-secondary border py-0">{s.course}</span>
                            {isProfessional ? (
                              <span className="badge badge-professional-plan py-0 ms-1">
                                <svg
                                  className="crown-icon me-1"
                                  viewBox="0 0 24 24"
                                  width="12"
                                  height="12"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  style={{ verticalAlign: "-0.15em" }}
                                >
                                  <path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14" />
                                </svg>
                                Professional Plan
                              </span>
                            ) : (
                              <span className="badge badge-free-plan py-0 ms-1">
                                <i className="bi bi-gift-fill me-1"></i>Free Plan ( Limited Access )
                              </span>
                            )}
                          </small>
                        </div>
                        {s.is_active ? (
                          <span className="badge bg-success-subtle text-success border border-success-subtle flex-shrink-0">
                            Active
                          </span>
                        ) : (
                          <span className="badge bg-danger-subtle text-danger border border-danger-subtle flex-shrink-0">
                            Disabled
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-4 text-center text-muted">
                  <p className="mb-0">No registered students found.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Class Notes Row */}
      {recentNotes && recentNotes.length > 0 && (
        <div className="card border shadow-sm rounded-4 mb-4">
          <div className="card-header bg-white border-bottom p-3 d-flex justify-content-between align-items-center">
            <h2 className="h6 fw-bold text-dark mb-0 d-flex align-items-center gap-2">
              <i className="bi bi-file-earmark-text text-primary"></i>
              Recently Uploaded Class Lecture Notes
            </h2>
            <Link href="/learning-materials" className="btn btn-sm btn-outline-secondary">
              View All
            </Link>
          </div>
          <div className="card-body p-0">
            <div className="list-group list-group-flush">
              {recentNotes.map((n) => (
                <div
                  key={n.id}
                  className="list-group-item p-3 d-flex justify-content-between align-items-center flex-wrap gap-2"
                >
                  <div>
                    <div className="fw-semibold text-dark">{n.title}</div>
                    <small className="text-muted">
                      <span className="badge bg-info-subtle text-info border border-info-subtle py-0">
                        {n.course}
                      </span>
                      {" \u2022 "}{n.module_name}{" \u2022 "}Published: {formatDateMed(n.created_at)}
                    </small>
                  </div>
                  {n.resource_link && (
                    <a
                      href={n.resource_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-sm btn-outline-primary"
                    >
                      <i className="bi bi-eye me-1"></i> View Deck
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Recent Competition Challenges Row */}
      {recentProblems && recentProblems.length > 0 && (
        <div className="card border shadow-sm rounded-4 mb-4">
          <div className="card-header bg-white border-bottom p-3 d-flex justify-content-between align-items-center">
            <h2 className="h6 fw-bold text-dark mb-0 d-flex align-items-center gap-2">
              <i className="bi bi-lightbulb-fill text-primary"></i>
              Recent Knowledge Hub Challenges
            </h2>
            <div className="d-flex gap-2">
              <Link href="/admin/knowledge-hub/add" className="btn btn-sm btn-primary-datadrix">
                <i className="bi bi-plus-circle me-1"></i> Add Problem
              </Link>
              <Link href="/admin/knowledge-hub" className="btn btn-sm btn-outline-secondary">
                View All
              </Link>
            </div>
          </div>
          <div className="card-body p-0">
            <div className="list-group list-group-flush">
              {recentProblems.map((p) => (
                <div
                  key={p.id}
                  className="list-group-item p-3 d-flex justify-content-between align-items-center flex-wrap gap-2"
                >
                  <div>
                    <div className="d-flex align-items-center gap-2 mb-1">
                      <span className="fw-semibold text-dark">{p.title}</span>
                      {p.difficulty === "Easy" ? (
                        <span className="badge bg-success-subtle text-success border border-success-subtle py-0">
                          Easy
                        </span>
                      ) : p.difficulty === "Medium" ? (
                        <span className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle py-0">
                          Medium
                        </span>
                      ) : (
                        <span className="badge bg-danger-subtle text-danger border border-danger-subtle py-0">
                          Hard
                        </span>
                      )}
                    </div>
                    <small className="text-muted">
                      <span className="badge bg-primary-subtle text-primary border border-primary-subtle py-0">
                        {p.category}
                      </span>
                      {" \u2022 "}{p.course}{" \u2022 "}Language: {(p.solution_language || "python").toUpperCase()}
                    </small>
                  </div>
                  <div className="d-flex align-items-center gap-2">
                    {p.video_url && (
                      <span className="badge bg-danger-subtle text-danger border border-danger-subtle py-1 px-2">
                        <i className="bi bi-play-circle-fill me-1"></i>Video
                      </span>
                    )}
                    <Link href={`/admin/knowledge-hub/${p.id}/edit`} className="btn btn-sm btn-outline-primary">
                      <i className="bi bi-pencil-square me-1"></i> Edit
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
