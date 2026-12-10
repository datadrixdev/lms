"use client";

import React, { useState } from "react";
import Link from "next/link";
import "./dashboard.css";

interface DashboardStudent {
  username: string;
  course: string;
  student_id: string;
  start_date: string;
  duration: string;
  email: string;
  is_free: boolean;
  is_professional: boolean;
}

interface DashboardProgressStats {
  caseStudiesCompleted: number;
  caseStudiesTotal: number;
  mcqShortsCompleted: number;
  mcqShortsTotal: number;
  assignmentsCompleted: number;
  assignmentsTotal: number;
}

interface DashboardClientProps {
  student: DashboardStudent;
  stats: DashboardProgressStats;
}

function formatDateLong(dateStr: string | null | undefined): string {
  if (!dateStr) return "";
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    const year = parts[0];
    const monthIndex = parseInt(parts[1], 10) - 1;
    const day = parts[2].padStart(2, "0");
    const months = [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"
    ];
    if (months[monthIndex]) {
      return `${months[monthIndex]} ${day}, ${year}`;
    }
  }
  return dateStr;
}

function calcPercent(completed: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.round((completed / total) * 100));
}

const FRIDAY_DOUBT_SLOTS = Array.from({ length: 13 }, (_, idx) => {
  const hour24 = 10 + idx;
  const suffix = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 > 12 ? hour24 - 12 : hour24;
  return {
    value: `fri-${hour12}${suffix.toLowerCase()}`,
    label: `Friday, ${hour12}:00 ${suffix} IST`,
  };
});

export default function DashboardClient({ student, stats }: DashboardClientProps) {
  const [activeModal, setActiveModal] = useState<"doubt" | null>(null);
  const [doubtBooked, setDoubtBooked] = useState(false);
  const [doubtSlot, setDoubtSlot] = useState(FRIDAY_DOUBT_SLOTS[0].value);
  const [doubtQuestion, setDoubtQuestion] = useState("");

  const closeModal = () => {
    setActiveModal(null);
  };

  const progressCards = [
    {
      key: "case-studies",
      title: "Case Studies Done",
      subtitle: "Benchmarks passed",
      completed: stats.caseStudiesCompleted,
      total: stats.caseStudiesTotal,
      icon: "bi-briefcase-fill",
      accentColor: "#d97706",
      badgeTextColor: "#92400e",
      glowColor: "rgba(217, 119, 6, 0.2)",
      borderHover: "#fcd34d",
      bgTint: "#fef3c7",
      barGradient: "linear-gradient(90deg, #f59e0b 0%, #d97706 100%)",
      href: "/case-study",
      ctaLabel: "Open Case Studies",
    },
    {
      key: "mcq-shorts",
      title: "MCQ Shorts Done",
      subtitle: "Shorts marked done",
      completed: stats.mcqShortsCompleted,
      total: stats.mcqShortsTotal,
      icon: "bi-play-btn-fill",
      accentColor: "#e11d48",
      badgeTextColor: "#9f1239",
      glowColor: "rgba(225, 29, 72, 0.18)",
      borderHover: "#fda4af",
      bgTint: "#ffe4e6",
      barGradient: "linear-gradient(90deg, #f43f5e 0%, #e11d48 100%)",
      href: "/mcq-shorts",
      ctaLabel: "Watch MCQ Shorts",
    },
    {
      key: "assignments",
      title: "Assignments Completed",
      subtitle: "Submitted & graded",
      completed: stats.assignmentsCompleted,
      total: stats.assignmentsTotal,
      icon: "bi-clipboard-check-fill",
      accentColor: "#2563eb",
      badgeTextColor: "#1e40af",
      glowColor: "rgba(37, 99, 235, 0.2)",
      borderHover: "#93c5fd",
      bgTint: "#dbeafe",
      barGradient: "linear-gradient(90deg, #3b82f6 0%, #2563eb 100%)",
      href: "/assignments",
      ctaLabel: "Open Assignments",
    },
  ];

  const overallCompleted =
    stats.caseStudiesCompleted + stats.mcqShortsCompleted + stats.assignmentsCompleted;
  const overallTotal = stats.caseStudiesTotal + stats.mcqShortsTotal + stats.assignmentsTotal;
  const overallPercent = calcPercent(overallCompleted, overallTotal);
  const ringRadius = 24;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (overallPercent / 100) * ringCircumference;

  return (
    <>
      {/* Hero Welcome Banner + Overall Readiness Ring */}
      <div className="dash-hero-card">
        <div className="d-flex flex-column flex-lg-row align-items-start align-items-lg-center justify-content-between gap-3">
          <div className="welcome-avatar-wrapper">
            <div className="welcome-avatar">
              <span>{student.username ? student.username.charAt(0).toUpperCase() : "S"}</span>
              <span className="verified-ring" title="Verified Enrolled Student">
                <i className="bi bi-patch-check-fill"></i>
              </span>
            </div>
            <div>
              <div className="d-flex align-items-center gap-2 mb-1 flex-wrap">
                <h1 className="welcome-title mb-0">Welcome back, {student.username}!</h1>
                {student.is_professional ? (
                  <span className="badge badge-professional-plan rounded-pill px-3 py-1" style={{ fontSize: "0.75rem" }}>
                    <svg
                      className="crown-icon me-1"
                      viewBox="0 0 24 24"
                      width="14"
                      height="14"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      style={{ verticalAlign: "-0.15em" }}
                    >
                      <path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14" />
                    </svg>
                    Professional Plan
                  </span>
                ) : (
                  <span className="badge badge-free-plan rounded-pill px-3 py-1" style={{ fontSize: "0.75rem" }}>
                    <i className="bi bi-gift-fill me-1"></i> Free Plan ( Limited Access )
                  </span>
                )}
              </div>
              {student.is_professional ? (
                <p className="welcome-subtitle mb-2">
                  Enrolled in <strong className="course-name text-dark-orange" style={{ color: "#c2410c" }}>{student.course}</strong> &bull; Cohort Batch 2026
                </p>
              ) : (
                <p className="welcome-subtitle mb-2">
                  Enrolled in <strong className="course-name text-dark-orange" style={{ color: "#c2410c" }}>{student.course}</strong>
                </p>
              )}
              <div className="welcome-meta-chips">
                <div className="meta-chip">
                  <i className="bi bi-person-vcard text-primary"></i>
                  <span>Student ID: <strong>{student.student_id}</strong></span>
                </div>
                {!student.is_free && student.start_date && (
                  <div className="meta-chip">
                    <i className="bi bi-calendar-event text-primary"></i>
                    <span>Batch Start: {formatDateLong(student.start_date)}</span>
                  </div>
                )}
                <div className="meta-chip">
                  <i className="bi bi-clock-history text-primary"></i>
                  <span>Duration: {student.duration}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="dash-ring-box">
            <div className="position-relative d-inline-flex align-items-center justify-content-center" style={{ width: "60px", height: "60px" }}>
              <svg width="60" height="60" viewBox="0 0 60 60" style={{ transform: "rotate(-90deg)" }}>
                <circle
                  cx="30"
                  cy="30"
                  r={ringRadius}
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="6"
                />
                <circle
                  cx="30"
                  cy="30"
                  r={ringRadius}
                  fill="none"
                  stroke={overallPercent >= 100 ? "#16a34a" : "#2563eb"}
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  style={{ transition: "stroke-dashoffset 0.5s ease" }}
                />
              </svg>
              <span
                className="position-absolute fw-bold text-dark"
                style={{ fontSize: "0.78rem", fontVariantNumeric: "tabular-nums" }}
              >
                {overallPercent}%
              </span>
            </div>
            <div>
              <div className="text-uppercase fw-bold text-muted" style={{ fontSize: "0.66rem", letterSpacing: "0.06em" }}>
                Course Progress
              </div>
              <div className="fw-bold text-dark fs-6" style={{ fontVariantNumeric: "tabular-nums" }}>
                {overallCompleted} <span className="text-muted fw-normal small">/ {overallTotal} done</span>
              </div>
              <div className="text-primary fw-semibold" style={{ fontSize: "0.72rem" }}>
                Case Studies &bull; MCQs &bull; Labs
              </div>
            </div>
          </div>
        </div>
      </div>

      {student.is_free && (
        <div className="dash-free-banner-host mb-4">
          <div
            className="lm-free-notice dash-free-notice is-visible rounded-3 px-3 py-2 d-flex flex-column flex-sm-row flex-sm-wrap align-items-stretch align-items-sm-center justify-content-between gap-2 gap-sm-3"
            style={{ transitionDelay: "0s" }}
          >
            <div className="dash-free-left d-flex align-items-start align-items-sm-center gap-3 min-w-0">
              <i className="bi bi-gift-fill text-warning fs-5 flex-shrink-0"></i>
              <div className="dash-free-text min-w-0">
                <span className="dash-free-line1">
                  You are exploring the <strong>Free Plan ( Limited Access )</strong> preview tier. To unlock full 1-on-1 mentorship, live project code reviews, and placement assistance,{" "}
                </span>
                <span className="dash-free-line2">
                  contact administration for a <strong>Professional Plan</strong> account.
                </span>
              </div>
            </div>
            <a
              href="mailto:support@datadrix.com?subject=Datadrix%20Professional%20Upgrade"
              className="lm-free-notice-cta dash-free-cta flex-shrink-0 text-center"
            >
              <svg
                className="crown-icon me-1"
                viewBox="0 0 24 24"
                width="14"
                height="14"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ verticalAlign: "-0.15em" }}
              >
                <path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14" />
              </svg>
              <span>Upgrade to Professional</span>
            </a>
          </div>
        </div>
      )}

      {/* Main 2-Column Academic Grid */}
      <div className="row g-4">
        {/* Left Main Column (8 cols): Student Completion Dashboard */}
        <div className="col-lg-8">
          {/* 1. Overall Progress Summary */}
          <div className="dash-summary-card mb-4">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <div className="d-flex align-items-center gap-3">
                <div
                  className="dash-stat-icon"
                  style={{
                    width: "40px",
                    height: "40px",
                    fontSize: "1.05rem",
                    backgroundColor: "#ecfdf5",
                    color: "#059669",
                  }}
                >
                  <i className="bi bi-bar-chart-line-fill"></i>
                </div>
                <div>
                  <h2 className="card-title mb-0 fs-6 fw-bold text-dark">Overall Progress Summary</h2>
                  <small className="text-muted">
                    {overallCompleted} of {overallTotal} total items completed across {student.course}
                  </small>
                </div>
              </div>
              <span
                className="badge rounded-pill px-3 py-1 fw-bold"
                style={{
                  backgroundColor: "#dcfce7",
                  color: "#15803d",
                  border: "1px solid #bbf7d0",
                  fontSize: "0.76rem",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {overallPercent}% Complete
              </span>
            </div>

            <div
              className="rounded-pill overflow-hidden"
              style={{ height: "10px", backgroundColor: "#e2e8f0" }}
            >
              <div
                className="h-100 rounded-pill"
                style={{
                  width: `${overallPercent}%`,
                  background: "linear-gradient(90deg, #10b981 0%, #2563eb 100%)",
                  transition: "width 0.45s ease",
                }}
              />
            </div>
          </div>

          {/* 2. Completion Metrics Grid (Case Studies, MCQ Shorts, Assignments) */}
          <div className="row g-3 mb-4">
            {progressCards.map((card) => {
              const pct = calcPercent(card.completed, card.total);
              const remaining = Math.max(0, card.total - card.completed);
              return (
                <div key={card.key} className="col-md-4">
                  <div
                    className="dash-stat-card h-100 d-flex flex-column justify-content-between"
                    style={{
                      ["--stat-accent" as any]: card.accentColor,
                      ["--stat-glow" as any]: card.glowColor,
                      ["--stat-border-hover" as any]: card.borderHover,
                    }}
                  >
                    <div>
                      <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
                        <div
                          className="dash-stat-icon"
                          style={{
                            backgroundColor: card.bgTint,
                            color: card.accentColor,
                          }}
                        >
                          <i className={`bi ${card.icon}`}></i>
                        </div>
                        <span
                          className="badge rounded-pill fw-bold"
                          style={{
                            backgroundColor: card.bgTint,
                            color: card.badgeTextColor,
                            fontSize: "0.75rem",
                            fontVariantNumeric: "tabular-nums",
                            padding: "0.35rem 0.65rem",
                          }}
                        >
                          {pct}%
                        </span>
                      </div>

                      <h2 className="h6 fw-bold text-dark mb-1">{card.title}</h2>
                      <p className="text-muted small mb-3" style={{ fontSize: "0.76rem" }}>
                        {card.subtitle}
                      </p>

                      <div
                        className="d-flex align-items-baseline gap-2 mb-2"
                        style={{ fontVariantNumeric: "tabular-nums" }}
                      >
                        <span
                          className="fw-bold text-dark"
                          style={{ fontSize: "1.9rem", lineHeight: 1, letterSpacing: "-0.02em" }}
                        >
                          {card.completed}
                        </span>
                        <span className="text-muted fw-semibold small">/ {card.total} total</span>
                      </div>

                      <div
                        className="rounded-pill overflow-hidden mb-2"
                        style={{ height: "7px", backgroundColor: "#e2e8f0" }}
                      >
                        <div
                          className="h-100 rounded-pill"
                          style={{
                            width: `${pct}%`,
                            background: card.barGradient,
                            transition: "width 0.45s ease",
                          }}
                        />
                      </div>

                      <div className="d-flex align-items-center justify-content-between text-muted mb-3" style={{ fontSize: "0.74rem" }}>
                        <span>
                          {remaining === 0 && card.total > 0 ? (
                            <span className="text-success fw-semibold">
                              <i className="bi bi-check-circle-fill me-1"></i>All completed!
                            </span>
                          ) : (
                            `${remaining} remaining`
                          )}
                        </span>
                      </div>
                    </div>

                    <Link href={card.href} className="dash-stat-cta mt-auto">
                      <span>{card.ctaLabel}</span>
                      <i className="bi bi-arrow-right"></i>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 3. Academic Helpdesk Card */}
          <div className="dash-helpdesk-card mb-4">
            <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
              <div className="d-flex align-items-center gap-3">
                <div
                  className="dash-stat-icon"
                  style={{ width: "38px", height: "38px", fontSize: "1rem", backgroundColor: "#eff6ff", color: "#2563eb" }}
                >
                  <i className="bi bi-life-preserver"></i>
                </div>
                <div>
                  <span
                    className="d-block fw-bold text-primary text-uppercase"
                    style={{ fontSize: "0.68rem", letterSpacing: "0.05em" }}
                  >
                    Academic Helpdesk
                  </span>
                  <h2 className="card-title mb-0 fs-6 fw-bold" style={{ color: "#0f172a" }}>
                    Need Scheduling or Portal Help?
                  </h2>
                </div>
              </div>
              <span
                className="badge rounded-pill d-inline-flex align-items-center gap-2 fw-semibold flex-shrink-0"
                style={{
                  backgroundColor: "#dcfce7",
                  color: "#15803d",
                  border: "1px solid #bbf7d0",
                  fontSize: "0.7rem",
                  padding: "0.32rem 0.68rem",
                }}
              >
                <span className="dash-pulse-dot"></span>
                Active
              </span>
            </div>

            <p className="mb-3" style={{ color: "#475569", fontSize: "0.84rem", lineHeight: 1.5 }}>
              Reach our administration desk for batch rescheduling, portal credentials, or academic assistance.
            </p>

            <div className="row g-3">
              <div className="col-md-6">
                <a href="mailto:support@datadrix.com" className="helpdesk-channel h-100 bg-white">
                  <div className="d-flex align-items-center gap-2 min-w-0">
                    <div
                      className="launchpad-icon-box"
                      style={{ backgroundColor: "#dbeafe", color: "#1d4ed8" }}
                    >
                      <i className="bi bi-envelope-fill"></i>
                    </div>
                    <div className="min-w-0">
                      <div className="fw-bold text-nowrap" style={{ color: "#0f172a", fontSize: "0.84rem" }}>
                        Email Support
                      </div>
                      <div className="text-truncate" style={{ color: "#475569", fontSize: "0.76rem" }}>
                        support@datadrix.com
                      </div>
                    </div>
                  </div>
                  <i className="bi bi-arrow-up-right flex-shrink-0" style={{ color: "#64748b", fontSize: "0.85rem" }}></i>
                </a>
              </div>

              <div className="col-md-6">
                <a href="tel:+919310936989" className="helpdesk-channel h-100 bg-white">
                  <div className="d-flex align-items-center gap-2 min-w-0">
                    <div
                      className="launchpad-icon-box"
                      style={{ backgroundColor: "#dcfce7", color: "#15803d" }}
                    >
                      <i className="bi bi-telephone-fill"></i>
                    </div>
                    <div className="min-w-0">
                      <div className="fw-bold text-nowrap" style={{ color: "#0f172a", fontSize: "0.84rem" }}>
                        Admission Line
                      </div>
                      <div className="text-nowrap" style={{ color: "#475569", fontSize: "0.76rem", whiteSpace: "nowrap" }}>
                        +91 93109 36989
                      </div>
                    </div>
                  </div>
                  <span
                    className="badge flex-shrink-0"
                    style={{
                      backgroundColor: "#f8fafc",
                      color: "#334155",
                      border: "1px solid #cbd5e1",
                      fontSize: "0.66rem",
                      fontWeight: 600,
                      padding: "0.22rem 0.48rem",
                    }}
                  >
                    Mon–Sat
                  </span>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Right Sidebar Column (4 cols): Academic Tools, Support, Announcements */}
        <div className="col-lg-4">
          {/* 1. Cloud Labs & Dev Launchpad (Super Useful) */}
          <div className="datadrix-card dash-sidebar-card mb-4">
            <div className="d-flex align-items-center gap-3 mb-2">
              <div
                className="card-icon-wrapper mb-0"
                style={{ width: "34px", height: "34px", fontSize: "0.95rem", backgroundColor: "#eff6ff", color: "#2563eb" }}
              >
                <i className="bi bi-rocket-takeoff-fill"></i>
              </div>
              <h2 className="card-title mb-0 fs-6">Cloud Labs &amp; Dev Tools</h2>
            </div>
            <p className="text-secondary small mb-3">One-click cloud runtimes and coding playgrounds:</p>

            <div className="launchpad-grid">
              <a href="https://www.datadrix.com/verify-certificate" target="_blank" rel="noopener noreferrer" className="launchpad-item">
                <div className="d-flex align-items-center gap-3">
                  <div className="launchpad-icon-box" style={{ backgroundColor: "#dcfce7", color: "#15803d" }}>
                    <i className="bi bi-patch-check-fill"></i>
                  </div>
                  <div>
                    <div className="fw-bold small">Verification</div>
                    <div className="text-muted" style={{ fontSize: "0.75rem" }}>Verify your Datadrix certificate</div>
                  </div>
                </div>
                <i className="bi bi-box-arrow-up-right text-muted small"></i>
              </a>

              <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="launchpad-item">
                <div className="d-flex align-items-center gap-3">
                  <div className="launchpad-icon-box" style={{ backgroundColor: "#f1f5f9", color: "#0f172a" }}>
                    <i className="bi bi-github"></i>
                  </div>
                  <div>
                    <div className="fw-bold small">Github Repo</div>
                    <div className="text-muted" style={{ fontSize: "0.75rem" }}>Repositories &amp; starter code</div>
                  </div>
                </div>
                <i className="bi bi-box-arrow-up-right text-muted small"></i>
              </a>

              <a href="https://sqliteonline.com" target="_blank" rel="noopener noreferrer" className="launchpad-item">
                <div className="d-flex align-items-center gap-3">
                  <div className="launchpad-icon-box" style={{ backgroundColor: "#ecfdf5", color: "#059669" }}>
                    <i className="bi bi-database-fill-gear"></i>
                  </div>
                  <div>
                    <div className="fw-bold small">Sql Playground</div>
                    <div className="text-muted" style={{ fontSize: "0.75rem" }}>Query MySQL Live</div>
                  </div>
                </div>
                <i className="bi bi-box-arrow-up-right text-muted small"></i>
              </a>

              <a href="https://docs.python.org/3.12/" target="_blank" rel="noopener noreferrer" className="launchpad-item">
                <div className="d-flex align-items-center gap-3">
                  <div className="launchpad-icon-box" style={{ backgroundColor: "#e0f2fe", color: "#0284c7" }}>
                    <i className="bi bi-code-slash"></i>
                  </div>
                  <div>
                    <div className="fw-bold small">Python 3.12 official</div>
                    <div className="text-muted" style={{ fontSize: "0.75rem" }}>Standard library &amp; API manual</div>
                  </div>
                </div>
                <i className="bi bi-box-arrow-up-right text-muted small"></i>
              </a>

              <a href="https://www.kaggle.com/datasets" target="_blank" rel="noopener noreferrer" className="launchpad-item">
                <div className="d-flex align-items-center gap-3">
                  <div className="launchpad-icon-box" style={{ backgroundColor: "#fae8ff", color: "#a21caf" }}>
                    <i className="bi bi-pie-chart-fill"></i>
                  </div>
                  <div>
                    <div className="fw-bold small">Kaggle Dataset</div>
                    <div className="text-muted" style={{ fontSize: "0.75rem" }}>Dataset for Practice</div>
                  </div>
                </div>
                <i className="bi bi-box-arrow-up-right text-muted small"></i>
              </a>
            </div>
          </div>

          {/* 2. 1-on-1 Academic & Doubt Clearing Support */}
          <div className="datadrix-card dash-sidebar-card mb-4">
            <div className="d-flex align-items-center gap-3 mb-2">
              <div
                className="card-icon-wrapper mb-0"
                style={{ width: "34px", height: "34px", fontSize: "0.95rem", backgroundColor: "#ecfdf5", color: "#059669" }}
              >
                <i className="bi bi-headset"></i>
              </div>
              <h2 className="card-title mb-0 fs-6">1-on-1 Academic Support</h2>
            </div>
            <p className="text-secondary small mb-3">
              Stuck on a problem or Python code bug? Connect directly with faculty mentors.
            </p>

            <div className="p-3 bg-light rounded-3 border mb-3">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <span className="small fw-bold text-dark">Weekly Doubt Hours:</span>
                <span className="badge bg-success-subtle text-success border border-success-subtle">Online</span>
              </div>
              <div className="small text-secondary">
                <i className="bi bi-clock me-1 text-primary"></i> <strong>Friday:</strong> 10:00 AM – 10:00 PM IST
              </div>
              <div className="small text-secondary mt-1">
                <i className="bi bi-person-check me-1 text-primary"></i> <strong>Faculty:</strong> Datadrix Academic Leads
              </div>
            </div>

            <button
              type="button"
              className="btn btn-outline-primary btn-sm w-100 fw-semibold mb-2"
              onClick={() => {
                setDoubtBooked(false);
                setActiveModal("doubt");
              }}
            >
              <i className="bi bi-calendar-event me-1"></i> Book 1-on-1 Doubt Slot
            </button>

            <a
              href="https://chat.whatsapp.com"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-light border btn-sm w-100 text-muted"
            >
              <i className="bi bi-whatsapp text-success me-1"></i> Student Cohort Community
            </a>
          </div>

          {/* 3. Active Competitions & Hackathons */}
          <div className="datadrix-card dash-sidebar-card mb-4">
            <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
              <div className="d-flex align-items-center gap-3 min-w-0">
                <div
                  className="card-icon-wrapper mb-0 flex-shrink-0"
                  style={{ width: "34px", height: "34px", fontSize: "0.95rem", backgroundColor: "#fef3c7", color: "#d97706" }}
                >
                  <i className="bi bi-briefcase-fill"></i>
                </div>
                <h2 className="card-title mb-0 fs-6">Case Study</h2>
              </div>
              <Link href="/case-study" className="small text-primary text-decoration-none fw-semibold flex-shrink-0">
                All <i className="bi bi-arrow-right"></i>
              </Link>
            </div>

            <div className="d-flex flex-column gap-3">
              {/* Notice 1 */}
              <div className="p-3 bg-light rounded-3 border">
                <div className="d-flex justify-content-between align-items-center gap-2 mb-2">
                  <span className="badge bg-primary-subtle text-primary fw-bold" style={{ fontSize: "0.675rem" }}>
                    HACKATHON
                  </span>
                  <span className="text-muted text-nowrap" style={{ fontSize: "0.725rem" }}>
                    Starts Dec 1
                  </span>
                </div>
                <div className="fw-semibold text-dark small mb-1">Datadrix Winter ML Hackathon 2026</div>
                <p className="text-secondary small mb-0" style={{ fontSize: "0.775rem", lineHeight: 1.45 }}>
                  Predictive healthcare models competition with a ₹50,000 prize pool and certificates.
                </p>
              </div>

              {/* Notice 2 */}
              <div className="p-3 bg-light rounded-3 border">
                <div className="d-flex justify-content-between align-items-center gap-2 mb-2">
                  <span className="badge bg-success-subtle text-success fw-bold" style={{ fontSize: "0.675rem" }}>
                    PLACEMENT DRIVE
                  </span>
                  <span className="text-muted text-nowrap" style={{ fontSize: "0.725rem" }}>
                    Upcoming
                  </span>
                </div>
                <div className="fw-semibold text-dark small mb-1">Mock Technical Interviews</div>
                <p className="text-secondary small mb-0" style={{ fontSize: "0.775rem", lineHeight: 1.45 }}>
                  Weekend slots for 1-on-1 resume reviews and live coding mock rounds with hiring partners.
                </p>
              </div>

              {/* Notice 3 */}
              <div className="p-3 bg-light rounded-3 border">
                <div className="d-flex justify-content-between align-items-center gap-2 mb-2">
                  <span className="badge bg-warning-subtle text-dark fw-bold" style={{ fontSize: "0.675rem" }}>
                    CERTIFICATION
                  </span>
                  <span className="text-muted text-nowrap" style={{ fontSize: "0.725rem" }}>
                    Mandatory
                  </span>
                </div>
                <div className="fw-semibold text-dark small mb-1">DCDSP Credential Eligibility</div>
                <p className="text-secondary small mb-0" style={{ fontSize: "0.775rem", lineHeight: 1.45 }}>
                  Requires 80% attendance in live lectures and at least 5 completed hands-on lab submissions.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODAL: Book 1-on-1 Doubt Slot                                             */}
      {/* ========================================================================= */}
      <div
        className={`modal fade ${activeModal === "doubt" ? "show d-block" : ""}`}
        id="doubtModal"
        tabIndex={-1}
        aria-labelledby="doubtModalLabel"
        aria-hidden={activeModal === "doubt" ? "false" : "true"}
        style={{
          display: activeModal === "doubt" ? "block" : "none",
          zIndex: 1055,
          backgroundColor: activeModal === "doubt" ? "rgba(0, 0, 0, 0.5)" : undefined,
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) closeModal();
        }}
      >
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content border-0 shadow-lg">
            <div className="modal-header">
              <h5 className="modal-title fs-6 fw-bold" id="doubtModalLabel">
                <i className="bi bi-headset text-primary me-2"></i> Book 1-on-1 Faculty Doubt Session
              </h5>
              <button type="button" className="btn-close" onClick={closeModal} aria-label="Close"></button>
            </div>
            <div className="modal-body p-4">
              {!doubtBooked ? (
                <div id="doubtBookingForm">
                  <p className="text-muted small mb-3">
                    Reserve an individual 15-minute slot with a Datadrix faculty mentor to troubleshoot code, review labs, or ask conceptual questions.
                  </p>

                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Course</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={student.course}
                      readOnly
                      disabled
                      tabIndex={-1}
                      style={{
                        backgroundColor: "#f1f5f9",
                        color: "#475569",
                        cursor: "not-allowed",
                      }}
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Select Preferred Doubt Hour Slot</label>
                    <select
                      className="form-select form-select-sm"
                      id="doubtSlotSelect"
                      value={doubtSlot}
                      onChange={(e) => setDoubtSlot(e.target.value)}
                    >
                      {FRIDAY_DOUBT_SLOTS.map((slot) => (
                        <option key={slot.value} value={slot.value}>
                          {slot.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-semibold">What would you like to discuss?</label>
                    <textarea
                      className="form-control form-control-sm"
                      id="doubtQuestionText"
                      rows={3}
                      placeholder="Briefly describe your question or paste code error message..."
                      value={doubtQuestion}
                      onChange={(e) => setDoubtQuestion(e.target.value)}
                    ></textarea>
                  </div>

                  <div className="d-grid gap-2">
                    <button
                      type="button"
                      className="btn btn-primary-datadrix py-2 fw-semibold"
                      id="confirmDoubtBtn"
                      onClick={() => setDoubtBooked(true)}
                    >
                      Confirm Doubt Slot Booking
                    </button>
                  </div>
                </div>
              ) : (
                <div id="doubtSuccessMessage" className="text-center py-3">
                  <i className="bi bi-check-circle-fill text-success fs-1 mb-2 d-block"></i>
                  <h6 className="fw-bold text-dark">Doubt Slot Confirmed!</h6>
                  <p className="text-secondary small mb-3">
                    A Google Meet invitation has been dispatched to <strong>{student.email}</strong>.
                  </p>
                  <button type="button" className="btn btn-sm btn-outline-secondary" onClick={closeModal}>
                    Close
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
