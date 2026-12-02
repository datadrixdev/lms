"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KnowledgeProblemRecord } from "@/lib/db";
import { withBasePath } from "@/lib/basePath";

export const CORE_PYTHON_TOPICS = [
  { id: "python-list", title: "Python List", slug: "python-list", color: "#2563eb", icon: "bi-list-ol" },
  { id: "python-dictionary", title: "Python Dictionary", slug: "python-dictionary", color: "#ea580c", icon: "bi-braces" },
  { id: "python-string", title: "Python String", slug: "python-string", color: "#059669", icon: "bi-fonts" },
  { id: "tuple-sets", title: "Tuple & Sets", slug: "tuple-sets", color: "#7c3aed", icon: "bi-intersect" },
  { id: "list-comprehension", title: "List Comprehension", slug: "list-comprehension", color: "#0891b2", icon: "bi-lightning-charge" },
  { id: "dict-comprehension", title: "Dict Comprehension", slug: "dict-comprehension", color: "#d97706", icon: "bi-gear-wide-connected" },
  { id: "python-functions", title: "Python Functions", slug: "python-functions", color: "#4f46e5", icon: "bi-code-square" },
  { id: "while-loop", title: "While Loop", slug: "while-loop", color: "#dc2626", icon: "bi-arrow-repeat" },
  { id: "lambda-function", title: "Lambda Function", slug: "lambda-function", color: "#be185d", icon: "bi-cursor-fill" },
  { id: "pattern-programming", title: "Pattern Programming", slug: "pattern-programming", color: "#0d9488", icon: "bi-grid-3x3" },
];

export const APACHE_PYSPARK_TOPICS = [
  { id: "dataframe-manipulation", title: "Data Manipulation", slug: "dataframe-manipulation", color: "#d97706", icon: "bi-table" },
  { id: "data-selection-filtering", title: "Selection & Filtering", slug: "data-selection-filtering", color: "#2563eb", icon: "bi-funnel-fill" },
  { id: "data-cleaning", title: "Data Cleaning", slug: "data-cleaning", color: "#059669", icon: "bi-brush-fill" },
  { id: "column-transformations", title: "Column Transformations", slug: "column-transformations", color: "#7c3aed", icon: "bi-arrow-left-right" },
  { id: "grouping-aggregation", title: "Group By", slug: "grouping-aggregation", color: "#dc2626", icon: "bi-collection-fill" },
  { id: "joins-union-operations", title: "Joins Operations", slug: "joins-union-operations", color: "#0891b2", icon: "bi-diagram-2-fill" },
  { id: "window-functions-ranking", title: "Windows Functions", slug: "window-functions-ranking", color: "#4f46e5", icon: "bi-sort-numeric-down" },
  { id: "string-conditional-functions", title: "String Functions", slug: "string-conditional-functions", color: "#be185d", icon: "bi-code-slash" },
  { id: "complex-data-types", title: "Complex Data Types", slug: "complex-data-types", color: "#ea580c", icon: "bi-boxes" },
  { id: "file-handling-data-export", title: "File Handling Export", slug: "file-handling-data-export", color: "#0d9488", icon: "bi-file-earmark-arrow-down-fill" },
];

export const PANDAS_TOPICS = [
  { id: "conditional-data-analysis", title: "Conditional Analysis", slug: "conditional-data-analysis", color: "#059669", icon: "bi-sliders" },
  { id: "data-cleaning-eda", title: "Data Cleaning & EDA", slug: "data-cleaning-eda", color: "#2563eb", icon: "bi-brush-fill" },
  { id: "grouping-aggregation", title: "Groupby", slug: "grouping-aggregation", color: "#dc2626", icon: "bi-collection-fill" },
  { id: "datetime-operation", title: "Datetime Operation", slug: "datetime-operation", color: "#0891b2", icon: "bi-calendar-event-fill" },
  { id: "data-transformation", title: "Data Transformation", slug: "data-transformation", color: "#7c3aed", icon: "bi-arrow-left-right" },
  { id: "apply-map-lambda", title: "Apply, Map & Lambda", slug: "apply-map-lambda", color: "#d97706", icon: "bi-lightning-charge-fill" },
];

export const MYSQL_TOPICS = [
  { id: "filtering-sorting", title: "Filtering & Sorting", slug: "filtering-sorting", color: "#0284c7", icon: "bi-funnel-fill" },
  { id: "functions-grouping", title: "Functions & Grouping", slug: "functions-grouping", color: "#2563eb", icon: "bi-calculator-fill" },
  { id: "subqueries", title: "Subqueries", slug: "subqueries", color: "#7c3aed", icon: "bi-diagram-3-fill" },
  { id: "window-functions", title: "Window Functions", slug: "window-functions", color: "#0891b2", icon: "bi-window-stack" },
  { id: "stored-procedures", title: "Stored Procedures", slug: "stored-procedures", color: "#059669", icon: "bi-terminal-fill" },
  { id: "triggers-functions", title: "Triggers & Functions", slug: "triggers-functions", color: "#d97706", icon: "bi-lightning-fill" },
];

export const DSA_JAVA_TOPICS = [
  { id: "array-manipulation", title: "Array Manipulation", slug: "array-manipulation", color: "#2563eb", icon: "bi-grid-1x2-fill" },
  { id: "sorting-algorithms", title: "Sorting Algorithms", slug: "sorting-algorithms", color: "#7c3aed", icon: "bi-sort-down" },
  { id: "recursion-backtracking", title: "Recursion & Backtracking", slug: "recursion-backtracking", color: "#dc2626", icon: "bi-arrow-return-left" },
  { id: "stacks-queues", title: "Stacks & Queues", slug: "stacks-queues", color: "#0891b2", icon: "bi-layers-fill" },
  { id: "hashing-hashmap", title: "Hashing & HashMap", slug: "hashing-hashmap", color: "#059669", icon: "bi-key-fill" },
  { id: "graph-algorithms", title: "Graph Algorithms", slug: "graph-algorithms", color: "#4f46e5", icon: "bi-diagram-3-fill" },
  { id: "greedy-algorithms", title: "Greedy Algorithms", slug: "greedy-algorithms", color: "#d97706", icon: "bi-lightning-charge-fill" },
  { id: "bit-manipulation", title: "Bit Manipulation", slug: "bit-manipulation", color: "#be185d", icon: "bi-cpu-fill" },
  { id: "sliding-window", title: "Sliding Window", slug: "sliding-window", color: "#0284c7", icon: "bi-window-sidebar" },
  { id: "matrix-problem", title: "Matrix Problem", slug: "matrix-problem", color: "#0d9488", icon: "bi-grid-3x3" },
  { id: "trees-search-problems", title: "Trees Search Problems", slug: "trees-search-problems", color: "#ea580c", icon: "bi-bezier2" },
  { id: "linked-lists", title: "Linked Lists", slug: "linked-lists", color: "#6d28d9", icon: "bi-link-45deg" },
];

export const JAVA_PROGRAMMING_TOPICS = [
  { id: "iteration-based-problems", title: "Iteration-Based Problems", slug: "iteration-based-problems", color: "#ea580c", icon: "bi-arrow-repeat" },
  { id: "methods-recursion", title: "Methods & Recursion", slug: "methods-recursion", color: "#2563eb", icon: "bi-code-square" },
  { id: "string-manipulation", title: "String Manipulation", slug: "string-manipulation", color: "#059669", icon: "bi-fonts" },
  { id: "collections-framework", title: "Collections Framework", slug: "collections-framework", color: "#7c3aed", icon: "bi-collection-fill" },
];

const DOMAIN_TOPICS_MAP: Record<string, typeof CORE_PYTHON_TOPICS> = {
  "core python": CORE_PYTHON_TOPICS,
  "apache pyspark": APACHE_PYSPARK_TOPICS,
  pandas: PANDAS_TOPICS,
  mysql: MYSQL_TOPICS,
  "dsa with java": DSA_JAVA_TOPICS,
  "java programming": JAVA_PROGRAMMING_TOPICS,
};

export const ALL_DOMAINS = [
  { id: "Core Python", label: "Core Python", color: "#2563eb" },
  { id: "Java Programming", label: "Java Programming", color: "#ea580c" },
  { id: "DSA with Java", label: "DSA with Java", color: "#7c3aed" },
  { id: "MySQL", label: "MySQL", color: "#0891b2" },
  { id: "Apache Pyspark", label: "Apache Pyspark", color: "#d97706" },
  { id: "Pandas", label: "Pandas", color: "#059669" },
];

interface KnowledgeHubAdminClientProps {
  initialProblems: KnowledgeProblemRecord[];
  courses: string[];
}

export default function KnowledgeHubAdminClient({
  initialProblems,
  courses,
}: KnowledgeHubAdminClientProps) {
  const router = useRouter();
  const [problems, setProblems] = useState(initialProblems);
  const [selectedDomain, setSelectedDomain] = useState<string>("Core Python");
  const [selectedSubTopic, setSelectedSubTopic] = useState<string>("all");
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>("all");
  const [selectedLevel, setSelectedLevel] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [deletingId, setDeletingId] = useState<number | null>(null);

  // Metrics
  const totalProblems = problems.length;
  const corePythonProblems = problems.filter(
    (p) => p.category.toLowerCase() === "core python"
  );
  const corePythonCount = corePythonProblems.length;
  const easyCount = problems.filter((p) => p.difficulty === "Easy").length;
  const mediumCount = problems.filter((p) => p.difficulty === "Medium").length;
  const hardCount = problems.filter((p) => p.difficulty === "Hard").length;

  // Sub-topics for selected domain
  const currentSubTopics = DOMAIN_TOPICS_MAP[selectedDomain.toLowerCase()] || null;

  const domainProblemsCount = problems.filter(
    (p) => p.category.toLowerCase() === selectedDomain.toLowerCase()
  ).length;

  // Filtered problems list
  const filteredProblems = problems.filter((p) => {
    // 1. Domain match
    const domainMatch =
      selectedDomain === "all" ||
      p.category.toLowerCase() === selectedDomain.toLowerCase();

    // 2. Sub-topic match (when domain has sub-topics)
    let subTopicMatch = true;
    if (currentSubTopics && selectedSubTopic !== "all") {
      subTopicMatch = p.sub_section === selectedSubTopic;
    }

    // 3. Difficulty match
    const diffMatch =
      selectedDifficulty === "all" || p.difficulty === selectedDifficulty;

    // 4. Basic / Advance section match
    const resolvedLevel = p.problem_level || (p.difficulty === "Hard" ? "Advance" : "Basic");
    const levelMatch = selectedLevel === "all" || resolvedLevel === selectedLevel;

    // 5. Search query match
    const searchMatch =
      !searchQuery.trim() ||
      p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.problem_statement.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.sub_section || "").toLowerCase().includes(searchQuery.toLowerCase());

    return domainMatch && subTopicMatch && diffMatch && levelMatch && searchMatch;
  });

  // Delete problem handler
  async function handleDelete(id: number, title: string) {
    if (!confirm(`Are you sure you want to delete problem #${id} "${title}"?`)) {
      return;
    }
    setDeletingId(id);
    try {
      const res = await fetch(withBasePath(`/api/admin/competitions?id=${id}`), {
        method: "DELETE",
      });
      if (res.ok) {
        setProblems((prev) => prev.filter((p) => p.id !== id));
        router.refresh();
      } else {
        alert("Failed to delete problem.");
      }
    } catch (err) {
      alert("Error occurred while deleting problem.");
    } finally {
      setDeletingId(null);
    }
  }

  // Helper to get topic object
  function getTopic(subSec?: string | null, category?: string | null) {
    if (!subSec) return null;
    const cat = (category || "").toLowerCase();
    const list = DOMAIN_TOPICS_MAP[cat];
    if (list) {
      return list.find((t) => t.id === subSec || t.slug === subSec);
    }
    return Object.values(DOMAIN_TOPICS_MAP)
      .flat()
      .find((t) => t.id === subSec || t.slug === subSec);
  }

  // Student view url
  function getStudentUrl(problem: KnowledgeProblemRecord) {
    const catLower = problem.category.toLowerCase();
    const catSlug = problem.category
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    if (DOMAIN_TOPICS_MAP[catLower] && problem.sub_section) {
      const topic = getTopic(problem.sub_section, problem.category);
      if (topic) {
        return `/knowledge-hub/${catSlug}/${topic.slug}`;
      }
    }
    return `/knowledge-hub/${catSlug}`;
  }

  return (
    <div className="pb-5">
      {/* 1. Header with breadcrumbs & primary actions */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3 mb-4">
        <div>
          <div className="d-flex align-items-center gap-2 mb-1.5">
            <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-2.5 py-1 fw-semibold">
              <i className="bi bi-shield-lock-fill me-1"></i> Admin Portal
            </span>
            <span className="badge bg-light text-secondary border px-2.5 py-1">
              {totalProblems} Total Questions
            </span>
          </div>
          <h1 className="h3 fw-bold text-dark mb-0">Knowledge Hub Management</h1>
          <p className="text-muted small mb-0 mt-1">
            Manage question banks, topics, coding challenges, solutions, and test suites across all domains.
          </p>
        </div>
        <div className="d-flex align-items-center gap-2 flex-wrap">
          <Link href="/admin/dashboard" className="btn btn-outline-secondary">
            <i className="bi bi-arrow-left me-1"></i> Dashboard
          </Link>
          <Link
            href="/knowledge-hub"
            className="btn btn-outline-primary"
            target="_blank"
            title="Open Student Knowledge Hub view in a new tab"
          >
            <i className="bi bi-box-arrow-up-right me-1"></i> Student View
          </Link>
          <Link
            href={
              selectedDomain === "Core Python" && selectedSubTopic !== "all"
                ? `/admin/knowledge-hub/add?category=Core%20Python&sub_section=${selectedSubTopic}`
                : `/admin/knowledge-hub/add?category=${encodeURIComponent(selectedDomain === "all" ? "Core Python" : selectedDomain)}`
            }
            className="btn btn-primary-datadrix d-inline-flex align-items-center gap-1.5"
          >
            <i className="bi bi-plus-circle-fill"></i>
            <span>Add Question</span>
          </Link>
        </div>
      </div>

      {/* 2. KPI Metrics Strip */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-sm-6 col-lg-3">
          <div className="card border shadow-sm rounded-4 p-3 bg-white h-100">
            <div className="d-flex align-items-center gap-3">
              <div
                className="rounded-3 p-2 bg-primary-subtle text-primary fs-4 d-flex align-items-center justify-content-center"
                style={{ width: "46px", height: "46px" }}
              >
                <i className="bi bi-journal-code"></i>
              </div>
              <div>
                <div className="fs-4 fw-bold text-dark lh-1">{totalProblems}</div>
                <div className="small text-muted mt-1 fw-medium">Total Questions</div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-lg-3">
          <div className="card border shadow-sm rounded-4 p-3 bg-white h-100">
            <div className="d-flex align-items-center gap-3">
              <div
                className="rounded-3 p-2 bg-info-subtle text-info-emphasis fs-4 d-flex align-items-center justify-content-center"
                style={{ width: "46px", height: "46px" }}
              >
                <i className="bi bi-filetype-py"></i>
              </div>
              <div>
                <div className="fs-4 fw-bold text-dark lh-1">{corePythonCount}</div>
                <div className="small text-muted mt-1 fw-medium">Core Python (10 Topics)</div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-lg-3">
          <div className="card border shadow-sm rounded-4 p-3 bg-white h-100">
            <div className="d-flex align-items-center gap-3">
              <div
                className="rounded-3 p-2 bg-success-subtle text-success fs-4 d-flex align-items-center justify-content-center"
                style={{ width: "46px", height: "46px" }}
              >
                <i className="bi bi-check2-circle"></i>
              </div>
              <div>
                <div className="fs-4 fw-bold text-dark lh-1">
                  {easyCount} <span className="small text-muted fw-normal fs-6">/ {mediumCount} / {hardCount}</span>
                </div>
                <div className="small text-muted mt-1 fw-medium">Easy / Med / Hard</div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-lg-3">
          <div className="card border shadow-sm rounded-4 p-3 bg-white h-100">
            <div className="d-flex align-items-center gap-3">
              <div
                className="rounded-3 p-2 bg-warning-subtle text-warning-emphasis fs-4 d-flex align-items-center justify-content-center"
                style={{ width: "46px", height: "46px" }}
              >
                <i className="bi bi-grid-3x3-gap"></i>
              </div>
              <div>
                <div className="fs-4 fw-bold text-dark lh-1">10 Topics</div>
                <div className="small text-muted mt-1 fw-medium">Python Sub-Sections</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Domain Tabs */}
      <div className="card border shadow-sm rounded-4 mb-4">
        <div className="card-header bg-white border-bottom px-4 pt-3 pb-0">
          <div className="d-flex align-items-center gap-2 overflow-x-auto" style={{ whiteSpace: "nowrap" }}>
            <button
              type="button"
              className={`btn btn-link text-decoration-none px-3 py-2 fw-semibold border-bottom border-2 rounded-0 ${
                selectedDomain === "all"
                  ? "border-primary text-primary"
                  : "border-transparent text-secondary"
              }`}
              onClick={() => {
                setSelectedDomain("all");
                setSelectedSubTopic("all");
              }}
            >
              All Domains ({totalProblems})
            </button>
            {ALL_DOMAINS.map((dom) => {
              const count = problems.filter(
                (p) => p.category.toLowerCase() === dom.id.toLowerCase()
              ).length;
              const isActive = selectedDomain === dom.id;
              return (
                <button
                  key={dom.id}
                  type="button"
                  className={`btn btn-link text-decoration-none px-3 py-2 fw-semibold border-bottom border-2 rounded-0 ${
                    isActive
                      ? "border-primary text-primary"
                      : "border-transparent text-secondary"
                  }`}
                  onClick={() => {
                    setSelectedDomain(dom.id);
                    setSelectedSubTopic("all");
                  }}
                >
                  {dom.label} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. Sub-Topic Pill Strip (When domain has sub-topics) */}
        {currentSubTopics && (
          <div className="px-4 py-3 bg-light border-bottom">
            <div className="d-flex align-items-center gap-2 mb-2">
              <span className="small text-dark fw-bold">
                <i className="bi bi-tags-fill text-primary me-1"></i> Filter by {selectedDomain} Sub-Topic:
              </span>
            </div>
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <button
                type="button"
                className={`btn btn-sm rounded-pill px-3 py-1 fw-semibold ${
                  selectedSubTopic === "all"
                    ? "btn-primary-datadrix text-white shadow-xs"
                    : "btn-white bg-white text-secondary border"
                }`}
                style={{ fontSize: "0.82rem" }}
                onClick={() => setSelectedSubTopic("all")}
              >
                All {currentSubTopics.length} Topics ({domainProblemsCount})
              </button>

              {currentSubTopics.map((topic) => {
                const count = problems.filter(
                  (p) =>
                    p.category.toLowerCase() === selectedDomain.toLowerCase() &&
                    p.sub_section === topic.id
                ).length;
                const isSelected = selectedSubTopic === topic.id;
                return (
                  <button
                    key={topic.id}
                    type="button"
                    className={`btn btn-sm rounded-pill px-3 py-1 fw-semibold d-inline-flex align-items-center gap-1.5 ${
                      isSelected
                        ? "btn-primary-datadrix text-white shadow-xs"
                        : "btn-white bg-white text-secondary border"
                    }`}
                    style={{ fontSize: "0.82rem" }}
                    onClick={() => setSelectedSubTopic(topic.id)}
                  >
                    <i className={`bi ${topic.icon}`} style={{ color: isSelected ? "white" : topic.color }}></i>
                    <span>{topic.title}</span>
                    <span
                      className={`badge rounded-pill ${
                        isSelected ? "bg-white text-primary" : "bg-light text-muted border"
                      }`}
                      style={{ fontSize: "0.72rem" }}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 5. Search & Difficulty Filter Toolbar */}
        <div className="card-body p-4">
          <div className="row g-3 align-items-center justify-content-between mb-4">
            <div className="col-12 col-md-6 col-lg-5">
              <div className="input-group">
                <span className="input-group-text bg-white border-end-0 text-muted">
                  <i className="bi bi-search"></i>
                </span>
                <input
                  type="text"
                  className="form-control border-start-0 ps-0"
                  placeholder="Search questions by title, keyword, or statement..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="btn btn-outline-secondary border-start-0"
                    onClick={() => setSearchQuery("")}
                  >
                    <i className="bi bi-x"></i>
                  </button>
                )}
              </div>
            </div>

            <div className="col-12 col-md-6 col-lg-4 d-flex flex-wrap align-items-center gap-2 justify-content-md-end">
              <select
                className="form-select form-select-sm"
                style={{ width: "auto" }}
                value={selectedLevel}
                onChange={(e) => setSelectedLevel(e.target.value)}
                aria-label="Filter by Basic or Advance section"
              >
                <option value="all">All Sections</option>
                <option value="Basic">Basic Problem</option>
                <option value="Advance">Advance Problem</option>
              </select>
              <select
                className="form-select form-select-sm"
                style={{ width: "auto" }}
                value={selectedDifficulty}
                onChange={(e) => setSelectedDifficulty(e.target.value)}
              >
                <option value="all">All Difficulties</option>
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>
          </div>

          {/* 6. Questions Table */}
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light text-muted small text-uppercase">
                <tr>
                  <th style={{ width: "60px" }}>ID</th>
                  <th>Question &amp; Problem Statement</th>
                  <th>Domain</th>
                  <th>Topic / Sub-Section</th>
                  <th>Section</th>
                  <th>Difficulty</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProblems.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-5">
                      <div className="py-4">
                        <i className="bi bi-inbox fs-1 text-muted d-block mb-2"></i>
                        <h5 className="fw-semibold text-dark mb-1">No Questions Found</h5>
                        <p className="text-muted small mb-3">
                          {currentSubTopics && selectedSubTopic !== "all"
                            ? `No questions found under "${currentSubTopics.find((t) => t.id === selectedSubTopic)?.title}".`
                            : "Try adjusting your search query or filters."}
                        </p>
                        <Link
                          href={
                            currentSubTopics && selectedSubTopic !== "all"
                              ? `/admin/knowledge-hub/add?category=${encodeURIComponent(selectedDomain)}&sub_section=${selectedSubTopic}`
                              : "/admin/knowledge-hub/add"
                          }
                          className="btn btn-primary-datadrix btn-sm"
                        >
                          <i className="bi bi-plus-circle me-1"></i> Add Question to this Topic
                        </Link>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredProblems.map((prob) => {
                    const topic = getTopic(prob.sub_section, prob.category);
                    const studentUrl = getStudentUrl(prob);

                    return (
                      <tr key={prob.id}>
                        <td className="fw-bold font-monospace text-muted">#{prob.id}</td>
                        <td>
                          <div>
                            <Link
                              href={`/admin/knowledge-hub/${prob.id}/edit`}
                              className="fw-bold text-dark text-decoration-none hover-primary d-block"
                            >
                              {prob.title}
                            </Link>
                            <p
                              className="text-muted small mb-0 mt-0.5 text-truncate"
                              style={{ maxWidth: "420px", fontSize: "0.82rem" }}
                            >
                              {prob.problem_statement}
                            </p>
                          </div>
                        </td>
                        <td>
                          <span
                            className="badge fw-semibold"
                            style={{
                              backgroundColor: "#f1f5f9",
                              color: "#334155",
                              border: "1px solid #e2e8f0",
                              fontSize: "0.8rem",
                            }}
                          >
                            {prob.category}
                          </span>
                        </td>
                        <td>
                          {topic ? (
                            <span
                              className="badge rounded-pill fw-semibold d-inline-flex align-items-center gap-1"
                              style={{
                                backgroundColor: `${topic.color}15`,
                                color: topic.color,
                                border: `1px solid ${topic.color}35`,
                                fontSize: "0.8rem",
                              }}
                            >
                              <i className={`bi ${topic.icon}`}></i>
                              <span>{topic.title}</span>
                            </span>
                          ) : (
                            <span className="badge bg-light text-muted border" style={{ fontSize: "0.78rem" }}>
                              General
                            </span>
                          )}
                        </td>
                        <td>
                          {(() => {
                            const sectionLabel =
                              prob.problem_level || (prob.difficulty === "Hard" ? "Advance" : "Basic");
                            return (
                              <span
                                className={`badge ${
                                  sectionLabel === "Advance"
                                    ? "bg-warning-subtle text-warning-emphasis border border-warning-subtle"
                                    : "bg-success-subtle text-success border border-success-subtle"
                                }`}
                                style={{ fontSize: "0.78rem" }}
                              >
                                {sectionLabel === "Advance" ? "Advance Problem" : "Basic Problem"}
                              </span>
                            );
                          })()}
                        </td>
                        <td>
                          <span
                            className={`badge ${
                              prob.difficulty === "Easy"
                                ? "bg-success-subtle text-success border border-success-subtle"
                                : prob.difficulty === "Medium"
                                ? "bg-warning-subtle text-warning-emphasis border border-warning-subtle"
                                : "bg-danger-subtle text-danger border border-danger-subtle"
                            }`}
                            style={{ fontSize: "0.78rem" }}
                          >
                            {prob.difficulty}
                          </span>
                        </td>
                        <td className="text-end">
                          <div className="d-inline-flex align-items-center gap-1.5">
                            <Link
                              href={studentUrl}
                              target="_blank"
                              className="btn btn-sm btn-outline-secondary px-2.5 py-1"
                              title="View in student Knowledge Hub"
                            >
                              <i className="bi bi-box-arrow-up-right"></i>
                            </Link>
                            <Link
                              href={`/admin/knowledge-hub/${prob.id}/edit`}
                              className="btn btn-sm btn-outline-primary px-2.5 py-1"
                              title="Edit question"
                            >
                              <i className="bi bi-pencil-fill"></i>
                            </Link>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger px-2.5 py-1"
                              disabled={deletingId === prob.id}
                              onClick={() => handleDelete(prob.id, prob.title)}
                              title="Delete question"
                            >
                              {deletingId === prob.id ? (
                                <span className="spinner-border spinner-border-sm"></span>
                              ) : (
                                <i className="bi bi-trash-fill"></i>
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
