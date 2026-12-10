"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { withBasePath } from "@/lib/basePath";

interface ChangePasswordViewProps {
  forceFirstLogin?: boolean;
}

export default function ChangePasswordView({ forceFirstLogin = false }: ChangePasswordViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isFirstLogin = forceFirstLogin || searchParams.get("first_login") === "1";

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Policy checks
  const hasLength = newPassword.length >= 8;
  const hasUpper = /[A-Z]/.test(newPassword);
  const hasLower = /[a-z]/.test(newPassword);
  const hasNumber = /[0-9]/.test(newPassword);
  const hasSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(newPassword);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!isFirstLogin && !currentPassword) {
      setError("Please enter your current password.");
      return;
    }

    if (!newPassword || !confirmPassword) {
      setError("Please fill in both new password fields.");
      return;
    }

    if (!hasLength) {
      setError("New password must be at least 8 characters in length.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(withBasePath("/api/auth/change-password"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: isFirstLogin ? undefined : currentPassword,
          newPassword,
          confirmPassword,
          firstLogin: isFirstLogin,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to update password.");
      } else {
        setSuccess(
          isFirstLogin
            ? "Password created successfully! Activating your student portal..."
            : "Password updated successfully! Your credentials are now secure."
        );
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setTimeout(() => {
          const nextUrl = withBasePath(data.redirectUrl || "/dashboard");
          const targetWindow = window.top && window.top !== window ? window.top : window;
          targetWindow.location.href = nextUrl;
        }, 1000);
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="h3 fw-bold text-dark mb-1">
            {isFirstLogin ? "Create New Password" : "Change Password"}
          </h1>
          <p className="text-muted mb-0">
            {isFirstLogin
              ? "Welcome to Datadrix LMS! Set your personalized password to activate your portal."
              : "Update your account credentials to keep your student portal secure."}
          </p>
        </div>
        {!isFirstLogin && (
          <Link href="/profile" className="btn btn-secondary-datadrix">
            <i className="bi bi-arrow-left me-1"></i> Back to Profile
          </Link>
        )}
      </div>

      <div className="row justify-content-center">
        <div className="col-lg-8" style={{ maxWidth: "680px" }}>
          <div className="card border shadow-sm rounded-4 px-4 py-3 bg-white">
            {isFirstLogin && (
              <div className="alert alert-info py-2 px-3 small rounded-3 mb-2.5 d-flex align-items-center">
                <i className="bi bi-shield-check me-2 fs-5 flex-shrink-0 text-primary"></i>
                <div style={{ fontSize: "0.825rem" }}>
                  <strong>First-time account activation:</strong> Please choose a new, secure password to replace your temporary registration credentials.
                </div>
              </div>
            )}

            {error && (
              <div className="alert alert-danger alert-dismissible fade show shadow-sm py-2 px-3 mb-2.5 small" role="alert">
                <i className="bi bi-exclamation-triangle-fill me-2"></i>
                {error}
                <button
                  type="button"
                  className="btn-close py-2"
                  onClick={() => setError(null)}
                  aria-label="Close"
                ></button>
              </div>
            )}

            {success && (
              <div className="alert alert-success alert-dismissible fade show shadow-sm py-2 px-3 mb-2.5 small" role="alert">
                <i className="bi bi-check-circle-fill me-2"></i>
                {success}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              {/* Current Password (only if NOT first login) */}
              {!isFirstLogin && (
                <div className="mb-2.5">
                  <label className="form-label text-dark fw-semibold small mb-1">Current Password</label>
                  <div className="position-relative">
                    <div className="input-group">
                      <span className="input-group-text bg-light border-end-0 text-secondary py-1.5">
                        <i className="bi bi-lock" aria-hidden="true"></i>
                      </span>
                      <input
                        type={showCurrent ? "text" : "password"}
                        className="form-control border-start-0 pe-5 py-1.5"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="Enter your current password"
                        required
                      />
                    </div>
                    <button
                      type="button"
                      className="btn btn-link position-absolute top-50 end-0 translate-middle-y text-secondary text-decoration-none pe-3"
                      onClick={() => setShowCurrent(!showCurrent)}
                      style={{ zIndex: 5 }}
                      aria-label={showCurrent ? "Hide current password" : "Show current password"}
                      tabIndex={-1}
                    >
                      <i className={`bi ${showCurrent ? "bi-eye-slash" : "bi-eye"}`} aria-hidden="true"></i>
                    </button>
                  </div>
                </div>
              )}

              {/* New Password */}
              <div className="mb-2.5">
                <label className="form-label text-dark fw-semibold small mb-1">
                  {isFirstLogin ? "Create New Password" : "New Password"}
                </label>
                <div className="position-relative">
                  <div className="input-group">
                    <span className="input-group-text bg-light border-end-0 text-secondary py-1.5">
                      <i className="bi bi-key" aria-hidden="true"></i>
                    </span>
                    <input
                      type={showNew ? "text" : "password"}
                      className="form-control border-start-0 pe-5 py-1.5"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder={isFirstLogin ? "Create your new password" : "Enter your new password"}
                      required
                    />
                  </div>
                  <button
                    type="button"
                    className="btn btn-link position-absolute top-50 end-0 translate-middle-y text-secondary text-decoration-none pe-3"
                    onClick={() => setShowNew(!showNew)}
                    style={{ zIndex: 5 }}
                    aria-label={showNew ? "Hide new password" : "Show new password"}
                    tabIndex={-1}
                  >
                    <i className={`bi ${showNew ? "bi-eye-slash" : "bi-eye"}`} aria-hidden="true"></i>
                  </button>
                </div>
              </div>

              {/* Password Security & Requirements Grid */}
              <div className="p-3 mb-3 rounded-3 border bg-light bg-opacity-50">
                <div className="d-flex align-items-center mb-2.5">
                  <span className="small fw-bold text-dark d-flex align-items-center gap-1.5">
                    <i className="bi bi-shield-check text-primary"></i> Password Security Requirements:
                  </span>
                </div>

                {/* 2-Column Responsive Badges */}
                <div className="row g-2">
                  <div className="col-sm-6">
                    <div
                      className={`p-2 rounded-2 border d-flex align-items-center gap-2 small transition-all ${
                        hasLength
                          ? "bg-success-subtle text-success border-success-subtle fw-medium"
                          : "bg-white text-muted border-light-subtle"
                      }`}
                      style={{ fontSize: "0.78rem" }}
                    >
                      <i className={`bi ${hasLength ? "bi-check-circle-fill text-success" : "bi-circle text-muted"}`}></i>
                      <span>At least 8 characters</span>
                    </div>
                  </div>
                  <div className="col-sm-6">
                    <div
                      className={`p-2 rounded-2 border d-flex align-items-center gap-2 small transition-all ${
                        hasNumber
                          ? "bg-success-subtle text-success border-success-subtle fw-medium"
                          : "bg-white text-muted border-light-subtle"
                      }`}
                      style={{ fontSize: "0.78rem" }}
                    >
                      <i className={`bi ${hasNumber ? "bi-check-circle-fill text-success" : "bi-circle text-muted"}`}></i>
                      <span>At least 1 number (0-9)</span>
                    </div>
                  </div>
                  <div className="col-sm-6">
                    <div
                      className={`p-2 rounded-2 border d-flex align-items-center gap-2 small transition-all ${
                        hasUpper
                          ? "bg-success-subtle text-success border-success-subtle fw-medium"
                          : "bg-white text-muted border-light-subtle"
                      }`}
                      style={{ fontSize: "0.78rem" }}
                    >
                      <i className={`bi ${hasUpper ? "bi-check-circle-fill text-success" : "bi-circle text-muted"}`}></i>
                      <span>Uppercase letter (A-Z)</span>
                    </div>
                  </div>
                  <div className="col-sm-6">
                    <div
                      className={`p-2 rounded-2 border d-flex align-items-center gap-2 small transition-all ${
                        hasLower
                          ? "bg-success-subtle text-success border-success-subtle fw-medium"
                          : "bg-white text-muted border-light-subtle"
                      }`}
                      style={{ fontSize: "0.78rem" }}
                    >
                      <i className={`bi ${hasLower ? "bi-check-circle-fill text-success" : "bi-circle text-muted"}`}></i>
                      <span>Lowercase letter (a-z)</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Confirm New Password */}
              <div className="mb-3">
                <label className="form-label text-dark fw-semibold small mb-1">
                  {isFirstLogin ? "Re-enter New Password" : "Confirm New Password"}
                </label>
                <div className="position-relative">
                  <div className="input-group">
                    <span className="input-group-text bg-light border-end-0 text-secondary py-1.5">
                      <i className="bi bi-check2-circle" aria-hidden="true"></i>
                    </span>
                    <input
                      type={showConfirm ? "text" : "password"}
                      className="form-control border-start-0 pe-5 py-1.5"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder={isFirstLogin ? "Re-enter your new password" : "Confirm your new password"}
                      required
                    />
                  </div>
                  <button
                    type="button"
                    className="btn btn-link position-absolute top-50 end-0 translate-middle-y text-secondary text-decoration-none pe-3"
                    onClick={() => setShowConfirm(!showConfirm)}
                    style={{ zIndex: 5 }}
                    aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
                    tabIndex={-1}
                  >
                    <i className={`bi ${showConfirm ? "bi-eye-slash" : "bi-eye"}`} aria-hidden="true"></i>
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary-datadrix w-100 py-2 fw-semibold"
                style={{ height: "42px" }}
              >
                {loading
                  ? "Saving Password..."
                  : isFirstLogin
                  ? "Save Password & Continue"
                  : "Change Password"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
