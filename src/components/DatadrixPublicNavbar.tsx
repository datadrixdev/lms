"use client";

import { useState } from "react";
import Link from "next/link";
import { withBasePath } from "@/lib/basePath";

export default function DatadrixPublicNavbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header
      className="datadrix-public-header"
      style={{
        position: "sticky",
        top: 0,
        zIndex: 1040,
        height: "68px",
        backgroundColor: "rgba(0, 0, 0, 0.92)",
        backdropFilter: "blur(16px)",
        WebkitBackdropFilter: "blur(16px)",
        borderBottom: "1px solid rgba(255, 255, 255, 0.12)",
        transition: "all 0.3s ease",
      }}
    >
      <div
        className="container-fluid h-100"
        style={{ maxWidth: "1280px", paddingLeft: "1.25rem", paddingRight: "1.25rem" }}
      >
        <div className="d-flex h-100 align-items-center justify-content-between gap-3">
          {/* Brand / Logo */}
          <div className="d-flex align-items-center flex-shrink-0">
            <a
              href="https://www.datadrix.com"
              className="d-inline-flex align-items-center text-decoration-none"
              title="Datadrix - Official Website"
            >
              <img
                src={withBasePath("/images/datadrix.png")}
                alt="Datadrix Company"
                style={{
                  height: "44px",
                  width: "auto",
                  objectFit: "contain",
                }}
              />
            </a>
          </div>

          {/* Center Navigation Links (Desktop) */}
          <nav className="d-none d-lg-flex align-items-center gap-1 gap-xl-2">
            <a
              href="https://www.datadrix.com/courses"
              className="datadrix-nav-item"
            >
              <span>Explore Courses</span>
              <i className="bi bi-chevron-down" style={{ fontSize: "0.72rem" }}></i>
            </a>

            <a
              href="https://www.datadrix.com/trending-courses"
              className="datadrix-nav-item"
            >
              <span>Trending Courses</span>
              <i className="bi bi-chevron-down" style={{ fontSize: "0.72rem" }}></i>
            </a>

            <a
              href="https://www.datadrix.com/placements"
              className="datadrix-nav-item"
            >
              Placements
            </a>

            <a
              href="https://www.datadrix.com/internship"
              className="datadrix-nav-item"
            >
              Internship
            </a>

            <a
              href="https://www.datadrix.com/it-services"
              className="datadrix-nav-item"
            >
              IT Services
            </a>

            <a
              href="https://www.datadrix.com/about"
              className="datadrix-nav-item"
            >
              About
            </a>

            <a
              href="https://www.datadrix.com/contact"
              className="datadrix-nav-item"
            >
              Contact
            </a>
          </nav>

          {/* Right Action: Free LMS Button */}
          <div className="d-none d-lg-flex align-items-center gap-3">
            <Link
              href="/"
              className="datadrix-free-lms-btn text-decoration-none"
              title="Access Datadrix Free LMS Portal"
            >
              <i className="bi bi-mortarboard-fill" style={{ fontSize: "0.95rem" }}></i>
              <span>Free LMS</span>
            </Link>
          </div>

          {/* Mobile Menu Hamburger Button */}
          <div className="d-flex d-lg-none">
            <button
              type="button"
              className="btn btn-sm text-white p-1.5 border-0"
              style={{ backgroundColor: "rgba(255, 255, 255, 0.08)", borderRadius: "8px" }}
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle navigation menu"
            >
              <i className={`bi ${mobileMenuOpen ? "bi-x-lg" : "bi-list"} fs-5`}></i>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown Drawer */}
      {mobileMenuOpen && (
        <div
          className="d-lg-none"
          style={{
            backgroundColor: "rgba(10, 10, 10, 0.98)",
            borderBottom: "1px solid rgba(255, 255, 255, 0.15)",
            backdropFilter: "blur(20px)",
            padding: "1rem 1.25rem 1.25rem",
          }}
        >
          <div className="d-flex flex-column gap-2 mb-3">
            <a
              href="https://www.datadrix.com/courses"
              className="datadrix-mobile-nav-link"
              onClick={() => setMobileMenuOpen(false)}
            >
              Explore Courses
            </a>
            <a
              href="https://www.datadrix.com/trending-courses"
              className="datadrix-mobile-nav-link"
              onClick={() => setMobileMenuOpen(false)}
            >
              Trending Courses
            </a>
            <a
              href="https://www.datadrix.com/placements"
              className="datadrix-mobile-nav-link"
              onClick={() => setMobileMenuOpen(false)}
            >
              Placements
            </a>
            <a
              href="https://www.datadrix.com/internship"
              className="datadrix-mobile-nav-link"
              onClick={() => setMobileMenuOpen(false)}
            >
              Internship
            </a>
            <a
              href="https://www.datadrix.com/it-services"
              className="datadrix-mobile-nav-link"
              onClick={() => setMobileMenuOpen(false)}
            >
              IT Services
            </a>
            <a
              href="https://www.datadrix.com/about"
              className="datadrix-mobile-nav-link"
              onClick={() => setMobileMenuOpen(false)}
            >
              About
            </a>
            <a
              href="https://www.datadrix.com/contact"
              className="datadrix-mobile-nav-link"
              onClick={() => setMobileMenuOpen(false)}
            >
              Contact
            </a>
          </div>

          <Link
            href="/"
            className="datadrix-free-lms-btn w-100 justify-content-center text-decoration-none"
            onClick={() => setMobileMenuOpen(false)}
          >
            <i className="bi bi-mortarboard-fill"></i>
            <span>Free LMS</span>
          </Link>
        </div>
      )}

      {/* Scoped Styling for Datadrix Website Navbar */}
      <style jsx global>{`
        .datadrix-nav-item {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          height: 38px;
          padding: 0.35rem 0.65rem;
          color: rgba(255, 255, 255, 0.88);
          font-size: 0.9rem;
          font-weight: 500;
          text-decoration: none;
          border-radius: 6px;
          transition: all 0.2s ease;
        }
        .datadrix-nav-item:hover {
          color: #38bdf8 !important;
          background-color: rgba(255, 255, 255, 0.05);
        }
        .datadrix-free-lms-btn {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.45rem 1.25rem;
          border-radius: 9999px;
          background: linear-gradient(135deg, #1d4ed8 0%, #2563eb 50%, #3b82f6 100%);
          color: #ffffff !important;
          font-size: 0.85rem;
          font-weight: 600;
          letter-spacing: 0.25px;
          border: 1px solid rgba(147, 197, 253, 0.4);
          box-shadow: 0 4px 14px 0 rgba(37, 99, 235, 0.35);
          transition: all 0.25s ease;
        }
        .datadrix-free-lms-btn:hover {
          background: linear-gradient(135deg, #2563eb 0%, #3b82f6 50%, #60a5fa 100%);
          box-shadow: 0 6px 20px 0 rgba(37, 99, 235, 0.55);
          transform: translateY(-1px);
          color: #ffffff !important;
        }
        .datadrix-mobile-nav-link {
          display: block;
          padding: 0.5rem 0.75rem;
          color: rgba(255, 255, 255, 0.9);
          font-size: 0.92rem;
          font-weight: 500;
          text-decoration: none;
          border-radius: 6px;
          transition: background 0.15s ease;
        }
        .datadrix-mobile-nav-link:hover {
          color: #38bdf8;
          background-color: rgba(255, 255, 255, 0.08);
        }
      `}</style>
    </header>
  );
}
