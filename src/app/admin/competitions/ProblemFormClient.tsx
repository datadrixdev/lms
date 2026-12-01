"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { KnowledgeProblemRecord } from "@/lib/db";
import { withBasePath } from "@/lib/basePath";

interface ProblemFormClientProps {
  initialProblem?: KnowledgeProblemRecord;
  isEdit?: boolean;
}

const CATEGORY_CHOICES = [
  { value: "Core Python", label: "Core Python" },
  { value: "Java Programming", label: "Java Programming" },
  { value: "DSA with Java", label: "DSA with Java" },
  { value: "MySQL", label: "MySQL" },
  { value: "Apache Pyspark", label: "Apache Pyspark" },
  { value: "Pandas", label: "Pandas" },
];

const CORE_PYTHON_TOPIC_CHOICES = [
  { value: "python-list", label: "Python List" },
  { value: "python-dictionary", label: "Python Dictionary" },
  { value: "python-string", label: "Python String" },
  { value: "tuple-sets", label: "Tuple & Sets" },
  { value: "list-comprehension", label: "List Comprehension" },
  { value: "dict-comprehension", label: "Dict Comprehension" },
  { value: "python-functions", label: "Python Functions" },
  { value: "while-loop", label: "While Loop" },
  { value: "lambda-function", label: "Lambda Function" },
  { value: "pattern-programming", label: "Pattern Programming" },
];

const APACHE_PYSPARK_TOPIC_CHOICES = [
  { value: "dataframe-manipulation", label: "Data Manipulation" },
  { value: "data-selection-filtering", label: "Selection & Filtering" },
  { value: "data-cleaning", label: "Data Cleaning" },
  { value: "column-transformations", label: "Column Transformations" },
  { value: "grouping-aggregation", label: "Group By" },
  { value: "joins-union-operations", label: "Joins Operations" },
  { value: "window-functions-ranking", label: "Windows Functions" },
  { value: "string-conditional-functions", label: "String Functions" },
  { value: "complex-data-types", label: "Complex Data Types" },
  { value: "file-handling-data-export", label: "File Handling Export" },
];

const PANDAS_TOPIC_CHOICES = [
  { value: "conditional-data-analysis", label: "Conditional Analysis" },
  { value: "data-cleaning-eda", label: "Data Cleaning & EDA" },
  { value: "grouping-aggregation", label: "Groupby" },
  { value: "datetime-operation", label: "Datetime Operation" },
  { value: "data-transformation", label: "Data Transformation" },
  { value: "apply-map-lambda", label: "Apply, Map & Lambda" },
];

const MYSQL_TOPIC_CHOICES = [
  { value: "filtering-sorting", label: "Filtering & Sorting" },
  { value: "functions-grouping", label: "Functions & Grouping" },
  { value: "subqueries", label: "Subqueries" },
  { value: "window-functions", label: "Window Functions" },
  { value: "stored-procedures", label: "Stored Procedures" },
  { value: "triggers-functions", label: "Triggers & Functions" },
];

const DSA_JAVA_TOPIC_CHOICES = [
  { value: "array-manipulation", label: "Array Manipulation" },
  { value: "sorting-algorithms", label: "Sorting Algorithms" },
  { value: "recursion-backtracking", label: "Recursion & Backtracking" },
  { value: "stacks-queues", label: "Stacks & Queues" },
  { value: "hashing-hashmap", label: "Hashing & HashMap" },
  { value: "graph-algorithms", label: "Graph Algorithms" },
  { value: "greedy-algorithms", label: "Greedy Algorithms" },
  { value: "bit-manipulation", label: "Bit Manipulation" },
  { value: "sliding-window", label: "Sliding Window" },
  { value: "matrix-problem", label: "Matrix Problem" },
  { value: "trees-search-problems", label: "Trees Search Problems" },
  { value: "linked-lists", label: "Linked Lists" },
];

const JAVA_PROGRAMMING_TOPIC_CHOICES = [
  { value: "iteration-based-problems", label: "Iteration-Based Problems" },
  { value: "methods-recursion", label: "Methods & Recursion" },
  { value: "string-manipulation", label: "String Manipulation" },
  { value: "collections-framework", label: "Collections Framework" },
];

const TOPIC_CHOICES_BY_CATEGORY: Record<string, { value: string; label: string }[]> = {
  "Core Python": CORE_PYTHON_TOPIC_CHOICES,
  "Apache Pyspark": APACHE_PYSPARK_TOPIC_CHOICES,
  Pandas: PANDAS_TOPIC_CHOICES,
  MySQL: MYSQL_TOPIC_CHOICES,
  "DSA with Java": DSA_JAVA_TOPIC_CHOICES,
  "Java Programming": JAVA_PROGRAMMING_TOPIC_CHOICES,
};

const DIFFICULTY_CHOICES = [
  { value: "Easy", label: "Easy" },
  { value: "Medium", label: "Medium" },
  { value: "Hard", label: "Hard" },
];

const SOLUTION_LANG_CHOICES = [
  { value: "python", label: "Python 3" },
  { value: "java", label: "Java" },
  { value: "sql", label: "SQL (MySQL / PostgreSQL)" },
  { value: "pyspark", label: "PySpark" },
  { value: "dax", label: "DAX (Power BI)" },
  { value: "excel", label: "Excel Formulas / VBA" },
  { value: "javascript", label: "JavaScript" },
  { value: "cpp", label: "C++" },
];

const COURSE_CHOICES = [
  { value: "All Courses", label: "All Courses (Global Arena)" },
  { value: "Data Science & Machine Learning", label: "Data Science & Machine Learning" },
  { value: "Business Analytics", label: "Business Analytics" },
  { value: "Data Analytics & Engineering", label: "Data Analytics & Engineering" },
  { value: "Full Stack Data Science", label: "Full Stack Data Science" },
];

export default function ProblemFormClient({
  initialProblem,
  isEdit = false,
}: ProblemFormClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const urlCategory = searchParams.get("category");
  const urlSubSection = searchParams.get("sub_section");

  const [title, setTitle] = useState(initialProblem?.title || "");
  const [category, setCategory] = useState(initialProblem?.category || urlCategory || "Core Python");
  const [subSection, setSubSection] = useState(initialProblem?.sub_section || urlSubSection || "python-list");
  const [course, setCourse] = useState(initialProblem?.course || "All Courses");
  const [difficulty, setDifficulty] = useState(initialProblem?.difficulty || "Medium");
  const [problemStatement, setProblemStatement] = useState(initialProblem?.problem_statement || "");
  const [pythonCode, setPythonCode] = useState(initialProblem?.python_code || "");
  const [constraints, setConstraints] = useState(initialProblem?.constraints || "");
  const [sampleInputOutput, setSampleInputOutput] = useState(initialProblem?.sample_input_output || "");

  const [solutionLanguage, setSolutionLanguage] = useState(initialProblem?.solution_language || "python");
  const [solutionCode, setSolutionCode] = useState(initialProblem?.solution_code || "");
  const [complexityAnalysis, setComplexityAnalysis] = useState(initialProblem?.complexity_analysis || "");
  const [explanationText, setExplanationText] = useState(initialProblem?.explanation_text || "");

  const [videoUrl, setVideoUrl] = useState(initialProblem?.video_url || "");
  const [videoTitle, setVideoTitle] = useState(initialProblem?.video_title || "");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !category || !course || !difficulty || !problemStatement.trim() || !solutionCode.trim() || !explanationText.trim()) {
      setError("Please fill out all required fields marked with *.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const payload = {
        id: initialProblem?.id,
        title: title.trim(),
        category,
        sub_section: TOPIC_CHOICES_BY_CATEGORY[category] ? subSection : null,
        course,
        difficulty,
        problem_statement: problemStatement.trim(),
        python_code: pythonCode.trim() || null,
        constraints: constraints.trim() || null,
        sample_input_output: sampleInputOutput.trim() || null,
        solution_language: solutionLanguage,
        solution_code: solutionCode.trim(),
        complexity_analysis: complexityAnalysis.trim() || null,
        explanation_text: explanationText.trim(),
        video_url: videoUrl.trim() || null,
        video_title: videoTitle.trim() || null,
        video_duration: initialProblem?.video_duration || null,
      };

      const res = await fetch(withBasePath("/api/admin/competitions"), {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to save competition problem");
      }

      router.push("/admin/knowledge-hub");
      router.refresh();
    } catch (err: any) {
      setError(err.message || "Failed to save challenge problem");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      {/* Top Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <div className="d-flex align-items-center gap-2 mb-1">
            <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-2.5 py-1 fw-semibold">
              <i className="bi bi-lightbulb-fill text-primary me-1"></i> Knowledge Hub &amp; Arena
            </span>
            {isEdit && initialProblem && (
              <span className="badge bg-light text-secondary border px-2 py-0.5">
                Editing Problem #{initialProblem.id}
              </span>
            )}
          </div>
          <h1 className="h3 fw-bold text-dark mb-0">
            {isEdit ? "Edit Challenge Problem" : "Author Knowledge Hub Challenge Problem"}
          </h1>
        </div>
        <Link href="/admin/knowledge-hub" className="btn btn-secondary-datadrix">
          <i className="bi bi-arrow-left me-1"></i> Back to Challenges
        </Link>
      </div>

      <div className="row g-4">
        <div className="col-lg-8">
          {error && (
            <div className="alert alert-danger py-2 small mb-3">
              <i className="bi bi-exclamation-triangle-fill me-1"></i> {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            {/* ============================================================ */}
            {/* SECTION 1: PROBLEM SPECIFICATION */}
            {/* ============================================================ */}
            <div className="card border shadow-sm rounded-4 p-4 p-md-5 bg-white mb-4">
              <div className="d-flex align-items-center gap-2 pb-3 mb-4 border-bottom">
                <div
                  className="rounded-3 p-2 bg-primary-subtle text-primary d-flex align-items-center justify-content-center"
                  style={{ width: "38px", height: "38px" }}
                >
                  <i className="bi bi-puzzle-fill fs-5"></i>
                </div>
                <div>
                  <h2 className="h5 fw-bold text-dark mb-0">1. Problem Specification</h2>
                  <small className="text-muted">
                    Define the challenge scenario, category, difficulty, and input/output rules.
                  </small>
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold text-dark">
                  Problem / Challenge Title <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  className="form-control"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Consecutive Missing Value Imputation with Group-Level Transformations"
                  required
                />
              </div>

              <div className="row g-3 mb-3">
                <div className="col-md-4">
                  <label className="form-label fw-semibold text-dark">
                    Category / Technology Domain <span className="text-danger">*</span>
                  </label>
                  <select
                    className="form-select"
                    value={category}
                    onChange={(e) => {
                      const nextCat = e.target.value;
                      setCategory(nextCat);
                      const nextTopics = TOPIC_CHOICES_BY_CATEGORY[nextCat];
                      if (nextTopics && !nextTopics.some((t) => t.value === subSection)) {
                        setSubSection(nextTopics[0].value);
                      }
                    }}
                    required
                  >
                    {CATEGORY_CHOICES.map((cat) => (
                      <option key={cat.value} value={cat.value}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>
                {TOPIC_CHOICES_BY_CATEGORY[category] ? (
                  <div className="col-md-5">
                    <label className="form-label fw-semibold text-dark">
                      {category} Sub-Topic <span className="text-danger">*</span>
                    </label>
                    <select
                      className="form-select border-primary"
                      value={subSection}
                      onChange={(e) => setSubSection(e.target.value)}
                      required
                    >
                      {TOPIC_CHOICES_BY_CATEGORY[category].map((topic) => (
                        <option key={topic.value} value={topic.value}>
                          {topic.label}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className="col-md-5">
                    <label className="form-label fw-semibold text-dark">
                      Target Course Track <span className="text-danger">*</span>
                    </label>
                    <select
                      className="form-select"
                      value={course}
                      onChange={(e) => setCourse(e.target.value)}
                      required
                    >
                      {COURSE_CHOICES.map((crs) => (
                        <option key={crs.value} value={crs.value}>
                          {crs.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="col-md-3">
                  <label className="form-label fw-semibold text-dark">
                    Difficulty Level <span className="text-danger">*</span>
                  </label>
                  <select
                    className="form-select"
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value)}
                    required
                  >
                    {DIFFICULTY_CHOICES.map((diff) => (
                      <option key={diff.value} value={diff.value}>
                        {diff.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {category === "Core Python" && (
                <div className="mb-3">
                  <label className="form-label fw-semibold text-dark">
                    Target Course Track <span className="text-danger">*</span>
                  </label>
                  <select
                    className="form-select"
                    value={course}
                    onChange={(e) => setCourse(e.target.value)}
                    required
                  >
                    {COURSE_CHOICES.map((crs) => (
                      <option key={crs.value} value={crs.value}>
                        {crs.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="mb-3">
                <label className="form-label fw-semibold text-dark">
                  Problem Statement &amp; Challenge Task <span className="text-danger">*</span>
                </label>
                <textarea
                  className="form-control"
                  rows={6}
                  value={problemStatement}
                  onChange={(e) => setProblemStatement(e.target.value)}
                  placeholder="Clearly describe the challenge requirements, data types, and edge cases..."
                  required
                ></textarea>
                <div className="form-text">
                  Clearly describe the challenge requirements, data types, and edge cases.
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold text-dark">
                  Starter / Boilerplate Code
                </label>
                <textarea
                  className="form-control font-monospace"
                  rows={4}
                  value={pythonCode}
                  onChange={(e) => setPythonCode(e.target.value)}
                  style={{ backgroundColor: "#f8fafc", tabSize: 4, fontSize: "0.875rem" }}
                  placeholder="def solution(nums):&#10;    # Write your solution here"
                ></textarea>
                <div className="form-text">
                  Python code snippet displayed in the off-white box on the Knowledge Hub challenge card.
                </div>
              </div>

              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label fw-semibold text-dark">
                    Constraints &amp; Execution Bounds
                  </label>
                  <textarea
                    className="form-control font-monospace small"
                    rows={3}
                    value={constraints}
                    onChange={(e) => setConstraints(e.target.value)}
                    placeholder="1 <= nums.length <= 10^5&#10;-2^31 <= nums[i] <= 2^31 - 1"
                  ></textarea>
                  <div className="form-text">
                    Execution constraints (e.g. array length, time limit, memory bounds).
                  </div>
                </div>
                <div className="col-md-6">
                  <label className="form-label fw-semibold text-dark">
                    Sample Input &amp; Output
                  </label>
                  <textarea
                    className="form-control font-monospace small"
                    rows={3}
                    value={sampleInputOutput}
                    onChange={(e) => setSampleInputOutput(e.target.value)}
                    placeholder="Input: nums = [1,2,0]&#10;Output: 3"
                  ></textarea>
                  <div className="form-text">
                    Sample inputs, expected outputs, and walkthrough notes.
                  </div>
                </div>
              </div>
            </div>

            {/* ============================================================ */}
            {/* SECTION 2: SOLUTION CODE & COMPLEXITY */}
            {/* ============================================================ */}
            <div className="card border shadow-sm rounded-4 p-4 p-md-5 bg-white mb-4">
              <div className="d-flex align-items-center gap-2 pb-3 mb-4 border-bottom">
                <div
                  className="rounded-3 p-2 bg-success-subtle text-success d-flex align-items-center justify-content-center"
                  style={{ width: "38px", height: "38px" }}
                >
                  <i className="bi bi-code-slash fs-5"></i>
                </div>
                <div>
                  <h2 className="h5 fw-bold text-dark mb-0">2. Solution Code &amp; Complexity</h2>
                  <small className="text-muted">
                    Provide the official reference implementation and runtime analysis.
                  </small>
                </div>
              </div>

              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label className="form-label fw-semibold text-dark">
                    Solution Programming Language <span className="text-danger">*</span>
                  </label>
                  <select
                    className="form-select"
                    value={solutionLanguage}
                    onChange={(e) => setSolutionLanguage(e.target.value)}
                    required
                  >
                    {SOLUTION_LANG_CHOICES.map((lang) => (
                      <option key={lang.value} value={lang.value}>
                        {lang.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-md-6">
                  <label className="form-label fw-semibold text-dark">
                    Algorithmic Complexity (Big-O Notation)
                  </label>
                  <input
                    type="text"
                    className="form-control font-monospace"
                    value={complexityAnalysis}
                    onChange={(e) => setComplexityAnalysis(e.target.value)}
                    placeholder="e.g. Time: O(N log N) | Space: O(1) auxiliary"
                  />
                  <div className="form-text">e.g. Time: O(N log N) | Space: O(1) auxiliary</div>
                </div>
              </div>

              <div className="mb-0">
                <label className="form-label fw-semibold text-dark">
                  Verified Reference Solution Code <span className="text-danger">*</span>
                </label>
                <textarea
                  className="form-control font-monospace"
                  rows={6}
                  value={solutionCode}
                  onChange={(e) => setSolutionCode(e.target.value)}
                  style={{ backgroundColor: "#f8fafc", tabSize: 4, fontSize: "0.875rem" }}
                  placeholder="def firstMissingPositive(nums):&#10;    # Verified reference solution"
                  required
                ></textarea>
                <div className="form-text">
                  Official reference code displayed inside the student&apos;s collapsible solution drawer.
                </div>
              </div>
            </div>

            {/* ============================================================ */}
            {/* SECTION 3: WALKTHROUGH VIDEO & EXPLANATION */}
            {/* ============================================================ */}
            <div className="card border shadow-sm rounded-4 p-4 p-md-5 bg-white mb-4">
              <div className="d-flex align-items-center gap-2 pb-3 mb-4 border-bottom">
                <div
                  className="rounded-3 p-2 bg-danger-subtle text-danger d-flex align-items-center justify-content-center"
                  style={{ width: "38px", height: "38px" }}
                >
                  <i className="bi bi-camera-video-fill fs-5"></i>
                </div>
                <div>
                  <h2 className="h5 fw-bold text-dark mb-0">3. Walkthrough Video &amp; Explanation</h2>
                  <small className="text-muted">
                    Link video walkthrough recordings and detailed mentor conceptual notes.
                  </small>
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold text-dark">
                  <i className="bi bi-youtube text-danger me-1"></i> Walkthrough Video URL (YouTube / Vimeo Embed)
                </label>
                <input
                  type="url"
                  className="form-control"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://www.youtube.com/embed/... or Vimeo link"
                />
                <div className="form-text">
                  Paste standard YouTube URL (watch, share, or shorts) or Vimeo link. Automatically converted to 16:9 cinema player embed.
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold text-dark">Video Lecture Title / Topic</label>
                <input
                  type="text"
                  className="form-control"
                  value={videoTitle}
                  onChange={(e) => setVideoTitle(e.target.value)}
                  placeholder="e.g. In-Depth Solution &amp; Edge Case Walkthrough"
                />
              </div>

              <div className="mb-0">
                <label className="form-label fw-semibold text-dark">
                  Detailed Concept Explanation &amp; Walkthrough Notes <span className="text-danger">*</span>
                </label>
                <textarea
                  className="form-control"
                  rows={4}
                  value={explanationText}
                  onChange={(e) => setExplanationText(e.target.value)}
                  placeholder="Explain the logic, mathematical intuition, and step-by-step walkthrough..."
                  required
                ></textarea>
                <div className="form-text">
                  Comprehensive intuition, breakdown of logic, and common pitfalls displayed in the Walkthrough drawer.
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="d-flex gap-3 mb-5">
              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary-datadrix px-4 py-2 fw-semibold"
              >
                {loading ? "Saving..." : isEdit ? "Update Problem" : "Publish Challenge"}
              </button>
              <Link href="/admin/knowledge-hub" className="btn btn-light border px-4 py-2">
                Cancel
              </Link>
            </div>
          </form>
        </div>

        {/* Sidebar Guidelines & Tips */}
        <div className="col-lg-4">
          <div className="card border shadow-sm rounded-4 p-4 bg-white mb-4 sticky-top" style={{ top: "80px" }}>
            <h3 className="h6 fw-bold text-dark mb-3 d-flex align-items-center gap-2">
              <i className="bi bi-lightbulb-fill text-warning"></i> Authoring Checklist
            </h3>

            <div className="d-flex flex-column gap-3 small text-secondary">
              <div className="d-flex gap-2.5">
                <div className="text-primary fw-bold">1.</div>
                <div>
                  <strong className="text-dark d-block">Realistic Problem Statement</strong>
                  Ensure the challenge mimics real-world analytics, interview prompts, or machine learning pipelines.
                </div>
              </div>

              <div className="d-flex gap-2.5">
                <div className="text-primary fw-bold">2.</div>
                <div>
                  <strong className="text-dark d-block">Optimal Code Standards</strong>
                  Write readable, vectorized/idiomatic code with brief inline comments highlighting edge cases.
                </div>
              </div>

              <div className="d-flex gap-2.5">
                <div className="text-primary fw-bold">3.</div>
                <div>
                  <strong className="text-dark d-block">Walkthrough Videos</strong>
                  Students can watch the embedded video right on the Practice Arena page without leaving their workstation.
                </div>
              </div>

              <div className="d-flex gap-2.5">
                <div className="text-primary fw-bold">4.</div>
                <div>
                  <strong className="text-dark d-block">Instant Availability</strong>
                  Published problems immediately appear in both the Student Knowledge Hub and Competitions Arena.
                </div>
              </div>
            </div>

            <hr className="my-3 text-muted" />

            <div className="d-flex align-items-center justify-content-between">
              <span className="text-muted small">Need inspiration?</span>
              <Link
                href="/knowledge-hub"
                target="_blank"
                className="small fw-semibold text-primary text-decoration-none"
              >
                Browse Student Arena <i className="bi bi-arrow-right"></i>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
