"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AssignmentRecord } from "@/lib/db";
import { withBasePath } from "@/lib/basePath";

interface AssignmentsListClientProps {
  initialAssignments: AssignmentRecord[];
  courses: string[];
  initialCourse?: string;
}

function formatDateShort(dateStr: string | null | undefined): string {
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
      return `${day} ${months[monthIndex]} ${year}`;
    }
  }
  return dateStr;
}

export default function AssignmentsListClient({
  initialAssignments,
  courses,
  initialCourse = "all",
}: AssignmentsListClientProps) {
  const router = useRouter();
  const [selectedCourse, setSelectedCourse] = useState(initialCourse);
  const [assignments, setAssignments] = useState(initialAssignments);
  const [loading, setLoading] = useState(false);
  const [highlightedId, setHighlightedId] = useState<number | null>(null);
  const highlightTimerRef = useRef<NodeJS.Timeout | null>(null);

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
      // Also update locally for instant feedback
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

  return (
    <div>
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3 mb-4">
        <div>
          <h1 className="h3 fw-bold text-dark mb-1">Course Assignments &amp; Pattern</h1>
          <p className="text-muted mb-0">
            Publish coursework, adjust deadlines, and sequence the curriculum pattern using Up and Down order controls.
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
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody id="assignmentsTbody">
                {filteredAssignments.map((a, idx) => (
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
                      <small className="text-muted d-block text-truncate" style={{ maxWidth: "320px" }}>
                        {a.description}
                      </small>
                    </td>
                    <td>
                      <span className="badge bg-light text-dark border">{a.course}</span>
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
                ))}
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
    </div>
  );
}
