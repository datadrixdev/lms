"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { withBasePath } from "@/lib/basePath";

export default function AssignmentFormClient() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [course, setCourse] = useState("Data Science & Machine Learning");
  const [totalPoints, setTotalPoints] = useState("100");
  const [dueDate, setDueDate] = useState("");
  const [description, setDescription] = useState("");
  const [resourceLink, setResourceLink] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title || !course || !totalPoints || !dueDate || !description) {
      setError("Please fill out all required fields marked with *.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch(withBasePath("/api/admin/assignments"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          course,
          total_points: totalPoints,
          due_date: dueDate,
          description,
          resource_link: resourceLink,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to create assignment");
      }

      router.push("/admin/assignments");
      router.refresh();
    } catch (err: any) {
      setError(err.message || "Failed to create assignment");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="h3 fw-bold text-dark mb-1">Create Course Assignment</h1>
          <p className="text-muted mb-0">Publish an assignment for enrolled students of a specific course track.</p>
        </div>
        <Link href="/admin/assignments" className="btn btn-secondary-datadrix">
          <i className="bi bi-arrow-left me-1"></i> Back to Assignments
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
                  Assignment Title <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  className="form-control"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Lab 01: Exploratory Data Analysis & Feature Engineering"
                  required
                />
              </div>

              <div className="row g-3 mb-3">
                <div className="col-md-7">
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
                <div className="col-md-5">
                  <label className="form-label fw-semibold text-dark">
                    Total Points <span className="text-danger">*</span>
                  </label>
                  <input
                    type="number"
                    className="form-control"
                    value={totalPoints}
                    onChange={(e) => setTotalPoints(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold text-dark">
                  Due Date <span className="text-danger">*</span>
                </label>
                <input
                  type="date"
                  className="form-control"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold text-dark">
                  Problem Description &amp; Instructions <span className="text-danger">*</span>
                </label>
                <textarea
                  className="form-control"
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Provide instructions, dataset requirements, and evaluation rubric..."
                  required
                ></textarea>
                <div className="form-text">Provide full instructions, dataset details, and evaluation criteria.</div>
              </div>

              <div className="mb-4">
                <label className="form-label fw-semibold text-dark">Starter Code / Resource Link</label>
                <input
                  type="url"
                  className="form-control"
                  value={resourceLink}
                  onChange={(e) => setResourceLink(e.target.value)}
                  placeholder="https://github.com/... or Google Colab URL"
                />
                <div className="form-text">
                  Optional link to starter code on GitHub, Google Colab notebook, or Google Drive folder.
                </div>
              </div>

              <div className="d-flex gap-2">
                <button type="submit" disabled={loading} className="btn btn-primary-datadrix">
                  {loading ? "Publishing..." : "Publish Assignment"}
                </button>
                <Link href="/admin/assignments" className="btn btn-light border">
                  Cancel
                </Link>
              </div>
            </form>
          </div>
        </div>

        <div className="col-lg-4">
          <div className="card border shadow-sm rounded-4 p-4 bg-light">
            <h2 className="h6 fw-bold text-dark mb-3">
              <i className="bi bi-info-circle text-primary me-1"></i> Assignment Guidelines
            </h2>
            <ul className="text-muted small ps-3 mb-0">
              <li className="mb-2">Assignments are visible only to students enrolled in the matching course track.</li>
              <li className="mb-2">Due dates are formatted and displayed in the student's local timezone.</li>
              <li className="mb-2">Provide a clear problem statement and GitHub repository URL for starter templates.</li>
              <li>
                Published assignments cannot be modified directly once submitted; you can delete and recreate if necessary.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
