"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ClassNoteRecord } from "@/lib/db";
import { withBasePath } from "@/lib/basePath";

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
    id: "data-visualisation",
    name: "Data Visualisation",
    icon: "bi-pie-chart-fill",
    description: "Interactive charts, Matplotlib, Seaborn, Plotly dashboards, and visual storytelling.",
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

function resolvePdfViewerUrl(pdfRef?: string | null): string {
  if (!pdfRef || !pdfRef.trim()) return "";
  const raw = pdfRef.trim();

  // 1. Google Drive file link: /file/d/<id>/...
  const driveFileMatch = raw.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (driveFileMatch && driveFileMatch[1]) {
    return `https://drive.google.com/file/d/${driveFileMatch[1]}/preview`;
  }

  // 2. Google Drive / open?id=<id> or uc?id=<id>
  const driveIdMatch = raw.match(/drive\.google\.com\/(?:open|uc)\?.*?\bid=([a-zA-Z0-9_-]+)/);
  if (driveIdMatch && driveIdMatch[1]) {
    return `https://drive.google.com/file/d/${driveIdMatch[1]}/preview`;
  }

  // 3. Google Docs / Presentation / Spreadsheets embed:
  const docsMatch = raw.match(/docs\.google\.com\/(presentation|document|spreadsheets)\/d\/([a-zA-Z0-9_-]+)/);
  if (docsMatch && docsMatch[1] && docsMatch[2]) {
    return `https://docs.google.com/${docsMatch[1]}/d/${docsMatch[2]}/preview`;
  }

  // 4. Any generic Google Drive link with ?id=
  if (raw.includes("drive.google.com") && raw.includes("id=")) {
    const genericIdMatch = raw.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    if (genericIdMatch && genericIdMatch[1]) {
      return `https://drive.google.com/file/d/${genericIdMatch[1]}/preview`;
    }
  }

  // 5. If it's an external URL (http or https)
  if (raw.startsWith("http://") || raw.startsWith("https://")) {
    return raw;
  }

  // 6. Otherwise relative/local docs notes
  return `${withBasePath(`/docs/notes/${raw}`)}#toolbar=0&navpanes=0&scrollbar=1`;
}

interface LearningMaterialsViewProps {
  notes: ClassNoteRecord[];
  course: string;
  isAdmin?: boolean;
}

export default function LearningMaterialsView({ notes, course, isAdmin }: LearningMaterialsViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [viewingDeck, setViewingDeck] = useState<ClassNoteRecord | null>(null);
  const [openCategories, setOpenCategories] = useState<{ [key: string]: boolean }>({
    "python-programming": true,
    "mysql-database": true,
    "data-visualisation": true,
    "statistics": true,
    "machine-learning": true,
    "deep-learning": true,
    "projects": true,
  });
  const [expandedSections, setExpandedSections] = useState<{ [key: string]: boolean }>({});

  // Intercept print / save hotkeys when viewing protected deck
  useEffect(() => {
    if (!viewingDeck) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === "s" || e.key === "S" || e.key === "p" || e.key === "P")) {
        e.preventDefault();
        e.stopPropagation();
      }
      if (e.key === "Escape") {
        setViewingDeck(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [viewingDeck]);

  const toggleCategory = (id: string) => {
    setOpenCategories((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const toggleSectionExpand = (id: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const filteredCategories = CATEGORIES.map((cat) => {
    const catNotes = notes.filter((n) => {
      const catLower = cat.name.toLowerCase();
      const catIdLower = cat.id.toLowerCase().replace(/-/g, " ");
      const modLower = (n.module_name || "").toLowerCase();
      const titleLower = (n.title || "").toLowerCase();

      const matchCat =
        (modLower && (modLower.includes(catLower) || catLower.includes(modLower) || modLower.includes(catIdLower))) ||
        titleLower.includes(catLower) ||
        titleLower.includes(catIdLower);

      if (!searchQuery) return matchCat;
      const matchQuery =
        titleLower.includes(searchQuery.toLowerCase()) ||
        (n.content || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        catLower.includes(searchQuery.toLowerCase());
      return matchCat && matchQuery;
    });
    return { ...cat, notes: catNotes };
  });

  return (
    <div>
      {/* Page Header */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3 mb-4">
        <div>
          <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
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
      <div className="row g-2 g-sm-3 mb-4">
        <div className="col-6 col-md-3">
          <div className="card border shadow-sm rounded-4 p-2.5 p-sm-3 bg-white h-100">
            <div className="d-flex align-items-center gap-2 gap-sm-3">
              <div
                className="rounded-3 p-2 bg-primary-subtle text-primary fs-5 fs-sm-4 d-flex align-items-center justify-content-center flex-shrink-0"
                style={{ width: "40px", height: "40px" }}
              >
                <i className="bi bi-grid-fill"></i>
              </div>
              <div className="min-w-0">
                <div className="text-muted small fw-medium text-truncate">Categories</div>
                <div className="fs-6 fs-sm-5 fw-bold text-dark">{CATEGORIES.length} Domains</div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="card border shadow-sm rounded-4 p-2.5 p-sm-3 bg-white h-100">
            <div className="d-flex align-items-center gap-2 gap-sm-3">
              <div
                className="rounded-3 p-2 bg-info-subtle text-info fs-5 fs-sm-4 d-flex align-items-center justify-content-center flex-shrink-0"
                style={{ width: "40px", height: "40px" }}
              >
                <i className="bi bi-journal-bookmark-fill"></i>
              </div>
              <div className="min-w-0">
                <div className="text-muted small fw-medium text-truncate">Curriculum Topics</div>
                <div className="fs-6 fs-sm-5 fw-bold text-dark">{notes.length} Modules</div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="card border shadow-sm rounded-4 p-2.5 p-sm-3 bg-white h-100">
            <div className="d-flex align-items-center gap-2 gap-sm-3">
              <div
                className="rounded-3 p-2 bg-danger-subtle text-danger fs-5 fs-sm-4 d-flex align-items-center justify-content-center flex-shrink-0"
                style={{ width: "40px", height: "40px" }}
              >
                <i className="bi bi-file-earmark-pdf-fill"></i>
              </div>
              <div className="min-w-0">
                <div className="text-muted small fw-medium text-truncate">PDF Topic Notes</div>
                <div className="fs-6 fs-sm-5 fw-bold text-dark">{notes.length} Decks</div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="card border shadow-sm rounded-4 p-2.5 p-sm-3 bg-white h-100">
            <div className="d-flex align-items-center gap-2 gap-sm-3">
              <div
                className="rounded-3 p-2 bg-success-subtle text-success fs-5 fs-sm-4 d-flex align-items-center justify-content-center flex-shrink-0"
                style={{ width: "40px", height: "40px" }}
              >
                <i className="bi bi-eye-fill"></i>
              </div>
              <div className="min-w-0">
                <div className="text-muted small fw-medium text-truncate">In-App Viewing</div>
                <div className="fs-6 fs-sm-5 fw-bold text-dark">Instant</div>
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
          const hasSearch = searchQuery.trim().length > 0;
          const isSectionExpanded = hasSearch || Boolean(expandedSections[cat.id]);
          const hasMoreNotes = cat.notes.length > 3;
          const visibleNotes = isSectionExpanded ? cat.notes : cat.notes.slice(0, 3);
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
                    <>
                      <div className="row g-3">
                        {visibleNotes.map((note) => (
                          <div key={note.id} className="col-md-6 col-lg-4">
                            <div
                              className="card h-100 border rounded-3 p-3 bg-white shadow-xs"
                              style={{ cursor: "pointer", transition: "all 0.2s ease" }}
                              onClick={() => setViewingDeck(note)}
                            >
                              <div className="d-flex align-items-start gap-2 mb-3">
                                <i className="bi bi-file-earmark-pdf-fill text-danger fs-4 flex-shrink-0"></i>
                                <div className="overflow-hidden">
                                  <div className="fw-semibold text-dark text-truncate" title={note.title}>
                                    {note.title}
                                  </div>
                                  {!(note.pdf_filename && (note.pdf_filename.includes("drive.google.com") || note.pdf_filename.includes("docs.google.com"))) && (
                                    <small className="text-muted">
                                      {note.page_count ? `${note.page_count} Pages` : "Study Deck"}
                                      {note.file_size_mb ? ` &bull; ${note.file_size_mb} MB` : ""}
                                    </small>
                                  )}
                                </div>
                              </div>
                              <div className="mt-auto d-flex gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setViewingDeck(note);
                                  }}
                                  className="btn btn-sm btn-outline-primary w-100 d-flex align-items-center justify-content-center gap-1.5 fw-medium"
                                >
                                  <i className="bi bi-eye"></i> View Notes
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                      {!hasSearch && hasMoreNotes && (
                        <div className="d-flex justify-content-center mt-3">
                          <button
                            type="button"
                            onClick={() => toggleSectionExpand(cat.id)}
                            className="btn btn-sm btn-outline-primary rounded-pill px-3 py-1.5 d-inline-flex align-items-center gap-1.5 fw-medium"
                          >
                            {isSectionExpanded ? (
                              <>
                                <span>Show Less</span>
                                <i className="bi bi-chevron-up"></i>
                              </>
                            ) : (
                              <>
                                <span>See More ({cat.notes.length - 3} more)</span>
                                <i className="bi bi-chevron-down"></i>
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* 100% Full Screen Secured Deck Viewer */}
      {viewingDeck && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex flex-column"
          style={{
            zIndex: 99999,
            width: "100vw",
            height: "100vh",
            backgroundColor: "#0b0f19",
            margin: 0,
            padding: 0,
            overflow: "hidden",
          }}
          onContextMenu={(e) => e.preventDefault()}
        >
          {/* Top Fullscreen Header Bar */}
          <div
            className="d-flex align-items-center justify-content-between px-3 px-md-4 py-2 border-bottom flex-shrink-0"
            style={{
              height: "54px",
              backgroundColor: "#0f172a",
              borderColor: "#1e293b",
            }}
          >
            <div className="d-flex align-items-center gap-2 overflow-hidden me-3">
              <i className="bi bi-file-earmark-pdf-fill text-danger fs-4 flex-shrink-0"></i>
              <div className="overflow-hidden">
                <h5 className="mb-0 fw-bold text-white text-truncate" title={viewingDeck.title} style={{ fontSize: "0.95rem" }}>
                  {viewingDeck.title}
                </h5>
                <div className="d-flex align-items-center gap-2 text-white-50 small d-none d-sm-flex" style={{ fontSize: "0.72rem" }}>
                  <span>{viewingDeck.module_name || "Course Notes"}</span>
                  <span>&bull;</span>
                  <span>
                    {viewingDeck.pdf_filename && (viewingDeck.pdf_filename.includes("drive.google.com") || viewingDeck.pdf_filename.includes("docs.google.com"))
                      ? "Study Deck"
                      : `${viewingDeck.page_count || 1} Pages`}
                  </span>
                </div>
              </div>
              <span className="badge bg-danger-subtle text-danger border border-danger-subtle ms-2 px-2.5 py-1 small d-none d-md-inline-flex align-items-center gap-1">
                <i className="bi bi-shield-lock-fill"></i> Protected Material &bull; Download Disabled
              </span>
            </div>

            <div className="d-flex align-items-center gap-2">
              <span className="text-white-50 small d-none d-lg-inline me-1" style={{ fontSize: "0.75rem" }}>
                Press <kbd className="bg-dark text-light border border-secondary px-1.5 py-0.5 rounded">Esc</kbd> to exit
              </span>
              <button
                type="button"
                className="btn btn-sm btn-outline-light d-flex align-items-center gap-1.5 px-3 py-1.5 rounded-pill fw-medium"
                onClick={() => setViewingDeck(null)}
              >
                <i className="bi bi-fullscreen-exit"></i>
                <span>Close Full Screen</span>
              </button>
            </div>
          </div>

          {/* Full Screen Iframe Content */}
          <div className="flex-grow-1 w-100 position-relative bg-black" style={{ minHeight: 0 }}>
            {resolvePdfViewerUrl(viewingDeck.pdf_filename) ? (
              <iframe
                src={resolvePdfViewerUrl(viewingDeck.pdf_filename)}
                title={viewingDeck.title}
                className="w-100 h-100 border-0"
                allow="autoplay"
                style={{ display: "block", width: "100%", height: "100%" }}
              />
            ) : (
              <div className="d-flex align-items-center justify-content-center h-100 text-white-50">
                <div className="text-center p-4">
                  <i className="bi bi-exclamation-triangle fs-1 text-warning mb-2 d-block"></i>
                  <p className="mb-0">No document or Google Drive URL provided for this note.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
