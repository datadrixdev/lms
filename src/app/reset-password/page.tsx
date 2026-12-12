"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { withBasePath } from "@/lib/basePath";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [checking, setChecking] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);
  const [tokenError, setTokenError] = useState<string | null>(null);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Policy validation indicators
  const hasLength = newPassword.length >= 12;
  const hasUpper = /[A-Z]/.test(newPassword);
  const hasLower = /[a-z]/.test(newPassword);
  const hasNumber = /[0-9]/.test(newPassword);
  const hasSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(newPassword);
  const matches = newPassword && newPassword === confirmPassword;

  useEffect(() => {
    if (!token) {
      setChecking(false);
      setTokenValid(false);
      setTokenError("No recovery token found in the request URL.");
      return;
    }

    async function verifyToken() {
      try {
        const res = await fetch(withBasePath(`/api/auth/reset-password?token=${encodeURIComponent(token)}`));
        const data = await res.json();
        if (res.ok && data.valid) {
          setTokenValid(true);
        } else {
          setTokenValid(false);
          setTokenError(data.error || "This password reset token is invalid or has expired.");
        }
      } catch {
        setTokenValid(false);
        setTokenError("Unable to verify reset token. Please check your network connection.");
      } finally {
        setChecking(false);
      }
    }

    verifyToken();
  }, [token]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!newPassword || !confirmPassword) {
      setError("Please fill in both password fields.");
      return;
    }

    if (!hasLength || !hasUpper || !hasLower || !hasNumber || !hasSpecial) {
      setError("Password does not meet all required security criteria.");
      return;
    }

    if (newPassword === "Datadrix@123") {
      setError("You cannot reuse the default system password.");
      return;
    }

    if (!matches) {
      setError("New password and confirmation do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(withBasePath("/api/auth/reset-password"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword, confirmPassword }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to reset password.");
      } else {
        setSuccess(data.message || "Password reset successfully! Redirecting to your learning portal...");
        setTimeout(() => {
          const nextUrl = withBasePath(data.redirectUrl || "/dashboard");
          const targetWindow = window.top && window.top !== window ? window.top : window;
          targetWindow.location.href = nextUrl;
        }, 1200);
      }
    } catch {
      setError("Network communication error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (checking) {
    return (
      <div className="text-center py-5">
        <span className="spinner-border text-primary me-2"></span>
        <span className="text-muted small">Verifying security token...</span>
      </div>
    );
  }

  if (!tokenValid) {
    return (
      <div className="auth-card mx-auto shadow-lg border-0 rounded-4 p-4 p-md-4.5 bg-white text-center">
        <div className="rounded-circle bg-danger-subtle text-danger d-inline-flex align-items-center justify-content-center p-3 mb-3" style={{ width: 64, height: 64 }}>
          <i className="bi bi-shield-x fs-2"></i>
        </div>
        <h3 className="h5 fw-bold text-dark mb-2">Invalid or Expired Link</h3>
        <p className="text-muted small mb-4">
          {tokenError || "This password reset token has expired or has already been consumed."}
        </p>
        <Link href="/forgot-password" className="btn btn-primary-datadrix w-100 fw-semibold py-2">
          Request a New Reset Link
        </Link>
        <div className="mt-3">
          <Link href="/login" className="small text-decoration-none text-secondary">
            Back to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-card mx-auto shadow-lg border-0 rounded-4 p-4 p-md-4.5 bg-white">
      <div className="auth-header text-center mb-4">
        <Link href="/login" className="d-inline-block mb-3">
          <picture className="d-inline-block">
            <source
              type="image/avif"
              srcSet={`${withBasePath("/images/datadrix-logo-sm.avif")} 285w, ${withBasePath("/images/datadrix-logo.avif")} 480w`}
              sizes="243px"
            />
            <source
              type="image/webp"
              srcSet={`${withBasePath("/images/datadrix-logo-sm.webp")} 285w, ${withBasePath("/images/datadrix-logo.webp")} 480w`}
              sizes="243px"
            />
            <img
              src={withBasePath("/images/datadrix-logo-sm.webp")}
              alt="Datadrix Logo"
              width={243}
              height={46}
              fetchPriority="high"
              decoding="async"
              className="auth-logo"
              style={{ height: "46px" }}
            />
          </picture>
        </Link>
        <h2 className="auth-title h4 fw-bold text-dark mb-1">
          Set New Password
        </h2>
        <p className="auth-subtitle small text-muted mb-0">
          Create a secure, personalized password for your Datadrix account.
        </p>
      </div>

      {error && (
        <div className="alert alert-danger py-2.5 px-3 small rounded-3 mb-3 d-flex align-items-center">
          <i className="bi bi-exclamation-triangle-fill me-2 fs-6 flex-shrink-0"></i>
          <div>{error}</div>
        </div>
      )}

      {success && (
        <div className="alert alert-success py-2.5 px-3 small rounded-3 mb-3 d-flex align-items-center">
          <i className="bi bi-check-circle-fill me-2 fs-6 flex-shrink-0"></i>
          <div>{success}</div>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        {/* New Password */}
        <div className="mb-3">
          <label className="form-label small fw-semibold text-dark">
            New Password <span className="text-danger">*</span>
          </label>
          <div className="password-input-group position-relative">
            <div className="input-group">
              <span className="input-group-text bg-light border-end-0 text-muted">
                <i className="bi bi-shield-lock"></i>
              </span>
              <input
                type={showPass ? "text" : "password"}
                className="form-control border-start-0 pe-5"
                placeholder="••••••••••••"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>
            <button
              type="button"
              className="password-toggle-btn"
              onClick={() => setShowPass(!showPass)}
              title="Toggle password visibility"
            >
              <i className={`bi bi-eye${showPass ? "-slash" : ""}`}></i>
            </button>
          </div>
        </div>

        {/* Confirm Password */}
        <div className="mb-3">
          <label className="form-label small fw-semibold text-dark">
            Confirm New Password <span className="text-danger">*</span>
          </label>
          <div className="password-input-group position-relative">
            <div className="input-group">
              <span className="input-group-text bg-light border-end-0 text-muted">
                <i className="bi bi-shield-check"></i>
              </span>
              <input
                type={showConfirm ? "text" : "password"}
                className="form-control border-start-0 pe-5"
                placeholder="••••••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>
            <button
              type="button"
              className="password-toggle-btn"
              onClick={() => setShowConfirm(!showConfirm)}
              title="Toggle password visibility"
            >
              <i className={`bi bi-eye${showConfirm ? "-slash" : ""}`}></i>
            </button>
          </div>
        </div>

        {/* Live Criteria Card */}
        <div className="p-3 bg-light rounded-3 border mb-3 small" style={{ fontSize: "0.78rem" }}>
          <div className="fw-semibold text-dark mb-2">Password Requirements:</div>
          <div className="row g-1">
            <div className={`col-6 ${hasLength ? "text-success fw-semibold" : "text-muted"}`}>
              <i className={`bi ${hasLength ? "bi-check-circle-fill" : "bi-circle"} me-1`}></i> 12+ Characters
            </div>
            <div className={`col-6 ${hasUpper ? "text-success fw-semibold" : "text-muted"}`}>
              <i className={`bi ${hasUpper ? "bi-check-circle-fill" : "bi-circle"} me-1`}></i> Uppercase Letter
            </div>
            <div className={`col-6 ${hasLower ? "text-success fw-semibold" : "text-muted"}`}>
              <i className={`bi ${hasLower ? "bi-check-circle-fill" : "bi-circle"} me-1`}></i> Lowercase Letter
            </div>
            <div className={`col-6 ${hasNumber ? "text-success fw-semibold" : "text-muted"}`}>
              <i className={`bi ${hasNumber ? "bi-check-circle-fill" : "bi-circle"} me-1`}></i> Number (0-9)
            </div>
            <div className={`col-6 ${hasSpecial ? "text-success fw-semibold" : "text-muted"}`}>
              <i className={`bi ${hasSpecial ? "bi-check-circle-fill" : "bi-circle"} me-1`}></i> Special (!@#$%)
            </div>
            <div className={`col-6 ${matches ? "text-success fw-semibold" : "text-muted"}`}>
              <i className={`bi ${matches ? "bi-check-circle-fill" : "bi-circle"} me-1`}></i> Passwords Match
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading || !hasLength || !hasUpper || !hasLower || !hasNumber || !hasSpecial || !matches}
          className="btn btn-primary-datadrix w-100 fw-semibold py-2.5"
        >
          {loading ? (
            <span>
              <span className="spinner-border spinner-border-sm me-2" role="status"></span>
              Securing Account...
            </span>
          ) : (
            <span>
              <i className="bi bi-shield-check me-1.5"></i> Set New Password
            </span>
          )}
        </button>
      </form>

      <div className="text-center mt-3 pt-3 border-top">
        <Link href="/login" className="small text-decoration-none text-muted">
          Cancel &amp; Back to Login
        </Link>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="auth-page-wrapper d-flex align-items-center justify-content-center py-5">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-lg-5 col-md-7 col-sm-10">
            <Suspense fallback={<div className="text-center text-white py-5">Loading...</div>}>
              <ResetPasswordForm />
            </Suspense>
          </div>
        </div>
      </div>
    </div>
  );
}
