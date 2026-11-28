"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function AddCourseFormClient() {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Data Science & Machine Learning");
  const [duration, setDuration] = useState("6 Months");
  const [certification, setCertification] = useState("Datadrix Certified Data Science Professional (DCDSP)");
  const [officialUrl, setOfficialUrl] = useState("https://datadrix.com/courses/data-science");
  const [summary, setSummary] = useState("");
  const [tools, setTools] = useState("Python 3.12, SQL, Pandas, Scikit-Learn, PyTorch, Docker");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !category || !duration.trim()) {
      setError("Please fill out all required fields marked with *.");
      return;
    }

    setLoading(true);
    setError(null);

    // Simulate creation/persistence and redirect to /admin/my-course
    setTimeout(() => {
      setLoading(false);
      setSuccess(true);
      setTimeout(() => {
        router.push("/admin/my-course");
        router.refresh();
      }, 1000);
    }, 600);
  }

  return (
    <div className="row justify-content-center">
      <div className="col-lg-10 col-xl-9">
        {/* Top Header */}
        <div className="d-flex justify-content-between align-items-center mb-4">
          <div>
            <div className="d-flex align-items-center gap-2 mb-1">
              <span className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle px-2.5 py-1 fw-semibold">
                <i className="bi bi-mortarboard-fill text-warning me-1"></i> Course Curriculum Builder
              </span>
              <span className="badge bg-light text-secondary border px-2 py-1">New Track</span>
            </div>
            <h1 className="h3 fw-bold text-dark mb-0">Add My Course</h1>
          </div>
          <Link href="/admin/my-course" className="btn btn-secondary-datadrix">
            <i className="bi bi-arrow-left me-1"></i> Back to My Course
          </Link>
        </div>

        {error && (
          <div className="alert alert-danger alert-dismissible fade show rounded-3 mb-4" role="alert">
            <i className="bi bi-exclamation-triangle-fill me-2"></i>
            {error}
            <button type="button" className="btn-close" onClick={() => setError(null)}></button>
          </div>
        )}

        {success && (
          <div className="alert alert-success alert-dismissible fade show rounded-3 mb-4" role="alert">
            <i className="bi bi-check-circle-fill me-2"></i>
            Course curriculum track successfully created! Redirecting...
          </div>
        )}

        <div className="card border shadow-sm rounded-4 overflow-hidden bg-white mb-4">
          <div className="card-header bg-white border-bottom p-3.5">
            <div className="d-flex align-items-center gap-2">
              <div
                className="rounded-3 p-2 bg-primary-subtle text-primary d-flex align-items-center justify-content-center"
                style={{ width: 36, height: 36 }}
              >
                <i className="bi bi-plus-circle-fill"></i>
              </div>
              <div>
                <h6 className="fw-bold text-dark mb-0">Course Track Details</h6>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-4" noValidate>
            <div className="row g-3 mb-4">
              <div className="col-12">
                <label className="form-label small fw-semibold text-dark">
                  Course Title <span className="text-danger">*</span>
                </label>
                <div className="input-group">
                  <span className="input-group-text bg-white text-secondary">
                    <i className="bi bi-mortarboard-fill"></i>
                  </span>
                  <input
                    type="text"
                    className="form-control"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Full Stack Data Engineering & Cloud Data Warehousing"
                    required
                  />
                </div>
              </div>

              <div className="col-md-6">
                <label className="form-label small fw-semibold text-dark">
                  Target Domain / Category <span className="text-danger">*</span>
                </label>
                <select
                  className="form-select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  required
                >
                  <option value="Data Science & Machine Learning">Data Science & Machine Learning</option>
                  <option value="Business Analytics">Business Analytics</option>
                  <option value="Data Analytics & Engineering">Data Analytics & Engineering</option>
                  <option value="Full Stack Web Development">Full Stack Web Development</option>
                  <option value="Artificial Intelligence & GenAI">Artificial Intelligence & GenAI</option>
                </select>
              </div>

              <div className="col-md-6">
                <label className="form-label small fw-semibold text-dark">
                  Duration <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  className="form-control"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="e.g. 6 Months (Weekend / Weekday)"
                  required
                />
              </div>

              <div className="col-12">
                <label className="form-label small fw-semibold text-dark">
                  Official Certification Credential
                </label>
                <input
                  type="text"
                  className="form-control"
                  value={certification}
                  onChange={(e) => setCertification(e.target.value)}
                  placeholder="e.g. Datadrix Certified Data Science Professional (DCDSP)"
                />
              </div>

              <div className="col-12">
                <label className="form-label small fw-semibold text-dark">
                  Official Course URL
                </label>
                <input
                  type="url"
                  className="form-control"
                  value={officialUrl}
                  onChange={(e) => setOfficialUrl(e.target.value)}
                  placeholder="https://datadrix.com/courses/..."
                />
              </div>

              <div className="col-12">
                <label className="form-label small fw-semibold text-dark">
                  Tools, Frameworks &amp; Technologies
                </label>
                <input
                  type="text"
                  className="form-control"
                  value={tools}
                  onChange={(e) => setTools(e.target.value)}
                  placeholder="e.g. Python, SQL, Pandas, PyTorch, Docker, Tableau"
                />
              </div>

              <div className="col-12">
                <label className="form-label small fw-semibold text-dark">
                  Course Summary &amp; Learning Outcomes
                </label>
                <textarea
                  className="form-control"
                  rows={4}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Describe the curriculum milestones, practical labs, and enterprise capstone expectations..."
                ></textarea>
              </div>
            </div>

            <div className="border-top pt-4 d-flex justify-content-between align-items-center">
              <Link
                href="/admin/my-course"
                className="btn btn-secondary-datadrix btn-offwhite"
                style={{
                  backgroundColor: "#f8f9fa",
                  borderColor: "#dee2e6",
                  color: "#495057",
                }}
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary-datadrix px-4"
              >
                <i className="bi bi-check2-circle me-1"></i>
                {loading ? "Publishing..." : "Publish Course Track"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
