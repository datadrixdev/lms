"use client";

import React, { useState } from "react";
import Link from "next/link";
import { withBasePath } from "@/lib/basePath";

const OUR_COURSES = [
  {
    title: "Python Programming",
    href: "https://www.datadrix.com/courses/python-training-in-delhi",
    description: "Hands-on Python with OOP, scripting, data libraries, and real-world projects.",
  },
  {
    title: "Java Programming",
    href: "https://www.datadrix.com/courses/java-training-in-delhi",
    description: "Core to advanced Java, multithreading, collections, and enterprise patterns.",
  },
  {
    title: "Data Science",
    href: "https://www.datadrix.com/courses/data-science-training-in-delhi",
    description: "Machine learning, statistical analysis, predictive modeling, and AI pipelines.",
  },
  {
    title: "Playwright Testing",
    href: "https://www.datadrix.com/courses/playwright-training-in-delhi",
    description: "Master modern web automation testing with Playwright through hands-on test suites.",
  },
  {
    title: "Data Analytics",
    href: "https://www.datadrix.com/courses/data-analytics-training-in-delhi",
    description: "SQL queries, Power BI reports, Advanced Excel, and business intelligence.",
  },
  {
    title: "Generative AI",
    href: "https://www.datadrix.com/courses/generative-ai-training-in-delhi",
    description: "LLMs, prompt engineering, LangChain, RAG architecture, and fine-tuning.",
  },
  {
    title: "Data Engineering",
    href: "https://www.datadrix.com/courses/data-engineering-training-in-delhi",
    description: "Big data pipelines, PySpark, Kafka, cloud data warehouses, and ETL flows.",
  },
  {
    title: "Digital Marketing",
    href: "https://www.datadrix.com/courses/digital-marketing-training-in-delhi",
    description: "SEO, SEM, social media strategy, performance marketing, and campaign metrics.",
  },
  {
    title: "AWS Cloud",
    href: "https://www.datadrix.com/courses/aws-training-in-delhi",
    description: "Cloud infrastructure, EC2, S3, Lambda, IAM, and DevOps cloud practices.",
  },
  {
    title: "MERN Stack",
    href: "https://www.datadrix.com/courses/mern-stack-training-in-delhi",
    description: "MongoDB, Express.js, React, and Node.js full-stack web applications.",
  },
  {
    title: "Java Full Stack",
    href: "https://www.datadrix.com/courses/java-fullstack-training-in-delhi",
    description: "Spring Boot, Microservices, React frontend, and robust RESTful APIs.",
  },
  {
    title: "Apache Pyspark",
    href: "https://www.datadrix.com/courses/apache-pyspark-training-in-delhi",
    description: "Distributed data computing, Spark SQL, DataFrame APIs, and cluster tuning.",
  },
  {
    title: "DSA",
    href: "https://www.datadrix.com/courses/data-structure-and-algorithm-training",
    description: "Data structures, algorithms, problem-solving, and FAANG interview prep.",
  },
  {
    title: "Power BI",
    href: "https://www.datadrix.com/courses/powerbi-training-in-delhi",
    description: "Interactive dashboards, DAX queries, Power Query, and reporting models.",
  },
  {
    title: "MySQL",
    href: "https://www.datadrix.com/courses/mysql-training-in-delhi",
    description: "Relational database design, complex queries, indexing, and performance tuning.",
  },
  {
    title: "Agentic AI",
    href: "https://www.datadrix.com/courses/agentic-ai-training-in-delhi",
    description: "Autonomous AI agents, multi-agent frameworks, tool use, and cognitive workflows.",
  },
];

const TRENDING_COURSES = [
  {
    title: "Python Programming",
    href: "https://www.datadrix.com/courses/python-training-in-delhi",
    description: "Hands-on course equipping you with industry-relevant skills for data and development.",
  },
  {
    title: "Java Full Stack",
    href: "https://www.datadrix.com/courses/java-fullstack-training-in-delhi",
    description: "Comprehensive course preparing you for full-stack engineering and cloud microservices.",
  },
  {
    title: "Data Science",
    href: "https://www.datadrix.com/courses/data-science-training-in-delhi",
    description: "Prepares you for AI, automation, machine learning pipelines, and predictive analysis.",
  },
  {
    title: "Data Analytics",
    href: "https://www.datadrix.com/courses/data-analytics-training-in-delhi",
    description: "Excel, SQL, and Power BI skills to excel in business intelligence and reporting.",
  },
  {
    title: "Generative AI",
    href: "https://www.datadrix.com/courses/generative-ai-training-in-delhi",
    description: "Prepares you for the future of AI, LLMs, prompt engineering, and deep learning apps.",
  },
  {
    title: "Data Engineering",
    href: "https://www.datadrix.com/courses/data-engineering-training-in-delhi",
    description: "Master big data pipelines, distributed processing, and modern cloud ETL.",
  },
];

function ChevronDownIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function GraduationCapIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z" />
      <path d="M22 10v6" />
      <path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5" />
    </svg>
  );
}

export default function DatadrixPublicNavbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [coursesDropdown, setCoursesDropdown] = useState(false);
  const [trendingDropdown, setTrendingDropdown] = useState(false);
  const [mobileCoursesOpen, setMobileCoursesOpen] = useState(false);
  const [mobileTrendingOpen, setMobileTrendingOpen] = useState(false);

  return (
    <div className="ddx-navbar-root">
      {/* Top Announcement Banner (Matches www.datadrix.com homepage) */}
      <div className="ddx-top-banner">
        <div className="ddx-top-banner-center">
          <span className="ddx-ping-dot" />
          <span suppressHydrationWarning>🚀 Admissions Open for Winter Training Programs 2026</span>
        </div>
        <a
          href="https://api.whatsapp.com/send?phone=919310936989&text=Hello%20Team"
          target="_blank"
          rel="noopener noreferrer"
          className="ddx-top-banner-cta d-none d-sm-inline-block"
        >
          Book Free 1:1 Counseling &rarr;
        </a>
      </div>

      {/* Main Sticky Navbar (Matches www.datadrix.com homepage) */}
      <header className="ddx-main-header">
        <div className="ddx-header-inner">
          <div className="ddx-header-row">
            {/* Logo */}
            <div className="ddx-logo-wrap">
              <a href="https://www.datadrix.com" className="d-inline-block text-decoration-none">
                <img
                  src={withBasePath("/images/datadrix.png")}
                  alt="Datadrix Company"
                  className="ddx-logo-img"
                />
              </a>
            </div>

            {/* Desktop Navigation */}
            <nav className="d-none d-md-flex align-items-center ddx-desktop-nav">
              {/* Explore Courses Dropdown */}
              <div
                className="position-relative py-2"
                onMouseEnter={() => {
                  setCoursesDropdown(true);
                  setTrendingDropdown(false);
                }}
                onMouseLeave={() => setCoursesDropdown(false)}
              >
                <button
                  type="button"
                  className={`ddx-nav-trigger ${coursesDropdown ? "is-open" : ""}`}
                >
                  <span>Explore Courses</span>
                  <ChevronDownIcon className={`ddx-chevron ${coursesDropdown ? "is-rotated" : ""}`} />
                </button>

                {coursesDropdown && (
                  <div className="ddx-mega-dropdown ddx-mega-courses">
                    <div className="ddx-mega-card">
                      <ul className="ddx-courses-grid">
                        {OUR_COURSES.map((course) => (
                          <li key={course.title}>
                            <a
                              href={course.href}
                              onClick={() => setCoursesDropdown(false)}
                              className="ddx-course-item"
                            >
                              <span className="ddx-course-item-title">{course.title}</span>
                              <p className="ddx-course-item-desc">{course.description}</p>
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>

              {/* Trending Courses Dropdown */}
              <div
                className="position-relative py-2"
                onMouseEnter={() => {
                  setTrendingDropdown(true);
                  setCoursesDropdown(false);
                }}
                onMouseLeave={() => setTrendingDropdown(false)}
              >
                <button
                  type="button"
                  className={`ddx-nav-trigger ${trendingDropdown ? "is-open" : ""}`}
                >
                  <span>Trending Courses</span>
                  <ChevronDownIcon className={`ddx-chevron ${trendingDropdown ? "is-rotated" : ""}`} />
                </button>

                {trendingDropdown && (
                  <div className="ddx-mega-dropdown ddx-mega-trending">
                    <div className="ddx-mega-card ddx-mega-card-rounded">
                      <ul className="ddx-trending-grid">
                        <li className="ddx-featured-span">
                          <a
                            href="https://www.datadrix.com/courses"
                            onClick={() => setTrendingDropdown(false)}
                            className="ddx-featured-card"
                          >
                            <div>
                              <div className="ddx-featured-badge">
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: "#60a5fa" }}>
                                  <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
                                </svg>
                                <span>Featured Track</span>
                              </div>

                              <div className="d-flex align-items-center" style={{ gap: "10px" }}>
                                <div className="ddx-featured-icon-box">
                                  <img
                                    alt="Datadrix Icon"
                                    src={withBasePath("/images/logo-dark-icon.svg")}
                                    style={{ width: "100%", height: "100%", objectFit: "contain" }}
                                  />
                                </div>
                                <div style={{ minWidth: 0 }}>
                                  <div style={{ fontSize: "0.875rem", fontWeight: 700, color: "#ffffff", letterSpacing: "-0.01em" }}>
                                    Datadrix
                                  </div>
                                  <div style={{ fontSize: "10px", color: "#a3a3a3", fontWeight: 500 }}>
                                    Build Leaders Tomorrow
                                  </div>
                                </div>
                              </div>
                            </div>

                            <div style={{ margin: "12px 0" }}>
                              <h4 style={{ fontSize: "0.75rem", fontWeight: 700, color: "#f5f5f5", lineHeight: 1.375, margin: 0 }}>
                                Transform Your Tech Career
                              </h4>
                              <p style={{ fontSize: "11px", lineHeight: 1.5, color: "#d4d4d4", marginTop: "4px", marginBottom: 0 }}>
                                Master high-demand skills with live 1:1 mentorship, real capstones, and verified placement support.
                              </p>

                              <div className="d-flex flex-column" style={{ gap: "6px", marginTop: "10px" }}>
                                <div className="ddx-featured-point">
                                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#34d399" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0">
                                    <circle cx="12" cy="12" r="10" /><path d="m9 12 2 2 4-4" />
                                  </svg>
                                  <span>1:1 Personal Doubt Solving</span>
                                </div>
                                <div className="ddx-featured-point">
                                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0">
                                    <circle cx="12" cy="12" r="10" /><path d="m9 12 2 2 4-4" />
                                  </svg>
                                  <span>400+ Active Hiring Partners</span>
                                </div>
                                <div className="ddx-featured-point">
                                  <svg width="12" height="12" viewBox="0 0 24 24" fill="#fbbf24" stroke="#fbbf24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0">
                                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                                  </svg>
                                  <span>5.0 Rated by 15,000+ Alumni</span>
                                </div>
                              </div>
                            </div>

                            <div className="ddx-featured-footer">
                              <span>Explore All Courses</span>
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M5 12h14" /><path d="m12 5 7 7-7 7" />
                              </svg>
                            </div>
                          </a>
                        </li>
                        {TRENDING_COURSES.map((course) => (
                          <li key={course.title}>
                            <a
                              href={course.href}
                              onClick={() => setTrendingDropdown(false)}
                              className="ddx-course-item"
                            >
                              <span className="ddx-course-item-title">{course.title}</span>
                              <p className="ddx-course-item-desc">{course.description}</p>
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>

              {/* Standard Links */}
              <a href="https://www.datadrix.com/placements" className="ddx-nav-link">
                Placements
              </a>
              <a href="https://www.datadrix.com/internship" className="ddx-nav-link">
                Internship
              </a>
              <a href="https://www.datadrix.com/it-services" className="ddx-nav-link">
                IT Services
              </a>
              <a href="https://www.datadrix.com/about" className="ddx-nav-link">
                About
              </a>
              <a href="https://www.datadrix.com/contact" className="ddx-nav-link">
                Contact
              </a>
            </nav>

            {/* Free LMS CTA */}
            <div className="d-none d-md-flex align-items-center" style={{ gap: "12px" }}>
              <Link href="/" className="ddx-free-lms-cta">
                <GraduationCapIcon className="ddx-grad-icon" />
                <span>Free LMS</span>
              </Link>
            </div>

            {/* Mobile menu button */}
            <div className="d-flex d-md-none">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="ddx-mobile-toggle"
                aria-label="Open main menu"
              >
                {mobileMenuOpen ? (
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M18 6 6 18" /><path d="m6 6 12 12" />
                  </svg>
                ) : (
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="4" x2="20" y1="12" y2="12" /><line x1="4" x2="20" y1="6" y2="6" /><line x1="4" x2="20" y1="18" y2="18" />
                  </svg>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Menu Dropdown */}
        {mobileMenuOpen && (
          <div className="d-md-none ddx-mobile-drawer">
            <div>
              <button
                type="button"
                onClick={() => setMobileCoursesOpen(!mobileCoursesOpen)}
                className="ddx-mobile-accordion-btn"
              >
                <span>Explore Courses</span>
                <ChevronDownIcon className={`ddx-chevron ${mobileCoursesOpen ? "is-rotated text-primary" : ""}`} />
              </button>
              {mobileCoursesOpen && (
                <div className="ddx-mobile-sublist">
                  {OUR_COURSES.map((course) => (
                    <a
                      key={course.title}
                      href={course.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="ddx-mobile-sublink"
                    >
                      {course.title}
                    </a>
                  ))}
                </div>
              )}
            </div>

            <div>
              <button
                type="button"
                onClick={() => setMobileTrendingOpen(!mobileTrendingOpen)}
                className="ddx-mobile-accordion-btn"
              >
                <span>Trending Courses</span>
                <ChevronDownIcon className={`ddx-chevron ${mobileTrendingOpen ? "is-rotated text-primary" : ""}`} />
              </button>
              {mobileTrendingOpen && (
                <div className="ddx-mobile-sublist">
                  {TRENDING_COURSES.map((course) => (
                    <a
                      key={course.title}
                      href={course.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="ddx-mobile-sublink"
                    >
                      {course.title}
                    </a>
                  ))}
                </div>
              )}
            </div>

            <a href="https://www.datadrix.com/placements" onClick={() => setMobileMenuOpen(false)} className="ddx-mobile-link">
              Placements
            </a>
            <a href="https://www.datadrix.com/internship" onClick={() => setMobileMenuOpen(false)} className="ddx-mobile-link">
              Internship
            </a>
            <a href="https://www.datadrix.com/about" onClick={() => setMobileMenuOpen(false)} className="ddx-mobile-link">
              About
            </a>
            <a href="https://www.datadrix.com/it-services" onClick={() => setMobileMenuOpen(false)} className="ddx-mobile-link">
              IT Services
            </a>
            <a href="https://www.datadrix.com/contact" onClick={() => setMobileMenuOpen(false)} className="ddx-mobile-link">
              Contact
            </a>

            <div className="pt-2">
              <Link
                href="/"
                onClick={() => setMobileMenuOpen(false)}
                className="ddx-free-lms-cta w-100 justify-content-center"
              >
                <GraduationCapIcon className="ddx-grad-icon" />
                <span>Free LMS</span>
              </Link>
            </div>
          </div>
        )}
      </header>

      <style jsx global>{`
        .ddx-navbar-root {
          font-family: 'Mulish', 'Inter', sans-serif;
          position: relative;
          z-index: 1040;
        }
        .ddx-top-banner {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: space-between;
          overflow: hidden;
          background: linear-gradient(to right, #db2777, #e11d48, #be185d);
          padding: 6px 16px;
          font-size: 0.75rem;
          line-height: 1rem;
          font-weight: 600;
          color: #ffffff;
          box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
        }
        .ddx-top-banner-center {
          margin: 0 auto;
          display: flex;
          align-items: center;
          gap: 8px;
          text-align: center;
        }
        .ddx-ping-dot {
          display: inline-flex;
          width: 8px;
          height: 8px;
          border-radius: 9999px;
          background-color: #ffffff;
          animation: ddxPing 1.2s cubic-bezier(0, 0, 0.2, 1) infinite;
        }
        @keyframes ddxPing {
          75%, 100% {
            transform: scale(2);
            opacity: 0;
          }
        }
        .ddx-top-banner-cta {
          color: #ffffff !important;
          text-decoration: none;
          white-space: nowrap;
          transition: color 0.15s ease;
        }
        .ddx-top-banner-cta:hover {
          color: rgba(255, 255, 255, 0.9) !important;
        }
        .ddx-main-header {
          position: sticky;
          top: 0;
          z-index: 100;
          height: 68px;
          background-color: rgba(0, 0, 0, 0.9);
          backdrop-filter: blur(24px);
          -webkit-backdrop-filter: blur(24px);
          border-bottom: 1px solid rgba(255, 255, 255, 0.1);
          transition: all 0.3s ease;
        }
        .ddx-header-inner {
          max-width: 1280px;
          height: 100%;
          margin: 0 auto;
          padding: 0 16px;
        }
        @media (min-width: 640px) {
          .ddx-header-inner {
            padding: 0 24px;
          }
        }
        @media (min-width: 1024px) {
          .ddx-header-inner {
            padding: 0 32px;
          }
        }
        .ddx-header-row {
          display: flex;
          height: 100%;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
        }
        .ddx-logo-wrap {
          flex-shrink: 0;
          display: flex;
          align-items: center;
        }
        .ddx-logo-img {
          height: 40px;
          width: auto;
          object-fit: contain;
        }
        @media (min-width: 640px) {
          .ddx-logo-img {
            height: 50px;
          }
        }
        .ddx-desktop-nav {
          gap: 4px;
        }
        @media (min-width: 1024px) {
          .ddx-desktop-nav {
            gap: 8px;
          }
        }
        @media (min-width: 1280px) {
          .ddx-desktop-nav {
            gap: 12px;
          }
        }
        .ddx-nav-trigger,
        .ddx-nav-link {
          display: inline-flex;
          height: 36px;
          align-items: center;
          justify-content: center;
          gap: 4px;
          border: none;
          background: transparent;
          padding: 4px 8px;
          border-radius: 6px;
          font-family: 'Mulish', 'Inter', sans-serif;
          font-size: 0.875rem;
          font-weight: 500;
          color: #ffffff !important;
          text-decoration: none;
          white-space: nowrap;
          cursor: pointer;
          transition: color 0.15s ease;
        }
        @media (min-width: 1024px) {
          .ddx-nav-trigger,
          .ddx-nav-link {
            font-size: 15px;
          }
        }
        .ddx-nav-trigger:hover,
        .ddx-nav-trigger.is-open,
        .ddx-nav-link:hover {
          color: #60a5fa !important;
        }
        .ddx-chevron {
          width: 14px;
          height: 14px;
          transition: transform 0.2s ease;
        }
        .ddx-chevron.is-rotated {
          transform: rotate(180deg);
          color: #60a5fa;
        }
        .ddx-mega-dropdown {
          position: absolute;
          top: 100%;
          left: 0;
          padding-top: 4px;
          z-index: 1050;
        }
        @media (min-width: 768px) {
          .ddx-mega-courses {
            left: -30px;
          }
          .ddx-mega-trending {
            left: -40px;
            padding-top: 6px;
          }
        }
        @media (min-width: 1024px) {
          .ddx-mega-courses {
            left: -60px;
          }
          .ddx-mega-trending {
            left: -80px;
          }
        }
        .ddx-mega-card {
          border-radius: 12px;
          background: #ffffff;
          color: #171717;
          border: 1px solid rgba(229, 229, 229, 0.9);
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
          padding: 10px;
        }
        .ddx-mega-card-rounded {
          border-radius: 16px;
        }
        .ddx-courses-grid {
          list-style: none;
          margin: 0;
          padding: 4px;
          display: grid;
          gap: 4px;
          width: 400px;
        }
        @media (min-width: 768px) {
          .ddx-courses-grid {
            width: 620px;
            grid-template-columns: repeat(4, minmax(0, 1fr));
          }
        }
        @media (min-width: 1024px) {
          .ddx-courses-grid {
            width: 720px;
          }
        }
        .ddx-trending-grid {
          list-style: none;
          margin: 0;
          padding: 6px;
          display: grid;
          gap: 12px;
        }
        @media (min-width: 768px) {
          .ddx-trending-grid {
            width: 560px;
            grid-template-columns: 210px 1fr 1fr;
          }
        }
        @media (min-width: 1024px) {
          .ddx-trending-grid {
            width: 680px;
            grid-template-columns: 240px 1fr 1fr;
          }
        }
        .ddx-featured-span {
          grid-row: span 3 / span 3;
          height: 100%;
        }
        .ddx-featured-card {
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          height: 100%;
          width: 100%;
          border-radius: 12px;
          background: linear-gradient(to bottom, #0b101e, #090d18, #04060c);
          padding: 16px;
          color: #ffffff !important;
          border: 1px solid rgba(255, 255, 255, 0.1);
          box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
          text-decoration: none;
          transition: border-color 0.3s ease;
        }
        .ddx-featured-card:hover {
          border-color: rgba(59, 130, 246, 0.4);
        }
        .ddx-featured-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 2px 10px;
          border-radius: 9999px;
          background: rgba(59, 130, 246, 0.15);
          border: 1px solid rgba(96, 165, 250, 0.3);
          font-size: 10px;
          font-weight: 600;
          color: #93c5fd;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          margin-bottom: 12px;
        }
        .ddx-featured-icon-box {
          width: 36px;
          height: 36px;
          border-radius: 8px;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.1);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 6px;
          flex-shrink: 0;
        }
        .ddx-featured-point {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 10px;
          color: #d4d4d4;
          font-weight: 500;
        }
        .ddx-featured-footer {
          padding-top: 10px;
          border-top: 1px solid rgba(255, 255, 255, 0.1);
          display: flex;
          align-items: center;
          justify-content: space-between;
          font-size: 0.75rem;
          font-weight: 600;
          color: #60a5fa;
        }
        .ddx-course-item {
          display: block;
          padding: 10px;
          border-radius: 8px;
          text-decoration: none;
          line-height: 1;
          transition: background-color 0.15s ease;
        }
        .ddx-course-item:hover {
          background-color: #f5f5f5;
        }
        .ddx-course-item-title {
          display: block;
          font-size: 0.875rem;
          line-height: 1.1;
          font-weight: 600;
          color: #171717;
          margin-bottom: 4px;
        }
        .ddx-course-item:hover .ddx-course-item-title {
          color: #2563eb;
        }
        .ddx-course-item-desc {
          margin: 0;
          font-size: 0.75rem;
          line-height: 1.375;
          font-weight: 500;
          color: #737373;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .ddx-free-lms-cta {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 8px 20px;
          border-radius: 9999px;
          background: linear-gradient(to right, #2563eb, #4f46e5, #1d4ed8);
          color: #ffffff !important;
          font-family: 'Mulish', 'Inter', sans-serif;
          font-size: 0.75rem;
          font-weight: 600;
          letter-spacing: 0.025em;
          text-decoration: none;
          white-space: nowrap;
          border: 1px solid rgba(96, 165, 250, 0.3);
          box-shadow: 0 2px 12px rgba(37, 99, 235, 0.35);
          transition: all 0.2s ease;
        }
        @media (min-width: 640px) {
          .ddx-free-lms-cta {
            font-size: 0.875rem;
          }
        }
        .ddx-free-lms-cta:hover {
          background: linear-gradient(to right, #3b82f6, #6366f1);
          box-shadow: 0 4px 20px rgba(37, 99, 235, 0.5);
          transform: translateY(-2px);
          color: #ffffff !important;
        }
        .ddx-grad-icon {
          width: 16px;
          height: 16px;
          color: #ffffff;
          flex-shrink: 0;
        }
        .ddx-mobile-toggle {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border-radius: 8px;
          padding: 8px;
          color: #9ca3af;
          background: transparent;
          border: none;
        }
        .ddx-mobile-toggle:hover {
          background-color: #262626;
          color: #ffffff;
        }
        .ddx-mobile-drawer {
          background-color: rgba(10, 10, 10, 0.95);
          backdrop-filter: blur(24px);
          border-bottom: 1px solid #262626;
          padding: 8px 16px 24px;
          max-height: 85vh;
          overflow-y: auto;
        }
        .ddx-mobile-accordion-btn {
          display: flex;
          width: 100%;
          align-items: center;
          justify-content: space-between;
          padding: 8px 0;
          font-size: 1rem;
          font-weight: 500;
          color: #ffffff;
          background: transparent;
          border: none;
        }
        .ddx-mobile-sublist {
          padding-left: 12px;
          padding-top: 4px;
          padding-bottom: 4px;
          border-left: 1px solid #262626;
          margin: 4px 0;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .ddx-mobile-sublink {
          display: block;
          padding: 6px 0;
          font-size: 0.875rem;
          color: #d4d4d4;
          text-decoration: none;
        }
        .ddx-mobile-sublink:hover {
          color: #ffffff;
        }
        .ddx-mobile-link {
          display: block;
          padding: 8px 0;
          font-size: 1rem;
          font-weight: 500;
          color: #ffffff;
          text-decoration: none;
        }
        .ddx-mobile-link:hover {
          color: #60a5fa;
        }
      `}</style>
    </div>
  );
}
