"use client";

import Link from "next/link";
import { withBasePath } from "@/lib/basePath";

interface NavbarProps {
  user?: {
    email: string;
    role: string;
    name?: string;
    course?: string;
  } | null;
  needsOnboarding?: boolean;
  restrictedHome?: string;
  mobileMenuOpen?: boolean;
  onToggleMobileMenu?: () => void;
}

export default function Navbar({
  user,
  needsOnboarding = false,
  restrictedHome,
  mobileMenuOpen = false,
  onToggleMobileMenu,
}: NavbarProps) {
  async function handleLogout() {
    await fetch(withBasePath("/api/auth/logout"), { method: "POST" });
    window.location.href = withBasePath("/login");
  }

  const isAdmin = user?.role === "admin";
  const homeUrl = needsOnboarding
    ? restrictedHome || "/login"
    : user
    ? isAdmin
      ? "/admin/dashboard"
      : "/dashboard"
    : "/login";

  return (
    <nav className="navbar navbar-expand-lg navbar-datadrix sticky-top">
      <div className="container-fluid d-flex align-items-center justify-content-between px-0 px-sm-2">
        {/* Left: Mobile Menu Button + Brand Logo */}
        <div
          className="position-relative d-flex align-items-center gap-2 me-2 flex-shrink-0"
          style={{ zIndex: 5, background: "#ffffff", paddingRight: "0.5rem" }}
        >
          {!needsOnboarding && user && onToggleMobileMenu && (
            <button
              type="button"
              onClick={onToggleMobileMenu}
              className="btn btn-sm d-lg-none d-inline-flex align-items-center justify-content-center border rounded-3 p-0"
              style={{
                width: "38px",
                height: "38px",
                backgroundColor: "#f8fafc",
                borderColor: "#e2e8f0",
                color: "#0f172a",
              }}
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileMenuOpen}
            >
              <i className={`bi ${mobileMenuOpen ? "bi-x-lg" : "bi-list"} fs-5`}></i>
            </button>
          )}

          <Link className="navbar-brand d-flex align-items-center gap-2 m-0" href={homeUrl}>
            <picture className="d-inline-flex align-items-center">
              <source
                type="image/avif"
                srcSet={`${withBasePath("/images/datadrix-logo-sm.avif")} 285w, ${withBasePath("/images/datadrix-logo.avif")} 480w`}
                sizes="190px"
              />
              <source
                type="image/webp"
                srcSet={`${withBasePath("/images/datadrix-logo-sm.webp")} 285w, ${withBasePath("/images/datadrix-logo.webp")} 480w`}
                sizes="190px"
              />
              <img
                src={withBasePath("/images/datadrix-logo-sm.webp")}
                alt="Datadrix"
                width={190}
                height={36}
                fetchPriority="high"
                decoding="async"
                className="brand-logo"
                style={{ maxHeight: "36px" }}
              />
            </picture>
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

        {/* Single Career Tagline Pill (Hidden on smaller mobile screens for cleaner header) */}
        <div className="navbar-ticker-wrapper d-none d-md-flex align-items-center justify-content-center flex-grow-1 mx-3 overflow-hidden min-w-0">
          <div
            className="d-inline-flex align-items-center gap-2 rounded-pill px-3 py-1 mw-100"
            style={{
              background: "linear-gradient(90deg, #eff6ff 0%, #f8fafc 50%, #ecfdf5 100%)",
              border: "1px solid #bfdbfe",
              boxShadow: "0 1px 4px rgba(37, 99, 235, 0.08)",
            }}
          >
            <span
              className="d-inline-flex align-items-center justify-content-center rounded-circle flex-shrink-0"
              style={{
                width: "22px",
                height: "22px",
                background: "linear-gradient(135deg, #2563eb 0%, #4f46e5 100%)",
                color: "#ffffff",
                fontSize: "0.7rem",
              }}
            >
              <i className="bi bi-rocket-takeoff-fill"></i>
            </span>
            <span
              className="text-truncate fw-medium"
              style={{
                fontSize: "clamp(0.75rem, 0.96vw, 0.84rem)",
                color: "#1e293b",
                letterSpacing: "-0.01em",
              }}
            >
              Gain practical skills, build your confidence, and prepare yourself for{" "}
              <strong style={{ color: "#1d4ed8" }}>tomorrow&rsquo;s career opportunities.</strong>
            </span>
          </div>
        </div>

        {/* User Status & Logout */}
        {user ? (
          <div
            className="d-flex align-items-center gap-2 gap-md-3 ms-auto position-relative flex-shrink-0"
            style={{ zIndex: 5, background: "#ffffff", paddingLeft: "0.5rem" }}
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
                  className="btn btn-sm btn-outline-danger d-flex align-items-center gap-1 px-2.5 py-1.5"
                  title="Logout"
                >
                  <i className="bi bi-box-arrow-right"></i>
                  <span className="d-none d-sm-inline">Logout</span>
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
