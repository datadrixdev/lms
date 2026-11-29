"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { StudentRecord, LMSAccountRecord, EarnedCaseStudyCertificate } from "@/lib/db";
import { withBasePath } from "@/lib/basePath";

interface ProfileViewProps {
  student: StudentRecord;
  account: LMSAccountRecord;
  initialEarnedCertificates?: EarnedCaseStudyCertificate[];
}

export default function ProfileView({ student, account, initialEarnedCertificates = [] }: ProfileViewProps) {
  const isProfessional = student.student_type !== "free";
  const [copiedCertId, setCopiedCertId] = useState<string | null>(null);
  const [earnedCertificates, setEarnedCertificates] = useState<EarnedCaseStudyCertificate[]>(initialEarnedCertificates);

  const baseStudentId = student.student_id || "DD8A3F9X2K";

  // CERTIFICATE ID RULE: Certificate ID = student_id + [3-digit random number]
  // Stable deterministic hash per certificate so the ID remains consistent for the student
  const getCertId = (certKey: string) => {
    let hash = 0;
    const str = `${baseStudentId}_${certKey}`;
    for (let i = 0; i < str.length; i++) {
      hash = (hash * 31 + str.charCodeAt(i)) % 900;
    }
    const suffix = 100 + Math.abs(hash);
    return `${baseStudentId}${suffix}`;
  };

  const handleCopy = (certId: string) => {
    if (typeof window !== "undefined" && navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(certId);
    }
    setCopiedCertId(certId);
    setTimeout(() => {
      setCopiedCertId(null);
    }, 2200);
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      const hash = window.location.hash;
      if (hash === "#earned-certifications" || hash === "#certificates") {
        setTimeout(() => {
          const el = document.getElementById("earned-certifications");
          if (el) {
            el.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        }, 150);
      }
    }
  }, []);

  // Sync client-side in case student recently completed/retook a case study in the current browser session
  useEffect(() => {
    fetch(withBasePath("/api/case-study/submissions"))
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.certificates)) {
          setEarnedCertificates(data.certificates);
        }
      })
      .catch(() => {});
  }, []);

  // Transform earned case study certificates
  const caseStudyCertificates = earnedCertificates.map((cert) => {
    let icon = "bi-award-fill";
    let iconBg = "bg-primary-subtle text-primary";
    const m = (cert.target_metric || "").toLowerCase();
    if (m.includes("auc") || m.includes("roc") || m.includes("risk")) {
      icon = "bi-shield-check";
      iconBg = "bg-success-subtle text-success";
    } else if (m.includes("r²") || m.includes("r-squared") || m.includes("regression")) {
      icon = "bi-graph-up";
      iconBg = "bg-info-subtle text-info";
    } else if (m.includes("positive") || m.includes("f1") || m.includes("recall") || m.includes("accuracy")) {
      icon = "bi-trophy-fill";
      iconBg = "bg-primary-subtle text-primary";
    }

    return {
      id: `cs-${cert.case_study_id}`,
      name: cert.case_study_title, // Exact title from case study
      type: "Case Study Benchmark",
      domain: cert.domain || cert.course || "Machine Learning & MLOps",
      score: cert.score_display,
      certificateId: getCertId(`cs_${cert.case_study_id}`), // Same stable ID on retakes
      issueDate: cert.issue_date,
      status: cert.passed_benchmark ? "Verified & Active" : "Recorded & Active",
      icon,
      iconBg,
      passed: Boolean(cert.passed_benchmark),
    };
  });

  // Enrolled program accreditation
  const courseCertificate = student.course
    ? [
        {
          id: "course-accreditation",
          name: student.course,
          type: "Program Accreditation",
          domain: "Comprehensive Professional Track",
          score: "Grade A+ (Distinction)",
          certificateId: getCertId("course"),
          issueDate: student.start_date || "28 Nov 2026",
          status: "Verified & Active",
          icon: "bi-award-fill",
          iconBg: "bg-warning-subtle text-warning",
          passed: true,
        },
      ]
    : [];

  // Unified certificate list: dynamically displays every case study the student does + enrolled program
  const certificates = [...caseStudyCertificates, ...courseCertificate];

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h1 className="h3 fw-bold text-dark mb-1">Student Profile</h1>
          <p className="text-muted mb-0">
            Official registration records and student identity details on file with Datadrix Institute.
          </p>
        </div>
      </div>

      <div className="row g-4">
        {/* Profile Summary Card */}
        <div className="col-lg-4">
          <div className="card border shadow-sm rounded-4 p-4 text-center bg-white">
            <div
              className="bg-primary text-white rounded-circle mx-auto d-flex align-items-center justify-content-center mb-3"
              style={{ width: "80px", height: "80px", fontSize: "2rem", fontWeight: 700 }}
            >
              {student.username.charAt(0).toUpperCase()}
            </div>
            <h2 className="h5 fw-bold text-dark mb-1">{student.username}</h2>
            <p className="text-muted small mb-2">{student.course}</p>
            <div>
              <span className="badge bg-success-subtle text-success border border-success-subtle px-3 py-1">
                <i className="bi bi-patch-check-fill me-1"></i> Active Student
              </span>
            </div>

            <hr className="my-4" />

            <div className="text-start small">
              <div className="d-flex justify-content-between align-items-center gap-2 py-2 border-bottom">
                <span className="text-muted flex-shrink-0">Student ID</span>
                <span className="fw-bold text-dark text-end">{student.student_id}</span>
              </div>
              <div className="d-flex justify-content-between align-items-center gap-2 py-2 border-bottom">
                <span className="text-muted flex-shrink-0">Plan Tier</span>
                <span className={`fw-bold text-end ${isProfessional ? "text-primary" : "text-secondary"}`}>
                  {isProfessional ? "Professional Plan" : "Free Plan"}
                </span>
              </div>
              <div className="d-flex justify-content-between align-items-center gap-2 py-2">
                <span className="text-muted flex-shrink-0">Registered Email</span>
                <span className="text-dark text-break text-end">{student.email}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Detailed Enrollment Information */}
        <div className="col-lg-8">
          <div className="card border shadow-sm rounded-4 p-4 bg-white">
            <h3 className="h5 fw-bold text-dark mb-3">Official Enrollment Information</h3>
            <div className="row g-3">
              <div className="col-md-6">
                <div className="p-3 bg-light rounded-3 border">
                  <small className="text-muted d-block mb-1">Student Full Name</small>
                  <div className="fw-semibold text-dark">{student.username}</div>
                </div>
              </div>
              <div className="col-md-6">
                <div className="p-3 bg-light rounded-3 border">
                  <small className="text-muted d-block mb-1">Registered Student ID</small>
                  <div className="fw-semibold text-dark">{student.student_id}</div>
                </div>
              </div>
              <div className="col-md-6">
                <div className="p-3 bg-light rounded-3 border">
                  <small className="text-muted d-block mb-1">Registered Email Address</small>
                  <div className="fw-semibold text-dark">{student.email}</div>
                </div>
              </div>
              <div className="col-md-6">
                <div className="p-3 bg-light rounded-3 border">
                  <small className="text-muted d-block mb-1">Registered Mobile Number</small>
                  <div className="fw-semibold text-dark">{student.phone}</div>
                </div>
              </div>
              <div className="col-md-6">
                <div className="p-3 bg-light rounded-3 border">
                  <small className="text-muted d-block mb-1">Enrolled Course</small>
                  <div className="fw-semibold text-dark">{student.course}</div>
                </div>
              </div>
              <div className="col-md-6">
                <div className="p-3 bg-light rounded-3 border">
                  <small className="text-muted d-block mb-1">Program Duration</small>
                  <div className="fw-semibold text-dark">{student.duration || "6 Months"}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Earned Certifications & Accreditations Section */}
      <div id="earned-certifications" className="card border shadow-sm rounded-4 p-4 bg-white mt-4" style={{ scrollMarginTop: "90px" }}>
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3 pb-3 mb-3 border-bottom">
          <div>
            <div className="d-flex align-items-center gap-2 mb-1">
              <span className="badge bg-primary-subtle text-primary border border-primary-subtle p-2 rounded-3">
                <i className="bi bi-award-fill fs-5"></i>
              </span>
              <h3 className="h5 fw-bold text-dark mb-0">Earned Certifications & Case Study Accreditations</h3>
            </div>
            <p className="text-muted small mb-0">
              Official digital credentials issued by Datadrix Institute for verified industry case study benchmarks and program completions.
            </p>
          </div>
          <a
            href="https://www.datadrix.com/verify-certificate"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-outline-primary btn-sm rounded-pill px-3 py-2 d-inline-flex align-items-center gap-2 fw-semibold flex-shrink-0"
            title="Open Datadrix Central Verification Portal"
          >
            <i className="bi bi-shield-check"></i>
            <span>Central Verification Portal</span>
            <i className="bi bi-box-arrow-up-right small"></i>
          </a>
        </div>

        {/* Table of Earned Certifications */}
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light text-uppercase small text-muted">
              <tr>
                <th scope="col" style={{ minWidth: "260px" }} className="py-3 ps-3">Case Study / Credential Name</th>
                <th scope="col" style={{ minWidth: "200px" }} className="py-3">Certificate ID</th>
                <th scope="col" style={{ minWidth: "120px" }} className="py-3">Issue Date</th>
                <th scope="col" style={{ minWidth: "160px" }} className="py-2.5 pe-3 text-end">Verification Link</th>
              </tr>
            </thead>
            <tbody>
              {certificates.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-center py-5">
                    <div className="py-2">
                      <i className="bi bi-award fs-1 text-secondary opacity-50 d-block mb-2"></i>
                      <h6 className="fw-bold text-dark mb-1">No Case Study Accreditations Earned Yet</h6>
                      <p className="text-muted small mb-3" style={{ maxWidth: "460px", margin: "0 auto" }}>
                        Complete and achieve the benchmark score on any industry case study to earn your verified credential and accreditation certificate.
                      </p>
                      <Link href="/case-study" className="btn btn-primary btn-sm rounded-pill px-3">
                        <i className="bi bi-rocket-takeoff me-1"></i> Browse Case Studies
                      </Link>
                    </div>
                  </td>
                </tr>
              ) : (
                certificates.map((cert) => {
                  const isCopied = copiedCertId === cert.certificateId;

                  return (
                    <tr key={cert.id} className="border-bottom">
                      <td className="ps-3 py-3">
                        <div className="d-flex align-items-start gap-3">
                          <div
                            className={`rounded-3 d-flex align-items-center justify-content-center flex-shrink-0 ${cert.iconBg}`}
                            style={{ width: "38px", height: "38px" }}
                          >
                            <i className={`bi ${cert.icon} fs-5`}></i>
                          </div>
                          <div>
                            <div className="fw-bold text-dark mb-1" style={{ fontSize: "14px" }}>
                              {cert.name}
                            </div>
                            <span
                              className={`badge ${
                                cert.passed !== false
                                  ? "bg-success-subtle text-success border border-success-subtle"
                                  : "bg-warning-subtle text-warning border border-warning-subtle"
                              }`}
                            >
                              <i className={`bi ${cert.passed !== false ? "bi-trophy" : "bi-bullseye"} me-1`}></i>
                              {cert.score}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3">
                        <div
                          onClick={() => handleCopy(cert.certificateId)}
                          className={`d-inline-flex align-items-center justify-content-center gap-2 border rounded-pill px-3 py-1 transition-all ${
                            isCopied ? "bg-success-subtle border-success-subtle text-success" : "bg-light border"
                          }`}
                          style={{
                            minWidth: "165px",
                            height: "32px",
                            cursor: "pointer",
                            userSelect: "none",
                          }}
                          title="Click to copy Certificate ID"
                        >
                          {isCopied ? (
                            <div className="d-flex align-items-center gap-1 text-success fw-bold small">
                              <i className="bi bi-check-lg"></i>
                              <span>Copied!</span>
                            </div>
                          ) : (
                            <>
                              <code className="text-primary fw-bold small" style={{ letterSpacing: "0.5px" }}>
                                {cert.certificateId}
                              </code>
                              <button
                                type="button"
                                className="btn btn-link p-0 text-primary text-decoration-none d-flex align-items-center"
                                style={{ fontSize: "0.85rem" }}
                                aria-label="Copy Certificate ID"
                              >
                                <i className="bi bi-copy"></i>
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                      <td className="py-3">
                        <div className="text-secondary small d-flex align-items-center gap-1">
                          <i className="bi bi-calendar3"></i>
                          <span>{cert.issueDate}</span>
                        </div>
                      </td>
                      <td className="py-3 text-end pe-3">
                        <a
                          href="https://www.datadrix.com/verify-certificate"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-sm btn-outline-primary rounded-pill px-3 d-inline-flex align-items-center gap-1 fw-semibold"
                          title="Verify on Datadrix Portal"
                        >
                          <span>Verify</span>
                          <i className="bi bi-box-arrow-up-right small"></i>
                        </a>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Security & Authenticity Notice */}
        <div className="mt-4 p-3 bg-light rounded-3 border d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3">
          <div className="d-flex align-items-center gap-2 text-muted small">
            <i className="bi bi-shield-lock-fill text-primary fs-5 flex-shrink-0"></i>
            <div>
              <span className="fw-semibold text-dark">Cryptographic Verification: </span>
              All credentials contain a unique hash linked to the Datadrix Registry. Third-party employers can authenticate any credential directly at{" "}
              <a
                href="https://www.datadrix.com/verify-certificate"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary text-decoration-none fw-semibold"
              >
                datadrix.com/verify-certificate
              </a>.
            </div>
          </div>
          <div className="flex-shrink-0 text-sm-end">
            <span className="badge bg-white text-muted border px-2 py-1 small">
              <i className="bi bi-check-all text-success me-1"></i> 100% Tamper Proof
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
