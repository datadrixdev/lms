"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AssignmentRecord } from "@/lib/db";
import { SyllabusData, SyllabusModule } from "@/lib/syllabus";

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

interface DashboardClientProps {
  student: DashboardStudent;
  syllabus: SyllabusData;
  modules: SyllabusModule[];
  totalModules: number;
  activeModule: SyllabusModule | null;
  assignments: AssignmentRecord[];
  totalAssignments: number;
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

function formatDateShort(dateStr: string | null | undefined): string {
  if (!dateStr) return "";
  const parts = dateStr.split("-");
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

function formatPhase(phase: string | undefined): string {
  if (!phase) return "Phase 1";
  return phase
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function DashboardClient({
  student,
  syllabus,
  modules,
  totalModules,
  activeModule,
  assignments,
  totalAssignments,
}: DashboardClientProps) {
  const [activeModal, setActiveModal] = useState<"live" | "timetable" | "doubt" | null>(null);
  const [doubtBooked, setDoubtBooked] = useState(false);
  const [doubtSlot, setDoubtSlot] = useState("wed-1");
  const [doubtQuestion, setDoubtQuestion] = useState("");

  const closeModal = () => {
    setActiveModal(null);
  };

  return (
    <>
      {/* Welcome Section */}
      <div className="welcome-banner">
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
                <span className="badge badge-professional-plan rounded-pill px-2.5 py-1" style={{ fontSize: "0.75rem" }}>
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
                <span className="badge badge-free-plan rounded-pill px-2.5 py-1" style={{ fontSize: "0.75rem" }}>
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
      </div>

      {student.is_free && (
        <div className="alert alert-warning border border-warning-subtle rounded-3 py-2 px-3 mb-4 d-flex align-items-center justify-content-between flex-wrap gap-2">
          <div className="d-flex align-items-center gap-2">
            <i className="bi bi-gift-fill text-warning fs-5"></i>
            <span className="small text-dark">
              You are exploring the <strong>Free Plan ( Limited Access )</strong> preview tier. To unlock full 1-on-1 mentorship, live project code reviews, and placement assistance, contact administration for a <strong>Professional Plan</strong> account.
            </span>
          </div>
          <a
            href="mailto:support@datadrix.com?subject=Datadrix%20Professional%20Upgrade"
            className="btn btn-sm btn-dark text-white fw-semibold"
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
            Upgrade to Professional
          </a>
        </div>
      )}

      {/* Academic Key Metrics Row (4 KPI Cards in comment, 3 cards in grid) */}
      <div className="dashboard-kpi-grid">
        {/* KPI 1: Curriculum Progress */}
        <div className="kpi-card kpi-blue">
          <div className="kpi-card-header">
            <span className="kpi-card-title">Curriculum Track</span>
            <div className="kpi-card-icon" style={{ backgroundColor: "#eff6ff", color: "#2563eb" }}>
              <i className="bi bi-journal-code"></i>
            </div>
          </div>
          <div className="kpi-card-value">Module {activeModule?.num || "01"}</div>
          <div className="kpi-card-subtitle">
            {totalModules} Professional Modules &bull; Phase 1 Active
          </div>
          <div className="progress mb-2" style={{ height: "6px", backgroundColor: "#e2e8f0", borderRadius: "9999px" }}>
            <div
              className="progress-bar bg-primary"
              role="progressbar"
              style={{ width: "15%", borderRadius: "9999px" }}
              aria-valuenow={15}
              aria-valuemin={0}
              aria-valuemax={100}
            ></div>
          </div>
          <Link href="/my-course" className="kpi-card-link">
            Explore All 19 Modules <i className="bi bi-arrow-right"></i>
          </Link>
        </div>

        {/* KPI 2: Active Assignments */}
        <div className="kpi-card kpi-orange">
          <div className="kpi-card-header">
            <span className="kpi-card-title">Coursework Labs</span>
            <div className="kpi-card-icon" style={{ backgroundColor: "#fff7ed", color: "#ea580c" }}>
              <i className="bi bi-pencil-square"></i>
            </div>
          </div>
          <div className="kpi-card-value">{totalAssignments} Assigned</div>
          <div className="kpi-card-subtitle">
            {assignments && assignments.length > 0 ? (
              <>Next due: <strong>{formatDateShort(assignments[0].due_date)}</strong></>
            ) : (
              <>All coursework currently submitted!</>
            )}
          </div>
          <Link href="/assignments" className="kpi-card-link">
            Open Assignment Board <i className="bi bi-arrow-right"></i>
          </Link>
        </div>

        {/* KPI 4: Academic Credential Standing */}
        <div className="kpi-card kpi-emerald">
          <div className="kpi-card-header">
            <span className="kpi-card-title">Certification Status</span>
            <div className="kpi-card-icon" style={{ backgroundColor: "#ecfdf5", color: "#059669" }}>
              <i className="bi bi-award-fill"></i>
            </div>
          </div>
          <div className="kpi-card-value">DCDSP Candidate</div>
          <div className="kpi-card-subtitle">
            Datadrix Certified Professional &bull; Good Standing
          </div>
          <Link href="/profile#earned-certifications" className="kpi-card-link">
            view all certificate <i className="bi bi-arrow-right"></i>
          </Link>
        </div>
      </div>

      {/* Main 2-Column Academic Grid */}
      <div className="row g-4">
        {/* Left Main Column (8 cols): Learning & Academic Flow */}
        <div className="col-lg-8">
          {/* 1. Continue Learning: Active Module Spotlight */}
          {activeModule && (
            <div className="spotlight-card">
              <div className="d-flex justify-content-between align-items-center mb-2 flex-wrap gap-2">
                <div className="d-flex align-items-center gap-2">
                  <span className="badge bg-primary text-white fw-bold px-2 py-1" style={{ fontSize: "0.725rem" }}>
                    CONTINUE LEARNING
                  </span>
                  <span className="badge bg-light text-secondary border">
                    {formatPhase(activeModule.phase)}
                  </span>
                </div>
                <span className="text-muted small">
                  <i className="bi bi-clock me-1"></i> Module {activeModule.num} of {totalModules}
                </span>
              </div>

              <h2 className="fs-5 fw-bold text-dark mb-2">
                Module {activeModule.num}: {activeModule.title}
              </h2>
              <p className="text-secondary small mb-3">
                {activeModule.desc}
              </p>

              {/* Key Topics Checklist */}
              <div className="bg-light p-3 rounded-3 border mb-3">
                <div className="fw-semibold text-dark small mb-2">
                  <i className="bi bi-list-check text-primary me-1"></i> Core Learning Competencies:
                </div>
                <div className="row g-2">
                  {activeModule.topics &&
                    activeModule.topics.slice(0, 4).map((topic, idx) => (
                      <div key={idx} className="col-md-6">
                        <div className="d-flex align-items-start gap-2 small text-secondary">
                          <i
                            className="bi bi-check-circle-fill text-success flex-shrink-0 mt-0.5"
                            style={{ fontSize: "0.85rem" }}
                          ></i>
                          <span>{topic}</span>
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              {/* Hands-on Lab Highlight */}
              {activeModule.labs && activeModule.labs.length > 0 && (
                <div className="p-2.5 px-3 bg-white rounded-3 border mb-3 d-flex align-items-center gap-2">
                  <i className="bi bi-terminal-fill text-primary fs-5"></i>
                  <div className="small">
                    <strong className="text-dark">Current Practical Lab:</strong>{" "}
                    <span className="text-muted">{activeModule.labs[0]}</span>
                  </div>
                </div>
              )}

              <div className="d-flex gap-2 flex-wrap pt-1">
                <Link href="/my-course" className="btn btn-primary-datadrix btn-sm px-3 py-2 fw-semibold">
                  <i className="bi bi-play-circle-fill me-1"></i> Open Module in Syllabus
                </Link>
                <a
                  href="https://colab.research.google.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline-secondary btn-sm px-3 py-2 fw-semibold"
                >
                  <i className="bi bi-box-arrow-up-right me-1"></i> Launch Google Colab Lab
                </a>
              </div>
            </div>
          )}

          {/* 2. Upcoming Live Batch Lecture & Timetable Card */}
          <div className="schedule-hero-card">
            <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
              <div>
                <span className="pulsing-live-badge mb-1">
                  <span className="pulsing-dot"></span> NEXT UPCOMING LIVE LECTURE
                </span>
                <h2 className="fs-5 fw-bold text-white mb-0 mt-1">
                  Session 04: Vectorized Computing with NumPy &amp; Array Operations
                </h2>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-outline-light px-3 py-1.5"
                onClick={() => setActiveModal("timetable")}
                data-bs-toggle="modal"
                data-bs-target="#timetableModal"
              >
                <i className="bi bi-calendar3 me-1"></i> Full Timetable
              </button>
            </div>

            <div className="row g-2 mb-3">
              <div className="col-sm-6 col-md-3">
                <div className="schedule-pill w-100">
                  <i className="bi bi-calendar-check text-warning"></i>
                  <span>This Saturday</span>
                </div>
              </div>
              <div className="col-sm-6 col-md-3">
                <div className="schedule-pill w-100">
                  <i className="bi bi-clock text-info"></i>
                  <span>10:00 AM – 1:00 PM IST</span>
                </div>
              </div>
              <div className="col-sm-6 col-md-3">
                <div className="schedule-pill w-100">
                  <i className="bi bi-camera-video text-success"></i>
                  <span>Google Meet / Zoom HD</span>
                </div>
              </div>
              <div className="col-sm-6 col-md-3">
                <div className="schedule-pill w-100">
                  <i className="bi bi-person-badge text-primary-subtle"></i>
                  <span>Lead Data Scientist</span>
                </div>
              </div>
            </div>

            <p className="small text-light text-opacity-75 mb-3">
              Interactive live classroom session featuring step-by-step code walkthroughs, array broadcasting rules, memory strides, and live doubt resolution.
            </p>

            <div className="d-flex gap-2 flex-wrap">
              <button
                type="button"
                className="btn btn-light fw-bold btn-sm px-3 py-2"
                onClick={() => setActiveModal("live")}
                data-bs-toggle="modal"
                data-bs-target="#liveClassModal"
              >
                <i className="bi bi-broadcast text-danger me-1"></i> View Live Classroom Details
              </button>
              <a
                href="https://calendar.google.com"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline-light btn-sm px-3 py-2"
              >
                <i className="bi bi-calendar-plus me-1"></i> Add to Google Calendar
              </a>
            </div>

            <div className="mt-3 pt-2 border-top border-secondary border-opacity-25 small text-light text-opacity-50">
              <i className="bi bi-info-circle me-1"></i> Cloud lecture recordings and slide transcripts are published to Learning Materials within 4 hours.
            </div>
          </div>

          {/* 3. Active Coursework & Problem Sets (Live from Database) */}
          <div className="datadrix-card mb-4">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <div className="d-flex align-items-center gap-2">
                <div className="card-icon-wrapper mb-0" style={{ width: "36px", height: "36px", fontSize: "1rem" }}>
                  <i className="bi bi-terminal-check"></i>
                </div>
                <div>
                  <h2 className="card-title mb-0 fs-6">Active Coursework &amp; Assignments</h2>
                  <small className="text-muted">Problem sets and coding labs for {student.course}</small>
                </div>
              </div>
              <Link href="/assignments" className="btn btn-sm btn-outline-primary fw-semibold">
                View All ({totalAssignments}) <i className="bi bi-arrow-right ms-1"></i>
              </Link>
            </div>

            {assignments && assignments.length > 0 ? (
              <div className="d-flex flex-column gap-3">
                {assignments.map((a) => (
                  <div key={a.id} className="p-3 bg-light rounded-3 border assignment-item-card">
                    <div className="d-flex justify-content-between align-items-start gap-2 mb-1 flex-wrap">
                      <span className="fw-bold text-dark fs-6">{a.title}</span>
                      <div className="d-flex gap-1.5 align-items-center">
                        <span className="badge bg-primary-subtle text-primary border border-primary-subtle">
                          <i className="bi bi-star-fill text-warning me-1"></i> {a.total_points} Pts
                        </span>
                        <span className="badge bg-warning-subtle text-dark border border-warning-subtle">
                          <i className="bi bi-calendar-event me-1"></i> Due {formatDateShort(a.due_date)}
                        </span>
                      </div>
                    </div>
                    <p className="text-secondary small mb-3">{a.description}</p>
                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 pt-2 border-top">
                      <span className="small text-muted">
                        <i className="bi bi-tag me-1"></i> {a.course}
                      </span>
                      <div className="d-flex gap-2">
                        {a.resource_link && (
                          <a
                            href={a.resource_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-xs btn-outline-secondary px-2.5 py-1 small"
                          >
                            <i className="bi bi-github me-1"></i> Starter Code
                          </a>
                        )}
                        <Link href="/assignments" className="btn btn-xs btn-primary px-3 py-1 small fw-semibold">
                          Submit Solution <i className="bi bi-upload ms-1"></i>
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state-notice">
                <i className="bi bi-check2-circle fs-3 text-success d-block mb-1"></i>
                <span className="fw-semibold text-dark d-block">No pending assignments at this time</span>
                New problem sets will be assigned by your instructor following upcoming lecture modules.
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar Column (4 cols): Academic Tools, Support, Announcements */}
        <div className="col-lg-4">
          {/* 1. Cloud Labs & Dev Launchpad (Super Useful) */}
          <div className="datadrix-card mb-4">
            <div className="d-flex align-items-center gap-2 mb-2">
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
              <a href="https://colab.research.google.com" target="_blank" rel="noopener noreferrer" className="launchpad-item">
                <div className="d-flex align-items-center gap-2.5">
                  <div className="launchpad-icon-box" style={{ backgroundColor: "#fef3c7", color: "#d97706" }}>
                    <i className="bi bi-gpu-card"></i>
                  </div>
                  <div>
                    <div className="fw-bold small">Google Colab (GPU/CPU)</div>
                    <div className="text-muted" style={{ fontSize: "0.75rem" }}>Instant cloud Jupyter notebook</div>
                  </div>
                </div>
                <i className="bi bi-box-arrow-up-right text-muted small"></i>
              </a>

              <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="launchpad-item">
                <div className="d-flex align-items-center gap-2.5">
                  <div className="launchpad-icon-box" style={{ backgroundColor: "#f1f5f9", color: "#0f172a" }}>
                    <i className="bi bi-github"></i>
                  </div>
                  <div>
                    <div className="fw-bold small">Datadrix GitHub Classroom</div>
                    <div className="text-muted" style={{ fontSize: "0.75rem" }}>Repositories &amp; starter code</div>
                  </div>
                </div>
                <i className="bi bi-box-arrow-up-right text-muted small"></i>
              </a>

              <a href="https://sqliteonline.com" target="_blank" rel="noopener noreferrer" className="launchpad-item">
                <div className="d-flex align-items-center gap-2.5">
                  <div className="launchpad-icon-box" style={{ backgroundColor: "#ecfdf5", color: "#059669" }}>
                    <i className="bi bi-database-fill-gear"></i>
                  </div>
                  <div>
                    <div className="fw-bold small">Interactive SQL Playground</div>
                    <div className="text-muted" style={{ fontSize: "0.75rem" }}>Query MySQL &amp; PostgreSQL live</div>
                  </div>
                </div>
                <i className="bi bi-box-arrow-up-right text-muted small"></i>
              </a>

              <a href="https://docs.python.org/3.12/" target="_blank" rel="noopener noreferrer" className="launchpad-item">
                <div className="d-flex align-items-center gap-2.5">
                  <div className="launchpad-icon-box" style={{ backgroundColor: "#e0f2fe", color: "#0284c7" }}>
                    <i className="bi bi-code-slash"></i>
                  </div>
                  <div>
                    <div className="fw-bold small">Python 3.12 Official Docs</div>
                    <div className="text-muted" style={{ fontSize: "0.75rem" }}>Standard library &amp; API manual</div>
                  </div>
                </div>
                <i className="bi bi-box-arrow-up-right text-muted small"></i>
              </a>

              <a href="https://www.kaggle.com/datasets" target="_blank" rel="noopener noreferrer" className="launchpad-item">
                <div className="d-flex align-items-center gap-2.5">
                  <div className="launchpad-icon-box" style={{ backgroundColor: "#fae8ff", color: "#a21caf" }}>
                    <i className="bi bi-pie-chart-fill"></i>
                  </div>
                  <div>
                    <div className="fw-bold small">Kaggle Datasets Hub</div>
                    <div className="text-muted" style={{ fontSize: "0.75rem" }}>Real-world datasets for practice</div>
                  </div>
                </div>
                <i className="bi bi-box-arrow-up-right text-muted small"></i>
              </a>
            </div>
          </div>

          {/* 2. 1-on-1 Academic & Doubt Clearing Support */}
          <div className="datadrix-card mb-4">
            <div className="d-flex align-items-center gap-2 mb-2">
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
                <i className="bi bi-clock me-1 text-primary"></i> <strong>Wed &amp; Fri:</strong> 7:00 PM – 8:30 PM IST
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
              data-bs-toggle="modal"
              data-bs-target="#doubtModal"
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
          <div className="datadrix-card mb-4">
            <div className="d-flex align-items-center justify-content-between mb-3">
              <div className="d-flex align-items-center gap-2">
                <div
                  className="card-icon-wrapper mb-0"
                  style={{ width: "34px", height: "34px", fontSize: "0.95rem", backgroundColor: "#fef3c7", color: "#d97706" }}
                >
                  <i className="bi bi-briefcase-fill"></i>
                </div>
                <h2 className="card-title mb-0 fs-6">Case Study</h2>
              </div>
              <Link href="/case-study" className="small text-primary text-decoration-none fw-semibold">
                All <i className="bi bi-arrow-right"></i>
              </Link>
            </div>

            <div className="d-flex flex-column gap-2.5">
              {/* Notice 1 */}
              <div className="p-2.5 px-3 bg-light rounded-3 border">
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <span className="badge bg-primary-subtle text-primary fw-bold" style={{ fontSize: "0.675rem" }}>
                    HACKATHON
                  </span>
                  <span className="text-muted" style={{ fontSize: "0.725rem" }}>
                    Starts Dec 1
                  </span>
                </div>
                <div className="fw-semibold text-dark small">Datadrix Winter ML Hackathon 2026</div>
                <p className="text-secondary small mb-0 mt-1" style={{ fontSize: "0.775rem" }}>
                  Predictive healthcare models competition with a ₹50,000 prize pool and certificates.
                </p>
              </div>

              {/* Notice 2 */}
              <div className="p-2.5 px-3 bg-light rounded-3 border">
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <span className="badge bg-success-subtle text-success fw-bold" style={{ fontSize: "0.675rem" }}>
                    PLACEMENT DRIVE
                  </span>
                  <span className="text-muted" style={{ fontSize: "0.725rem" }}>
                    Upcoming
                  </span>
                </div>
                <div className="fw-semibold text-dark small">Mock Technical Interviews</div>
                <p className="text-secondary small mb-0 mt-1" style={{ fontSize: "0.775rem" }}>
                  Weekend slots for 1-on-1 resume reviews and live coding mock rounds with hiring partners.
                </p>
              </div>

              {/* Notice 3 */}
              <div className="p-2.5 px-3 bg-light rounded-3 border">
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <span className="badge bg-warning-subtle text-dark fw-bold" style={{ fontSize: "0.675rem" }}>
                    CERTIFICATION
                  </span>
                  <span className="text-muted" style={{ fontSize: "0.725rem" }}>
                    Mandatory
                  </span>
                </div>
                <div className="fw-semibold text-dark small">DCDSP Credential Eligibility</div>
                <p className="text-secondary small mb-0 mt-1" style={{ fontSize: "0.775rem" }}>
                  Requires 80% attendance in live lectures and at least 5 completed hands-on lab submissions.
                </p>
              </div>
            </div>
          </div>

          {/* 4. Redesigned Datadrix Academic Administration Support Card */}
          <div className="card border-0 shadow-sm rounded-4 overflow-hidden bg-white mb-4" style={{ border: "1px solid #e2e8f0" }}>
            <div
              className="p-3 text-white"
              style={{
                background: "linear-gradient(135deg, #1e293b 0%, #0f172a 100%)",
                borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
              }}
            >
              <div className="d-flex align-items-center justify-content-between mb-2">
                <span className="badge bg-primary text-white border-0 px-2.5 py-1 fw-semibold" style={{ fontSize: "0.7rem", letterSpacing: "0.03em" }}>
                  <i className="bi bi-headset me-1"></i> ACADEMIC HELPDESK
                </span>
                <span className="badge bg-success bg-opacity-25 text-success-emphasis border border-success border-opacity-25 d-flex align-items-center gap-1 px-2 py-0.5" style={{ fontSize: "0.68rem" }}>
                  <span className="rounded-circle bg-success" style={{ width: "6px", height: "6px" }}></span> Active
                </span>
              </div>
              <h3 className="h6 fw-bold text-white mb-1">Need Scheduling or Portal Help?</h3>
              <p className="small mb-0" style={{ color: "#cbd5e1", fontSize: "0.78rem", lineHeight: 1.45 }}>
                Our administration desk is here for batch rescheduling, portal credentials, and academic queries.
              </p>
            </div>

            <div className="p-3 bg-white">
              <div className="d-flex flex-column gap-2">
                {/* Email Channel */}
                <a
                  href="mailto:support@datadrix.com"
                  className="p-2.5 rounded-3 border d-flex align-items-center justify-content-between text-decoration-none text-dark transition-all"
                  style={{ backgroundColor: "#f8fafc" }}
                >
                  <div className="d-flex align-items-center gap-2.5">
                    <div
                      className="rounded-2 p-1.5 bg-primary-subtle text-primary d-flex align-items-center justify-content-center"
                      style={{ width: "32px", height: "32px", fontSize: "0.95rem" }}
                    >
                      <i className="bi bi-envelope-at-fill"></i>
                    </div>
                    <div>
                      <div className="fw-semibold text-dark small" style={{ fontSize: "0.8rem" }}>Email Academic Support</div>
                      <div className="text-muted" style={{ fontSize: "0.72rem" }}>support@datadrix.com</div>
                    </div>
                  </div>
                  <i className="bi bi-arrow-up-right text-muted small"></i>
                </a>

                {/* Telephone Channel */}
                <a
                  href="tel:+919310936989"
                  className="p-2.5 rounded-3 border d-flex align-items-center justify-content-between text-decoration-none text-dark transition-all"
                  style={{ backgroundColor: "#f8fafc" }}
                >
                  <div className="d-flex align-items-center gap-2.5">
                    <div
                      className="rounded-2 p-1.5 bg-success-subtle text-success d-flex align-items-center justify-content-center"
                      style={{ width: "32px", height: "32px", fontSize: "0.95rem" }}
                    >
                      <i className="bi bi-telephone-fill"></i>
                    </div>
                    <div>
                      <div className="fw-semibold text-dark small" style={{ fontSize: "0.8rem" }}>Direct Administration Line</div>
                      <div className="text-muted" style={{ fontSize: "0.72rem" }}>+91 93109 36989</div>
                    </div>
                  </div>
                  <span className="badge bg-light text-secondary border px-2 py-0.5" style={{ fontSize: "0.68rem" }}>Mon–Sat</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: Live Classroom Details                                            */}
      {/* ========================================================================= */}
      <div
        className={`modal fade ${activeModal === "live" ? "show d-block" : ""}`}
        id="liveClassModal"
        tabIndex={-1}
        aria-labelledby="liveClassModalLabel"
        aria-hidden={activeModal === "live" ? "false" : "true"}
        style={{
          display: activeModal === "live" ? "block" : "none",
          zIndex: 1055,
          backgroundColor: activeModal === "live" ? "rgba(0, 0, 0, 0.5)" : undefined,
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) closeModal();
        }}
      >
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content border-0 shadow-lg">
            <div className="modal-header bg-dark text-white">
              <h5 className="modal-title fs-6 fw-bold" id="liveClassModalLabel">
                <i className="bi bi-camera-video-fill text-danger me-2"></i> Datadrix Live Classroom
              </h5>
              <button
                type="button"
                className="btn-close btn-close-white"
                onClick={closeModal}
                data-bs-dismiss="modal"
                aria-label="Close"
              ></button>
            </div>
            <div className="modal-body p-4">
              <div className="text-center mb-3">
                <span className="pulsing-live-badge mb-2">
                  <span className="pulsing-dot"></span> BATCH 2026 LIVE SESSION
                </span>
                <h6 className="fw-bold text-dark mt-2 mb-1">Session 04: Vectorized Computing with NumPy</h6>
                <p className="text-muted small mb-0">Enrolled Course: {student.course}</p>
              </div>

              <div className="bg-light p-3 rounded-3 border mb-3">
                <div className="row g-2 small">
                  <div className="col-6">
                    <span className="text-muted d-block">Batch Schedule:</span>
                    <strong className="text-dark">Saturday, 10:00 AM IST</strong>
                  </div>
                  <div className="col-6">
                    <span className="text-muted d-block">Platform:</span>
                    <strong className="text-dark">Google Meet / Zoom HD</strong>
                  </div>
                  <div className="col-6 mt-2">
                    <span className="text-muted d-block">Meeting ID:</span>
                    <code className="text-primary fw-bold">849 2039 1102</code>
                  </div>
                  <div className="col-6 mt-2">
                    <span className="text-muted d-block">Passcode:</span>
                    <code className="text-primary fw-bold">Datadrix@2026</code>
                  </div>
                </div>
              </div>

              <div className="alert alert-info py-2 small mb-3">
                <i className="bi bi-mic-mute-fill me-1"></i> Please join 5 minutes early with your microphone muted. Have VS Code and JupyterLab open for live coding exercises.
              </div>

              <div className="d-grid gap-2">
                <a
                  href="https://meet.google.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary-datadrix py-2.5 fw-bold text-center"
                >
                  <i className="bi bi-box-arrow-up-right me-1"></i> Launch Live Classroom
                </a>
                <button type="button" className="btn btn-outline-secondary py-2 small" onClick={closeModal} data-bs-dismiss="modal">
                  Close Window
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODAL 2: Batch Timetable                                                  */}
      {/* ========================================================================= */}
      <div
        className={`modal fade ${activeModal === "timetable" ? "show d-block" : ""}`}
        id="timetableModal"
        tabIndex={-1}
        aria-labelledby="timetableModalLabel"
        aria-hidden={activeModal === "timetable" ? "false" : "true"}
        style={{
          display: activeModal === "timetable" ? "block" : "none",
          zIndex: 1055,
          backgroundColor: activeModal === "timetable" ? "rgba(0, 0, 0, 0.5)" : undefined,
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) closeModal();
        }}
      >
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content border-0 shadow-lg">
            <div className="modal-header">
              <h5 className="modal-title fs-6 fw-bold" id="timetableModalLabel">
                <i className="bi bi-calendar3 text-primary me-2"></i> Weekly Batch Schedule &amp; Timetable
              </h5>
              <button type="button" className="btn-close" onClick={closeModal} data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div className="modal-body p-4">
              <p className="text-muted small mb-3">Standard schedule for {student.course} (Regular Cohort):</p>

              <div className="list-group list-group-flush mb-3">
                <div className="list-group-item d-flex justify-content-between align-items-center px-0">
                  <div>
                    <div className="fw-bold small text-dark">
                      <i className="bi bi-calendar2-day text-primary me-1"></i> Saturday Session
                    </div>
                    <div className="text-muted" style={{ fontSize: "0.775rem" }}>
                      Theory, Concepts &amp; Live Implementation
                    </div>
                  </div>
                  <span className="badge bg-primary-subtle text-primary">10:00 AM – 1:00 PM IST</span>
                </div>

                <div className="list-group-item d-flex justify-content-between align-items-center px-0">
                  <div>
                    <div className="fw-bold small text-dark">
                      <i className="bi bi-calendar2-day text-primary me-1"></i> Sunday Session
                    </div>
                    <div className="text-muted" style={{ fontSize: "0.775rem" }}>
                      Hands-on Coding Labs &amp; Case Studies
                    </div>
                  </div>
                  <span className="badge bg-primary-subtle text-primary">10:00 AM – 1:00 PM IST</span>
                </div>

                <div className="list-group-item d-flex justify-content-between align-items-center px-0">
                  <div>
                    <div className="fw-bold small text-dark">
                      <i className="bi bi-chat-dots text-success me-1"></i> Wednesday Office Hours
                    </div>
                    <div className="text-muted" style={{ fontSize: "0.775rem" }}>
                      1-on-1 Faculty Doubt Clearing
                    </div>
                  </div>
                  <span className="badge bg-success-subtle text-success">7:00 PM – 8:30 PM IST</span>
                </div>

                <div className="list-group-item d-flex justify-content-between align-items-center px-0">
                  <div>
                    <div className="fw-bold small text-dark">
                      <i className="bi bi-check2-circle text-warning me-1"></i> Friday Lab Review
                    </div>
                    <div className="text-muted" style={{ fontSize: "0.775rem" }}>
                      Code Review &amp; Assignment Solutions
                    </div>
                  </div>
                  <span className="badge bg-warning-subtle text-dark">7:00 PM – 8:30 PM IST</span>
                </div>
              </div>

              <div className="text-end">
                <button type="button" className="btn btn-secondary btn-sm" onClick={closeModal} data-bs-dismiss="modal">
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODAL 3: Book 1-on-1 Doubt Slot                                           */}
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
              <button type="button" className="btn-close" onClick={closeModal} data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div className="modal-body p-4">
              {!doubtBooked ? (
                <div id="doubtBookingForm">
                  <p className="text-muted small mb-3">
                    Reserve an individual 15-minute slot with a Datadrix faculty mentor to troubleshoot code, review labs, or ask conceptual questions.
                  </p>

                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Course &amp; Module</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={`${student.course} — Module ${activeModule?.num || "01"}`}
                      readOnly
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
                      <option value="wed-1">Wednesday, 7:00 PM – 7:20 PM IST</option>
                      <option value="wed-2">Wednesday, 7:30 PM – 7:50 PM IST</option>
                      <option value="fri-1">Friday, 7:00 PM – 7:20 PM IST</option>
                      <option value="fri-2">Friday, 7:30 PM – 7:50 PM IST</option>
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
                  <button type="button" className="btn btn-sm btn-outline-secondary" onClick={closeModal} data-bs-dismiss="modal">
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
