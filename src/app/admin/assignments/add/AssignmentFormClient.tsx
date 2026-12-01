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
  const [invalidFields, setInvalidFields] = useState<Record<string, boolean>>({});

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    const resolvedTitle = (title || String(formData.get("title") || "")).trim();
    const resolvedCourse = (course || String(formData.get("course") || "")).trim();
    const resolvedPoints = (totalPoints || String(formData.get("total_points") || "")).trim();
    const resolvedDueDate = (dueDate || String(formData.get("due_date") || "")).trim();
    const resolvedDescription = (description || String(formData.get("description") || "")).trim();
    const resolvedResourceLink = (resourceLink || String(formData.get("resource_link") || "")).trim();

    const missingLabels: string[] = [];
    const nextInvalid: Record<string, boolean> = {};

    if (!resolvedTitle) {
      missingLabels.push("Assignment Title");
      nextInvalid.title = true;
    }
    if (!resolvedCourse) {
      missingLabels.push("Course Track");
      nextInvalid.course = true;
    }
    if (!resolvedPoints || Number.isNaN(Number(resolvedPoints)) || Number(resolvedPoints) <= 0) {
      missingLabels.push("Total Points");
      nextInvalid.total_points = true;
    }
    if (!resolvedDueDate) {
      missingLabels.push("Due Date (make sure day, month, and year are all selected)");
      nextInvalid.due_date = true;
    }
    if (!resolvedDescription) {
      missingLabels.push("Problem Description & Instructions");
      nextInvalid.description = true;
    }

    if (missingLabels.length > 0) {
      setInvalidFields(nextInvalid);
      setError(`Please complete the required field(s): ${missingLabels.join(", ")}.`);
      return;
    }

    setInvalidFields({});
    setLoading(true);
    setError("");

    try {
      const res = await fetch(withBasePath("/api/admin/assignments"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: resolvedTitle,
          course: resolvedCourse,
          total_points: Number(resolvedPoints),
          due_date: resolvedDueDate,
          description: resolvedDescription,
          resource_link: resolvedResourceLink,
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
                  name="title"
                  className={`form-control ${invalidFields.title ? "is-invalid" : ""}`}
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (invalidFields.title) setInvalidFields((prev) => ({ ...prev, title: false }));
                  }}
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
                    name="course"
                    className={`form-select ${invalidFields.course ? "is-invalid" : ""}`}
                    value={course}
                    onChange={(e) => {
                      setCourse(e.target.value);
                      if (invalidFields.course) setInvalidFields((prev) => ({ ...prev, course: false }));
                    }}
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
                    name="total_points"
                    min={1}
                    className={`form-control ${invalidFields.total_points ? "is-invalid" : ""}`}
                    value={totalPoints}
                    onChange={(e) => {
                      setTotalPoints(e.target.value);
                      if (invalidFields.total_points) setInvalidFields((prev) => ({ ...prev, total_points: false }));
                    }}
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
                  name="due_date"
                  className={`form-control ${invalidFields.due_date ? "is-invalid" : ""}`}
                  value={dueDate}
                  onChange={(e) => {
                    setDueDate(e.target.value);
                    if (invalidFields.due_date) setInvalidFields((prev) => ({ ...prev, due_date: false }));
                  }}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold text-dark">
                  Problem Description &amp; Instructions <span className="text-danger">*</span>
                </label>
                <textarea
                  name="description"
                  className={`form-control ${invalidFields.description ? "is-invalid" : ""}`}
                  rows={4}
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    if (invalidFields.description) setInvalidFields((prev) => ({ ...prev, description: false }));
                  }}
                  placeholder="Provide instructions, dataset requirements, and evaluation rubric..."
                  required
                ></textarea>
                <div className="form-text">Provide full instructions, dataset details, and evaluation criteria.</div>
              </div>

              <div className="mb-4">
                <label className="form-label fw-semibold text-dark">
                  Master Google Colab Notebook URL
                </label>
                <input
                  type="url"
                  name="resource_link"
                  className="form-control"
                  value={resourceLink}
                  onChange={(e) => setResourceLink(e.target.value)}
                  placeholder="https://colab.research.google.com/drive/1AbC..."
                />
                <div className="form-text">
                  Paste ONE master Google Colab notebook URL (or Google Drive <code>.ipynb</code> link). Each student automatically gets a separate cloned copy when they start.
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
              <li className="mb-2">Share the Master Colab notebook with your Google Service Account email so students can auto-clone personal copies.</li>
              <li>
                You can update the Master Colab link or review every student&apos;s cloned notebook copy anytime from Admin Assignments.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
