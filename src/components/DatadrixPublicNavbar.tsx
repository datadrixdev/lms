"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { withBasePath } from "@/lib/basePath";
import "./DatadrixPublicNavbar.css";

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
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [coursesDropdown, setCoursesDropdown] = useState(false);
  const [trendingDropdown, setTrendingDropdown] = useState(false);
  const [mobileCoursesOpen, setMobileCoursesOpen] = useState(false);
  const [mobileTrendingOpen, setMobileTrendingOpen] = useState(false);

  if (pathname === "/embed-login") {
    return null;
  }

  return (
    <>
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
                  src={withBasePath("https://res.cloudinary.com/dellsmpan/image/upload/v1795974568/datadrix/images/datadrix.png")}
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
                                    src={withBasePath("https://res.cloudinary.com/dellsmpan/image/upload/v1795974592/datadrix/images/logo-dark-icon.svg")}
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

            {/* Learning Portal CTA */}
            <div className="d-none d-md-flex align-items-center" style={{ gap: "12px" }}>
              <Link href="/" className="ddx-free-lms-cta">
                <GraduationCapIcon className="ddx-grad-icon" />
                <span>Learning Portal</span>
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
                <span>Learning Portal</span>
              </Link>
            </div>
          </div>
        )}
      </header>
    </>
  );
}
