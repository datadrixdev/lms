import React from "react";
import { getCourseSyllabus } from "@/lib/syllabus";

const FAQ_ITEMS = [
  {
    question: "What is Datadrix LMS?",
    answer:
      "Datadrix LMS is the official student Learning Management System by Datadrix, providing structured curriculum roadmaps, interactive PDF lecture decks, a multi-track coding Knowledge Hub, hands-on Google Colab assignments, and an automated Case Study Arena for Data Science, AI, and Software Engineering learners.",
  },
  {
    question: "Which courses and technologies are covered inside Datadrix LMS?",
    answer:
      "Datadrix LMS supports Data Science & Machine Learning (4 phases across 19 modules in 6 months), Python Programming, Java Programming, DSA with Java, MySQL, Apache PySpark, Pandas, Generative AI, Agentic AI, Data Analytics, Power BI, AWS Cloud, MERN Stack, and Playwright Testing.",
  },
  {
    question: "What is the difference between the Free Plan and Professional Plan?",
    answer:
      "The Free Plan provides preview access to top curriculum topic decks per category, starter Google Colab assignments, Knowledge Hub tracks, and starter Case Studies. The Professional Plan unlocks every study deck, all practical Colab notebooks, all Case Study Arena benchmarks, 1-on-1 faculty doubt-clearing sessions, code reviews, and placement assistance.",
  },
  {
    question: "How do practical Google Colab assignments and Case Studies work?",
    answer:
      "Students launch pre-configured Google Colab notebooks directly from the Assignments section across 9 practical lab categories, submit completed notebooks for instructor review, and upload prediction CSV outputs in the Case Study Arena for automated benchmark scoring and live leaderboard ranking.",
  },
  {
    question: "How can I verify a Datadrix completion certificate?",
    answer:
      "Every industry-accredited Datadrix certificate and merit award can be verified online at https://www.datadrix.com/verify-certificate using your certificate credentials.",
  },
  {
    question: "How do enrolled students access or recover their Datadrix LMS account?",
    answer:
      "Registered learners can sign in on https://www.datadrix.com/lms using their enrolled email and password or Continue with Google. For password recovery or enrollment help, use Forgot Password or contact support@datadrix.com.",
  },
];

const FEATURED_TRACKS = [
  { label: "Data Science & ML", href: "https://www.datadrix.com/courses/data-science-training-in-delhi" },
  { label: "Generative AI", href: "https://www.datadrix.com/courses/generative-ai-training-in-delhi" },
  { label: "Agentic AI", href: "https://www.datadrix.com/courses/agentic-ai-training-in-delhi" },
  { label: "Python Programming", href: "https://www.datadrix.com/courses/python-training-in-delhi" },
  { label: "DSA with Java", href: "https://www.datadrix.com/courses/data-structure-and-algorithm-training" },
  { label: "Java Full Stack", href: "https://www.datadrix.com/courses/java-fullstack-training-in-delhi" },
  { label: "Apache PySpark", href: "https://www.datadrix.com/courses/apache-pyspark-training-in-delhi" },
  { label: "MySQL Database", href: "https://www.datadrix.com/courses/mysql-training-in-delhi" },
  { label: "Data Analytics & Power BI", href: "https://www.datadrix.com/courses/data-analyst-training-in-delhi" },
  { label: "Verify Certificate", href: "https://www.datadrix.com/verify-certificate" },
];

export default function LmsPublicOverview() {
  const syllabus = getCourseSyllabus();
  const phaseCount = syllabus.phases?.length || 4;
  const moduleCount = syllabus.modules?.length || 19;
  const toolsList = (syllabus.tools || []).slice(0, 12);

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "EducationalOrganization",
        "@id": "https://www.datadrix.com/#organization",
        name: "Datadrix",
        url: "https://www.datadrix.com",
        logo: {
          "@type": "ImageObject",
          url: "https://res.cloudinary.com/dellsmpan/image/upload/v1795974823/datadrix/images/datadrix-logo.png",
        },
        email: "support@datadrix.com",
        telephone: "+91-93109-36989",
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "student support",
          email: "support@datadrix.com",
          telephone: "+91-93109-36989",
          availableLanguage: ["English", "Hindi"],
        },
      },
      {
        "@type": "WebSite",
        "@id": "https://www.datadrix.com/lms/#website",
        url: "https://www.datadrix.com/lms",
        name: "Datadrix LMS",
        description:
          "Official Datadrix Learning Management System for Data Science, Machine Learning, Generative AI, Python, SQL, and DSA with Java.",
        publisher: { "@id": "https://www.datadrix.com/#organization" },
        inLanguage: "en-IN",
      },
      {
        "@type": "WebApplication",
        "@id": "https://www.datadrix.com/lms/#application",
        name: "Datadrix LMS Student Portal",
        url: "https://www.datadrix.com/lms",
        applicationCategory: "EducationalApplication",
        operatingSystem: "Web, Mobile, Desktop",
        browserRequirements: "Requires modern web browser with JavaScript enabled",
        provider: { "@id": "https://www.datadrix.com/#organization" },
        featureList: [
          "Structured 6-Month Course Roadmap across 4 Phases and 19 Modules",
          "Protected In-App PDF Learning Materials Workstation",
          "Google Colab Notebook Practical Labs across 9 Data Science Categories",
          "Knowledge Hub Coding & Interview Tracks (Python, Java, DSA with Java, MySQL, PySpark, Pandas)",
          "Case Study Arena with Automated Model Scoring and Leaderboard",
          "Verifiable Digital Completion Certificates",
        ],
        offers: [
          {
            "@type": "Offer",
            name: "Free Plan (Limited Access)",
            price: "0",
            priceCurrency: "INR",
            description:
              "Preview access to top topic notes per category, starter Google Colab assignments, Knowledge Hub tracks, and starter Case Studies.",
          },
          {
            "@type": "Offer",
            name: "Professional Plan",
            description:
              "Full access to all curriculum decks, practical assignments, Case Study Arena benchmarks, 1-on-1 mentorship, and placement assistance.",
          },
        ],
      },
      {
        "@type": "WebPage",
        "@id": "https://www.datadrix.com/lms/#webpage",
        url: "https://www.datadrix.com/lms",
        name: "Datadrix LMS — Data Science, AI & Software Learning Portal",
        isPartOf: { "@id": "https://www.datadrix.com/lms/#website" },
        about: { "@id": "https://www.datadrix.com/lms/#application" },
        speakable: {
          "@type": "SpeakableSpecification",
          cssSelector: ["#lms-seo-overview-heading", ".lms-aeo-summary"],
        },
      },
      {
        "@type": "Course",
        "@id": "https://www.datadrix.com/lms/#featured-course",
        name: syllabus.title || "Data Science & Machine Learning Course",
        description:
          syllabus.summary ||
          "Comprehensive 6-month instructor-led Data Science and Machine Learning training featuring 19 modules, Google Colab practicals, and real-world Case Studies.",
        provider: { "@id": "https://www.datadrix.com/#organization" },
        educationalCredentialAwarded: {
          "@type": "EducationalOccupationalCredential",
          credentialCategory: "certificate",
          name: syllabus.certification || "Datadrix Verified Certificate",
          url: "https://www.datadrix.com/verify-certificate",
        },
        teaches: toolsList,
        timeRequired: "P6M",
        hasCourseInstance: {
          "@type": "CourseInstance",
          courseMode: ["online", "blended"],
          inLanguage: "en",
        },
      },
      {
        "@type": "BreadcrumbList",
        "@id": "https://www.datadrix.com/lms/#breadcrumb",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Datadrix Home",
            item: "https://www.datadrix.com",
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Datadrix LMS",
            item: "https://www.datadrix.com/lms",
          },
        ],
      },
      {
        "@type": "FAQPage",
        "@id": "https://www.datadrix.com/lms/#faq",
        mainEntity: FAQ_ITEMS.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer,
          },
        })),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <section
        aria-labelledby="lms-seo-overview-heading"
        className="border-top bg-white py-5"
      >
        <div className="container" style={{ maxWidth: "1080px" }}>
          {/* Primary Semantic H1 & Concise Direct Answer Block (SEO + AEO + GEO) */}
          <div className="row align-items-start g-4 mb-5">
            <div className="col-lg-8">
              <span className="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-3 py-1 mb-2 fw-semibold">
                Official Student Learning Workstation
              </span>
              <h1
                id="lms-seo-overview-heading"
                className="h2 fw-bold text-dark mb-3"
                style={{ letterSpacing: "-0.02em", lineHeight: 1.2 }}
              >
                Datadrix LMS — Data Science, AI &amp; Software Engineering Learning Portal
              </h1>
              <p className="text-secondary mb-3 lms-aeo-summary" style={{ fontSize: "0.98rem", lineHeight: 1.65 }}>
                <strong>Datadrix LMS</strong> is Datadrix&apos;s interactive learning platform built to guide
                learners from foundational coding to production Machine Learning and software engineering. Inside
                one unified portal, students access a{" "}
                <strong>{phaseCount}-phase, {moduleCount}-module curriculum roadmap</strong>, protected lecture PDF
                decks, practical <strong>Google Colab</strong> labs, a multi-language <strong>Knowledge Hub</strong>,
                and an automated <strong>Case Study Arena</strong>.
              </p>
              {toolsList.length > 0 && (
                <div className="d-flex flex-wrap gap-1.5" aria-label="Core technologies covered">
                  {toolsList.map((tool) => (
                    <span
                      key={tool}
                      className="badge bg-light text-secondary border px-2.5 py-1 fw-medium"
                      style={{ fontSize: "0.75rem" }}
                    >
                      {tool}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="col-lg-4">
              <div className="card border rounded-4 p-3 p-sm-4 bg-light h-100">
                <h2 className="h6 fw-bold text-dark mb-2">Quick Portal Facts</h2>
                <ul className="list-unstyled small text-secondary mb-0 d-flex flex-column gap-2">
                  <li>
                    <strong className="text-dark">Duration:</strong> {syllabus.duration || "6 Months"} guided program
                  </li>
                  <li>
                    <strong className="text-dark">Modules:</strong> {moduleCount} structured modules ({phaseCount} phases)
                  </li>
                  <li>
                    <strong className="text-dark">Practice Tracks:</strong> Python, Java, DSA with Java, MySQL, PySpark, Pandas
                  </li>
                  <li>
                    <strong className="text-dark">Hands-On Labs:</strong> 9 Google Colab assignment domains + Case Study Arena
                  </li>
                  <li>
                    <strong className="text-dark">Verification:</strong>{" "}
                    <a
                      href="https://www.datadrix.com/verify-certificate"
                      className="text-primary text-decoration-none fw-semibold"
                    >
                      datadrix.com/verify-certificate
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* 4 Core LMS Pillars */}
          <div className="row g-3 g-md-4 mb-5">
            <div className="col-12 col-sm-6 col-lg-3">
              <article className="card h-100 border rounded-4 p-3 shadow-xs bg-white">
                <h2 className="h6 fw-bold text-dark mb-2">
                  <i className="bi bi-journal-bookmark-fill text-primary me-2"></i>
                  Learning Materials
                </h2>
                <p className="text-muted small mb-0" style={{ lineHeight: 1.55 }}>
                  Modular PDF notes across Python Programming, MySQL, Data Visualisation, Statistics, Machine Learning,
                  and Deep Learning inside an in-app viewer.
                </p>
              </article>
            </div>
            <div className="col-12 col-sm-6 col-lg-3">
              <article className="card h-100 border rounded-4 p-3 shadow-xs bg-white">
                <h2 className="h6 fw-bold text-dark mb-2">
                  <i className="bi bi-lightbulb-fill text-warning me-2"></i>
                  Knowledge Hub
                </h2>
                <p className="text-muted small mb-0" style={{ lineHeight: 1.55 }}>
                  Structured coding challenges and interview deep dives for Core Python, Java Programming, DSA with Java,
                  MySQL, Apache PySpark, and Pandas.
                </p>
              </article>
            </div>
            <div className="col-12 col-sm-6 col-lg-3">
              <article className="card h-100 border rounded-4 p-3 shadow-xs bg-white">
                <h2 className="h6 fw-bold text-dark mb-2">
                  <i className="bi bi-clipboard-check-fill text-success me-2"></i>
                  Colab Assignments
                </h2>
                <p className="text-muted small mb-0" style={{ lineHeight: 1.55 }}>
                  Interactive Google Colab notebooks spanning Data Cleaning, Handling Missing Values, EDA,
                  Classification, Regression, Clustering, and Optimization.
                </p>
              </article>
            </div>
            <div className="col-12 col-sm-6 col-lg-3">
              <article className="card h-100 border rounded-4 p-3 shadow-xs bg-white">
                <h2 className="h6 fw-bold text-dark mb-2">
                  <i className="bi bi-briefcase-fill text-danger me-2"></i>
                  Case Study Arena
                </h2>
                <p className="text-muted small mb-0" style={{ lineHeight: 1.55 }}>
                  Industry datasets with automated benchmark validation, live leaderboard rankings, and verified merit
                  completion certificates.
                </p>
              </article>
            </div>
          </div>

          {/* Programs & Resources Links */}
          <div className="mb-5">
            <h2 className="h5 fw-bold text-dark mb-3">Programs &amp; Official Resources</h2>
            <nav aria-label="Datadrix Training Tracks" className="d-flex flex-wrap gap-2">
              {FEATURED_TRACKS.map((track) => (
                <a
                  key={track.href}
                  href={track.href}
                  className="btn btn-sm btn-outline-secondary rounded-pill px-3 py-1.5 fw-medium"
                >
                  {track.label}
                </a>
              ))}
            </nav>
          </div>

          {/* Visible FAQ Section (Synchronized 1:1 with FAQPage JSON-LD for AEO/GEO) */}
          <div>
            <h2 className="h5 fw-bold text-dark mb-3">Frequently Asked Questions</h2>
            <div className="row g-3">
              {FAQ_ITEMS.map((item) => (
                <div key={item.question} className="col-12 col-md-6">
                  <details className="card border rounded-4 p-3 h-100 bg-light-subtle" open>
                    <summary className="fw-semibold text-dark small" style={{ cursor: "pointer" }}>
                      {item.question}
                    </summary>
                    <p className="text-secondary small mb-0 mt-2" style={{ lineHeight: 1.6 }}>
                      {item.answer}
                    </p>
                  </details>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
