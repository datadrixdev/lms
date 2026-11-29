"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CaseStudyRecord } from "@/lib/db";
import { withBasePath } from "@/lib/basePath";

interface CaseStudiesListClientProps {
  initialCaseStudies: CaseStudyRecord[];
}

function extractBenchmarkNumber(val: string): string {
  if (!val) return "";
  const match = val.match(/[-+]?[0-9]*\.?[0-9]+/);
  return match ? match[0] : "";
}

function formatBenchmarkDisplay(minAccuracy?: string | null, metric?: string | null): string {
  const m = (metric || "").trim();
  if (!minAccuracy || !minAccuracy.trim()) {
    return m ? `88.5 ${m}` : "88.5 Accuracy";
  }
  const raw = minAccuracy.trim();
  const numMatch = raw.match(/[-+]?[0-9]*\.?[0-9]+/);
  const scoreNum = numMatch ? numMatch[0] : raw;
  if (m) {
    return `${scoreNum} ${m}`;
  }
  return scoreNum;
}

export default function CaseStudiesListClient({
  initialCaseStudies,
}: CaseStudiesListClientProps) {
  const router = useRouter();
  const [caseStudies, setCaseStudies] = useState<CaseStudyRecord[]>(initialCaseStudies);
  const [selectedCourse, setSelectedCourse] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [modalCaseStudy, setModalCaseStudy] = useState<CaseStudyRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [highlightedId, setHighlightedId] = useState<number | null>(null);
  const [editingBenchmarkId, setEditingBenchmarkId] = useState<number | null>(null);
  const [editingBenchmarkValue, setEditingBenchmarkValue] = useState("");
  const [benchmarkSaving, setBenchmarkSaving] = useState(false);
  const highlightTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    };
  }, []);

  // Distinct courses
  const courses = useMemo(() => {
    const set = new Set<string>();
    initialCaseStudies.forEach((cs) => {
      if (cs.course) set.add(cs.course);
    });
    return Array.from(set);
  }, [initialCaseStudies]);

  // Filtered case studies
  const filteredCaseStudies = useMemo(() => {
    return caseStudies.filter((cs) => {
      const matchesCourse = selectedCourse === "all" || cs.course === selectedCourse;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        cs.title.toLowerCase().includes(q) ||
        (cs.description && cs.description.toLowerCase().includes(q)) ||
        (cs.category && cs.category.toLowerCase().includes(q));
      return matchesCourse && matchesSearch;
    });
  }, [caseStudies, selectedCourse, searchQuery]);

  const totalCount = caseStudies.length;
  const activeCount = caseStudies.filter((cs) => cs.is_active === 1).length;

  async function handleDelete(id: number) {
    setDeletingId(id);
    try {
      const res = await fetch(withBasePath(`/api/admin/case-studies?id=${id}`), {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to delete case study");
      }
      setCaseStudies((prev) => prev.filter((cs) => cs.id !== id));
      setModalCaseStudy(null);
      router.refresh();
    } catch (err: any) {
      alert(err.message || "Failed to delete case study");
    } finally {
      setDeletingId(null);
    }
  }

  async function handleMove(id: number, direction: "up" | "down") {
    setLoading(true);
    setHighlightedId(id);
    if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);

    try {
      await fetch(withBasePath("/api/admin/case-studies"), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, direction, course: selectedCourse }),
      });
      router.refresh();

      // Local state update for instant snappy feedback
      const items = [...filteredCaseStudies];
      const idx = items.findIndex((cs) => cs.id === id);
      const targetIdx = direction === "up" ? idx - 1 : idx + 1;
      if (idx !== -1 && targetIdx >= 0 && targetIdx < items.length) {
        const tempOrder = items[idx].order_index ?? items[idx].id;
        items[idx].order_index = items[targetIdx].order_index ?? items[targetIdx].id;
        items[targetIdx].order_index = tempOrder;
        const tempItem = items[idx];
        items[idx] = items[targetIdx];
        items[targetIdx] = tempItem;
        setCaseStudies([...items]);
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

  async function handleSaveBenchmark(id: number) {
    const val = extractBenchmarkNumber(editingBenchmarkValue);
    if (!val) {
      alert("Please enter a valid numeric benchmark score");
      return;
    }
    setBenchmarkSaving(true);
    try {
      const res = await fetch(withBasePath("/api/admin/case-studies"), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, min_accuracy_required: val }),
      });
      if (!res.ok) throw new Error("Failed to update benchmark score");

      setCaseStudies((prev) =>
        prev.map((c) => (c.id === id ? { ...c, min_accuracy_required: val } : c))
      );
      setEditingBenchmarkId(null);
      router.refresh();
    } catch (err: any) {
      alert(err.message || "Failed to update benchmark score");
    } finally {
      setBenchmarkSaving(false);
    }
  }

  return (
    <div>
      {/* Top Header & Actions */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3 mb-4">
        <div>
          <div className="d-flex align-items-center gap-2 mb-1">
            <span className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle px-2.5 py-1 fw-semibold">
              <i className="bi bi-briefcase-fill text-warning me-1"></i> Admin Arena Control
            </span>
            <span className="badge bg-light text-secondary border px-2.5 py-1">
              {totalCount} Published Case Studies
            </span>
          </div>
          <h1 className="h3 fw-bold text-dark mb-0">Case Studies Management</h1>
        </div>
        <div className="d-flex gap-2">
          <Link href="/admin/dashboard" className="btn btn-secondary-datadrix">
            <i className="bi bi-arrow-left me-1"></i> Dashboard
          </Link>
          <Link href="/case-study" className="btn btn-outline-primary" target="_blank">
            <i className="bi bi-eye me-1"></i> Student View
          </Link>
          <Link href="/admin/case-study/add" className="btn btn-primary-datadrix">
            <i className="bi bi-plus-circle me-1"></i> Add Case Study
          </Link>
        </div>
      </div>

      {/* KPI Metrics Strip */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-md-3">
          <div className="card border shadow-sm rounded-4 p-3 bg-white h-100">
            <div className="d-flex align-items-center gap-3">
              <div
                className="rounded-3 p-2 bg-primary-subtle text-primary fs-4 d-flex align-items-center justify-content-center"
                style={{ width: "44px", height: "44px" }}
              >
                <i className="bi bi-folder-fill"></i>
              </div>
              <div>
                <div className="text-muted small fw-medium">Total Case Studies</div>
                <div className="fs-5 fw-bold text-dark">{totalCount} Studies</div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="card border shadow-sm rounded-4 p-3 bg-white h-100">
            <div className="d-flex align-items-center gap-3">
              <div
                className="rounded-3 p-2 bg-success-subtle text-success fs-4 d-flex align-items-center justify-content-center"
                style={{ width: "44px", height: "44px" }}
              >
                <i className="bi bi-check-circle-fill"></i>
              </div>
              <div>
                <div className="text-muted small fw-medium">Active &amp; Published</div>
                <div className="fs-5 fw-bold text-dark">{activeCount} Active</div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="card border shadow-sm rounded-4 p-3 bg-white h-100">
            <div className="d-flex align-items-center gap-3">
              <div
                className="rounded-3 p-2 bg-warning-subtle text-warning-emphasis fs-4 d-flex align-items-center justify-content-center"
                style={{ width: "44px", height: "44px" }}
              >
                <i className="bi bi-google-play"></i>
              </div>
              <div>
                <div className="text-muted small fw-medium">Cloud Datasets</div>
                <div className="fs-5 fw-bold text-dark">Google Drive</div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="card border shadow-sm rounded-4 p-3 bg-white h-100">
            <div className="d-flex align-items-center gap-3">
              <div
                className="rounded-3 p-2 bg-info-subtle text-info fs-4 d-flex align-items-center justify-content-center"
                style={{ width: "44px", height: "44px" }}
              >
                <i className="bi bi-award-fill"></i>
              </div>
              <div>
                <div className="text-muted small fw-medium">Evaluation</div>
                <div className="fs-6 fw-bold text-dark">Accuracy Benchmarked</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Bar: Course Tracks */}
      <div className="card border shadow-sm rounded-4 p-3 bg-white mb-3">
        <div className="d-flex flex-wrap gap-2 align-items-center">
          <span className="text-muted small fw-semibold me-2">
            <i className="bi bi-funnel me-1 text-primary"></i> Target Course:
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

      {/* Main Case Studies Table Card */}
      <div className="card border shadow-sm rounded-4 overflow-hidden bg-white">
        <div className="card-header bg-white border-bottom p-3 d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-2">
          <div>
            <h2 className="h6 fw-bold text-dark mb-0 d-flex align-items-center gap-2">
              <i className="bi bi-briefcase text-primary"></i> Published Case Studies
              <span className="badge bg-secondary-subtle text-secondary">
                {filteredCaseStudies.length}
              </span>
            </h2>
          </div>
          <div className="d-flex gap-2">
            <div className="input-group input-group-sm" style={{ maxWidth: "280px" }}>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="form-control"
                placeholder="Search case study..."
              />
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {}}
              >
                <i className="bi bi-search"></i>
              </button>
            </div>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="btn btn-sm btn-outline-secondary"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {filteredCaseStudies.length > 0 ? (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0 small" id="caseStudiesTable">
              <thead className="table-light">
                <tr>
                  <th style={{ width: "155px" }} className="text-center">
                    Pattern Order
                  </th>
                  <th>Case Study Title</th>
                  <th>Dataset Download</th>
                  <th>Min Accuracy</th>
                  <th style={{ width: "140px" }} className="text-end">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody id="caseStudiesTbody">
                {filteredCaseStudies.map((cs, idx) => (
                  <tr
                    key={cs.id}
                    className={`case-study-table-row ${
                      highlightedId === cs.id ? "row-reorder-highlight" : ""
                    }`}
                  >
                    <td className="text-center">
                      <div className="d-inline-flex align-items-center gap-2">
                        <span
                          className="badge font-monospace pattern-order-badge bg-primary-subtle text-primary border border-primary-subtle"
                          title={`Pattern Order #${cs.order_index ?? cs.id}`}
                        >
                          #{cs.order_index ?? cs.id}
                        </span>
                        <div className="btn-group btn-group-sm" role="group" aria-label="Pattern Reordering">
                          <button
                            type="button"
                            disabled={idx === 0 || loading}
                            onClick={() => handleMove(cs.id, "up")}
                            className="btn btn-sm btn-outline-secondary py-0 px-1.5"
                            title="Move Up in Pattern"
                          >
                            <i className="bi bi-chevron-up"></i>
                          </button>
                          <button
                            type="button"
                            disabled={idx === filteredCaseStudies.length - 1 || loading}
                            onClick={() => handleMove(cs.id, "down")}
                            className="btn btn-sm btn-outline-secondary py-0 px-1.5"
                            title="Move Down in Pattern"
                          >
                            <i className="bi bi-chevron-down"></i>
                          </button>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="fw-bold text-dark">{cs.title}</div>
                      <div className="text-muted" style={{ fontSize: "0.75rem" }}>
                        {cs.course} &bull; {cs.category}
                      </div>
                    </td>
                    <td>
                      <div className="d-flex flex-column gap-1">
                        <a
                          href={cs.dataset_gdrive_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-sm btn-light border py-0 px-2 text-primary text-truncate d-inline-flex align-items-center gap-1"
                          style={{ maxWidth: "180px", fontSize: "0.75rem" }}
                          title={cs.dataset_gdrive_url}
                        >
                          <i className="bi bi-google-play text-warning"></i> Dataset ZIP
                        </a>
                        {cs.sample_submission_gdrive_url && (
                          <a
                            href={cs.sample_submission_gdrive_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-sm btn-light border py-0 px-2 text-secondary text-truncate d-inline-flex align-items-center gap-1"
                            style={{ maxWidth: "180px", fontSize: "0.75rem" }}
                            title={cs.sample_submission_gdrive_url}
                          >
                            <i className="bi bi-filetype-csv text-success"></i> Sample CSV
                          </a>
                        )}
                      </div>
                    </td>
                    <td>
                      {editingBenchmarkId === cs.id ? (
                        <div className="d-flex align-items-center gap-1" style={{ minWidth: "160px" }}>
                          <input
                            type="number"
                            step="any"
                            value={editingBenchmarkValue}
                            onChange={(e) => setEditingBenchmarkValue(e.target.value)}
                            className="form-control form-control-sm py-0.5 px-2 text-dark font-monospace"
                            style={{ fontSize: "0.78rem", width: "85px" }}
                            autoFocus
                            placeholder="e.g. 95.5"
                            onKeyDown={(e) => {
                              if (e.key === "Enter") handleSaveBenchmark(cs.id);
                              if (e.key === "Escape") setEditingBenchmarkId(null);
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveBenchmark(cs.id)}
                            disabled={benchmarkSaving}
                            className="btn btn-sm btn-success py-0.5 px-2"
                            title="Save Benchmark"
                          >
                            <i className="bi bi-check-lg"></i>
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingBenchmarkId(null)}
                            className="btn btn-sm btn-outline-secondary py-0.5 px-1.5"
                            title="Cancel"
                          >
                            <i className="bi bi-x-lg"></i>
                          </button>
                        </div>
                      ) : (
                        <div className="d-inline-flex align-items-center gap-1.5">
                          <span
                            className="badge bg-success-subtle text-success border border-success-subtle px-2 py-1 fw-bold"
                            style={{ cursor: "pointer" }}
                            title="Click to quickly edit benchmark score"
                            onClick={() => {
                              setEditingBenchmarkId(cs.id);
                              setEditingBenchmarkValue(extractBenchmarkNumber(cs.min_accuracy_required || ""));
                            }}
                          >
                            <i className="bi bi-shield-check me-1"></i>
                            {formatBenchmarkDisplay(cs.min_accuracy_required, cs.evaluation_metric)}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingBenchmarkId(cs.id);
                              setEditingBenchmarkValue(extractBenchmarkNumber(cs.min_accuracy_required || ""));
                            }}
                            className="btn btn-link p-0 text-muted"
                            title="Edit Benchmark Score"
                            style={{ fontSize: "0.8rem", textDecoration: "none" }}
                          >
                            <i className="bi bi-pencil-square text-secondary"></i>
                          </button>
                        </div>
                      )}
                    </td>
                    <td className="text-end">
                      <div className="btn-group btn-group-sm">
                        <Link
                          href={`/admin/case-study/add?edit=${cs.id}`}
                          className="btn btn-outline-primary"
                          title="Edit Case Study"
                        >
                          <i className="bi bi-pencil-square"></i>
                        </Link>
                        <button
                          type="button"
                          className="btn btn-outline-danger"
                          onClick={() => setModalCaseStudy(cs)}
                          title="Delete Case Study"
                        >
                          <i className="bi bi-trash"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-5 text-center text-muted">
            <i className="bi bi-inbox fs-1 d-block mb-2 text-secondary opacity-50"></i>
            <h5 className="fw-bold text-dark">No Case Studies Found</h5>
            <p className="small text-secondary mb-3">
              No case studies match your current filter. Add a new industry case study now.
            </p>
            <Link href="/admin/case-study/add" className="btn btn-primary-datadrix">
              <i className="bi bi-plus-circle me-1"></i> Add First Case Study
            </Link>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {modalCaseStudy && (
        <div
          className="modal fade show d-block"
          tabIndex={-1}
          style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-4 border-0 shadow">
              <div className="modal-header border-bottom p-3">
                <h5 className="modal-title fw-bold text-danger fs-6 d-flex align-items-center gap-2">
                  <i className="bi bi-exclamation-triangle-fill"></i> Delete Case Study
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setModalCaseStudy(null)}
                ></button>
              </div>
              <div className="modal-body p-4">
                <p className="text-dark mb-2">
                  Are you sure you want to permanently delete this case study?
                </p>
                <div className="p-3 bg-light rounded-3 border">
                  <strong>{modalCaseStudy.title}</strong>
                </div>
              </div>
              <div className="modal-footer border-top p-3 bg-light d-flex justify-content-between">
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  onClick={() => setModalCaseStudy(null)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-danger px-3"
                  disabled={deletingId === modalCaseStudy.id}
                  onClick={() => handleDelete(modalCaseStudy.id)}
                >
                  <i className="bi bi-trash me-1"></i>
                  {deletingId === modalCaseStudy.id ? "Deleting..." : "Confirm Delete"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
