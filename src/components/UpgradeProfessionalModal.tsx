"use client";

import React, { useEffect, useState } from "react";
import { withBasePath } from "@/lib/basePath";
import { OPEN_UPGRADE_MODAL_EVENT } from "@/lib/upgradeModal";

interface UpgradeUserInfo {
  name?: string;
  email?: string;
  phone?: string;
  course?: string;
  studentId?: string;
}

const CONTACT_TIME_OPTIONS = [
  "Today — Morning (10 AM – 1 PM IST)",
  "Today — Afternoon (1 PM – 5 PM IST)",
  "Today — Evening (5 PM – 8 PM IST)",
  "Tomorrow — Morning (10 AM – 1 PM IST)",
  "Tomorrow — Afternoon (1 PM – 5 PM IST)",
  "Tomorrow — Evening (5 PM – 8 PM IST)",
  "Weekend (Saturday / Sunday)",
  "Custom Date & Time",
] as const;

export default function UpgradeProfessionalModal({
  user,
  initialOpen = false,
}: {
  user: UpgradeUserInfo;
  initialOpen?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(initialOpen);
  const [profile, setProfile] = useState<UpgradeUserInfo>({
    name: user.name || "",
    email: user.email || "",
    phone: user.phone && user.phone !== "Pending" ? user.phone : "Not provided",
    course: user.course || "",
    studentId: user.studentId || "",
  });

  const [contactSlot, setContactSlot] = useState<string>(CONTACT_TIME_OPTIONS[0]);
  const [customContact, setCustomContact] = useState("");
  const [feedback, setFeedback] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    setProfile({
      name: user.name || "",
      email: user.email || "",
      phone: user.phone && user.phone !== "Pending" ? user.phone : "Not provided",
      course: user.course || "",
      studentId: user.studentId || "",
    });
  }, [user.name, user.email, user.phone, user.course, user.studentId]);

  useEffect(() => {
    const handleOpen = async () => {
      setError(null);
      setSubmitted(false);
      setIsOpen(true);

      if (!profile.phone || profile.phone === "Not provided" || !profile.name) {
        try {
          const res = await fetch(withBasePath("/api/upgrade-inquiry"));
          if (res.ok) {
            const data = await res.json();
            setProfile({
              name: data.name || user.name || "",
              email: data.email || user.email || "",
              phone: data.phone || "Not provided",
              course: data.course || user.course || "",
              studentId: data.studentId || user.studentId || "",
            });
          }
        } catch {
          // Keep props fallback cleanly
        }
      }
    };

    window.addEventListener(OPEN_UPGRADE_MODAL_EVENT, handleOpen);
    return () => window.removeEventListener(OPEN_UPGRADE_MODAL_EVENT, handleOpen);
  }, [profile.name, profile.phone, user.course, user.email, user.name, user.studentId]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, submitting]);

  const closeModal = () => {
    if (submitting) return;
    setIsOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const resolvedContact =
      contactSlot === "Custom Date & Time" ? customContact.trim() : contactSlot;

    if (!resolvedContact) {
      setError("Please specify your preferred date and time to contact you.");
      return;
    }

    if (!message.trim()) {
      setError("Please enter your message regarding course enrollment.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(withBasePath("/api/upgrade-inquiry"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contactWhen: resolvedContact,
          feedback: feedback.trim(),
          message: message.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to submit your request right now.");
      } else {
        setSubmitted(true);
        setFeedback("");
        setMessage("");
        setCustomContact("");
      }
    } catch {
      setError("Network error while sending request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const readonlyFieldStyle: React.CSSProperties = {
    backgroundColor: "#f1f5f9",
    color: "#475569",
    borderColor: "#e2e8f0",
    cursor: "not-allowed",
  };

  return (
    <div
      className="modal fade show d-block"
      id="upgradeProfessionalModal"
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-labelledby="upgradeProfessionalModalLabel"
      style={{ zIndex: 1065, backgroundColor: "rgba(15, 23, 42, 0.58)", backdropFilter: "blur(3px)" }}
      onClick={(e) => {
        if (e.target === e.currentTarget) closeModal();
      }}
    >
      <div className="modal-dialog modal-dialog-centered mx-2 mx-sm-auto" style={{ maxWidth: "600px" }}>
        <div
          className="modal-content border-0 shadow-lg rounded-4 overflow-hidden"
          style={{ maxHeight: "calc(100dvh - 1rem)", overflowY: "auto" }}
        >
          <div
            className="modal-header border-0 text-white px-3 px-sm-4 py-2"
            style={{
              background: "linear-gradient(135deg, #17191f 0%, #1e293b 55%, #1e3a8a 100%)",
            }}
          >
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <span
                className="badge rounded-pill px-2 py-1 fw-bold d-inline-flex align-items-center gap-1"
                style={{
                  background: "linear-gradient(135deg, #ffffff 0%, #e2e8f0 100%)",
                  color: "#0f172a",
                  fontSize: "0.66rem",
                }}
              >
                <svg
                  viewBox="0 0 24 24"
                  width="11"
                  height="11"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14" />
                </svg>
                PRO
              </span>
              <h5 className="modal-title fs-6 fw-bold mb-0" id="upgradeProfessionalModalLabel">
                Upgrade to Professional Plan
              </h5>
            </div>
            <button
              type="button"
              className="btn-close btn-close-white"
              onClick={closeModal}
              aria-label="Close"
              disabled={submitting}
            />
          </div>

          <div className="modal-body p-3 bg-white">
            {!submitted ? (
              <form onSubmit={handleSubmit} noValidate>
                {error && (
                  <div className="alert alert-danger py-2 px-3 small rounded-3 mb-2 d-flex align-items-center gap-2">
                    <i className="bi bi-exclamation-triangle-fill flex-shrink-0"></i>
                    <span>{error}</span>
                  </div>
                )}

                <div className="p-2 rounded-3 border bg-light bg-opacity-50 mb-2">
                  <div className="d-flex align-items-center justify-content-between mb-1">
                    <span className="fw-bold text-secondary text-uppercase" style={{ fontSize: "0.66rem", letterSpacing: "0.04em" }}>
                      Student Details
                    </span>
                    <span className="badge bg-secondary-subtle text-secondary border fw-medium" style={{ fontSize: "0.65rem", padding: "0.2rem 0.45rem" }}>
                      <i className="bi bi-lock-fill me-1"></i>Auto-filled
                    </span>
                  </div>

                  <div className="row g-2">
                    <div className="col-sm-4">
                      <label className="form-label fw-semibold text-secondary mb-0" style={{ fontSize: "0.74rem" }}>Full Name</label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        value={profile.name || ""}
                        readOnly
                        disabled
                        tabIndex={-1}
                        style={readonlyFieldStyle}
                      />
                    </div>
                    <div className="col-sm-3">
                      <label className="form-label fw-semibold text-secondary mb-0" style={{ fontSize: "0.74rem" }}>Phone</label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        value={profile.phone || "Not provided"}
                        readOnly
                        disabled
                        tabIndex={-1}
                        style={readonlyFieldStyle}
                      />
                    </div>
                    <div className="col-sm-5">
                      <label className="form-label fw-semibold text-secondary mb-0" style={{ fontSize: "0.74rem" }}>Email Address</label>
                      <input
                        type="email"
                        className="form-control form-control-sm"
                        value={profile.email || ""}
                        readOnly
                        disabled
                        tabIndex={-1}
                        style={readonlyFieldStyle}
                      />
                    </div>
                  </div>
                </div>

                <div className="mb-2">
                  <label htmlFor="upgradeContactWhen" className="form-label fw-semibold text-dark mb-1" style={{ fontSize: "0.78rem" }}>
                    When to Contact for Course Enrollment <span className="text-danger">*</span>
                  </label>
                  <select
                    id="upgradeContactWhen"
                    className="form-select form-select-sm"
                    value={contactSlot}
                    onChange={(e) => setContactSlot(e.target.value)}
                    disabled={submitting}
                  >
                    {CONTACT_TIME_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  {contactSlot === "Custom Date & Time" && (
                    <input
                      type="text"
                      className="form-control form-control-sm mt-1"
                      placeholder="e.g. Friday after 4 PM IST or 15 Dec 11:30 AM"
                      value={customContact}
                      onChange={(e) => setCustomContact(e.target.value)}
                      disabled={submitting}
                    />
                  )}
                </div>

                <div className="mb-2">
                  <label htmlFor="upgradeFeedback" className="form-label fw-semibold text-dark mb-1" style={{ fontSize: "0.78rem" }}>
                    Your Feedback
                  </label>
                  <textarea
                    id="upgradeFeedback"
                    className="form-control form-control-sm"
                    rows={2}
                    placeholder="How has your experience been with the Free Plan & portal so far?"
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    disabled={submitting}
                  />
                </div>

                <div className="mb-2">
                  <label htmlFor="upgradeMessage" className="form-label fw-semibold text-dark mb-1" style={{ fontSize: "0.78rem" }}>
                    Message <span className="text-danger">*</span>
                  </label>
                  <textarea
                    id="upgradeMessage"
                    className="form-control form-control-sm"
                    rows={2}
                    placeholder="Share the course/batch you want to enroll in or any questions for our team..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    disabled={submitting}
                    required
                  />
                </div>

                <div className="d-flex align-items-center justify-content-end gap-2 pt-1">
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary px-3"
                    onClick={closeModal}
                    disabled={submitting}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-sm btn-primary-datadrix px-4 py-1 fw-semibold d-inline-flex align-items-center gap-2"
                    disabled={submitting}
                  >
                    {submitting ? (
                      <>
                        <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                        <span>Sending Request...</span>
                      </>
                    ) : (
                      <>
                        <i className="bi bi-send"></i>
                        <span>Submit Upgrade Request</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            ) : (
              <div className="text-center py-3">
                <div
                  className="rounded-circle d-inline-flex align-items-center justify-content-center mb-3"
                  style={{ width: "58px", height: "58px", backgroundColor: "#dcfce7", color: "#15803d" }}
                >
                  <i className="bi bi-check-circle-fill fs-2"></i>
                </div>
                <h6 className="fw-bold text-dark mb-1">Upgrade Request Sent!</h6>
                <p className="text-secondary small mb-3" style={{ lineHeight: 1.55 }}>
                  Thank you, <strong>{profile.name}</strong>. Your enrollment details and message have been emailed to{" "}
                  <strong>datadrix@gmail.com</strong>. Our admissions team will reach out during your preferred slot.
                </p>
                <button
                  type="button"
                  className="btn btn-sm btn-primary-datadrix px-4 fw-semibold"
                  onClick={closeModal}
                >
                  Done
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
