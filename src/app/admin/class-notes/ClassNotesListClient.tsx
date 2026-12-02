"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ClassNoteRecord } from "@/lib/db";
import { withBasePath } from "@/lib/basePath";

const STANDARD_MODULE_CATEGORIES = [
  "Python Programming",
  "Mysql Database",
  "Data Visualisation",
  "Statistics",
  "Machine Learning",
  "Deep Learning",
  "Projects",
];

interface ClassNotesListClientProps {
  initialNotes: ClassNoteRecord[];
  courses: string[];
  categories: string[];
  initialCourse?: string;
}

export default function ClassNotesListClient({
  initialNotes,
  courses,
  categories,
  initialCourse = "all",
}: ClassNotesListClientProps) {
  const router = useRouter();
  const [selectedCourse, setSelectedCourse] = useState(initialCourse);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [notes, setNotes] = useState(initialNotes);
  const [loading, setLoading] = useState(false);
  const [updatingCategoryId, setUpdatingCategoryId] = useState<number | null>(null);
  const [highlightedId, setHighlightedId] = useState<number | null>(null);
  const highlightTimerRef = useRef<NodeJS.Timeout | null>(null);

  const categoryOptions = Array.from(
    new Map(
      [
        ...STANDARD_MODULE_CATEGORIES,
        ...categories,
        ...notes.map((n) => n.module_name || "").filter(Boolean),
      ].map((c) => [c.toLowerCase(), c])
    ).values()
  );

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    };
  }, []);

  const filteredNotes = notes.filter((n) => {
    const courseMatch = selectedCourse === "all" || n.course === selectedCourse;
    const catMatch =
      selectedCategory === "all" ||
      (n.module_name && n.module_name.toLowerCase() === selectedCategory.toLowerCase());
    return courseMatch && catMatch;
  });

  async function handleMove(id: number, direction: "up" | "down") {
    setLoading(true);
    setHighlightedId(id);
    if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);

    try {
      await fetch(withBasePath("/api/admin/class-notes"), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, direction, course: selectedCourse }),
      });
      router.refresh();
      const items = [...filteredNotes];
      const idx = items.findIndex((it) => it.id === id);
      const targetIdx = direction === "up" ? idx - 1 : idx + 1;
      if (idx !== -1 && targetIdx >= 0 && targetIdx < items.length) {
        const tempOrder = items[idx].order_index;
        items[idx].order_index = items[targetIdx].order_index;
        items[targetIdx].order_index = tempOrder;
        const tempItem = items[idx];
        items[idx] = items[targetIdx];
        items[targetIdx] = tempItem;
        setNotes([...items]);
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
    if (!confirm(`Are you sure you want to delete class note "${title}"?`)) return;
    setLoading(true);
    try {
      await fetch(withBasePath(`/api/admin/class-notes?id=${id}`), { method: "DELETE" });
      setNotes((prev) => prev.filter((n) => n.id !== id));
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function handleModuleCategoryChange(id: number, nextModuleName: string) {
    setUpdatingCategoryId(id);
    setNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, module_name: nextModuleName } : n))
    );
    try {
      const res = await fetch(withBasePath("/api/admin/class-notes"), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, module_name: nextModuleName }),
      });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setUpdatingCategoryId(null);
    }
  }

  return (
    <div>
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3 mb-4">
        <div>
          <h1 className="h3 fw-bold text-dark mb-1">Class Notes &amp; Learning Materials</h1>
          <p className="text-muted mb-0">
            Publish lecture recaps, slide decks, and set the learning materials sequence using Up and Down order controls.
          </p>
        </div>
        <div className="d-flex gap-2">
          <Link href="/admin/dashboard" className="btn btn-secondary-datadrix">
            <i className="bi bi-arrow-left me-1"></i> Dashboard
          </Link>
          <Link href="/learning-materials" className="btn btn-outline-primary" target="_blank">
            <i className="bi bi-eye me-1"></i> View Student Portal
          </Link>
          <Link href="/admin/learning-materials/add" className="btn btn-primary-datadrix">
            <i className="bi bi-plus-circle me-1"></i> Add Material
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
                ? `${selectedCourse} Learning Materials`
                : "Published Learning Materials"}
            </span>
            <span className="badge bg-secondary-subtle text-secondary ms-2">
              {filteredNotes.length} items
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

        {categories.length > 0 && (
          <div className="px-3 pt-3 pb-2 bg-light border-bottom d-flex align-items-center gap-1.5 flex-wrap">
            <span className="small text-muted fw-semibold me-2">
              <i className="bi bi-tags-fill text-primary me-1"></i>Filter Category:
            </span>
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className={`btn btn-sm ${
                selectedCategory === "all"
                  ? "btn-primary-datadrix text-white"
                  : "btn-outline-secondary bg-white text-dark"
              } rounded-pill px-3 py-1`}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat.toLowerCase())}
                className={`btn btn-sm ${
                  selectedCategory.toLowerCase() === cat.toLowerCase()
                    ? "btn-primary-datadrix text-white"
                    : "btn-outline-secondary bg-white text-dark"
                } rounded-pill px-2.5 py-1`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {filteredNotes.length > 0 ? (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0" id="classNotesTable">
              <thead className="table-light">
                <tr>
                  <th style={{ width: "155px" }} className="text-center">
                    Pattern Order
                  </th>
                  <th>Topic &amp; Summary</th>
                  <th>Course</th>
                  <th>Module Category</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody id="classNotesTbody">
                {filteredNotes.map((n, idx) => (
                  <tr
                    key={n.id}
                    className={`class-note-row ${
                      highlightedId === n.id ? "row-reorder-highlight" : ""
                    }`}
                  >
                    <td className="text-center">
                      <div className="d-inline-flex align-items-center gap-2">
                        <span
                          className="badge font-monospace pattern-order-badge bg-primary-subtle text-primary border border-primary-subtle"
                          title={`Pattern Order #${n.order_index}`}
                        >
                          #{n.order_index}
                        </span>
                        <div className="btn-group btn-group-sm" role="group" aria-label="Pattern Reordering">
                          <button
                            type="button"
                            disabled={idx === 0 || loading}
                            onClick={() => handleMove(n.id, "up")}
                            className="btn btn-sm btn-outline-secondary py-0 px-1.5"
                            title="Move Up in Pattern"
                          >
                            <i className="bi bi-chevron-up"></i>
                          </button>
                          <button
                            type="button"
                            disabled={idx === filteredNotes.length - 1 || loading}
                            onClick={() => handleMove(n.id, "down")}
                            className="btn btn-sm btn-outline-secondary py-0 px-1.5"
                            title="Move Down in Pattern"
                          >
                            <i className="bi bi-chevron-down"></i>
                          </button>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="fw-semibold text-dark">{n.title}</div>
                      {n.pdf_filename && (
                        <div className="mt-1">
                          {n.pdf_filename.includes("drive.google.com") || n.pdf_filename.includes("docs.google.com") ? (
                            <a
                              href={n.pdf_filename}
                              target="_blank"
                              rel="noreferrer"
                              className="badge bg-primary-subtle text-primary border border-primary-subtle text-decoration-none d-inline-flex align-items-center gap-1"
                              style={{ fontSize: "0.75rem" }}
                            >
                              <i className="bi bi-google"></i> Google Drive Deck
                            </a>
                          ) : (
                            <span
                              className="badge bg-light text-secondary border d-inline-flex align-items-center gap-1"
                              style={{ fontSize: "0.75rem" }}
                            >
                              <i className="bi bi-file-earmark-pdf"></i> {n.pdf_filename}
                            </span>
                          )}
                        </div>
                      )}
                      {n.content && n.content !== n.title && (
                        <small className="text-muted d-block text-truncate mt-0.5" style={{ maxWidth: "320px" }}>
                          {n.content}
                        </small>
                      )}
                    </td>
                    <td>
                      <span className="badge bg-light text-dark border">{n.course}</span>
                    </td>
                    <td>
                      <select
                        className="form-select form-select-sm"
                        style={{ minWidth: "180px" }}
                        disabled={updatingCategoryId === n.id}
                        value={
                          categoryOptions.find(
                            (opt) => opt.toLowerCase() === (n.module_name || "").toLowerCase()
                          ) ||
                          n.module_name ||
                          STANDARD_MODULE_CATEGORIES[0]
                        }
                        onChange={(e) => handleModuleCategoryChange(n.id, e.target.value)}
                        aria-label={`Module Category for ${n.title}`}
                      >
                        {categoryOptions.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="text-end">
                      <button
                        type="button"
                        onClick={() => handleDelete(n.id, n.title)}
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
              <i className="bi bi-journal-plus fs-3"></i>
            </div>
            <h2 className="h6 fw-bold text-dark">No class notes found</h2>
            <p className="small text-muted mb-3">Add study decks to build the course curriculum materials.</p>
            <Link href="/admin/learning-materials/add" className="btn btn-sm btn-primary-datadrix">
              <i className="bi bi-plus-circle me-1"></i> Add Learning Material
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
