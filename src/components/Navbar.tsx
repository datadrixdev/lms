"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { withBasePath } from "@/lib/basePath";

interface NavbarProps {
  user?: {
    email: string;
    role: string;
    name?: string;
    course?: string;
  } | null;
  needsOnboarding?: boolean;
}

export default function Navbar({ user, needsOnboarding = false }: NavbarProps) {
  const router = useRouter();

  async function handleLogout() {
    await fetch(withBasePath("/api/auth/logout"), { method: "POST" });
    window.location.href = withBasePath("/login");
  }

  const isAdmin = user?.role === "admin";
  const homeUrl = needsOnboarding
    ? "/login"
    : user
    ? isAdmin
      ? "/admin/dashboard"
      : "/dashboard"
    : "/login";

  return (
    <nav className="navbar navbar-expand-lg navbar-datadrix sticky-top">
      <div className="container-fluid d-flex align-items-center justify-content-between">
        {/* Brand Logo */}
        <div
          className="position-relative d-flex align-items-center me-2 flex-shrink-0"
          style={{ zIndex: 5, background: "#ffffff", paddingRight: "0.75rem" }}
        >
          <Link className="navbar-brand d-flex align-items-center gap-2 m-0" href={homeUrl}>
            <img
              src={withBasePath("/images/datadrix-logo.png")}
              alt="Datadrix"
              className="brand-logo"
              style={{ maxHeight: "38px" }}
            />
            {!needsOnboarding && isAdmin && (
              <span
                className="badge bg-primary-subtle text-primary border border-primary-subtle px-2 py-0"
                style={{ fontSize: "0.65rem" }}
              >
                ADMIN
              </span>
            )}
          </Link>
        </div>

        {/* Moving Ticker Marquee (Always visible, exactly like Python base.html) */}
        <div className="navbar-ticker-wrapper d-none d-md-flex align-items-center flex-grow-1 mx-2 overflow-hidden position-relative">
          <div className="ticker-marquee-container">
            <div className="ticker-track">
              <span className="ticker-item">
                <i className="bi bi-mortarboard-fill text-primary me-1"></i> Admissions Open for Winter 2026 Data Science &amp; AI Cohort
              </span>
              <span className="ticker-divider">&bull;</span>
              <span className="ticker-item">
                <i className="bi bi-lightning-charge-fill text-warning me-1"></i> Live Masterclass: Production MLOps with Docker &amp; PyTorch
              </span>
              <span className="ticker-divider">&bull;</span>
              <span className="ticker-item">
                <i className="bi bi-briefcase-fill text-success me-1"></i> 100% Placement Support with 50+ Top Tech Hiring Partners
              </span>
              <span className="ticker-divider">&bull;</span>
              <span className="ticker-item">
                <i className="bi bi-trophy-fill text-info me-1"></i> Datadrix Annual Hackathon Registrations Live
              </span>
              <span className="ticker-divider">&bull;</span>
              <span className="ticker-item">
                <i className="bi bi-patch-check-fill text-primary me-1"></i> Industry-Accredited Certifications Verifiable via datadrix.com/verify
              </span>
              {/* Duplicate for seamless loop */}
              <span className="ticker-divider">&bull;</span>
              <span className="ticker-item">
                <i className="bi bi-mortarboard-fill text-primary me-1"></i> Admissions Open for Winter 2026 Data Science &amp; AI Cohort
              </span>
              <span className="ticker-divider">&bull;</span>
              <span className="ticker-item">
                <i className="bi bi-lightning-charge-fill text-warning me-1"></i> Live Masterclass: Production MLOps with Docker &amp; PyTorch
              </span>
              <span className="ticker-divider">&bull;</span>
              <span className="ticker-item">
                <i className="bi bi-briefcase-fill text-success me-1"></i> 100% Placement Support with 50+ Top Tech Hiring Partners
              </span>
              <span className="ticker-divider">&bull;</span>
              <span className="ticker-item">
                <i className="bi bi-trophy-fill text-info me-1"></i> Datadrix Annual Hackathon Registrations Live
              </span>
              <span className="ticker-divider">&bull;</span>
              <span className="ticker-item">
                <i className="bi bi-patch-check-fill text-primary me-1"></i> Industry-Accredited Certifications Verifiable via datadrix.com/verify
              </span>
            </div>
          </div>
        </div>

        {/* User Status & Logout */}
        {user ? (
          <div
            className="d-flex align-items-center gap-3 ms-auto position-relative flex-shrink-0"
            style={{ zIndex: 5, background: "#ffffff", paddingLeft: "0.75rem" }}
          >
            {needsOnboarding ? (
              <button
                onClick={handleLogout}
                className="btn btn-sm btn-outline-danger d-flex align-items-center gap-1"
              >
                <i className="bi bi-box-arrow-right"></i>
                <span>Sign Out</span>
              </button>
            ) : (
              <>
                <div className="d-none d-md-block text-end">
                  <div className="fw-semibold text-dark fs-6">
                    {user.name || user.email}
                  </div>
                  {user.course && <small className="text-muted">{user.course}</small>}
                </div>
                <button
                  onClick={handleLogout}
                  className="btn btn-sm btn-outline-danger d-flex align-items-center gap-1"
                >
                  <i className="bi bi-box-arrow-right"></i>
                  <span>Logout</span>
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="d-flex align-items-center gap-2">
            <Link href="/login" className="btn btn-sm btn-primary-datadrix">
              Sign In
            </Link>
          </div>
        )}
      </div>
    </nav>
  );
}
