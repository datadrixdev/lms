"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AssignmentRecord, AssignmentSubmissionRecord } from "@/lib/db";
import { withBasePath } from "@/lib/basePath";
import { ASSIGNMENT_CATEGORIES, resolveAssignmentCategory } from "@/app/assignments/categories";

interface DriveStatusInfo {
  configured: boolean;
  mode: "oauth" | "service_account" | "none";
  connectedEmail: string | null;
  serviceAccountEmail: string | null;
  oauthClientReady: boolean;
}

interface AssignmentsListClientProps {
  initialAssignments: AssignmentRecord[];
  initialSubmissionCounts: Record<number, { total: number; submitted: number }>;
  initialDriveStatus: DriveStatusInfo;
  driveBannerSuccess?: boolean;
  driveBannerError?: string | null;
  courses: string[];
  initialCourse?: string;
}

export default function AssignmentsListClient({
  initialAssignments,
  initialSubmissionCounts,
  initialDriveStatus,
  driveBannerSuccess = false,
  driveBannerError = null,
  courses,
  initialCourse = "all",
}: AssignmentsListClientProps) {
  const router = useRouter();
  const [selectedCourse, setSelectedCourse] = useState(initialCourse);
  const [assignments, setAssignments] = useState(initialAssignments);
  const [submissionCounts] = useState(initialSubmissionCounts);
  const [driveStatus, setDriveStatus] = useState<DriveStatusInfo>(initialDriveStatus);
  const [disconnectingDrive, setDisconnectingDrive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [highlightedId, setHighlightedId] = useState<number | null>(null);
  const highlightTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Edit Master Colab Template URL Modal State
  const [editingTemplate, setEditingTemplate] = useState<AssignmentRecord | null>(null);
  const [templateInput, setTemplateInput] = useState("");
  const [savingTemplate, setSavingTemplate] = useState(false);

  // Student Copies / Submissions Modal State
  const [reviewAssignment, setReviewAssignment] = useState<AssignmentRecord | null>(null);
  const [submissionsList, setSubmissionsList] = useState<AssignmentSubmissionRecord[]>([]);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);
  const [gradeInputs, setGradeInputs] = useState<Record<number, { score: string; feedback: string }>>({});
  const [savingGradeId, setSavingGradeId] = useState<number | null>(null);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    };
  }, []);

  const filteredAssignments =
    selectedCourse === "all"
      ? assignments
      : assignments.filter((a) => a.course === selectedCourse);

  async function handleMove(id: number, direction: "up" | "down") {
    setLoading(true);
    setHighlightedId(id);
    if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);

    try {
      await fetch(withBasePath("/api/admin/assignments"), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, direction, course: selectedCourse }),
      });
      router.refresh();
      const items = [...filteredAssignments];
      const idx = items.findIndex((it) => it.id === id);
      const targetIdx = direction === "up" ? idx - 1 : idx + 1;
      if (idx !== -1 && targetIdx >= 0 && targetIdx < items.length) {
        const tempOrder = items[idx].order_index;
        items[idx].order_index = items[targetIdx].order_index;
        items[targetIdx].order_index = tempOrder;
        const tempItem = items[idx];
        items[idx] = items[targetIdx];
        items[targetIdx] = tempItem;
        setAssignments([...items]);
      }

      highlightTimerRef.current = setTimeout(() => {
        setHighlightedId(null);
      }, 2500);
    } catch {
      setHighlightedId(null);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: number, title: string) {
    if (!confirm(`Are you sure you want to delete assignment "${title}"?`)) return;
    setLoading(true);
    try {
      await fetch(withBasePath(`/api/admin/assignments?id=${id}`), { method: "DELETE" });
      setAssignments((prev) => prev.filter((a) => a.id !== id));
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  function openTemplateEditor(a: AssignmentRecord) {
    setEditingTemplate(a);
    setTemplateInput(a.resource_link || "");
  }

  async function handleSaveTemplate(e: React.FormEvent) {
    e.preventDefault();
    if (!editingTemplate) return;
    setSavingTemplate(true);
    try {
      const res = await fetch(withBasePath("/api/admin/assignments"), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_resource_link",
          id: editingTemplate.id,
          resource_link: templateInput.trim() || null,
        }),
      });
      if (res.ok) {
        const nextUrl = templateInput.trim() || null;
        setAssignments((prev) =>
          prev.map((a) => (a.id === editingTemplate.id ? { ...a, resource_link: nextUrl } : a))
        );
        setEditingTemplate(null);
        router.refresh();
      }
    } finally {
      setSavingTemplate(false);
    }
  }

  async function handleCategoryChange(assignmentId: number, nextCategory: string) {
    setAssignments((prev) =>
      prev.map((a) => (a.id === assignmentId ? { ...a, category: nextCategory } : a))
    );
    await fetch(withBasePath("/api/admin/assignments"), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update_category",
        id: assignmentId,
        category: nextCategory,
      }),
    });
    router.refresh();
  }

  async function openSubmissionsModal(a: AssignmentRecord) {
    setReviewAssignment(a);
    setLoadingSubmissions(true);
    setSubmissionsList([]);
    try {
      const res = await fetch(withBasePath(`/api/admin/assignments?assignmentId=${a.id}`));
      const data = await res.json();
      if (res.ok && Array.isArray(data.submissions)) {
        setSubmissionsList(data.submissions);
        const inputs: Record<number, { score: string; feedback: string }> = {};
        for (const s of data.submissions as AssignmentSubmissionRecord[]) {
          inputs[s.id] = {
            score: s.score !== null && s.score !== undefined ? String(s.score) : "",
            feedback: s.feedback || "",
          };
        }
        setGradeInputs(inputs);
      }
    } finally {
      setLoadingSubmissions(false);
    }
  }

  async function handleSaveGrade(submissionId: number) {
    const input = gradeInputs[submissionId];
    if (!input) return;
    setSavingGradeId(submissionId);
    try {
      const res = await fetch(withBasePath("/api/admin/assignments"), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "grade_submission",
          submissionId,
          score: input.score,
          feedback: input.feedback,
        }),
      });
      const data = await res.json();
      if (res.ok && data.submission) {
        setSubmissionsList((prev) =>
          prev.map((s) => (s.id === submissionId ? data.submission : s))
        );
      }
    } finally {
      setSavingGradeId(null);
    }
  }

  async function handleDisconnectDrive() {
    if (!confirm("Disconnect the connected @gmail.com Google Drive account?")) return;
    setDisconnectingDrive(true);
    try {
      const res = await fetch(withBasePath("/api/admin/assignments/drive-connect"), {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok && data.driveStatus) {
        setDriveStatus(data.driveStatus);
      }
    } finally {
      setDisconnectingDrive(false);
    }
  }

  return (
    <div>
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3 mb-4">
        <div>
          <h1 className="h3 fw-bold text-dark mb-1">Course Assignments &amp; Google Colab Copies</h1>
          <p className="text-muted mb-0">
            Attach a Master Google Colab template per assignment and review each student&apos;s personal notebook copy.
          </p>
        </div>
        <div className="d-flex gap-2">
          <Link href="/admin/dashboard" className="btn btn-secondary-datadrix">
            <i className="bi bi-arrow-left me-1"></i> Dashboard
          </Link>
          <Link href="/admin/assignments/add" className="btn btn-primary-datadrix">
            <i className="bi bi-plus-circle me-1"></i> Add Assignment
          </Link>
        </div>
      </div>

      {driveBannerSuccess && (
        <div className="alert alert-success border rounded-4 py-2.5 px-3.5 small mb-3">
          <i className="bi bi-check-circle-fill me-2"></i>
          Google Drive connected successfully! Student Colab copies will now clone using your free Google Drive storage.
        </div>
      )}

      {driveBannerError && (
        <div className="alert alert-danger border rounded-4 py-2.5 px-3.5 small mb-3">
          <i className="bi bi-exclamation-triangle-fill me-2"></i>
          {driveBannerError}
        </div>
      )}

      {/* Google Drive Auto-Clone Status Notice */}
      {driveStatus.mode === "oauth" ? (
        <div className="alert alert-success border rounded-4 d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-3 mb-4 py-3 px-3.5 small">
          <div>
            <div className="fw-semibold text-dark">
              <i className="bi bi-check-circle-fill text-success me-2"></i>
              Free Google Drive Connected ({driveStatus.connectedEmail})
            </div>
            <div className="text-secondary mt-0.5">
              Student Colab copies will automatically clone into folder{" "}
              <strong>Datadrix LMS Student Colab Copies</strong> using your free 15 GB Drive quota. Make sure your Master Colab links are accessible by{" "}
              <code>{driveStatus.connectedEmail}</code>.
            </div>
          </div>
          <div className="d-flex align-items-center gap-2 flex-shrink-0">
            <a
              href={withBasePath("/api/admin/assignments/drive-connect")}
              className="btn btn-sm btn-outline-success fw-semibold"
            >
              <i className="bi bi-arrow-repeat me-1"></i> Switch Account
            </a>
            <button
              type="button"
              disabled={disconnectingDrive}
              onClick={handleDisconnectDrive}
              className="btn btn-sm btn-outline-danger"
            >
              {disconnectingDrive ? "Disconnecting..." : "Disconnect"}
            </button>
          </div>
        </div>
      ) : (
        <div className="alert alert-warning border rounded-4 d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-3 mb-4 py-3 px-3.5 small">
          <div>
            <div className="fw-semibold text-dark mb-1">
              <i className="bi bi-google text-primary me-2"></i>
              Connect Free @gmail.com Google Drive (Recommended — $0)
            </div>
            <div className="text-secondary">
              {driveStatus.mode === "service_account" ? (
                <>
                  Service Account <code>{driveStatus.serviceAccountEmail}</code> has <strong>0 GB</strong> personal Drive quota (requires a paid Workspace Shared Drive). Click{" "}
                  <strong>Connect Google Drive</strong> once to use your free 15 GB <code>@gmail.com</code> storage instead.
                </>
              ) : (
                <>
                  Click <strong>Connect Google Drive</strong> once to let the LMS clone per-student Colab notebooks into your own free Google Drive.
                </>
              )}
            </div>
          </div>
          {driveStatus.oauthClientReady && (
            <a
              href={withBasePath("/api/admin/assignments/drive-connect")}
              className="btn btn-sm btn-primary-datadrix fw-semibold flex-shrink-0 px-3 py-2"
            >
              <i className="bi bi-google me-1.5"></i> Connect Google Drive (@gmail.com)
            </a>
          )}
        </div>
      )}

      {/* Course Filter Navigation Tabs */}
      <div className="card border shadow-sm rounded-4 p-3 bg-white mb-4">
        <div className="d-flex flex-wrap gap-2 align-items-center">
          <span className="text-muted small fw-semibold me-2">
            <i className="bi bi-funnel me-1 text-primary"></i> Filter Course Track:
          </span>
          <button
            type="button"
            onClick={() => setSelectedCourse("all")}
            className={`btn btn-sm ${
              selectedCourse === "all"
                ? "btn-primary text-white"
                : "btn-outline-secondary bg-white text-dark"
            } rounded-pill px-3 fw-medium`}
          >
            All Courses
          </button>
          {courses.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setSelectedCourse(c)}
              className={`btn btn-sm ${
                selectedCourse === c
                  ? "btn-primary text-white"
                  : "btn-outline-secondary bg-white text-dark"
              } rounded-pill px-3 fw-medium`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="card border shadow-sm rounded-4 overflow-hidden">
        <div className="card-header bg-white border-bottom p-3 d-flex justify-content-between align-items-center">
          <div>
            <span className="fw-semibold text-dark">
              {selectedCourse && selectedCourse !== "all"
                ? `${selectedCourse} Assignments`
                : "All Published Assignments"}
            </span>
            <span className="badge bg-secondary-subtle text-secondary ms-2">
              {filteredAssignments.length} items
            </span>
          </div>
          {selectedCourse && selectedCourse !== "all" && (
            <button
              type="button"
              onClick={() => setSelectedCourse("all")}
              className="btn btn-sm btn-link text-decoration-none py-0"
            >
              Show All Tracks
            </button>
          )}
        </div>

        {filteredAssignments.length > 0 ? (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0" id="assignmentsTable">
              <thead className="table-light">
                <tr>
                  <th style={{ width: "155px" }} className="text-center">
                    Pattern Order
                  </th>
                  <th>Title &amp; Problem Statement</th>
                  <th>Course</th>
                  <th>Category Tile</th>
                  <th>Master Colab</th>
                  <th>Student Copies</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody id="assignmentsTbody">
                {filteredAssignments.map((a, idx) => {
                  const counts = submissionCounts[a.id] || { total: 0, submitted: 0 };
                  const currentCategory = resolveAssignmentCategory(a);
                  return (
                    <tr
                      key={a.id}
                      className={`assignment-table-row ${
                        highlightedId === a.id ? "row-reorder-highlight" : ""
                      }`}
                    >
                      <td className="text-center">
                        <div className="d-inline-flex align-items-center gap-2">
                          <span
                            className="badge font-monospace pattern-order-badge bg-primary-subtle text-primary border border-primary-subtle"
                            title={`Pattern Order #${a.order_index}`}
                          >
                            #{a.order_index}
                          </span>
                          <div className="btn-group btn-group-sm" role="group" aria-label="Pattern Reordering">
                            <button
                              type="button"
                              disabled={idx === 0 || loading}
                              onClick={() => handleMove(a.id, "up")}
                              className="btn btn-sm btn-outline-secondary py-0 px-1.5"
                              title="Move Up in Pattern"
                            >
                              <i className="bi bi-chevron-up"></i>
                            </button>
                            <button
                              type="button"
                              disabled={idx === filteredAssignments.length - 1 || loading}
                              onClick={() => handleMove(a.id, "down")}
                              className="btn btn-sm btn-outline-secondary py-0 px-1.5"
                              title="Move Down in Pattern"
                            >
                              <i className="bi bi-chevron-down"></i>
                            </button>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="fw-semibold text-dark">{a.title}</div>
                        <small className="text-muted d-block text-truncate" style={{ maxWidth: "280px" }}>
                          {a.description}
                        </small>
                      </td>
                      <td>
                        <span className="badge bg-light text-dark border">{a.course}</span>
                      </td>
                      <td>
                        <select
                          className="form-select form-select-sm"
                          style={{ minWidth: "185px" }}
                          value={currentCategory}
                          onChange={(e) => handleCategoryChange(a.id, e.target.value)}
                          aria-label={`Category for ${a.title}`}
                        >
                          {ASSIGNMENT_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <button
                          type="button"
                          onClick={() => openTemplateEditor(a)}
                          className={`btn btn-sm ${
                            a.resource_link ? "btn-outline-warning text-dark" : "btn-outline-secondary"
                          }`}
                        >
                          <i className="bi bi-filetype-py me-1"></i>
                          {a.resource_link ? "Edit Colab URL" : "Set Colab URL"}
                        </button>
                      </td>
                      <td>
                        <button
                          type="button"
                          onClick={() => openSubmissionsModal(a)}
                          className="btn btn-sm btn-outline-primary"
                        >
                          <i className="bi bi-people me-1"></i>
                          {counts.submitted} Done / {counts.total} Started
                        </button>
                      </td>
                      <td className="text-end">
                        <button
                          type="button"
                          onClick={() => handleDelete(a.id, a.title)}
                          className="btn btn-sm btn-outline-danger"
                        >
                          <i className="bi bi-trash"></i> Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-5 text-center text-muted">
            <div
              className="mx-auto mb-3 text-secondary bg-light p-3 rounded-circle d-flex align-items-center justify-content-center"
              style={{ width: "60px", height: "60px" }}
            >
              <i className="bi bi-clipboard2-plus fs-3"></i>
            </div>
            <h2 className="h6 fw-bold text-dark">No assignments found</h2>
            <p className="small text-muted mb-3">
              Add assignments to build out the learning sequence for this course track.
            </p>
            <Link href="/admin/assignments/add" className="btn btn-sm btn-primary-datadrix">
              <i className="bi bi-plus-circle me-1"></i> Add Assignment
            </Link>
          </div>
        )}
      </div>

      {/* Edit Master Google Colab URL Modal */}
      {editingTemplate && (
        <div
          className="modal fade show d-block"
          tabIndex={-1}
          style={{ backgroundColor: "rgba(15, 23, 42, 0.55)", zIndex: 1060 }}
          onClick={() => setEditingTemplate(null)}
        >
          <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
            <form onSubmit={handleSaveTemplate} className="modal-content rounded-4 border-0 shadow-lg">
              <div className="modal-header border-bottom">
                <h5 className="modal-title fw-bold">
                  <i className="bi bi-filetype-py text-warning me-2"></i>
                  Master Google Colab Template
                </h5>
                <button type="button" className="btn-close" onClick={() => setEditingTemplate(null)} />
              </div>
              <div className="modal-body">
                <div className="small text-muted mb-2">{editingTemplate.title}</div>
                <label className="form-label fw-semibold small">
                  Google Colab / Drive Template URL
                </label>
                <input
                  type="url"
                  className="form-control"
                  value={templateInput}
                  onChange={(e) => setTemplateInput(e.target.value)}
                  placeholder="https://colab.research.google.com/drive/..."
                />
                <div className="form-text mt-2">
                  Students will receive their own separate cloned copy of this notebook in Google Drive when starting this assignment.
                </div>
              </div>
              <div className="modal-footer border-top">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary"
                  onClick={() => setEditingTemplate(null)}
                >
                  Cancel
                </button>
                <button type="submit" disabled={savingTemplate} className="btn btn-sm btn-primary-datadrix">
                  {savingTemplate ? "Saving..." : "Save Template Link"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Review Student Notebook Copies Modal */}
      {reviewAssignment && (
        <div
          className="modal fade show d-block"
          tabIndex={-1}
          style={{ backgroundColor: "rgba(15, 23, 42, 0.55)", zIndex: 1060 }}
          onClick={() => setReviewAssignment(null)}
        >
          <div
            className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-content rounded-4 border-0 shadow-lg">
              <div className="modal-header border-bottom">
                <div>
                  <h5 className="modal-title fw-bold mb-0">
                    Student Google Colab Copies
                  </h5>
                  <small className="text-muted">{reviewAssignment.title}</small>
                </div>
                <button type="button" className="btn-close" onClick={() => setReviewAssignment(null)} />
              </div>
              <div className="modal-body p-3 p-md-4">
                {loadingSubmissions ? (
                  <div className="text-center py-5 text-muted">
                    <div className="spinner-border text-primary mb-2" role="status"></div>
                    <div className="small">Loading student notebook copies...</div>
                  </div>
                ) : submissionsList.length === 0 ? (
                  <div className="text-center py-5 text-muted">
                    <i className="bi bi-journal-x fs-1 d-block mb-2 text-secondary"></i>
                    <div className="fw-semibold text-dark">No students have started this assignment yet</div>
                    <div className="small">
                      Each student&apos;s separate Google Colab copy will appear here automatically when they start.
                    </div>
                  </div>
                ) : (
                  <div className="d-flex flex-column gap-3">
                    {submissionsList.map((s) => {
                      const gi = gradeInputs[s.id] || { score: "", feedback: "" };
                      return (
                        <div key={s.id} className="border rounded-3 p-3 bg-light">
                          <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-2 mb-2">
                            <div>
                              <div className="fw-bold text-dark">
                                {s.student_name}{" "}
                                <span className="text-muted fw-normal small">({s.student_email})</span>
                              </div>
                              <div className="small text-muted">
                                Started: {s.started_at}
                                {s.submitted_at ? ` • Submitted: ${s.submitted_at}` : ""}
                              </div>
                            </div>
                            <div className="d-flex align-items-center gap-2 flex-wrap">
                              <span
                                className={`badge ${
                                  s.status === "graded"
                                    ? "bg-success text-white"
                                    : s.status === "submitted"
                                      ? "bg-primary-subtle text-primary border border-primary-subtle"
                                      : "bg-warning-subtle text-warning-emphasis border border-warning-subtle"
                                }`}
                              >
                                {s.status === "graded"
                                  ? "Reviewed"
                                  : s.status === "submitted"
                                    ? "Completed & Submitted"
                                    : "In Progress"}
                              </span>
                              <a
                                href={s.colab_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn btn-sm btn-warning fw-semibold text-dark"
                              >
                                <i className="bi bi-box-arrow-up-right me-1"></i>
                                Open Student Colab Copy
                              </a>
                            </div>
                          </div>

                          {s.notes && (
                            <div className="small bg-white border rounded-2 p-2 mb-2 text-secondary">
                              <strong>Student Notes:</strong> {s.notes}
                            </div>
                          )}

                          <div className="row g-2 align-items-end mt-1">
                            <div className="col-12 col-sm-9 col-md-10">
                              <label className="form-label small fw-semibold mb-1">Feedback</label>
                              <input
                                type="text"
                                className="form-control form-control-sm"
                                placeholder="Write review comments..."
                                value={gi.feedback}
                                onChange={(e) =>
                                  setGradeInputs((prev) => ({
                                    ...prev,
                                    [s.id]: { ...gi, feedback: e.target.value },
                                  }))
                                }
                              />
                            </div>
                            <div className="col-12 col-sm-3 col-md-2">
                              <button
                                type="button"
                                disabled={savingGradeId === s.id}
                                onClick={() => handleSaveGrade(s.id)}
                                className="btn btn-sm btn-success w-100 fw-semibold"
                              >
                                {savingGradeId === s.id ? "Saving..." : "Save Review"}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
              <div className="modal-footer border-top">
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  onClick={() => setReviewAssignment(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
