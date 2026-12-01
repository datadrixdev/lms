"use client";

import { useState } from "react";
import Link from "next/link";
import { AssignmentRecord, AssignmentSubmissionRecord } from "@/lib/db";
import { withBasePath } from "@/lib/basePath";

interface AssignmentsClientProps {
  assignments: AssignmentRecord[];
  initialSubmissions: AssignmentSubmissionRecord[];
  course: string;
}

function hasValidGoogleNotebookLink(url?: string | null): boolean {
  if (!url) return false;
  return (
    /colab\.research\.google\.com\/drive\//i.test(url) ||
    /drive\.google\.com\/file\/d\//i.test(url) ||
    /drive\.google\.com\/open\?id=/i.test(url) ||
    /^[a-zA-Z0-9_-]{20,}$/.test(url.trim())
  );
}

export default function AssignmentsClient({
  assignments,
  initialSubmissions,
  course,
}: AssignmentsClientProps) {
  const PAGE_SIZE = 5;
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [submissionsMap, setSubmissionsMap] = useState<Record<number, AssignmentSubmissionRecord>>(() => {
    const map: Record<number, AssignmentSubmissionRecord> = {};
    for (const sub of initialSubmissions) {
      map[sub.assignment_id] = sub;
    }
    return map;
  });

  const [startingId, setStartingId] = useState<number | null>(null);
  const [completingId, setCompletingId] = useState<number | null>(null);
  const [confirmCompleteId, setConfirmCompleteId] = useState<number | null>(null);
  const [notesByAssignment, setNotesByAssignment] = useState<Record<number, string>>({});
  const [errorByAssignment, setErrorByAssignment] = useState<Record<number, string>>({});
  const [noticeByAssignment, setNoticeByAssignment] = useState<Record<number, string>>({});

  const totalPages = Math.ceil(assignments.length / PAGE_SIZE) || 1;
  const paginatedAssignments = assignments.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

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

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    document.getElementById("assignmentsWrapper")?.scrollIntoView({ behavior: "smooth" });
  };

  async function handleStartColab(assignmentId: number) {
    setStartingId(assignmentId);
    setErrorByAssignment((prev) => ({ ...prev, [assignmentId]: "" }));
    setNoticeByAssignment((prev) => ({ ...prev, [assignmentId]: "" }));

    try {
      const res = await fetch(withBasePath("/api/assignments/start-colab"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assignmentId }),
      });
      const data = await res.json();

      if (!res.ok) {
        setErrorByAssignment((prev) => ({
          ...prev,
          [assignmentId]: data.error || "Unable to create your personal Google Colab copy.",
        }));
        return;
      }

      if (data.submission) {
        setSubmissionsMap((prev) => ({
          ...prev,
          [assignmentId]: data.submission,
        }));
      }

      if (data.colabUrl) {
        const win = window.open(data.colabUrl, "_blank", "noopener,noreferrer");
        setNoticeByAssignment((prev) => ({
          ...prev,
          [assignmentId]: win
            ? "Your separate Google Colab notebook copy is ready and opened in a new tab."
            : "Your separate Google Colab copy is ready! Click \"Open My Google Colab Copy\" below.",
        }));
      }
    } catch {
      setErrorByAssignment((prev) => ({
        ...prev,
        [assignmentId]: "Network error while creating your Google Colab notebook copy.",
      }));
    } finally {
      setStartingId(null);
    }
  }

  async function handleMarkCompleted(assignmentId: number) {
    setCompletingId(assignmentId);
    setErrorByAssignment((prev) => ({ ...prev, [assignmentId]: "" }));
    setNoticeByAssignment((prev) => ({ ...prev, [assignmentId]: "" }));

    try {
      const res = await fetch(withBasePath("/api/assignments/complete"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assignmentId,
          notes: notesByAssignment[assignmentId] || "",
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setErrorByAssignment((prev) => ({
          ...prev,
          [assignmentId]: data.error || "Unable to mark assignment as completed.",
        }));
        return;
      }

      if (data.submission) {
        setSubmissionsMap((prev) => ({
          ...prev,
          [assignmentId]: data.submission,
        }));
      }
      setConfirmCompleteId(null);
      setNoticeByAssignment((prev) => ({
        ...prev,
        [assignmentId]: "Assignment submitted! Your separate Google Colab copy has been recorded for review.",
      }));
    } catch {
      setErrorByAssignment((prev) => ({
        ...prev,
        [assignmentId]: "Network error while submitting assignment.",
      }));
    } finally {
      setCompletingId(null);
    }
  }

  return (
    <div id="assignmentsWrapper">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h1 className="h3 fw-bold text-dark mb-1">Assignments &amp; Projects</h1>
          <p className="text-muted mb-0">
            Practical Google Colab notebooks, personal copies, and evaluations for <strong>{course}</strong>.
          </p>
        </div>
        <Link href="/dashboard" className="btn btn-secondary-datadrix">
          <i className="bi bi-arrow-left me-1"></i> Back to Dashboard
        </Link>
      </div>

      {assignments.length > 0 ? (
        <>
          <div className="row g-3 g-md-4 mb-4">
            {paginatedAssignments.map((a, index) => {
              const globalIndex = (currentPage - 1) * PAGE_SIZE + index + 1;
              const sub = submissionsMap[a.id];
              const isColabTemplate = hasValidGoogleNotebookLink(a.resource_link);
              const isCompleted = sub?.status === "submitted" || sub?.status === "graded";
              const isInProgress = sub?.status === "in_progress";
              const isStarting = startingId === a.id;
              const isCompleting = completingId === a.id;
              const cardError = errorByAssignment[a.id];
              const cardNotice = noticeByAssignment[a.id];

              return (
                <div key={a.id} className="col-12">
                  <div className="card border shadow-sm rounded-4 p-3 p-sm-4 bg-white">
                    <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-2 mb-3">
                      <div>
                        <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                          <span className="badge bg-primary-subtle text-primary border border-primary-subtle">
                            Assignment #{globalIndex}
                          </span>
                          {sub?.status === "graded" ? (
                            <span className="badge bg-success text-white">
                              <i className="bi bi-patch-check-fill me-1"></i>
                              Graded{sub.score !== null ? `: ${sub.score}/${a.total_points}` : ""}
                            </span>
                          ) : isCompleted ? (
                            <span className="badge bg-success-subtle text-success border border-success-subtle">
                              <i className="bi bi-check-circle-fill me-1"></i> Completed &amp; Submitted
                            </span>
                          ) : isInProgress ? (
                            <span className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle">
                              <i className="bi bi-journal-code me-1"></i> Personal Colab Copy Active
                            </span>
                          ) : null}
                        </div>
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

                    {cardError && (
                      <div className="alert alert-danger py-2 px-3 small mb-3 d-flex align-items-start gap-2">
                        <i className="bi bi-exclamation-triangle-fill mt-0.5 flex-shrink-0"></i>
                        <span>{cardError}</span>
                      </div>
                    )}

                    {cardNotice && (
                      <div className="alert alert-success py-2 px-3 small mb-3 d-flex align-items-start gap-2">
                        <i className="bi bi-check-circle-fill mt-0.5 flex-shrink-0"></i>
                        <span>{cardNotice}</span>
                      </div>
                    )}

                    {sub?.feedback && (
                      <div className="alert alert-info py-2 px-3 small mb-3">
                        <div className="fw-semibold text-dark mb-0.5">
                          <i className="bi bi-chat-left-text me-1 text-primary"></i> Instructor Feedback
                        </div>
                        <div className="text-secondary">{sub.feedback}</div>
                      </div>
                    )}

                    {/* Google Colab Notebook Workflow */}
                    <div className="border-top pt-3 mt-1">
                      <div className="d-flex flex-column flex-sm-row flex-wrap align-items-stretch align-items-sm-center gap-2">
                        {isColabTemplate ? (
                          sub?.colab_url ? (
                            <>
                              <a
                                href={sub.colab_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn btn-sm btn-warning fw-semibold text-dark d-inline-flex align-items-center justify-content-center gap-2 px-3 py-2 rounded-3 shadow-xs"
                              >
                                <i className="bi bi-filetype-py"></i>
                                <span>
                                  {isCompleted
                                    ? "Open My Submitted Google Colab"
                                    : "Open My Google Colab Copy"}
                                </span>
                                <i className="bi bi-box-arrow-up-right small"></i>
                              </a>

                              {!isCompleted && (
                                <button
                                  type="button"
                                  className="btn btn-sm btn-success fw-semibold d-inline-flex align-items-center justify-content-center gap-2 px-3 py-2 rounded-3 shadow-xs"
                                  onClick={() =>
                                    setConfirmCompleteId((prev) => (prev === a.id ? null : a.id))
                                  }
                                >
                                  <i className="bi bi-check2-circle"></i>
                                  <span>Mark Completed &amp; Submit</span>
                                </button>
                              )}
                            </>
                          ) : (
                            <button
                              type="button"
                              disabled={isStarting}
                              onClick={() => handleStartColab(a.id)}
                              className="btn btn-sm btn-warning fw-semibold text-dark d-inline-flex align-items-center justify-content-center gap-2 px-3 py-2 rounded-3 shadow-xs"
                            >
                              {isStarting ? (
                                <>
                                  <span
                                    className="spinner-border spinner-border-sm"
                                    role="status"
                                    aria-hidden="true"
                                  ></span>
                                  <span>Creating Your Colab Copy...</span>
                                </>
                              ) : (
                                <>
                                  <i className="bi bi-filetype-py"></i>
                                  <span>Start Assignment in Google Colab</span>
                                  <i className="bi bi-box-arrow-up-right small"></i>
                                </>
                              )}
                            </button>
                          )
                        ) : a.resource_link ? (
                          <a
                            href={a.resource_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-sm btn-outline-primary d-inline-flex align-items-center justify-content-center gap-2 px-3 py-2 rounded-3"
                          >
                            <i className="bi bi-journal-code"></i>
                            <span>Open Assignment Resource</span>
                            <i className="bi bi-box-arrow-up-right small"></i>
                          </a>
                        ) : (
                          <span className="text-muted small fst-italic">
                            <i className="bi bi-hourglass-split me-1"></i>
                            Google Colab template notebook not attached yet.
                          </span>
                        )}
                      </div>

                      {isColabTemplate && !sub && (
                        <div className="form-text mt-2">
                          <i className="bi bi-shield-check text-success me-1"></i>
                          Clicking above creates your own isolated copy in Google Colab so your work stays separate from the master template.
                        </div>
                      )}

                      {confirmCompleteId === a.id && !isCompleted && (
                        <div className="mt-3 p-3 bg-light rounded-3 border">
                          <label className="form-label small fw-semibold text-dark mb-1">
                            Optional Submission Notes
                          </label>
                          <textarea
                            rows={2}
                            className="form-control form-control-sm mb-2"
                            placeholder="Add any remarks or summary about your Colab work (optional)..."
                            value={notesByAssignment[a.id] || ""}
                            onChange={(e) =>
                              setNotesByAssignment((prev) => ({
                                ...prev,
                                [a.id]: e.target.value,
                              }))
                            }
                          />
                          <div className="d-flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={isCompleting}
                              onClick={() => handleMarkCompleted(a.id)}
                              className="btn btn-sm btn-success fw-semibold px-3"
                            >
                              {isCompleting ? "Submitting..." : "Confirm & Submit Assignment"}
                            </button>
                            <button
                              type="button"
                              disabled={isCompleting}
                              onClick={() => setConfirmCompleteId(null)}
                              className="btn btn-sm btn-outline-secondary"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="d-flex flex-column flex-sm-row justify-content-between align-items-center gap-3 py-3 px-4 bg-white border rounded-4 shadow-sm mb-5">
              <div className="text-muted small">
                Showing <span className="fw-semibold text-dark">{(currentPage - 1) * PAGE_SIZE + 1}</span> to{" "}
                <span className="fw-semibold text-dark">
                  {Math.min(currentPage * PAGE_SIZE, assignments.length)}
                </span>{" "}
                of <span className="fw-semibold text-dark">{assignments.length}</span> assignments
              </div>
              <div className="d-flex align-items-center gap-1.5">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary px-2.5 py-1 d-flex align-items-center gap-1"
                  disabled={currentPage === 1}
                  onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
                >
                  <i className="bi bi-chevron-left"></i>
                  <span className="d-none d-sm-inline">Previous</span>
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    className={`btn btn-sm px-3 py-1 fw-semibold ${
                      currentPage === pageNum
                        ? "btn-primary-datadrix text-white shadow-xs"
                        : "btn-outline-light text-dark border"
                    }`}
                    onClick={() => handlePageChange(pageNum)}
                  >
                    {pageNum}
                  </button>
                ))}

                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary px-2.5 py-1 d-flex align-items-center gap-1"
                  disabled={currentPage === totalPages}
                  onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
                >
                  <span className="d-none d-sm-inline">Next</span>
                  <i className="bi bi-chevron-right"></i>
                </button>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="card border shadow-sm rounded-4 p-5 text-center bg-white">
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
