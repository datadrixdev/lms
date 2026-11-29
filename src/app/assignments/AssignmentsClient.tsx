"use client";

import { useState } from "react";
import Link from "next/link";
import { AssignmentRecord } from "@/lib/db";

interface AssignmentsClientProps {
  assignments: AssignmentRecord[];
  course: string;
}

export default function AssignmentsClient({ assignments, course }: AssignmentsClientProps) {
  const PAGE_SIZE = 5;
  const [currentPage, setCurrentPage] = useState<number>(1);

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

  return (
    <div id="assignmentsWrapper">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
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
        <>
          <div className="row g-3 g-md-4 mb-4">
            {paginatedAssignments.map((a, index) => {
              const globalIndex = (currentPage - 1) * PAGE_SIZE + index + 1;
              return (
                <div key={a.id} className="col-12">
                  <div className="card border shadow-sm rounded-4 p-3 p-sm-4 bg-white">
                    <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-2 mb-3">
                      <div>
                        <span className="badge bg-primary-subtle text-primary border border-primary-subtle mb-2">
                          Assignment #{globalIndex}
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
