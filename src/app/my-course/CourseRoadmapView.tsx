"use client";

import { useState } from "react";
import Link from "next/link";
import { SyllabusData } from "@/lib/syllabus";
import { StudentRecord } from "@/lib/db";

interface CourseRoadmapViewProps {
  syllabus: SyllabusData;
  student: StudentRecord;
}

export default function CourseRoadmapView({ syllabus, student }: CourseRoadmapViewProps) {
  const [selectedPhase, setSelectedPhase] = useState<string>("all");
  const [expandedModules, setExpandedModules] = useState<{ [key: string]: boolean }>({
    "01": true,
  });

  const isFree = student.student_type === "free" || (student as any).is_free;

  const toggleModule = (num: string) => {
    setExpandedModules((prev) => ({
      ...prev,
      [num]: !prev[num],
    }));
  };

  const allExpanded =
    syllabus.modules.length > 0 &&
    syllabus.modules.every((m) => !!expandedModules[m.num]);

  const toggleAll = () => {
    if (allExpanded) {
      setExpandedModules({});
    } else {
      const openAll: { [key: string]: boolean } = {};
      syllabus.modules.forEach((m) => {
        openAll[m.num] = true;
      });
      setExpandedModules(openAll);
    }
  };

  const filteredModules =
    selectedPhase === "all"
      ? syllabus.modules
      : syllabus.modules.filter((m) => m.phase === selectedPhase);

  const handlePhaseClick = (phaseId: string) => {
    const nextPhase = selectedPhase === phaseId ? "all" : phaseId;
    setSelectedPhase(nextPhase);

    // Smoothly and gently glide down towards modules, keeping roadmap visible
    requestAnimationFrame(() => {
      const modulesContainer = document.getElementById("modulesContainer");
      if (modulesContainer) {
        const modulesTop = modulesContainer.getBoundingClientRect().top + window.pageYOffset;
        const targetY = Math.max(0, modulesTop - 180);
        window.scrollTo({ top: targetY, behavior: "smooth" });
      }
    });
  };

  return (
    <div>
      {/* -------------------------------------------------------------
          Datadrix LMS — Modern Interactive Syllabus Styling (1:1 with Python)
          ------------------------------------------------------------- */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
        /* Top Stat Tiles (3D Physical Tile Look) */
        .top-stat-tile {
          background: linear-gradient(165deg, #ffffff 0%, #fafcff 58%, #f1f5f9 100%);
          border-top: 1px solid rgba(255, 255, 255, 0.98);
          border-left: 1px solid #e2e8f0;
          border-right: 1px solid #cbd5e1;
          border-bottom: 1.5px solid #94a3b8;
          border-radius: 14px;
          padding: 0.85rem 1.05rem;
          box-shadow:
            inset 0 1.5px 1px rgba(255, 255, 255, 1),
            inset 0 -1px 2px rgba(15, 23, 42, 0.04),
            0 1px 0 #e2e8f0,
            0 2px 0 #cbd5e1,
            0 3px 0 #cbd5e1,
            0 4px 0 #94a3b8,
            0 8px 16px -3px rgba(15, 23, 42, 0.14);
          transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.2s ease;
          display: flex;
          align-items: center;
          gap: 0.85rem;
          height: 100%;
          position: relative;
        }
        .top-stat-tile:hover {
          transform: translateY(-2px);
          box-shadow:
            inset 0 1.5px 1px rgba(255, 255, 255, 1),
            inset 0 -1px 2px rgba(15, 23, 42, 0.04),
            0 1px 0 #e2e8f0,
            0 2px 0 #cbd5e1,
            0 3px 0 #cbd5e1,
            0 4px 0 #94a3b8,
            0 5px 0 #94a3b8,
            0 12px 22px -4px rgba(15, 23, 42, 0.18);
        }
        .stat-icon-circle {
          width: 42px;
          height: 42px;
          border-radius: 11px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          font-size: 1.15rem;
          border: 1px solid rgba(255, 255, 255, 0.75);
          box-shadow:
            inset 0 1px 0 rgba(255, 255, 255, 0.9),
            0 2px 5px rgba(15, 23, 42, 0.09);
        }
        .stat-micro-label {
          font-size: 0.685rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: #64748b;
          margin-bottom: 0.05rem;
        }
        .stat-main-val {
          font-size: 1.1rem;
          font-weight: 800;
          color: #0f172a;
          line-height: 1.2;
        }
        .stat-sub-text {
          font-size: 0.725rem;
          color: #64748b;
          margin-top: 0.05rem;
        }

        /* Hero Banner */
        .syllabus-hero {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-top: 4px solid var(--primary-color, #2563eb);
          border-radius: 14px;
          padding: 1.35rem 1.65rem;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.03);
          margin-bottom: 1.25rem;
        }

        /* Interactive Curriculum Roadmap & Phase Milestones (Compact Sleek Height) */
        .roadmap-section-card {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 14px;
          padding: 0.95rem 1.15rem;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03);
          margin-bottom: 1.15rem;
        }
        /* Metallic Off-White Badge */
        .badge-metallic-offwhite {
          background: linear-gradient(135deg, #ffffff 0%, #f8fafc 40%, #e2e8f0 75%, #f1f5f9 100%) !important;
          color: #334155 !important;
          border: 1px solid #cbd5e1 !important;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05), inset 0 1px 0 rgba(255, 255, 255, 0.9), inset 0 -1px 0 rgba(0, 0, 0, 0.04) !important;
          text-shadow: 0 1px 0 rgba(255, 255, 255, 0.85);
          font-weight: 700 !important;
          letter-spacing: 0.03em;
          padding: 0.28rem 0.65rem !important;
          border-radius: 9999px !important;
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          font-size: 0.72rem;
        }
        /* Full-Width Horizontal Milestone Line Card (Sleek Compact Height, Zero-Shift Hover) */
        .phase-milestone-line-card {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          padding: 0.42rem 0.85rem;
          cursor: pointer;
          transition: background-color 0.15s ease, border-color 0.15s ease;
          position: relative;
          overflow: hidden;
          user-select: none;
          display: block;
          text-align: left;
          width: 100%;
          transform: none !important;
        }
        /* Light color hover effect only (no movement, no shadow) */
        .phase-milestone-line-card:hover {
          background-color: #f1f5f9 !important;
          border-color: #cbd5e1 !important;
          box-shadow: none !important;
          transform: none !important;
        }
        .phase-milestone-line-card:hover .badge:not(.bg-primary) {
          background-color: #ffffff !important;
        }
        .phase-milestone-line-card.active {
          border-color: var(--primary-color, #2563eb) !important;
          background: #ffffff !important;
          transform: none !important;
          box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.15) !important;
        }
        .phase-milestone-line-card.active:hover {
          background-color: #f1f5f9 !important;
        }
        .milestone-left-accent-bar {
          position: absolute;
          top: 0;
          bottom: 0;
          left: 0;
          width: 4px;
          opacity: 0.85;
          transition: opacity 0.15s ease;
        }
        .phase-milestone-line-card:hover .milestone-left-accent-bar {
          opacity: 1;
        }
        .phase-milestone-line-card.active .milestone-left-accent-bar {
          opacity: 1;
        }
        .milestone-line-icon-box {
          width: 30px;
          height: 30px;
          border-radius: 7px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 0.95rem;
          flex-shrink: 0;
        }
        .milestone-title {
          font-size: 0.885rem;
          font-weight: 700;
          color: #0f172a;
          line-height: 1.25;
        }
        .phase-milestone-line-card.active .milestone-title {
          color: var(--primary-color, #2563eb);
        }
        .phase-milestone-line-card.active .badge {
          background-color: var(--primary-color, #2563eb) !important;
          color: #ffffff !important;
          border-color: var(--primary-color, #2563eb) !important;
        }

        /* Customer-Attractive Compact Module Card */
        .module-card {
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          background: #ffffff;
          margin-bottom: 0.55rem;
          overflow: hidden;
          transition: all 0.2s ease;
          box-shadow: 0 1px 2px rgba(0, 0, 0, 0.02);
          content-visibility: auto;
          contain-intrinsic-size: auto 72px;
        }
        .module-card:hover {
          border-color: #cbd5e1;
          box-shadow: 0 4px 12px -2px rgba(0, 0, 0, 0.06);
        }
        .module-header {
          padding: 0.75rem 1.15rem;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 1rem;
          background: #ffffff;
          user-select: none;
          transition: background-color 0.15s ease;
        }
        .module-header:hover {
          background-color: #fbfcfe;
        }
        .module-num-badge {
          background: #eff6ff;
          color: var(--primary-color, #2563eb);
          font-weight: 800;
          font-size: 0.725rem;
          padding: 0.25rem 0.55rem;
          border-radius: 6px;
          letter-spacing: 0.04em;
          border: 1px solid #bfdbfe;
          flex-shrink: 0;
        }
        .module-title-text {
          font-size: 0.95rem;
          font-weight: 700;
          color: #0f172a;
          letter-spacing: -0.01em;
          line-height: 1.3;
        }
        .module-meta-pill {
          font-size: 0.7rem;
          color: #64748b;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          padding: 0.1rem 0.45rem;
          border-radius: 5px;
          display: inline-flex;
          align-items: center;
          gap: 0.25rem;
        }
        .tool-tag {
          display: inline-block;
          background: #f1f5f9;
          color: #1e293b;
          border: 1px solid #e2e8f0;
          font-size: 0.7rem;
          font-weight: 600;
          padding: 0.1rem 0.45rem;
          border-radius: 9999px;
        }

        /* Module Body Content */
        .module-body {
          padding: 1.1rem 1.25rem;
          background: #f8fafc;
          border-top: 1px solid #e2e8f0;
        }
        .module-brief-banner {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-left: 3px solid var(--primary-color, #2563eb);
          border-radius: 6px;
          padding: 0.65rem 0.95rem;
          margin-bottom: 0.95rem;
          font-size: 0.85rem;
          color: #334155;
          line-height: 1.5;
        }
        .section-column-title {
          font-size: 0.785rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          color: #1e293b;
          margin-bottom: 0.65rem;
          display: flex;
          align-items: center;
          gap: 0.4rem;
        }
        .topic-item {
          font-size: 0.835rem;
          color: #334155;
          margin-bottom: 0.45rem;
          display: flex;
          align-items: flex-start;
          gap: 0.5rem;
          line-height: 1.4;
        }
        .lab-card-item {
          font-size: 0.835rem;
          color: #0f172a;
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 0.6rem 0.85rem;
          margin-bottom: 0.45rem;
          display: flex;
          align-items: flex-start;
          gap: 0.65rem;
          box-shadow: 0 1px 2px rgba(0, 0, 0, 0.02);
          transition: all 0.2s ease;
        }
        .lab-card-item:hover {
          border-color: #cbd5e1;
          transform: none;
          box-shadow: 0 2px 5px rgba(0, 0, 0, 0.04);
        }
        .outcome-footer-box {
          margin-top: 0.95rem;
          padding: 0.65rem 0.95rem;
          border-top: 1px solid #e2e8f0;
          background: #ffffff;
          border-radius: 8px;
          border: 1px solid #e2e8f0;
        }

        /* Chevron rotation */
        .chevron-icon {
          font-size: 1.15rem;
          color: #94a3b8;
          transition: transform 0.25s ease;
        }
        .module-header:not(.collapsed) .chevron-icon {
          transform: rotate(180deg);
          color: var(--primary-color, #2563eb);
        }

        /* Tools Grid Sidebar */
        .tools-grid-item {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          padding: 0.75rem 0.5rem;
          text-align: center;
          font-weight: 600;
          font-size: 0.825rem;
          color: #0f172a;
          transition: all 0.2s ease;
        }
        .tools-grid-item:hover {
          border-color: var(--primary-color, #2563eb);
          color: var(--primary-color, #2563eb);
          transform: none;
          box-shadow: 0 3px 6px rgba(0, 0, 0, 0.04);
        }
        @media (max-width: 767.98px) {
          .syllabus-hero {
            padding: 1rem 1rem;
          }
          .roadmap-section-card {
            padding: 0.85rem 0.9rem;
          }
          .module-header {
            padding: 0.68rem 0.85rem;
            gap: 0.65rem;
          }
          .module-body {
            padding: 0.85rem 0.9rem;
          }
          .phase-milestone-line-card {
            padding: 0.48rem 0.72rem;
          }
        }
        @media (max-width: 575.98px) {
          .top-stat-tile {
            padding: 0.65rem 0.72rem;
            gap: 0.55rem;
            border-radius: 12px;
          }
          .stat-icon-circle {
            width: 34px;
            height: 34px;
            font-size: 0.95rem;
            border-radius: 9px;
          }
          .stat-main-val {
            font-size: 0.92rem;
          }
          .stat-micro-label {
            font-size: 0.62rem;
          }
          .stat-sub-text {
            font-size: 0.68rem;
          }
          .module-title-text {
            font-size: 0.88rem;
          }
        }
      `,
        }}
      />

      {/* Top Header Navigation */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h1 className="h4 h3-md fw-bold text-dark mb-0">Curriculum &amp; Technical Roadmap</h1>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <a
            href={syllabus.official_url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-sm btn-outline-primary fw-semibold d-flex align-items-center gap-1"
            title="View live syllabus on datadrix.com"
          >
            <i className="bi bi-box-arrow-up-right"></i>
            <span className="d-none d-sm-inline">Datadrix.com Syllabus</span>
            <span className="d-sm-none">Syllabus</span>
          </a>
          <Link
            href="/dashboard"
            className="btn btn-sm btn-secondary-datadrix d-flex align-items-center gap-1"
          >
            <i className="bi bi-arrow-left"></i>
            <span>Dashboard</span>
          </Link>
        </div>
      </div>

      {/* =========================================================================
           TOP 4 TILES (Clean, Proper, Full-Width 4-Column Grid)
           ========================================================================= */}
      <div className="row g-2 g-sm-3 mb-4">
        {/* Tile 1: Curriculum */}
        <div className="col-6 col-lg-3">
          <div className="top-stat-tile">
            <div className="stat-icon-circle bg-primary-subtle text-primary">
              <i className="bi bi-journal-code"></i>
            </div>
            <div className="min-w-0">
              <div className="stat-micro-label text-truncate">Curriculum</div>
              <div className="stat-main-val text-truncate">{syllabus.modules.length} Modules</div>
              <div className="stat-sub-text text-truncate">60+ Hands-on Topics</div>
            </div>
          </div>
        </div>

        {/* Tile 2: Duration */}
        <div className="col-6 col-lg-3">
          <div className="top-stat-tile">
            <div className="stat-icon-circle bg-warning-subtle text-warning">
              <i className="bi bi-clock-history"></i>
            </div>
            <div className="min-w-0">
              <div className="stat-micro-label text-truncate">Duration</div>
              {isFree ? (
                <>
                  <div className="stat-main-val text-truncate">Free Plan</div>
                  <div
                    className="stat-sub-text fw-medium text-truncate"
                    style={{ fontSize: "0.725rem", color: "#475569" }}
                  >
                    ( Limited Access )
                  </div>
                </>
              ) : (
                <>
                  <div className="stat-main-val text-truncate">{student.duration || "6 Months"}</div>
                  <div className="stat-sub-text text-truncate">Intensive Track</div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Tile 3: Practical Projects (Industry Case Studies & Real-World Labs) */}
        <div className="col-6 col-lg-3">
          <div className="top-stat-tile">
            <div className="stat-icon-circle" style={{ background: "#f5f3ff", color: "#7c3aed" }}>
              <i className="bi bi-laptop-fill"></i>
            </div>
            <div className="min-w-0">
              <div className="stat-micro-label text-truncate">Practical Projects</div>
              <div className="stat-main-val text-truncate">12+ Projects</div>
              <div className="stat-sub-text text-truncate">Case Studies &amp; Labs</div>
            </div>
          </div>
        </div>

        {/* Tile 4: Student Status */}
        <div className="col-6 col-lg-3">
          <div className="top-stat-tile">
            {isFree ? (
              <>
                <div className="stat-icon-circle bg-danger-subtle text-danger">
                  <i className="bi bi-shield-x text-danger"></i>
                </div>
                <div className="min-w-0">
                  <div className="stat-micro-label text-truncate">Student Status</div>
                  <div className="stat-main-val text-danger text-truncate">Not Enrolled</div>
                  <div className="stat-sub-text text-truncate">ID: {student.student_id}</div>
                </div>
              </>
            ) : (
              <>
                <div className="stat-icon-circle bg-success-subtle text-success">
                  <i className="bi bi-shield-check"></i>
                </div>
                <div className="min-w-0">
                  <div className="stat-micro-label text-truncate">Student Status</div>
                  <div className="stat-main-val text-success text-truncate">Active Enrolled</div>
                  <div className="stat-sub-text text-truncate">ID: {student.student_id}</div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* =========================================================================
           HERO COURSE SUMMARY & OVERVIEW
           ========================================================================= */}
      <div className="syllabus-hero">
        <div className="d-flex align-items-center gap-2 mb-2 flex-wrap">
          <span
            className="badge bg-primary-subtle text-primary border border-primary-subtle fw-bold px-3 py-1 text-uppercase"
            style={{ letterSpacing: "0.05em", fontSize: "0.75rem" }}
          >
            <i className="bi bi-patch-check-fill text-primary me-1"></i> Verified Datadrix Curriculum
          </span>
          <span className="badge bg-light text-secondary border px-3 py-1">
            {syllabus.badge_text}
          </span>
          <span className="badge bg-success-subtle text-success border border-success-subtle px-2 py-1 small">
            <i className="bi bi-award-fill me-1"></i> Official Industry Track
          </span>
        </div>

        <h2
          className="h2 fw-bold text-dark mb-2"
          style={{ color: "#0f172a", letterSpacing: "-0.02em" }}
        >
          {syllabus.title}
        </h2>
        <p
          className="text-secondary fs-6 mb-3"
          style={{ maxWidth: "840px", lineHeight: "1.6", color: "#475569" }}
        >
          {syllabus.summary}
        </p>

        <div className="d-flex flex-wrap gap-2 pt-1">
          <a
            href={syllabus.official_url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary-datadrix px-3 py-2 fw-semibold"
            style={{ width: "auto" }}
          >
            <i className="bi bi-globe2 me-1"></i> View Live on Datadrix.com
          </a>
          <button
            type="button"
            className="btn btn-secondary-datadrix px-3 py-2 fw-semibold"
            id="toggleAllModulesBtn"
            onClick={toggleAll}
          >
            <i
              className={`bi ${allExpanded ? "bi-arrows-collapse" : "bi-arrows-expand"} me-1`}
            ></i>{" "}
            {allExpanded ? "Collapse All Modules" : "Expand All Modules"}
          </button>
        </div>
      </div>

      <div className="row g-4">
        {/* Main Syllabus Modules Column (8 Cols) */}
        <div className="col-lg-8">
          {/* =========================================================================
               CURRICULUM ROADMAP & MILESTONES (Different Lines & Metallic Off-White)
               ========================================================================= */}
          <div className="roadmap-section-card mb-4">
            <div className="mb-3 pb-2 border-bottom">
              <div className="d-flex align-items-center gap-2 mb-1 flex-wrap">
                <span
                  className="badge bg-primary-subtle text-primary border border-primary-subtle px-2.5 py-1 fw-bold"
                  style={{
                    fontSize: "0.72rem",
                    letterSpacing: "0.05em",
                    textTransform: "uppercase",
                  }}
                >
                  <i className="bi bi-compass-fill me-1"></i> Career Mastery Roadmap
                </span>
                <span className="badge-metallic-offwhite">
                  <i className="bi bi-shield-check text-secondary"></i> 4 Progressive Milestones
                </span>
              </div>
              <h2 className="h5 fw-bold text-dark mb-0">Your 4-Stage Learning Roadmap</h2>
              <p className="text-muted small mb-0 mt-0.5">
                Click any phase milestone below to isolate its modules, hands-on projects &amp; practical labs.
              </p>
            </div>

            {/* 4 Interactive Phase Milestone Cards (Compact Sleek Height) */}
            <div className="d-flex flex-column gap-2" id="phaseFilterContainer">
              {syllabus.phases.map((ph) => {
                const isActive = selectedPhase === ph.id;
                return (
                  <div
                    key={ph.id}
                    className={`phase-milestone-line-card phase-pill ${isActive ? "active" : ""}`}
                    data-phase={ph.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => handlePhaseClick(ph.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handlePhaseClick(ph.id);
                      }
                    }}
                  >
                    <div
                      className="milestone-left-accent-bar"
                      style={{ backgroundColor: ph.accent || "var(--primary-color, #2563eb)" }}
                    />
                    <div className="d-flex align-items-center justify-content-between gap-2.5 ps-1.5">
                      {/* Left: Icon + 1 space + Title only */}
                      <div className="d-flex align-items-center min-w-0 overflow-hidden">
                        <div
                          className="milestone-line-icon-box me-2"
                          style={{
                            backgroundColor: ph.accent_bg || "#eff6ff",
                            color: ph.accent || "var(--primary-color, #2563eb)",
                          }}
                        >
                          <i className={`bi ${ph.icon || "bi-layers-fill"}`}></i>
                        </div>
                        <span className="milestone-title text-nowrap text-truncate">
                          {ph.name}
                        </span>
                      </div>
                      {/* Right: Module Count Badge */}
                      {ph.module_count && (
                        <div className="d-flex align-items-center flex-shrink-0">
                          <span
                            className="badge rounded-pill border px-2 py-1"
                            style={{
                              fontSize: "0.68rem",
                              fontWeight: 600,
                              backgroundColor: "#f1f5f9",
                              color: "#334155",
                              borderColor: "#cbd5e1",
                            }}
                          >
                            {ph.module_count} Modules
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* =========================================================================
               CUSTOMER-ATTRACTIVE MODULES LIST ACCORDION
               ========================================================================= */}
          <div id="modulesContainer">
            {filteredModules.map((m, index) => {
              const isExpanded = !!expandedModules[m.num];
              return (
                <div
                  key={m.num}
                  className="module-card"
                  data-phase={m.phase}
                >
                  {/* Module Header (Clickable Accordion Trigger) */}
                  <div
                    className={`module-header ${!isExpanded ? "collapsed" : ""}`}
                    role="button"
                    tabIndex={0}
                    onClick={() => toggleModule(m.num)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        toggleModule(m.num);
                      }
                    }}
                    aria-expanded={isExpanded}
                  >
                    <div className="d-flex align-items-center gap-2 gap-sm-3 min-w-0">
                      <span className="module-num-badge">MODULE {m.num}</span>
                      <div className="min-w-0">
                        <div className="module-title-text">{m.title}</div>
                        <div className="d-flex align-items-center gap-2 mt-1 flex-wrap">
                          <span className="module-meta-pill">
                            <i className="bi bi-book-half text-primary"></i> {m.topics_count}
                          </span>
                          <span className="module-meta-pill">
                            <i className="bi bi-laptop text-success"></i> {m.labs.length} Practical Labs
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="d-flex align-items-center gap-3">
                      {index === 0 && (
                        <span className="badge bg-success-subtle text-success border border-success-subtle d-none d-md-inline-block px-2 py-1">
                          <i className="bi bi-play-circle-fill me-1"></i> Active Track
                        </span>
                      )}
                      <i className="bi bi-chevron-down chevron-icon"></i>
                    </div>
                  </div>

                  {/* Module Body (Expanded View — mounted lazily when expanded for faster load) */}
                  {isExpanded && (
                    <div id={`moduleCollapse${m.num}`} className="collapse show">
                      <div className="module-body">
                      {/* Objective Banner */}
                      <div className="module-brief-banner">
                        <strong className="text-dark d-block mb-1">
                          <i className="bi bi-bullseye text-primary me-1"></i> Module Objective &amp; Industry Relevance:
                        </strong>
                        {m.desc}
                      </div>

                      <div className="row g-4">
                        {/* Left Column: Core Lecture Topics */}
                        <div className="col-md-6">
                          <div className="section-column-title">
                            <i className="bi bi-mortarboard-fill text-primary"></i>
                            <span>Core Lecture Topics</span>
                          </div>
                          {m.topics.map((topic, i) => (
                            <div key={i} className="topic-item">
                              <i
                                className="bi bi-check-circle-fill text-primary flex-shrink-0 mt-1"
                                style={{ fontSize: "0.85rem" }}
                              ></i>
                              <span>{topic}</span>
                            </div>
                          ))}
                        </div>

                        {/* Right Column: Hands-on Practical Labs */}
                        <div className="col-md-6">
                          <div className="section-column-title">
                            <i className="bi bi-terminal-fill text-success"></i>
                            <span>Hands-on Practical Labs</span>
                          </div>
                          {m.labs.map((lab, i) => (
                            <div key={i} className="lab-card-item">
                              <div
                                className="bg-success-subtle text-success rounded-2 p-1 d-flex align-items-center justify-content-center flex-shrink-0"
                                style={{ width: "28px", height: "28px" }}
                              >
                                <i className="bi bi-code-slash fs-6"></i>
                              </div>
                              <div>
                                <div className="fw-semibold text-dark">{lab}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Bottom Outcome & Tools Footer */}
                      <div className="outcome-footer-box d-flex justify-content-between align-items-center flex-wrap gap-2 mt-3">
                        <div className="small">
                          <strong className="text-dark">
                            <i className="bi bi-award-fill me-1 text-warning"></i> Industry Competency:
                          </strong>{" "}
                          <span className="text-secondary">{m.outcome}</span>
                        </div>
                        <div className="d-flex gap-1 flex-wrap align-items-center">
                          <span className="text-muted small me-1">Tools Mastered:</span>
                          {m.tools.map((t, i) => (
                            <span key={i} className="tool-tag">
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Empty state for search/filters */}
          {filteredModules.length === 0 && (
            <div id="noModulesMatch" className="card border p-5 text-center rounded-4">
              <i className="bi bi-search fs-1 text-muted mb-2"></i>
              <h3 className="h5 text-dark fw-bold">No modules match your search</h3>
              <p className="text-muted small">
                Try searching for other keywords like Python, Pandas, SQL, Machine Learning, or reset filters.
              </p>
              <div>
                <button
                  type="button"
                  className="btn btn-sm btn-primary-datadrix"
                  id="resetSearchBtn"
                  style={{ width: "auto" }}
                  onClick={() => setSelectedPhase("all")}
                >
                  Reset Filters
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar: Tools Mastered & Academic Support (4 Cols) */}
        <div className="col-lg-4">
          {/* Tools & Ecosystem Mastered Card */}
          <div className="card border shadow-sm rounded-4 p-4 mb-4">
            <div className="d-flex align-items-center justify-content-between mb-3">
              <h3 className="h6 fw-bold text-dark mb-0">Tools &amp; Tech Stack Mastered</h3>
              <span className="badge bg-primary-subtle text-primary">
                {syllabus.tools.length} Technologies
              </span>
            </div>
            <p className="text-muted small mb-3">
              Industry-standard software, libraries, and frameworks integrated into your practical labs.
            </p>
            <div className="row g-2">
              {syllabus.tools.map((t, idx) => (
                <div key={idx} className="col-6">
                  <div className="tools-grid-item">{t}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Official Certification Card */}
          <div
            className="card border shadow-sm rounded-4 p-4 mb-4"
            style={{ background: "linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)" }}
          >
            <div className="text-center mb-3">
              <div
                className="bg-primary text-white rounded-circle d-inline-flex align-items-center justify-content-center p-3 mb-2 shadow-sm"
                style={{ width: "60px", height: "60px" }}
              >
                <i className="bi bi-shield-check fs-2"></i>
              </div>
              <h3 className="h6 fw-bold text-dark mb-1">{syllabus.certification}</h3>
              <span className="badge bg-success-subtle text-success border border-success-subtle">
                Authorized Datadrix Credential
              </span>
            </div>
            <p className="text-muted small mb-3">
              Awarded upon successful completion of all {syllabus.modules.length} curriculum modules, verified 80%+ lecture attendance, and defense of your capstone portfolio project.
            </p>
            <div className="p-3 bg-white rounded-3 border small">
              <div className="d-flex justify-content-between py-1 border-bottom">
                <span className="text-muted">Verification URL</span>
                <span className="fw-semibold text-primary">datadrix.com/verify</span>
              </div>
              <div className="d-flex justify-content-between py-1">
                <span className="text-muted">Portfolio Review</span>
                <span className="fw-semibold text-dark">Senior Datadrix Mentors</span>
              </div>
            </div>
          </div>

          {/* Academic Desk Help */}
          <div className="card border shadow-sm rounded-4 p-4">
            <h3 className="h6 fw-bold text-dark mb-2">Need Help with Your Syllabus?</h3>
            <p className="text-muted small mb-3">
              Have questions regarding batch schedules, elective modules, or project reviews? Our academic team is here to assist.
            </p>
            <div className="d-grid gap-2">
              <a href="mailto:support@datadrix.com" className="btn btn-sm btn-outline-primary fw-semibold">
                <i className="bi bi-envelope me-1"></i> Contact Academic Desk
              </a>
              <a
                href={syllabus.official_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm btn-secondary-datadrix text-center"
              >
                <i className="bi bi-globe me-1"></i> Official Datadrix Website
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
