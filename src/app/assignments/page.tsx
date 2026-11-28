import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { getAssignments } from "@/lib/db";

export default async function AssignmentsPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.needsOnboarding) {
    redirect("/onboarding");
  }

  const { account, student } = session;
  if (account.role === "admin") {
    redirect("/admin/assignments");
  }

  const course = student?.course || "Data Science & Machine Learning";
  const assignments = getAssignments(course);

  function formatDueDate(dateStr?: string) {
    if (!dateStr) return "TBD";
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString("en-GB", {
        weekday: "long",
        day: "2-digit",
        month: "long",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="h3 fw-bold text-dark mb-1">Assignments &amp; Projects</h1>
          <p className="text-muted mb-0">
            Practical tasks, submission portals, and evaluations for <strong>{course}</strong>.
          </p>
        </div>
        <Link href="/dashboard" className="btn btn-secondary-datadrix">
          <i className="bi bi-arrow-left me-1"></i> Back to Dashboard
        </Link>
      </div>

      {assignments.length > 0 ? (
        <div className="row g-4">
          {assignments.map((a, index) => (
            <div key={a.id} className="col-12">
              <div className="card border shadow-sm rounded-4 p-4">
                <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-2 mb-3">
                  <div>
                    <span className="badge bg-primary-subtle text-primary border border-primary-subtle mb-2">
                      Assignment #{index + 1}
                    </span>
                    <h2 className="h5 fw-bold text-dark mb-1">{a.title}</h2>
                    <div className="text-muted small">
                      <i className="bi bi-calendar3 me-1"></i> Due:{" "}
                      <strong className="text-dark">{formatDueDate(a.due_date)}</strong>
                    </div>
                  </div>
                  <div className="text-md-end">
                    <span className="badge bg-light text-dark border px-3 py-2 fs-6">
                      <i className="bi bi-award me-1 text-primary"></i> {a.total_points} Points
                    </span>
                  </div>
                </div>

                <div className="border-top pt-3 mt-1">
                  <h3 className="h6 fw-semibold text-secondary mb-2">Instructions &amp; Requirements</h3>
                  <p className="text-muted mb-3" style={{ whiteSpace: "pre-line" }}>
                    {a.description}
                  </p>
                </div>

                {a.resource_link && (
                  <div className="d-flex gap-2 mt-2">
                    <a
                      href={a.resource_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-1"
                    >
                      <i className="bi bi-box-arrow-up-right"></i>
                      <span>Open Starter Code / Resources</span>
                    </a>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card border shadow-sm rounded-4 p-5 text-center">
          <div
            className="mx-auto mb-3 text-primary bg-light p-3 rounded-circle d-flex align-items-center justify-content-center"
            style={{ width: "64px", height: "64px" }}
          >
            <i className="bi bi-clipboard2-check fs-2"></i>
          </div>
          <h2 className="h5 fw-bold text-dark">No assignments available yet</h2>
          <p className="text-muted small mx-auto" style={{ maxWidth: "500px" }}>
            You are up to date! Assignments are unlocked sequentially as each lecture topic is delivered by your instructor. Check back after your next class session.
          </p>
          <div className="mt-3">
            <Link
              href="/my-course"
              className="btn btn-primary-datadrix d-inline-block"
              style={{ width: "auto" }}
            >
              <i className="bi bi-journal-text me-1"></i> Review Course Roadmap
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
