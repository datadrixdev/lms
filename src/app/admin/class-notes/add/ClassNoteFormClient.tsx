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
  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [pdfFilename, setPdfFilename] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const standardCategories = [
    "Python Programming",
    "Mysql Database",
    "Data Visualisation",
    "Statistics",
    "Machine Learning",
    "Deep Learning",
    "Projects",
  ];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title || !course || !moduleName || !pdfFilename) {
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
          pdf_filename: pdfFilename.trim(),
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to publish class notes");
      }

      router.push("/admin/learning-materials");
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
          <p className="text-muted mb-0">Post lecture notes, study decks, and learning materials from Google Drive for students.</p>
        </div>
        <Link href="/admin/learning-materials" className="btn btn-secondary-datadrix">
          <i className="bi bi-arrow-left me-1"></i> Back to Materials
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
                    className="form-select"
                    value={isCustomCategory ? "__custom__" : moduleName}
                    onChange={(e) => {
                      if (e.target.value === "__custom__") {
                        setIsCustomCategory(true);
                        setModuleName("");
                      } else {
                        setIsCustomCategory(false);
                        setModuleName(e.target.value);
                      }
                    }}
                    required
                  >
                    {standardCategories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                    <option value="__custom__">+ Enter Custom Category...</option>
                  </select>
                  {isCustomCategory && (
                    <input
                      type="text"
                      className="form-control mt-2"
                      value={moduleName}
                      onChange={(e) => setModuleName(e.target.value)}
                      placeholder="Enter Custom Module Category"
                      required
                    />
                  )}
                  <div className="form-text small">
                    Choose a curriculum category from the dropdown.
                  </div>
                </div>
              </div>

              <div className="mb-4">
                <label className="form-label fw-semibold text-dark">
                  <i className="bi bi-file-earmark-pdf-fill text-danger me-1"></i> PDF Filename (Google Drive Location) <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  className="form-control"
                  value={pdfFilename}
                  onChange={(e) => setPdfFilename(e.target.value)}
                  placeholder="Paste Google Drive link (e.g. https://drive.google.com/file/d/.../view) or PDF filename"
                  required
                />
                <div className="form-text">
                  Provide the Google Drive share link (e.g. <code>https://drive.google.com/file/d/.../view</code>) or PDF document reference. The study deck will be securely rendered directly inside the student&apos;s workstation.
                </div>
              </div>

              <div className="d-flex gap-2">
                <button type="submit" disabled={loading} className="btn btn-primary-datadrix">
                  {loading ? "Publishing..." : "Publish Materials"}
                </button>
                <Link href="/admin/learning-materials" className="btn btn-light border">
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
                Use the <strong>Category / Module</strong> field to keep materials neatly organized according to the official syllabus modules.
              </li>
              <li className="mb-2">
                In <strong>PDF Filename (Google Drive Location)</strong>, you can paste any public or shared Google Drive document link.
              </li>
              <li className="mb-2">
                The LMS workstation automatically formats Google Drive documents for secure in-app viewing without external downloads.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
