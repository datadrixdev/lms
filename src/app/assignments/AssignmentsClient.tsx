"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { AssignmentRecord, AssignmentSubmissionRecord } from "@/lib/db";
import { withBasePath } from "@/lib/basePath";
import { openUpgradeProfessionalModal } from "@/lib/upgradeModal";
import {
  ASSIGNMENT_CATEGORIES,
  ASSIGNMENT_CATEGORY_META,
  AssignmentCategory,
  assignmentCategoryToSlug,
  FREE_PLAN_ASSIGNMENTS_LIMIT_PER_CATEGORY,
  resolveAssignmentCategory,
  slugToAssignmentCategory,
} from "./categories";
import "../knowledge-hub/knowledge-hub.css";

interface AssignmentsClientProps {
  assignments: AssignmentRecord[];
  initialSubmissions: AssignmentSubmissionRecord[];
  course: string;
  initialCategory?: AssignmentCategory | null;
  isFree?: boolean;
  categoryTotalCounts?: Partial<Record<AssignmentCategory, number>>;
  lockedTitlesByCategory?: Partial<Record<AssignmentCategory, { id: number; title: string }[]>>;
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
  initialCategory = null,
  isFree = false,
  categoryTotalCounts,
  lockedTitlesByCategory,
}: AssignmentsClientProps) {
  const PAGE_SIZE = 5;
  const [selectedCategory, setSelectedCategory] = useState<AssignmentCategory | null>(initialCategory);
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
  const [errorByAssignment, setErrorByAssignment] = useState<Record<number, string>>({});
  const [noticeByAssignment, setNoticeByAssignment] = useState<Record<number, string>>({});

  // Sync URL query (?category=...) & browser navigation + sidebar reset
  useEffect(() => {
    const syncFromUrl = () => {
      if (typeof window === "undefined") return;
      const params = new URLSearchParams(window.location.search);
      const cat = slugToAssignmentCategory(params.get("category"));
      setSelectedCategory(cat);
      setCurrentPage(1);
    };

    const handleReset = () => {
      setSelectedCategory(null);
      setCurrentPage(1);
      if (typeof window !== "undefined") {
        const base = withBasePath("/assignments");
        if (window.location.pathname + window.location.search !== base) {
          window.history.pushState({}, "", base);
        }
      }
    };

    window.addEventListener("popstate", syncFromUrl);
    window.addEventListener("assignments:reset", handleReset);
    return () => {
      window.removeEventListener("popstate", syncFromUrl);
      window.removeEventListener("assignments:reset", handleReset);
    };
  }, []);

  const handleSelectCategory = (cat: AssignmentCategory | null) => {
    setSelectedCategory(cat);
    setCurrentPage(1);
    if (typeof window !== "undefined") {
      const nextUrl = cat
        ? withBasePath(`/assignments?category=${assignmentCategoryToSlug(cat)}`)
        : withBasePath("/assignments");
      if (window.location.pathname + window.location.search !== nextUrl) {
        window.history.pushState({ category: cat }, "", nextUrl);
      }
    }
  };

  // Group assignments cleanly under the 9 categories
  const assignmentsByCategory = useMemo(() => {
    const grouped: Record<AssignmentCategory, AssignmentRecord[]> = {
      "Data Cleaning": [],
      "Handling Missing Values": [],
      "Classification Algo": [],
      "Regression Algo": [],
      "Bagging & Boosting": [],
      "EDA": [],
      "Optimization": [],
      "Clustering": [],
      "File Handling": [],
    };
    for (const a of assignments) {
      const resolved = resolveAssignmentCategory(a);
      grouped[resolved].push(a);
    }
    return grouped;
  }, [assignments]);

  const rawActiveAssignments = selectedCategory ? assignmentsByCategory[selectedCategory] || [] : [];
  const activeAssignments = isFree
    ? rawActiveAssignments.slice(0, FREE_PLAN_ASSIGNMENTS_LIMIT_PER_CATEGORY)
    : rawActiveAssignments;
  const totalInSelectedCategory = selectedCategory
    ? categoryTotalCounts?.[selectedCategory] ?? rawActiveAssignments.length
    : 0;
  const lockedAssignments = isFree && selectedCategory
    ? lockedTitlesByCategory?.[selectedCategory] ?? []
    : [];
  const totalPages = Math.ceil(activeAssignments.length / PAGE_SIZE) || 1;
  const paginatedAssignments = activeAssignments.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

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
          [assignmentId]: data.error || "Unable to open Google Colab notebook.",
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
            ? "Google Colab notebook opened in a new tab."
            : "Your Google Colab notebook is ready! Click \"Open Google Colab Notebook\" below.",
        }));
      }
    } catch {
      setErrorByAssignment((prev) => ({
        ...prev,
        [assignmentId]: "Network error while opening Google Colab notebook.",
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
          notes: "",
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
      setNoticeByAssignment((prev) => ({
        ...prev,
        [assignmentId]: "Assignment submitted! Your Google Colab notebook has been recorded for review.",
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
      {/* Page Header */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3 mb-3 mb-md-4">
        <div className="min-w-0">
          <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
            <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-2.5 py-1 fw-semibold">
              <i className="bi bi-journal-check me-1"></i> Practical Labs
            </span>
            {isFree ? (
              <span className="badge badge-free-plan rounded-pill px-2.5 py-1" style={{ fontSize: "0.72rem" }}>
                <i className="bi bi-gift-fill me-1"></i> Free Plan (Limited Access)
              </span>
            ) : (
              <span className="badge badge-professional-plan rounded-pill px-2.5 py-1" style={{ fontSize: "0.72rem" }}>
                <i className="bi bi-patch-check-fill me-1"></i> Professional Plan
              </span>
            )}
          </div>
          <h1
            className="h3 fw-bold text-dark mb-1 kh-page-title"
            style={{ fontSize: "clamp(1.2375rem, calc((1.3rem + 0.6vw) * 0.99), 1.7325rem)" }}
          >
            Assignments &amp; Projects
          </h1>
          <p className="text-muted mb-0">
            Practical Google Colab notebooks and evaluations for <strong>{course}</strong>.
          </p>
        </div>
        <Link href="/dashboard" className="btn btn-secondary-datadrix">
          <i className="bi bi-arrow-left me-1"></i> Dashboard
        </Link>
      </div>

      {/* ========================================================================= */}
      {/* 1. 9 TOPIC TILES (Matching Knowledge Hub style, NO icon in title)         */}
      {/* ========================================================================= */}
      {selectedCategory === null ? (
        <div id="assignmentTopicTiles" className="mb-5">
          <div className="row g-3 g-md-4">
            {ASSIGNMENT_CATEGORIES.map((cat) => {
              const meta = ASSIGNMENT_CATEGORY_META[cat];

              return (
                <div key={cat} className="col-12 col-sm-6 col-lg-4">
                  <div
                    onClick={() => handleSelectCategory(cat)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleSelectCategory(cat);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    className="kh-topic-card h-100 p-3 p-sm-4"
                    style={{
                      ["--tile-color" as any]: meta.color,
                      ["--tile-glow" as any]: meta.glowColor,
                    }}
                  >
                    {/* Ambient Glow in corner */}
                    <div className="kh-topic-ambient-glow" />

                    {/* Top Row: Clean Title Only (No icon in title) */}
                    <div className="d-flex align-items-center justify-content-between gap-2 mb-3 position-relative">
                      <h2
                        className="h5 fw-bold text-dark mb-0 kh-topic-title"
                        style={{
                          fontSize: "1.1385rem",
                          letterSpacing: "-0.01em",
                        }}
                      >
                        {meta.title}
                      </h2>
                    </div>

                    {/* Description */}
                    <p
                      className="text-muted small mb-4 position-relative kh-topic-desc"
                      style={{ minHeight: "44px", lineHeight: 1.55 }}
                    >
                      {meta.desc}
                    </p>

                    {/* Footer Row: Open Assignments button */}
                    <div className="pt-3 border-top mt-auto position-relative">
                      <button
                        type="button"
                        className="kh-topic-action-btn w-100 justify-content-center py-2.5"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectCategory(cat);
                        }}
                      >
                        <span>Open Assignments</span>
                        <i className="bi bi-arrow-right"></i>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* ========================================================================= */
        /* 2. SELECTED CATEGORY VIEW: ASSIGNMENTS LIST                               */
        /* ========================================================================= */
        <div id="selectedCategoryAssignments" className="mb-5">
          {/* Top Bar with Back Button */}
          <div className="mb-4 pb-2 border-bottom">
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm rounded-pill px-3.5 py-1.5 d-inline-flex align-items-center gap-2 fw-semibold shadow-xs"
              onClick={() => handleSelectCategory(null)}
            >
              <i className="bi bi-arrow-left"></i>
              <span>Back to All Categories</span>
            </button>
          </div>

          {/* Selected Category Header Strip (Clean Title, NO icon) */}
          <div
            className="tile-card-wrapper overflow-hidden mb-4"
            style={{
              borderLeft: `4px solid ${ASSIGNMENT_CATEGORY_META[selectedCategory].color}`,
            }}
          >
            <div className="tile-header-strip py-3.5 px-4 d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-2 border-bottom-0">
              <div>
                <h2
                  className="fw-bold mb-0 kh-section-heading"
                  style={{
                    color: "#0f172a",
                    fontSize: "1.35rem",
                    fontWeight: 700,
                    letterSpacing: "-0.015em",
                  }}
                >
                  {selectedCategory}
                </h2>
              </div>
            </div>
          </div>

          {activeAssignments.length > 0 ? (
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
                                  Reviewed
                                </span>
                              ) : isCompleted ? (
                                <span className="badge bg-success-subtle text-success border border-success-subtle">
                                  <i className="bi bi-check-circle-fill me-1"></i> Completed &amp; Submitted
                                </span>
                              ) : isInProgress ? (
                                <span className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle">
                                  <i className="bi bi-journal-code me-1"></i> In Progress
                                </span>
                              ) : null}
                            </div>
                            <h2
                              className="h5 fw-bold text-dark mb-1"
                              style={{ fontSize: "1.2375rem" }}
                            >
                              {a.title}
                            </h2>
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
                                        : "Open Google Colab Notebook"}
                                    </span>
                                    <i className="bi bi-box-arrow-up-right small"></i>
                                  </a>

                                  {!isCompleted && (
                                    <button
                                      type="button"
                                      disabled={isCompleting}
                                      className="btn btn-sm btn-success fw-semibold d-inline-flex align-items-center justify-content-center gap-2 px-3 py-2 rounded-3 shadow-xs"
                                      onClick={() => handleMarkCompleted(a.id)}
                                    >
                                      {isCompleting ? (
                                        <>
                                          <span
                                            className="spinner-border spinner-border-sm"
                                            role="status"
                                            aria-hidden="true"
                                          ></span>
                                          <span>Submitting...</span>
                                        </>
                                      ) : (
                                        <>
                                          <i className="bi bi-check2-circle"></i>
                                          <span>Mark Completed &amp; Submit</span>
                                        </>
                                      )}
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
                                      <span>Opening Google Colab...</span>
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
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="d-flex flex-column flex-sm-row justify-content-between align-items-center gap-2 gap-sm-3 py-2.5 px-3 py-sm-3 px-sm-4 bg-white border rounded-4 shadow-sm mb-5">
                  <div className="text-muted small text-center text-sm-start">
                    Showing <span className="fw-semibold text-dark">{(currentPage - 1) * PAGE_SIZE + 1}</span> to{" "}
                    <span className="fw-semibold text-dark">
                      {Math.min(currentPage * PAGE_SIZE, activeAssignments.length)}
                    </span>{" "}
                    of <span className="fw-semibold text-dark">{activeAssignments.length}</span> assignments
                  </div>
                  <div className="d-flex align-items-center flex-wrap justify-content-center gap-1.5">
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

              {isFree && selectedCategory && (
                <>
                  <div className="mt-3 rounded-3 d-flex align-items-center justify-content-between flex-wrap gap-2 lm-free-notice is-visible">
                    <span>
                      <i className="bi bi-lock-fill text-warning me-1"></i>
                      Free Plan allows the top <strong>{FREE_PLAN_ASSIGNMENTS_LIMIT_PER_CATEGORY}</strong> in{" "}
                      <strong>{selectedCategory}</strong>
                      {totalInSelectedCategory > FREE_PLAN_ASSIGNMENTS_LIMIT_PER_CATEGORY
                        ? ` (${totalInSelectedCategory - FREE_PLAN_ASSIGNMENTS_LIMIT_PER_CATEGORY} more locked).`
                        : "."}
                    </span>
                    <button
                      type="button"
                      onClick={openUpgradeProfessionalModal}
                      className="lm-free-notice-cta"
                    >
                      Unlock with Professional Plan &rarr;
                    </button>
                  </div>

                  {lockedAssignments.length > 0 && (
                    <div className="row g-3 mt-1">
                      {lockedAssignments.map((lockedItem, idx) => (
                        <div key={`locked-asgn-${lockedItem.id}`} className="col-12">
                          <div className="card border rounded-4 p-3 p-sm-4 bg-light shadow-xs lm-locked-tile">
                            <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-2">
                              <div className="min-w-0">
                                <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                                  <span className="badge bg-secondary-subtle text-secondary border">
                                    Assignment #{FREE_PLAN_ASSIGNMENTS_LIMIT_PER_CATEGORY + idx + 1}
                                  </span>
                                  <span className="badge bg-light text-muted border">
                                    <i className="bi bi-lock-fill me-1"></i> Professional Plan
                                  </span>
                                </div>
                                <h3 className="h6 fw-bold text-secondary mb-0">
                                  {lockedItem.title}
                                </h3>
                              </div>
                              <span className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center justify-content-center gap-2 fw-medium disabled flex-shrink-0">
                                <i className="bi bi-lock-fill"></i> Locked Assignment
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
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
              <h2 className="h5 fw-bold text-dark">No assignments in {selectedCategory} yet</h2>
              <p className="text-muted small mx-auto" style={{ maxWidth: "500px" }}>
                Assignments for this topic will appear here once published by your instructor.
              </p>
              <div className="mt-3">
                <button
                  type="button"
                  onClick={() => handleSelectCategory(null)}
                  className="btn btn-primary-datadrix d-inline-block"
                  style={{ width: "auto" }}
                >
                  <i className="bi bi-grid me-1"></i> View All Categories
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
