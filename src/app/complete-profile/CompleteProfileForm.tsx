"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { withBasePath } from "@/lib/basePath";

interface CompleteProfileFormProps {
  email: string;
  name: string;
  currentCourse?: string;
  currentPhone?: string;
}

const GOOGLE_COURSE_OPTIONS = [
  "Python",
  "MySQL",
  "Data Science",
  "Data Analytics",
  "Data Engineering",
  "GenAI",
  "Agentic AI",
  "PowerBI",
  "DSA with Java",
  "Mern Stack",
  "PySpark",
  "Playwright Testing",
] as const;

export default function CompleteProfileForm({
  email,
  name,
  currentCourse = "",
  currentPhone = "",
}: CompleteProfileFormProps) {
  const router = useRouter();
  const initialCourse =
    GOOGLE_COURSE_OPTIONS.find(
      (opt) => opt.toLowerCase() === (currentCourse || "").trim().toLowerCase()
    ) || "";
  const [course, setCourse] = useState<string>(initialCourse);
  const [phone, setPhone] = useState(currentPhone === "Pending" ? "" : currentPhone);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    await fetch(withBasePath("/api/auth/logout"), { method: "POST" });
    window.location.href = withBasePath("/login");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!course.trim()) {
      setError("Please select your course.");
      return;
    }

    const cleanPhone = phone.trim();
    if (!cleanPhone || cleanPhone === "Pending") {
      setError("Please enter your active mobile number.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch(withBasePath("/api/auth/complete-profile"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ course, phone: cleanPhone }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to update profile.");
        setLoading(false);
        return;
      }

      router.push(data.redirectUrl || "/dashboard");
      router.refresh();
    } catch {
      setError("An unexpected network error occurred. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="auth-wrapper single-frame-body">
      <div className="auth-card" style={{ maxWidth: "460px", padding: "1.5rem 1.75rem" }}>
        {/* Modal / Card Header */}
        <div className="text-center mb-3">
          <div
            className="d-inline-flex align-items-center justify-content-center rounded-circle shadow-sm mb-2"
            style={{
              width: "58px",
              height: "58px",
              background: "linear-gradient(135deg, #fff7ed 0%, #ffedd5 100%)",
              border: "2px solid #fdba74",
            }}
          >
            <i className="bi bi-person-fill-gear" style={{ fontSize: "1.8rem", color: "#ea580c" }}></i>
          </div>
          <h1 className="auth-title h5 fw-bold text-dark mb-1">Complete Your Profile</h1>
          <p
            className="auth-subtitle small text-muted mb-2"
            style={{ fontSize: "0.85rem", lineHeight: 1.45 }}
          >
            Welcome, <strong>{name}</strong>! Please select your enrolled course track and enter your active mobile number to access your student dashboard.
          </p>
          <div className="d-inline-flex align-items-center gap-1.5 badge bg-light text-secondary border px-3 py-1.5 rounded-pill small">
            <i className="bi bi-google text-danger me-1"></i>
            <span>{email}</span>
            <span className="text-success ms-1">&bull; Verified</span>
          </div>
        </div>

        {error && (
          <div className="alert alert-danger py-2 px-3 small rounded-3 mb-3">
            <i className="bi bi-exclamation-triangle-fill me-1"></i> {error}
          </div>
        )}

        {/* Onboarding Form */}
        <form onSubmit={handleSubmit} noValidate>
          {/* Course Selection Dropdown */}
          <div className="mb-3">
            <label htmlFor="course" className="form-label fw-semibold text-dark small mb-1">
              <i className="bi bi-mortarboard-fill text-primary me-1"></i> Target Course Track <span className="text-danger">*</span>
            </label>
            <div className="input-group">
              <span className="input-group-text bg-light text-muted border-end-0">
                <i className="bi bi-book"></i>
              </span>
              <select
                id="course"
                name="course"
                className="form-select border-start-0"
                value={course}
                onChange={(e) => setCourse(e.target.value)}
                required
              >
                <option value="" disabled>
                  Select your course...
                </option>
                {GOOGLE_COURSE_OPTIONS.map((courseOption) => (
                  <option key={courseOption} value={courseOption}>
                    {courseOption}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Mobile Number Input */}
          <div className="mb-4">
            <label htmlFor="phone" className="form-label fw-semibold text-dark small mb-1">
              <i className="bi bi-telephone-fill text-success me-1"></i> Mobile Number <span className="text-danger">*</span>
            </label>
            <div className="input-group">
              <span className="input-group-text bg-light text-muted border-end-0">
                <i className="bi bi-phone"></i>
              </span>
              <input
                id="phone"
                type="tel"
                name="phone"
                className="form-control border-start-0"
                placeholder="e.g. +91 9876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </div>
            <small className="text-muted d-block mt-1" style={{ fontSize: "0.75rem" }}>
              <i className="bi bi-shield-check me-1 text-primary"></i>
              Used for cohort announcements, lab mentorship, and academic updates.
            </small>
          </div>

          {/* Submit CTA Button */}
          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary-datadrix w-100 py-2.5 fw-semibold d-flex align-items-center justify-content-center gap-2 shadow-sm"
          >
            {loading ? (
              <span>
                <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                Saving Profile...
              </span>
            ) : (
              <>
                <span>Save &amp; Continue to Dashboard</span>
                <i className="bi bi-arrow-right"></i>
              </>
            )}
          </button>
        </form>

        {/* Sign Out Button */}
        <div className="mt-3 pt-3 border-top text-center">
          <button
            type="button"
            onClick={handleLogout}
            className="btn btn-outline-danger btn-sm w-100 py-2 rounded-3 fw-semibold d-flex align-items-center justify-content-center gap-2"
          >
            <i className="bi bi-box-arrow-right"></i>
            <span>Sign Out Instead</span>
          </button>
        </div>
      </div>
    </div>
  );
}
