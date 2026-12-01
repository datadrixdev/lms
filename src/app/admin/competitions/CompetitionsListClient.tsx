"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KnowledgeProblemRecord } from "@/lib/db";
import { withBasePath } from "@/lib/basePath";

interface CompetitionsListClientProps {
  initialProblems: KnowledgeProblemRecord[];
  courses: string[];
}

export default function CompetitionsListClient({
  initialProblems,
  courses,
}: CompetitionsListClientProps) {
  const router = useRouter();
  const [problems, setProblems] = useState(initialProblems);
  const [selectedCourse, setSelectedCourse] = useState("all");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedDifficulty, setSelectedDifficulty] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);

  const categories = [
    "Core Python",
    "Java Programming",
    "DSA with Java",
    "MySQL",
    "Apache Pyspark",
    "Pandas",
  ];

  const totalProblems = problems.length;
  const easyCount = problems.filter((p) => p.difficulty === "Easy").length;
  const mediumCount = problems.filter((p) => p.difficulty === "Medium").length;
  const hardCount = problems.filter((p) => p.difficulty === "Hard").length;
  const videoCount = problems.filter((p) => Boolean(p.video_url)).length;

  const filteredProblems = problems.filter((p) => {
    const courseMatch = selectedCourse === "all" || p.course === selectedCourse;
    const catMatch =
      selectedCategory === "all" || p.category.toLowerCase() === selectedCategory.toLowerCase();
    const diffMatch = selectedDifficulty === "all" || p.difficulty === selectedDifficulty;
    const searchMatch =
      !searchQuery ||
      p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase());
    return courseMatch && catMatch && diffMatch && searchMatch;
  });

  async function handleDelete(id: number, title: string) {
    if (!confirm(`Are you sure you want to delete problem "${title}"?`)) return;
    setLoading(true);
    try {
      await fetch(withBasePath(`/api/admin/competitions?id=${id}`), { method: "DELETE" });
      setProblems((prev) => prev.filter((p) => p.id !== id));
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      {/* Top Header & Actions */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3 mb-4">
        <div>
          <div className="d-flex align-items-center gap-2 mb-1">
            <span className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle px-2.5 py-1 fw-semibold">
              <i className="bi bi-trophy-fill text-warning me-1"></i> Admin Arena Control
            </span>
            <span className="badge bg-light text-secondary border px-2.5 py-1">
              {totalProblems} Published Challenges
            </span>
          </div>
          <h1 className="h3 fw-bold text-dark mb-0">Knowledge Hub &amp; Challenge Management</h1>
        </div>
        <div className="d-flex gap-2">
          <Link href="/admin/dashboard" className="btn btn-secondary-datadrix">
            <i className="bi bi-arrow-left me-1"></i> Dashboard
          </Link>
          <Link href="/knowledge-hub" className="btn btn-outline-primary" target="_blank">
            <i className="bi bi-eye me-1"></i> View Student Arena
          </Link>
          <Link href="/admin/knowledge-hub/add" className="btn btn-primary-datadrix">
            <i className="bi bi-plus-circle me-1"></i> Add Problem / Challenge
          </Link>
        </div>
      </div>

      {/* Arena KPI Metrics Strip */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-md-3">
          <div className="card border shadow-sm rounded-4 p-3 bg-white h-100">
            <div className="d-flex align-items-center gap-3">
              <div
                className="rounded-3 p-2 bg-primary-subtle text-primary fs-4 d-flex align-items-center justify-content-center"
                style={{ width: "44px", height: "44px" }}
              >
                <i className="bi bi-puzzle-fill"></i>
              </div>
              <div>
                <div className="text-muted small fw-medium">Total Challenges</div>
                <div className="fs-5 fw-bold text-dark">{totalProblems} Problems</div>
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
                <i className="bi bi-speedometer2"></i>
              </div>
              <div>
                <div className="text-muted small fw-medium">Difficulty Spread</div>
                <div className="fs-6 fw-bold text-dark">
                  <span className="text-success">{easyCount}E</span> &bull;{" "}
                  <span className="text-warning">{mediumCount}M</span> &bull;{" "}
                  <span className="text-danger">{hardCount}H</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="card border shadow-sm rounded-4 p-3 bg-white h-100">
            <div className="d-flex align-items-center gap-3">
              <div
                className="rounded-3 p-2 bg-danger-subtle text-danger fs-4 d-flex align-items-center justify-content-center"
                style={{ width: "44px", height: "44px" }}
              >
                <i className="bi bi-camera-video-fill"></i>
              </div>
              <div>
                <div className="text-muted small fw-medium">Walkthroughs</div>
                <div className="fs-5 fw-bold text-dark">{videoCount} Videos Linked</div>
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
                <i className="bi bi-shield-check"></i>
              </div>
              <div>
                <div className="text-muted small fw-medium">Code Solutions</div>
                <div className="fs-5 fw-bold text-dark">100% Verified</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Bar: Course Tracks & Search */}
      <div className="card border shadow-sm rounded-4 p-3 bg-white mb-3">
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3">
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

          <div className="d-flex gap-2 align-items-center w-100 w-md-auto">
            <select
              className="form-select form-select-sm"
              style={{ width: "130px" }}
              value={selectedDifficulty}
              onChange={(e) => setSelectedDifficulty(e.target.value)}
            >
              <option value="all">All Difficulties</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
            <input
              type="text"
              className="form-control form-control-sm"
              placeholder="Search problem..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ minWidth: "180px" }}
            />
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="d-flex flex-wrap gap-2 align-items-center pt-2.5 mt-2 border-top">
          <span className="text-muted small fw-semibold me-2">
            <i className="bi bi-tag-fill me-1 text-primary"></i> Category Tile:
          </span>
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`btn btn-sm ${
              selectedCategory === "all"
                ? "btn-primary text-white"
                : "btn-outline-secondary bg-white text-dark"
            } rounded-pill px-3 fw-medium`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`btn btn-sm ${
                selectedCategory === cat
                  ? "btn-primary text-white"
                  : "btn-outline-secondary bg-white text-dark"
              } rounded-pill px-3 fw-medium`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Table Card */}
      <div className="card border shadow-sm rounded-4 overflow-hidden bg-white">
        <div className="card-header bg-white border-bottom p-3 d-flex justify-content-between align-items-center">
          <h2 className="h6 fw-bold text-dark mb-0 d-flex align-items-center gap-2">
            <i className="bi bi-trophy text-primary"></i> Published Arena Challenges
            <span className="badge bg-secondary-subtle text-secondary">{filteredProblems.length}</span>
          </h2>
        </div>

        {filteredProblems.length > 0 ? (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>ID</th>
                  <th>Challenge Title</th>
                  <th>Category</th>
                  <th>Target Course</th>
                  <th>Difficulty</th>
                  <th className="text-end pe-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProblems.map((p) => (
                  <tr key={p.id}>
                    <td className="fw-bold text-muted">#{p.id}</td>
                    <td>
                      <div className="fw-semibold text-dark">{p.title}</div>
                      <small className="text-muted d-block text-truncate" style={{ maxWidth: "340px" }}>
                        {p.problem_statement}
                      </small>
                    </td>
                    <td>
                      <span className="badge bg-primary-subtle text-primary border border-primary-subtle">
                        {p.category}
                      </span>
                    </td>
                    <td>
                      <span className="badge bg-light text-dark border">{p.course}</span>
                    </td>
                    <td>
                      {p.difficulty === "Easy" ? (
                        <span className="badge bg-success-subtle text-success border border-success-subtle">
                          Easy
                        </span>
                      ) : p.difficulty === "Medium" ? (
                        <span className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle">
                          Medium
                        </span>
                      ) : (
                        <span className="badge bg-danger-subtle text-danger border border-danger-subtle">
                          Hard
                        </span>
                      )}
                    </td>
                    <td className="text-end pe-3">
                      <div className="d-inline-flex gap-2">
                        <Link
                          href={`/admin/knowledge-hub/${p.id}/edit`}
                          className="btn btn-sm btn-outline-primary"
                        >
                          <i className="bi bi-pencil-square me-1"></i> Edit
                        </Link>
                        <button
                          type="button"
                          disabled={loading}
                          onClick={() => handleDelete(p.id, p.title)}
                          className="btn btn-sm btn-outline-danger"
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
            <i className="bi bi-puzzle fs-1 text-secondary mb-2 d-block"></i>
            <h6 className="fw-bold text-dark">No competition challenges found</h6>
            <p className="small mb-3">Add challenge problems for the student competition arena.</p>
            <Link href="/admin/knowledge-hub/add" className="btn btn-sm btn-primary-datadrix">
              <i className="bi bi-plus-circle me-1"></i> Add Problem
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
