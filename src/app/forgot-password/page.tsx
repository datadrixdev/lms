"use client";

import { useState } from "react";
import Link from "next/link";
import { withBasePath } from "@/lib/basePath";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [testResetUrl, setTestResetUrl] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setTestResetUrl(null);
    setLoading(true);

    try {
      const res = await fetch(withBasePath("/api/auth/forgot-password"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, phone }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to process password recovery request.");
      } else {
        setSuccessMsg(
          "Password recovery initiated! If the details match your enrolled Datadrix record, a reset link has been dispatched to your email address (expires in 30 minutes)."
        );
        if (data.resetUrl) {
          setTestResetUrl(data.resetUrl);
        }
      }
    } catch {
      setError("Network communication error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page-wrapper d-flex align-items-center justify-content-center py-5">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-lg-5 col-md-7 col-sm-10">
            <div className="auth-card mx-auto shadow-lg border-0 rounded-4 p-4 p-md-4.5 bg-white">
              <div className="auth-header text-center mb-4">
                <Link href="/login" className="d-inline-block mb-3">
                  <img
                    src={withBasePath("https://res.cloudinary.com/dellsmpan/image/upload/v1795974823/datadrix/images/datadrix-logo.png")}
                    alt="Datadrix Logo"
                    className="auth-logo"
                    style={{ height: "46px" }}
                  />
                </Link>
                <h2 className="auth-title h4 fw-bold text-dark mb-1">
                  Forgot Password?
                </h2>
                <p className="auth-subtitle small text-muted mb-0">
                  Verify your registered identity to receive a secure recovery link.
                </p>
              </div>

              {error && (
                <div className="alert alert-danger py-2.5 px-3 small rounded-3 mb-3 d-flex align-items-center">
                  <i className="bi bi-exclamation-triangle-fill me-2 fs-6 flex-shrink-0"></i>
                  <div>{error}</div>
                </div>
              )}

              {successMsg && (
                <div className="alert alert-success py-2.5 px-3 small rounded-3 mb-3">
                  <div className="d-flex align-items-start mb-2">
                    <i className="bi bi-check-circle-fill me-2 fs-6 text-success flex-shrink-0 mt-0.5"></i>
                    <div>{successMsg}</div>
                  </div>
                  {testResetUrl && (
                    <div className="mt-2 pt-2 border-top border-success-subtle">
                      <span className="small fw-semibold text-success d-block mb-1">
                        <i className="bi bi-link-45deg me-1"></i> Direct Recovery Link:
                      </span>
                      <Link
                        href={testResetUrl}
                        className="btn btn-sm btn-success w-100 fw-semibold text-truncate"
                      >
                        Open Password Reset Form
                      </Link>
                    </div>
                  )}
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate>
                <div className="mb-3">
                  <label className="form-label small fw-semibold text-dark">
                    Registered Email Address <span className="text-danger">*</span>
                  </label>
                  <div className="input-group">
                    <span className="input-group-text bg-light border-end-0 text-muted">
                      <i className="bi bi-envelope"></i>
                    </span>
                    <input
                      type="email"
                      className="form-control border-start-0"
                      placeholder="e.g. yourname@gmail.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-text small text-muted" style={{ fontSize: "0.75rem" }}>
                    The email used during your student enrollment.
                  </div>
                </div>

                <div className="mb-3">
                  <label className="form-label small fw-semibold text-dark">
                    Registered Mobile Number <span className="text-muted fw-normal">(Optional 2FA)</span>
                  </label>
                  <div className="input-group">
                    <span className="input-group-text bg-light border-end-0 text-muted">
                      <i className="bi bi-telephone"></i>
                    </span>
                    <input
                      type="tel"
                      className="form-control border-start-0"
                      placeholder="e.g. 9876543210"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                  <div className="form-text small text-muted" style={{ fontSize: "0.75rem" }}>
                    Additional verification against your student record.
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="btn btn-primary-datadrix w-100 fw-semibold py-2.5 mt-2"
                >
                  {loading ? (
                    <span>
                      <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                      Dispatching Reset Link...
                    </span>
                  ) : (
                    <span>
                      <i className="bi bi-send me-1.5"></i> Send Reset Link
                    </span>
                  )}
                </button>
              </form>

              <div className="text-center mt-4 pt-3 border-top">
                <Link
                  href="/login"
                  className="small text-decoration-none fw-semibold d-inline-flex align-items-center"
                  style={{ color: "var(--primary-color)" }}
                >
                  <i className="bi bi-arrow-left me-1.5"></i> Back to Login
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
