"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { withBasePath } from "@/lib/basePath";

function LoginForm({ embed = false }: { embed?: boolean }) {
  const searchParams = useSearchParams();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const errorParam = searchParams.get("error");
    if (errorParam) {
      setError(errorParam);
    }
    const successParam = searchParams.get("success");
    if (successParam) {
      setSuccess(successParam);
    }
  }, [searchParams]);

  useEffect(() => {
    if (!embed || !wrapperRef.current) return;
    const el = wrapperRef.current;
    const postHeight = () => {
      const h = Math.ceil(el.getBoundingClientRect().height);
      if (h > 0 && window.parent && window.parent !== window) {
        window.parent.postMessage({ type: "lms-embed-height", height: h }, window.location.origin);
      }
    };
    postHeight();
    const ro = new ResizeObserver(postHeight);
    ro.observe(el);
    window.addEventListener("resize", postHeight);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", postHeight);
    };
  }, [embed, error, success]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch(withBasePath("/api/auth/login"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to sign in");
        setLoading(false);
        return;
      }

      const targetWindow = embed && window.top ? window.top : window;
      targetWindow.location.href = withBasePath(data.redirectUrl || "/dashboard");
    } catch {
      setError("An unexpected network error occurred.");
      setLoading(false);
    }
  }

  return (
    <>
      {embed && (
        <style>{`
          html, body {
            background: #0b101d !important;
            background-color: #0b101d !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow-x: hidden !important;
          }
        `}</style>
      )}
      <div
        ref={wrapperRef}
        className="auth-wrapper single-frame-body"
        style={{
          minHeight: embed ? "auto" : "calc(100vh - 96px)",
          height: "auto",
          maxHeight: "none",
          overflow: embed ? "visible" : undefined,
          alignItems: "flex-start",
          paddingTop: "1rem",
          paddingBottom: "1.5rem",
          background: embed
            ? "linear-gradient(180deg, #0b1329 0%, #111e38 55%, #0b101d 100%)"
            : undefined,
        }}
      >
      <div className="container" style={{ maxWidth: "1080px", marginTop: 0, marginBottom: 0 }}>
        <div className="row align-items-center justify-content-between g-3 g-lg-4">
          {/* Left Column: Datadrix Hero Brand Showcase */}
          <div className="col-lg-6 d-none d-lg-flex align-items-center justify-content-center pe-lg-4">
            <div className="datadrix-hero-glow-card">
              <img
                src={withBasePath("/images/datadrix-hero.webp")}
                alt="Datadrix"
                width={300}
                height={300}
                loading="lazy"
                decoding="async"
                className="datadrix-hero-img img-fluid"
              />
            </div>
          </div>

          {/* Right Column: Sign In Card */}
          <div className="col-lg-5 col-md-8 mx-auto d-flex justify-content-center align-items-center">
            <div className="auth-card mx-auto">
              <div className="auth-header">
                <picture className="d-inline-block">
                  <source
                    type="image/avif"
                    srcSet={`${withBasePath("/images/datadrix-logo-sm.avif")} 285w, ${withBasePath("/images/datadrix-logo.avif")} 480w`}
                    sizes="232px"
                  />
                  <source
                    type="image/webp"
                    srcSet={`${withBasePath("/images/datadrix-logo-sm.webp")} 285w, ${withBasePath("/images/datadrix-logo.webp")} 480w`}
                    sizes="232px"
                  />
                  <img
                    src={withBasePath("/images/datadrix-logo-sm.webp")}
                    alt="Datadrix Logo"
                    width={232}
                    height={44}
                    fetchPriority="high"
                    decoding="async"
                    className="auth-logo"
                  />
                </picture>
                <h2 className="auth-title">Welcome to Datadrix LMS</h2>
                <p className="auth-subtitle" style={{ color: "#16a34a", fontWeight: 600 }}>
                  <em>Your learning journey starts here.</em>
                </p>
              </div>

              {error && (
                <div className="alert alert-danger py-2 px-3 small rounded-3 mb-3">
                  <i className="bi bi-exclamation-triangle-fill me-1"></i> {error}
                </div>
              )}

              {success && (
                <div className="alert alert-success py-2 px-3 small rounded-3 mb-3 d-flex align-items-center">
                  <i className="bi bi-check-circle-fill me-2 fs-6 flex-shrink-0"></i>
                  <div>{success}</div>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate>
                <div className="mb-3">
                  <label className="form-label">Registered Email</label>
                  <div className="input-group">
                    <span className="input-group-text bg-light border-end-0 text-muted">
                      <i className="bi bi-person-badge"></i>
                    </span>
                    <input
                      type="text"
                      className="form-control border-start-0"
                      placeholder="student@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="mb-3">
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <label className="form-label mb-0">Password</label>
                    <a
                      href={withBasePath("/forgot-password")}
                      target={embed ? "_top" : undefined}
                      className="small text-decoration-none"
                      style={{ color: "var(--primary-color)", fontSize: "0.75rem" }}
                    >
                      Forgot Password?
                    </a>
                  </div>
                  <div className="password-input-group position-relative">
                    <div className="input-group">
                      <span className="input-group-text bg-light border-end-0 text-muted">
                        <i className="bi bi-shield-lock"></i>
                      </span>
                      <input
                        type={showPassword ? "text" : "password"}
                        className="form-control border-start-0 pe-5"
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                      />
                    </div>
                    <button
                      type="button"
                      className="password-toggle-btn"
                      onClick={() => setShowPassword(!showPassword)}
                      title="Toggle password visibility"
                    >
                      <i className={`bi bi-eye${showPassword ? "-slash" : ""}`}></i>
                    </button>
                  </div>
                </div>


                <button
                  type="submit"
                  disabled={loading}
                  className="btn btn-primary-datadrix w-100 fw-semibold"
                >
                  {loading ? (
                    <span>
                      <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                      Signing In...
                    </span>
                  ) : (
                    "Sign In to Portal"
                  )}
                </button>

                <div className="auth-divider">
                  <span>or</span>
                </div>

                <a
                  href={withBasePath("/api/auth/google")}
                  target={embed ? "_top" : undefined}
                  className="btn btn-google w-100 d-flex align-items-center justify-content-center text-decoration-none"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" className="me-2" aria-hidden="true">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                  </svg>
                  <span>Continue with Google</span>
                </a>
              </form>

              <div className="border-top text-center" style={{ marginTop: "0.45rem", paddingTop: "0.4rem" }}>
                <small className="text-muted d-block" style={{ fontSize: "0.72rem", lineHeight: 1.35 }}>
                  <i className="bi bi-shield-lock-fill me-1 text-primary"></i>
                  Access restricted to registered Datadrix students.
                </small>
                <small className="text-muted" style={{ fontSize: "0.72rem", lineHeight: 1.35 }}>
                  Need assistance? Contact <span className="fw-semibold text-secondary">support@datadrix.com</span>
                </small>
              </div>
            </div>
          </div>
        </div>
      </div>
      </div>
    </>
  );
}

export default function LoginView({ embed = false }: { embed?: boolean }) {
  return (
    <Suspense fallback={<div className="text-center p-5">Loading...</div>}>
      <LoginForm embed={embed} />
    </Suspense>
  );
}
