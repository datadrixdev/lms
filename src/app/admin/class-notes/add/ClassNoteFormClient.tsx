"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { withBasePath } from "@/lib/basePath";

export default function ClassNoteFormClient() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [course, setCourse] = useState("Data Science & Machine Learning");
  const [moduleName, setModuleName] = useState("Python Programming");
  const [pdfFilename, setPdfFilename] = useState("");
  const [resourceLink, setResourceLink] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const standardCategories = [
    "Python Programming",
    "Mysql Database",
    "Data Cleaning",
    "Statistics",
    "Machine Learning",
    "Deep Learning",
    "Projects",
  ];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title || !course || !moduleName) {
      setError("Please fill in all required fields marked with *.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch(withBasePath("/api/admin/class-notes"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          course,
          module_name: moduleName,
          content: title,
          resource_link: resourceLink,
          pdf_filename: pdfFilename || "datadrix_note_module01.pdf",
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to publish class notes");
      }

      router.push("/admin/class-notes");
      router.refresh();
    } catch (err: any) {
      setError(err.message || "Failed to publish class notes");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="h3 fw-bold text-dark mb-1">Publish Class Notes &amp; Materials</h1>
          <p className="text-muted mb-0">Post lecture notes, code snippets, and study guides for students of a course track.</p>
        </div>
        <Link href="/admin/class-notes" className="btn btn-secondary-datadrix">
          <i className="bi bi-arrow-left me-1"></i> Back to Class Notes
        </Link>
      </div>

      <div className="row">
        <div className="col-lg-8">
          <div className="card border shadow-sm rounded-4 p-4 p-md-5 bg-white">
            {error && (
              <div className="alert alert-danger py-2 small mb-3">
                <i className="bi bi-exclamation-triangle-fill me-1"></i> {error}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className="mb-3">
                <label className="form-label fw-semibold text-dark">
                  Note / Deck Title <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  className="form-control"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Module 01: Vectorized Computing with NumPy & Array Slicing"
                  required
                />
              </div>

              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label className="form-label fw-semibold text-dark">
                    Course Track <span className="text-danger">*</span>
                  </label>
                  <select
                    className="form-select"
                    value={course}
                    onChange={(e) => setCourse(e.target.value)}
                    required
                  >
                    <option value="Data Science & Machine Learning">Data Science & Machine Learning</option>
                    <option value="Full Stack Web Development">Full Stack Web Development</option>
                    <option value="Artificial Intelligence & GenAI">Artificial Intelligence & GenAI</option>
                    <option value="Cloud Computing & DevOps">Cloud Computing & DevOps</option>
                  </select>
                </div>
                <div className="col-md-6">
                  <label className="form-label fw-semibold text-dark">
                    Category / Module <span className="text-danger">*</span>
                  </label>
                  <select
                    id="quickCategorySelect"
                    className="form-select mb-2"
                    value={standardCategories.includes(moduleName) ? moduleName : "__custom__"}
                    onChange={(e) => {
                      if (e.target.value !== "__custom__") {
                        setModuleName(e.target.value);
                      }
                    }}
                  >
                    <option value="">-- Choose from Standard Categories --</option>
                    {standardCategories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                    <option value="__custom__">+ Enter Custom Category...</option>
                  </select>
                  <input
                    type="text"
                    className="form-control"
                    value={moduleName}
                    onChange={(e) => setModuleName(e.target.value)}
                    placeholder="Selected Category or Custom Module"
                    required
                  />
                  <div className="form-text small">
                    Select one of the 7 curriculum categories, or type a custom module name.
                  </div>
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold text-dark">
                  <i className="bi bi-file-earmark-pdf text-danger me-1"></i> Attached PDF Filename / Deck Reference
                </label>
                <input
                  type="text"
                  className="form-control"
                  value={pdfFilename}
                  onChange={(e) => setPdfFilename(e.target.value)}
                  placeholder="e.g. datadrix_note_module01.pdf"
                />
                <div className="form-text">
                  Attach an official PDF study deck filename. Students can view it directly in the in-app workstation.
                </div>
              </div>

              <div className="mb-4">
                <label className="form-label fw-semibold text-dark">External Resource / Code Link</label>
                <input
                  type="url"
                  className="form-control"
                  value={resourceLink}
                  onChange={(e) => setResourceLink(e.target.value)}
                  placeholder="https://github.com/... or Google Drive URL"
                />
                <div className="form-text">
                  Optional external link to code repository (GitHub), dataset, or drive.
                </div>
              </div>

              <div className="d-flex gap-2">
                <button type="submit" disabled={loading} className="btn btn-primary-datadrix">
                  {loading ? "Publishing..." : "Publish Materials"}
                </button>
                <Link href="/admin/class-notes" className="btn btn-light border">
                  Cancel
                </Link>
              </div>
            </form>
          </div>
        </div>

        <div className="col-lg-4">
          <div className="card border shadow-sm rounded-4 p-4 bg-light">
            <h2 className="h6 fw-bold text-dark mb-3">
              <i className="bi bi-info-circle text-primary me-1"></i> Materials Guidelines
            </h2>
            <ul className="text-muted small ps-3 mb-0">
              <li className="mb-2">
                Materials appear immediately on the <strong>Learning Materials</strong> page of students enrolled in the selected course.
              </li>
              <li className="mb-2">
                Use the <strong>Module Category</strong> field to keep materials neatly organized according to the official syllabus modules.
              </li>
              <li className="mb-2">
                Provide downloadable resource links using standard cloud storage URLs.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
