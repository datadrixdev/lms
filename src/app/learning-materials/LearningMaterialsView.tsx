"use client";

import { useState } from "react";
import Link from "next/link";
import { ClassNoteRecord } from "@/lib/db";

interface CategoryInfo {
  id: string;
  name: string;
  icon: string;
  description: string;
}

const CATEGORIES: CategoryInfo[] = [
  {
    id: "python-programming",
    name: "Python Programming",
    icon: "bi-filetype-py",
    description: "Core syntax, data structures, OOP principles, and vectorized NumPy computing.",
  },
  {
    id: "mysql-database",
    name: "Mysql Database",
    icon: "bi-database-fill",
    description: "Relational schema design, SQL queries, complex joins, views, and index optimization.",
  },
  {
    id: "data-cleaning",
    name: "Data Cleaning",
    icon: "bi-funnel-fill",
    description: "Handling missing data, duplicate removal, type casting, and Pandas data wrangling.",
  },
  {
    id: "statistics",
    name: "Statistics",
    icon: "bi-bar-chart-line-fill",
    description: "Descriptive statistics, probability distributions, hypothesis testing, and exploratory analysis.",
  },
  {
    id: "machine-learning",
    name: "Machine Learning",
    icon: "bi-cpu-fill",
    description: "Supervised & unsupervised models, Scikit-Learn pipelines, regression, and model evaluation.",
  },
  {
    id: "deep-learning",
    name: "Deep Learning",
    icon: "bi-diagram-3-fill",
    description: "Artificial Neural Networks, backpropagation, CNNs for computer vision, RNNs, and PyTorch.",
  },
  {
    id: "projects",
    name: "Projects",
    icon: "bi-laptop-fill",
    description: "Real-world portfolio capstones, enterprise case studies, and end-to-end MLOps systems.",
  },
];

interface LearningMaterialsViewProps {
  notes: ClassNoteRecord[];
  course: string;
  isAdmin?: boolean;
}

export default function LearningMaterialsView({ notes, course, isAdmin }: LearningMaterialsViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [openCategories, setOpenCategories] = useState<{ [key: string]: boolean }>({
    "python-programming": true,
    "mysql-database": true,
    "machine-learning": true,
  });

  const toggleCategory = (id: string) => {
    setOpenCategories((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const filteredCategories = CATEGORIES.map((cat) => {
    const catNotes = notes.filter((n) => {
      const matchCat =
        n.module_name?.toLowerCase().includes(cat.name.toLowerCase()) ||
        n.title.toLowerCase().includes(cat.name.toLowerCase()) ||
        cat.id === "python-programming"; // default fallback
      if (!searchQuery) return matchCat;
      const matchQuery =
        n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        n.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
        cat.name.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchQuery;
    });
    return { ...cat, notes: catNotes };
  });

  return (
    <div>
      {/* Page Header */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3 mb-4">
        <div>
          <div className="d-flex align-items-center gap-2 mb-1">
            <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-2.5 py-1 fw-semibold">
              <i className="bi bi-book-half me-1"></i> Course Curriculum Decks
            </span>
            <span className="badge bg-light text-secondary border px-2.5 py-1">
              {course}
            </span>
          </div>
          <h1 className="h3 fw-bold text-dark mb-1">Learning Materials &amp; Topic Notes</h1>
          <p className="text-muted mb-0">
            Official modular lecture notes and interactive PDF study decks viewable directly inside your LMS workstation.
          </p>
        </div>
        <div className="d-flex align-items-center gap-2">
          {isAdmin ? (
            <Link href="/admin/dashboard" className="btn btn-secondary-datadrix">
              <i className="bi bi-arrow-left me-1"></i> Admin Dashboard
            </Link>
          ) : (
            <Link href="/dashboard" className="btn btn-secondary-datadrix">
              <i className="bi bi-arrow-left me-1"></i> Dashboard
            </Link>
          )}
        </div>
      </div>

      {/* Curriculum Overview Stats */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-md-3">
          <div className="card border shadow-sm rounded-4 p-3 bg-white h-100">
            <div className="d-flex align-items-center gap-3">
              <div
                className="rounded-3 p-2 bg-primary-subtle text-primary fs-4 d-flex align-items-center justify-content-center"
                style={{ width: "48px", height: "48px" }}
              >
                <i className="bi bi-grid-fill"></i>
              </div>
              <div>
                <div className="text-muted small fw-medium">Categories</div>
                <div className="fs-5 fw-bold text-dark">{CATEGORIES.length} Domains</div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="card border shadow-sm rounded-4 p-3 bg-white h-100">
            <div className="d-flex align-items-center gap-3">
              <div
                className="rounded-3 p-2 bg-info-subtle text-info fs-4 d-flex align-items-center justify-content-center"
                style={{ width: "48px", height: "48px" }}
              >
                <i className="bi bi-journal-bookmark-fill"></i>
              </div>
              <div>
                <div className="text-muted small fw-medium">Curriculum Topics</div>
                <div className="fs-5 fw-bold text-dark">{notes.length} Modules</div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="card border shadow-sm rounded-4 p-3 bg-white h-100">
            <div className="d-flex align-items-center gap-3">
              <div
                className="rounded-3 p-2 bg-danger-subtle text-danger fs-4 d-flex align-items-center justify-content-center"
                style={{ width: "48px", height: "48px" }}
              >
                <i className="bi bi-file-earmark-pdf-fill"></i>
              </div>
              <div>
                <div className="text-muted small fw-medium">PDF Topic Notes</div>
                <div className="fs-5 fw-bold text-dark">{notes.length} Decks</div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="card border shadow-sm rounded-4 p-3 bg-white h-100">
            <div className="d-flex align-items-center gap-3">
              <div
                className="rounded-3 p-2 bg-success-subtle text-success fs-4 d-flex align-items-center justify-content-center"
                style={{ width: "48px", height: "48px" }}
              >
                <i className="bi bi-eye-fill"></i>
              </div>
              <div>
                <div className="text-muted small fw-medium">In-App Viewing</div>
                <div className="fs-5 fw-bold text-dark">Instant</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="mb-4">
        <div className="position-relative clean-search-wrapper">
          <span className="position-absolute top-50 start-0 translate-middle-y ms-3 text-muted d-flex align-items-center pointer-events-none">
            <i className="bi bi-search fs-6 text-muted"></i>
          </span>
          <input
            type="text"
            className="form-control rounded-pill ps-5 pe-5 py-2.5 clean-search-input"
            placeholder="Search topics, categories, or keywords..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="btn btn-link text-muted position-absolute top-50 end-0 translate-middle-y me-2 p-1 text-decoration-none"
            >
              <i className="bi bi-x-circle-fill fs-5 text-secondary"></i>
            </button>
          )}
        </div>
      </div>

      {/* Categorized Dropdown Topics Container */}
      <div className="d-flex flex-column gap-3 mb-5" id="topicsContainer">
        {filteredCategories.map((cat) => {
          const isOpen = Boolean(openCategories[cat.id]);
          return (
            <div key={cat.id} className="datadrix-card category-section category-dropdown-card">
              {/* Category Header */}
              <div
                onClick={() => toggleCategory(cat.id)}
                className="d-flex justify-content-between align-items-center category-toggle-header py-0.5"
                style={{ cursor: "pointer", userSelect: "none" }}
              >
                <div className="d-flex align-items-center gap-3">
                  <div
                    className="card-icon-wrapper mb-0 shadow-xs"
                    style={{
                      width: "38px",
                      height: "38px",
                      fontSize: "1.1rem",
                      backgroundColor: "#ecfdf5",
                      color: "#059669",
                      border: "1px solid #d1fae5",
                    }}
                  >
                    <i className={`bi ${cat.icon}`}></i>
                  </div>
                  <div>
                    <div className="d-flex align-items-center gap-2 flex-wrap">
                      <h2 className="h6 fw-bold text-dark mb-0">{cat.name}</h2>
                      <span className="badge rounded-pill bg-light text-secondary border px-2 py-0.5" style={{ fontSize: "0.7rem" }}>
                        {cat.notes.length} Notes Available
                      </span>
                    </div>
                    <small className="text-muted d-none d-md-block">{cat.description}</small>
                  </div>
                </div>
                <div>
                  <i className={`bi bi-chevron-${isOpen ? "up" : "down"} fs-6 text-muted`}></i>
                </div>
              </div>

              {/* Notes List */}
              {isOpen && (
                <div className="pt-3 border-top mt-3">
                  {cat.notes.length === 0 ? (
                    <div className="p-3 text-center text-muted small bg-light rounded-3">
                      No uploaded slides for this category yet.
                    </div>
                  ) : (
                    <div className="row g-3">
                      {cat.notes.map((note) => (
                        <div key={note.id} className="col-md-6 col-lg-4">
                          <div className="card h-100 border rounded-3 p-3 bg-white shadow-xs">
                            <div className="d-flex align-items-start gap-2 mb-2">
                              <i className="bi bi-file-earmark-pdf-fill text-danger fs-4 flex-shrink-0"></i>
                              <div className="overflow-hidden">
                                <div className="fw-semibold text-dark text-truncate" title={note.title}>
                                  {note.title}
                                </div>
                                <small className="text-muted">{note.page_count} Pages &bull; {note.file_size_mb} MB</small>
                              </div>
                            </div>
                            <p className="text-secondary small mb-3 line-clamp-2" style={{ fontSize: "0.785rem" }}>
                              {note.content}
                            </p>
                            <div className="mt-auto d-flex gap-2">
                              <a
                                href={`/docs/notes/${note.pdf_filename || "datadrix_note_module01.pdf"}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn btn-sm btn-outline-primary w-100 d-flex align-items-center justify-content-center gap-1"
                              >
                                <i className="bi bi-eye"></i> View Deck
                              </a>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
