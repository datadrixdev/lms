"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { CaseStudyRecord } from "@/lib/db";
import { withBasePath } from "@/lib/basePath";

interface CompetitionsViewProps {
  caseStudies: CaseStudyRecord[];
  isAdmin?: boolean;
  userName?: string;
  userId?: number | string;
}

interface SubmissionRecord {
  attempt: number;
  file: string;
  accuracy: string;
  timestamp: string;
}

interface StoredSubmission {
  submitted: boolean;
  model: string;
  accuracy: string;
  attempts: number;
  rank: number;
  history: SubmissionRecord[];
  problemType?: string;
  targetMetric?: string;
  metrics?: any[];
  passedBenchmark?: boolean;
}

function formatBenchmarkDisplay(minAccuracy?: string | null, metric?: string | null): string {
  const m = (metric || "").trim();
  if (!minAccuracy || !minAccuracy.trim()) {
    return m ? `88.5 ${m}` : "88.5 Accuracy";
  }
  const raw = minAccuracy.trim();
  const numMatch = raw.match(/[-+]?[0-9]*\.?[0-9]+/);
  const scoreNum = numMatch ? numMatch[0] : raw;
  if (m) {
    return `${scoreNum} ${m}`;
  }
  return scoreNum;
}

function DatasetMetadataEditor({
  caseStudyId,
  initialMetadata,
}: {
  caseStudyId: number;
  initialMetadata?: string | null;
}) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [isFocused, setIsFocused] = useState(false);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // History stack for full Undo / Redo support (Ctrl+Z / Ctrl+Y)
  const historyRef = useRef<string[]>([]);
  const historyIndexRef = useRef<number>(-1);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  // Helper to format raw text (e.g. converting markdown **bold** to <b>bold</b>)
  const formatInitialHtml = (raw?: string | null) => {
    if (!raw) {
      return `<b>Column Name</b>\t<b>Type</b>\t<b>Description</b>\n<code>customer_id</code>\tString\tUnique customer identifier\n<code>tenure_months</code>\tInteger\tCustomer tenure with e-commerce platform\n<code>order_count</code>\tInteger\tTotal orders placed in the last 12 months\n<code>cashback_amount</code>\tFloat\tAverage cashback credited in INR\n<code>churn</code>\tInteger (0/1)\tTarget label: 1 if customer churned, 0 otherwise`;
    }
    // Replace markdown **text** with <b>text</b>
    return raw.replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
  };

  const pushHistory = (html: string) => {
    const curHistory = historyRef.current;
    const curIndex = historyIndexRef.current;
    if (curIndex >= 0 && curHistory[curIndex] === html) {
      return;
    }
    const newHistory = curHistory.slice(0, curIndex + 1);
    newHistory.push(html);
    if (newHistory.length > 50) {
      newHistory.shift();
    }
    historyRef.current = newHistory;
    historyIndexRef.current = newHistory.length - 1;
    setCanUndo(newHistory.length > 1);
    setCanRedo(false);
  };

  useEffect(() => {
    const initialHtml = formatInitialHtml(initialMetadata);
    if (editorRef.current) {
      editorRef.current.innerHTML = initialHtml;
    }
    historyRef.current = [initialHtml];
    historyIndexRef.current = 0;
    setCanUndo(false);
    setCanRedo(false);
  }, [initialMetadata, caseStudyId]);

  const saveContent = async () => {
    if (!editorRef.current) return;
    const currentHtml = editorRef.current.innerHTML;
    setSaveStatus("saving");

    try {
      const res = await fetch(withBasePath("/api/case-study/update-metadata"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: caseStudyId,
          dataset_metadata: currentHtml,
        }),
      });

      if (res.ok) {
        setSaveStatus("saved");
        setTimeout(() => {
          setSaveStatus((prev) => (prev === "saved" ? "idle" : prev));
        }, 3000);
      } else {
        setSaveStatus("error");
      }
    } catch {
      setSaveStatus("error");
    }
  };

  const scheduleSave = () => {
    setSaveStatus("idle");
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(() => {
      saveContent();
    }, 1500);
  };

  const handleUndo = () => {
    if (historyIndexRef.current > 0) {
      const newIndex = historyIndexRef.current - 1;
      historyIndexRef.current = newIndex;
      const targetHtml = historyRef.current[newIndex];
      if (editorRef.current) {
        editorRef.current.innerHTML = targetHtml;
      }
      setCanUndo(newIndex > 0);
      setCanRedo(newIndex < historyRef.current.length - 1);
      scheduleSave();
    } else {
      try {
        document.execCommand("undo", false);
      } catch {}
    }
  };

  const handleRedo = () => {
    if (historyIndexRef.current < historyRef.current.length - 1) {
      const newIndex = historyIndexRef.current + 1;
      historyIndexRef.current = newIndex;
      const targetHtml = historyRef.current[newIndex];
      if (editorRef.current) {
        editorRef.current.innerHTML = targetHtml;
      }
      setCanUndo(newIndex > 0);
      setCanRedo(historyIndexRef.current < historyRef.current.length - 1);
      scheduleSave();
    } else {
      try {
        document.execCommand("redo", false);
      } catch {}
    }
  };

  const applyBold = () => {
    if (editorRef.current) {
      editorRef.current.focus();
    }
    // Record current state before bolding if empty
    if (editorRef.current && historyRef.current.length === 0) {
      pushHistory(editorRef.current.innerHTML);
    }
    // Toggle bold formatting
    document.execCommand("bold", false);
    if (editorRef.current) {
      pushHistory(editorRef.current.innerHTML);
    }
    scheduleSave();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    // Ctrl+B / Cmd+B -> Bold
    if ((e.ctrlKey || e.metaKey) && (e.key === "b" || e.key === "B")) {
      e.preventDefault();
      e.stopPropagation();
      applyBold();
      return;
    }

    // Ctrl+Z / Cmd+Z -> Undo or Redo (Ctrl+Shift+Z)
    if ((e.ctrlKey || e.metaKey) && (e.key === "z" || e.key === "Z")) {
      e.preventDefault();
      e.stopPropagation();
      if (e.shiftKey) {
        handleRedo();
      } else {
        handleUndo();
      }
      return;
    }

    // Ctrl+Y / Cmd+Y -> Redo
    if ((e.ctrlKey || e.metaKey) && (e.key === "y" || e.key === "Y")) {
      e.preventDefault();
      e.stopPropagation();
      handleRedo();
      return;
    }
  };

  // Also listen globally while text inside this editor is highlighted
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      const isCmdOrCtrl = e.ctrlKey || e.metaKey;
      if (!isCmdOrCtrl) return;

      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0 || !editorRef.current) return;
      const range = sel.getRangeAt(0);
      if (!editorRef.current.contains(range.commonAncestorContainer)) return;

      if (e.key === "b" || e.key === "B") {
        e.preventDefault();
        e.stopPropagation();
        applyBold();
      } else if (e.key === "z" || e.key === "Z") {
        e.preventDefault();
        e.stopPropagation();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      } else if (e.key === "y" || e.key === "Y") {
        e.preventDefault();
        e.stopPropagation();
        handleRedo();
      }
    };
    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, []);

  const handleInput = () => {
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      if (editorRef.current) {
        pushHistory(editorRef.current.innerHTML);
      }
    }, 600);
    scheduleSave();
  };

  return (
    <div className="dataset-metadata-box-wrapper">
      <style>{`
        .dataset-metadata-editor-content b,
        .dataset-metadata-editor-content strong {
          font-weight: 700 !important;
          color: #0f172a !important;
        }
      `}</style>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2 pb-1 border-bottom">
        <div className="d-flex align-items-center gap-2">
          <h4 className="h6 fw-bold text-dark mb-0">Dataset Overview &amp; Data Dictionary</h4>
        </div>

        <div className="d-flex align-items-center gap-2">
          {/* Bold Button */}
          <button
            type="button"
            className="btn btn-sm btn-white border shadow-xs d-inline-flex align-items-center gap-1.5 px-2.5 py-1 text-dark"
            style={{ fontSize: "0.8rem", fontWeight: 600, backgroundColor: "#ffffff" }}
            title="Bold selected text (Ctrl+B)"
            onMouseDown={(e) => {
              // Critical: prevent focus loss so text selection remains selected
              e.preventDefault();
            }}
            onClick={applyBold}
          >
            <i className="bi bi-type-bold fs-6 text-primary"></i>
            <span>Bold</span>
            <kbd className="bg-light text-muted border px-1 rounded ms-0.5" style={{ fontSize: "0.68rem" }}>
              Ctrl+B
            </kbd>
          </button>

          {/* Undo Button */}
          <button
            type="button"
            className="btn btn-sm btn-white border shadow-xs d-inline-flex align-items-center gap-1.5 px-2.5 py-1 text-dark"
            style={{ fontSize: "0.8rem", backgroundColor: "#ffffff" }}
            title="Undo last change (Ctrl+Z)"
            disabled={!canUndo}
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleUndo}
          >
            <i className="bi bi-arrow-counterclockwise text-secondary"></i>
            <span>Undo</span>
            <kbd className="bg-light text-muted border px-1 rounded ms-0.5" style={{ fontSize: "0.68rem" }}>
              Ctrl+Z
            </kbd>
          </button>

          {/* Redo Button */}
          <button
            type="button"
            className="btn btn-sm btn-white border shadow-xs d-inline-flex align-items-center gap-1.5 px-2 py-1 text-dark"
            style={{ fontSize: "0.8rem", backgroundColor: "#ffffff" }}
            title="Redo (Ctrl+Y)"
            disabled={!canRedo}
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleRedo}
          >
            <i className="bi bi-arrow-clockwise text-secondary"></i>
            <span>Redo</span>
          </button>

          {/* Save Status / Manual Save Button */}
          <button
            type="button"
            className={`btn btn-sm ${saveStatus === "saved" ? "btn-success-subtle text-success border-success-subtle" : "btn-light border"} px-2.5 py-1 d-inline-flex align-items-center gap-1 ms-1`}
            style={{ fontSize: "0.8rem" }}
            title="Save changes to database"
            onClick={saveContent}
            disabled={saveStatus === "saving"}
          >
            {saveStatus === "saving" ? (
              <>
                <span className="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span>
                <span>Saving...</span>
              </>
            ) : saveStatus === "saved" ? (
              <>
                <i className="bi bi-check-circle-fill text-success"></i>
                <span>Saved</span>
              </>
            ) : (
              <>
                <i className="bi bi-cloud-check text-secondary"></i>
                <span>Save</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div
        ref={editorRef}
        contentEditable={true}
        suppressContentEditableWarning={true}
        className="p-3 bg-white rounded-3 border small text-dark mb-0 dataset-metadata-editor-content"
        style={{
          whiteSpace: "pre-wrap",
          lineHeight: 1.68,
          minHeight: "150px",
          outline: "none",
          cursor: "text",
          borderColor: isFocused ? "#4f46e5" : "#e5e7eb",
          boxShadow: isFocused ? "0 0 0 3px rgba(79, 70, 229, 0.12)" : "none",
          transition: "border-color 0.15s ease-in-out, box-shadow 0.15s ease-in-out",
        }}
        onFocus={() => setIsFocused(true)}
        onBlur={() => {
          setIsFocused(false);
          saveContent();
        }}
        onInput={handleInput}
        onKeyDown={handleKeyDown}
      />
    </div>
  );
}

export default function CompetitionsView({
  caseStudies = [],
  isAdmin = false,
  userName = "Student",
  userId = "guest",
}: CompetitionsViewProps) {
  const PAGE_SIZE = 5;
  const [currentPage, setCurrentPage] = useState<number>(1);
  // Ensure we always have at least a default case study if DB is empty
  const studiesList: CaseStudyRecord[] =
    caseStudies.length > 0
      ? caseStudies
      : [
          {
            id: 1,
            title: "E-Commerce Customer Churn Prediction – Case Study",
            description:
              "Build a predictive model to identify customers who are likely to churn from an e-commerce platform. Analyze customer behavior, purchase patterns, and engagement metrics to create a churn prediction solution.",
            image_url: "https://res.cloudinary.com/dellsmpan/image/upload/v1795974824/datadrix/images/ecommerce-churn-banner.jpg",
            dataset_gdrive_url: "/datasets/ecommerce_churn_dataset.csv",
            sample_submission_gdrive_url: "/datasets/sample_submission.csv",
            dataset_metadata: null,
            min_accuracy_required: "88.5% Accuracy",
            evaluation_metric: "Classification",
            course: "Data Science & Machine Learning",
            category: "Data Science",
            difficulty: "Intermediate",
            is_active: 1,
            created_at: "2026-11-22 00:00:00",
            created_by_id: null,
            output_file_url: null,
            order_index: 1,
            overview:
              "The objective of this case study is to predict customer churn for an e-commerce company using historical customer, transaction, and engagement data. You need to perform EDA, feature engineering, build a machine learning model, and generate predictions for the test set.",
          },
        ];

  // State
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "completed" | "todo">("all");
  const [activeTabs, setActiveTabs] = useState<Record<number, string>>({});
  const [submissions, setSubmissions] = useState<Record<number, StoredSubmission>>({});
  const [retakeStates, setRetakeStates] = useState<Record<number, boolean>>({});
  const [expandedOverviews, setExpandedOverviews] = useState<Record<number, boolean>>({});
  const [overflows, setOverflows] = useState<Record<number, boolean>>({});
  const contentBoxRefs = useRef<Record<number, HTMLDivElement | null>>({});

  const updateOverflows = useCallback(() => {
    setOverflows((prev) => {
      let changed = false;
      const next = { ...prev };
      studiesList.forEach((cs) => {
        const el = contentBoxRefs.current[cs.id];
        if (el) {
          const hasOverflow = el.scrollHeight > 195;
          if (next[cs.id] !== hasOverflow) {
            next[cs.id] = hasOverflow;
            changed = true;
          }
        }
      });
      return changed ? next : prev;
    });
  }, [studiesList]);

  useEffect(() => {
    updateOverflows();
    const timer = setTimeout(updateOverflows, 150);
    const handleResize = () => updateOverflows();
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      clearTimeout(timer);
    };
  }, [updateOverflows, activeTabs, searchQuery, statusFilter]);

  const toggleOverviewExpand = (csId: number) => {
    setExpandedOverviews((prev) => {
      const isNowExpanded = !prev[csId];
      if (!isNowExpanded) {
        const el = contentBoxRefs.current[csId];
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      }
      return { ...prev, [csId]: isNowExpanded };
    });
  };

  // Modal State
  const [modalTargetId, setModalTargetId] = useState<number>(studiesList[0]?.id || 1);
  const [modalTargetTitle, setModalTargetTitle] = useState<string>(studiesList[0]?.title || "");
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  // Sample Submission Image Viewer Modal State
  const [sampleModal, setSampleModal] = useState<{
    isOpen: boolean;
    id: number;
    title: string;
    imageUrl: string;
  } | null>(null);

  const openSampleImageModal = (cs: CaseStudyRecord) => {
    setSampleModal({
      isOpen: true,
      id: cs.id,
      title: cs.title,
      imageUrl: withBasePath(`/api/case-study/sample-preview?id=${cs.id}`),
    });
  };

  const closeSampleImageModal = () => {
    setSampleModal(null);
  };

  // Submit Modal Form State
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [lastEvaluationResult, setLastEvaluationResult] = useState<any | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function getSubmissionKey(csId: number) {
    return `datadrix_cs_sub_${csId}_${userId}`;
  }

  // Load localStorage and database submissions on mount
  useEffect(() => {
    const loadedSubs: Record<number, StoredSubmission> = {};
    studiesList.forEach((cs) => {
      try {
        const raw = localStorage.getItem(getSubmissionKey(cs.id));
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.submitted) {
            loadedSubs[cs.id] = parsed;
          }
        }
      } catch {}
    });

    // Also fetch saved submissions from backend database
    fetch(withBasePath("/api/case-study/submissions"))
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.submissions)) {
          data.submissions.forEach((sub: any) => {
            if (!loadedSubs[sub.case_study_id]) {
              const isPassed = Boolean(sub.passed_benchmark);
              loadedSubs[sub.case_study_id] = {
                submitted: isPassed,
                model: sub.model_name,
                accuracy: sub.formatted_score,
                attempts: 1,
                rank: sub.rank || 2,
                history: [
                  {
                    attempt: 1,
                    file: sub.model_name,
                    accuracy: sub.formatted_score,
                    timestamp: sub.created_at,
                  },
                ],
                problemType: sub.problem_type,
                targetMetric: sub.target_metric,
                passedBenchmark: isPassed,
              };
            }
          });
          setSubmissions({ ...loadedSubs });
        }
      })
      .catch(() => {});

    setSubmissions(loadedSubs);
  }, [userId]);

  function getActiveTab(csId: number) {
    return activeTabs[csId] || "overview";
  }

  function setActiveTab(csId: number, tab: string) {
    setActiveTabs((prev) => ({ ...prev, [csId]: tab }));
  }

  function handleRetake(csId: number) {
    setRetakeStates((prev) => {
      const current = prev[csId];
      const next = !current;
      if (next) {
        setTimeout(() => {
          window.scrollBy({ top: 90, behavior: "smooth" });
        }, 40);
      }
      return { ...prev, [csId]: next };
    });
  }

  function openSubmitModal(csId: number, csTitle: string) {
    setModalTargetId(csId);
    setModalTargetTitle(csTitle);
    setSelectedFile(null);
    setSubmitError(null);
    setSubmitSuccess(false);
    setEvaluating(false);
    setLastEvaluationResult(null);
    setShowSubmitModal(true);
  }

  function closeSubmitModalAndGoToLeaderboard(csId: number) {
    setShowSubmitModal(false);
    setSubmitSuccess(false);
    setLastEvaluationResult(null);
    setSelectedFile(null);
    setRetakeStates((prev) => ({ ...prev, [csId]: true }));
    setActiveTabs((prev) => ({ ...prev, [csId]: "leaderboard" }));
    setTimeout(() => {
      const card =
        document.getElementById(`caseStudyCard-${csId}`) ||
        document.getElementById(`case-study-card-${csId}`);
      const pane = document.getElementById(`leaderboard-pane-${csId}`);
      if (pane) {
        pane.scrollIntoView({ behavior: "smooth", block: "start" });
      } else if (card) {
        card.scrollIntoView({ behavior: "smooth", block: "start" });
      }

      const userRow = document.querySelector(
        `#caseStudyCard-${csId} .leaderboard-current-user-row, #case-study-card-${csId} .leaderboard-current-user-row`
      );
      if (userRow) {
        userRow.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 120);
  }

  function openHistoryModal(csId: number, csTitle: string) {
    setModalTargetId(csId);
    setModalTargetTitle(csTitle);
    setShowHistoryModal(true);
  }

  function handleFileSelect(file: File | null) {
    setSubmitError(null);
    if (!file) {
      setSelectedFile(null);
      return;
    }
    const allowedExts = [".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg", ".bmp", ".csv"];
    const ext = file.name.substring(file.name.lastIndexOf(".")).toLowerCase();
    if (!allowedExts.includes(ext) && !file.type.startsWith("image/")) {
      setSubmitError("Invalid file type. Please upload an image (.png, .jpg, .webp, .svg) or .csv file.");
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
  }

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedFile) {
      setSubmitError("Please choose a submission CSV file before checking result.");
      return;
    }
    setSubmitError(null);
    setEvaluating(true);
    setLastEvaluationResult(null);

    try {
      const formData = new FormData();
      formData.append("caseStudyId", String(modalTargetId));
      formData.append("file", selectedFile);

      const res = await fetch(withBasePath("/api/case-study/evaluate"), {
        method: "POST",
        body: formData,
      });

      const resultData = await res.json();
      if (!res.ok || !resultData.success) {
        throw new Error(resultData.error || "Evaluation failed. Please verify your file format.");
      }

      setLastEvaluationResult(resultData);

      const formattedAcc = resultData.formattedScore;
      const targetMetricName = resultData.targetMetric;
      const rank = resultData.rank || 2;
      const prev = submissions[modalTargetId];
      const prevAttempts = prev?.attempts || 0;
      const historyList = prev?.history ? [...prev.history] : [];

      const newEntry: SubmissionRecord = {
        attempt: prevAttempts + 1,
        file: selectedFile.name,
        accuracy: formattedAcc,
        timestamp: new Date().toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
      historyList.unshift(newEntry);

      const isPassed = Boolean(resultData.passedBenchmark);
      const submissionData: StoredSubmission = {
        submitted: isPassed,
        model: selectedFile.name,
        accuracy: formattedAcc,
        attempts: prevAttempts + 1,
        rank,
        history: historyList,
        problemType: resultData.problemType,
        targetMetric: targetMetricName,
        metrics: resultData.metrics,
        passedBenchmark: isPassed,
      };

      localStorage.setItem(getSubmissionKey(modalTargetId), JSON.stringify(submissionData));
      setSubmissions((prevSubs) => ({ ...prevSubs, [modalTargetId]: submissionData }));
      setSubmitSuccess(true);
      setRetakeStates((prev) => ({ ...prev, [modalTargetId]: false }));
    } catch (err: any) {
      setSubmitError(err.message || "Failed to evaluate submission.");
    } finally {
      setEvaluating(false);
    }
  }

  const totalCount = studiesList.length;
  const completedCount = studiesList.filter((cs) => Boolean(submissions[cs.id]?.passedBenchmark)).length;
  const todoCount = totalCount - completedCount;

  // Filter studies based on status filter and search query
  const filteredStudies = studiesList.filter((cs) => {
    const isCompleted = Boolean(submissions[cs.id]?.passedBenchmark);
    if (statusFilter === "completed" && !isCompleted) return false;
    if (statusFilter === "todo" && isCompleted) return false;

    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const title = (cs.title || "").toLowerCase();
    const desc = (cs.description || "").toLowerCase();
    const course = (cs.course || "").toLowerCase();
    const category = (cs.category || "").toLowerCase();
    return title.includes(q) || desc.includes(q) || course.includes(q) || category.includes(q);
  });

  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter, searchQuery]);

  const totalPages = Math.ceil(filteredStudies.length / PAGE_SIZE) || 1;
  const paginatedStudies = filteredStudies.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  function resolveImageUrl(url: string | null) {
    if (!url) return "https://res.cloudinary.com/dellsmpan/image/upload/v1795974824/datadrix/images/ecommerce-churn-banner.jpg";
    if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:")) return url;
    const normalized = url.startsWith("/static/") ? url.replace(/^\/static/, "") : url;
    return withBasePath(normalized);
  }

  function resolveDatasetUrl(csId: number, url?: string | null) {
    return withBasePath(`/api/case-study/download?id=${csId}`);
  }

  function resolveSampleUrl(csId: number, url?: string | null) {
    return withBasePath(`/api/case-study/download?id=${csId}&type=sample`);
  }

  return (
    <>
      {/* 1:1 Complete Inline Style Block from Python competitions.html */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
  /* Kaggle-style Search Bar */
  .case-study-search-box {
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 12px;
    padding: 0.55rem 0.95rem;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.03);
    transition: all 0.2s ease;
  }
  .case-study-search-box:focus-within {
    border-color: #6366f1;
    box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.12);
  }
  .case-study-search-input {
    border: none !important;
    outline: none !important;
    box-shadow: none !important;
    font-size: 0.92rem;
    color: #1e293b;
    background: transparent;
  }
  .case-study-search-input::placeholder {
    color: #94a3b8;
    font-size: 0.885rem;
  }

  /* Centered Case Study Status Filter Segmented Control */
  .case-study-segmented-control {
    display: inline-flex !important;
    align-items: center !important;
    background-color: #f1f5f9 !important;
    padding: 4px !important;
    border-radius: 50rem !important;
    border: 1px solid #e2e8f0 !important;
    gap: 4px !important;
    box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.04) !important;
    max-width: 100%;
    overflow-x: auto;
  }
  .case-study-filter-pill {
    display: inline-flex !important;
    align-items: center !important;
    justify-content: center !important;
    gap: 7px !important;
    padding: 0.42rem 1.05rem !important;
    font-size: 0.84rem !important;
    font-weight: 600 !important;
    line-height: 1 !important;
    border-radius: 50rem !important;
    color: #64748b !important;
    white-space: nowrap !important;
    border: 1px solid transparent !important;
    background-color: transparent !important;
    transition: all 0.18s ease-in-out !important;
    cursor: pointer !important;
    outline: none !important;
    user-select: none;
  }
  .case-study-filter-pill:hover {
    color: #1e293b !important;
    background-color: rgba(255, 255, 255, 0.65) !important;
  }
  .case-study-filter-pill.active {
    background-color: #ffffff !important;
    color: #0f172a !important;
    border-color: rgba(0, 0, 0, 0.05) !important;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.04) !important;
  }
  .case-study-filter-count {
    font-size: 0.72rem !important;
    padding: 0.18rem 0.5rem !important;
    border-radius: 50rem !important;
    font-weight: 700 !important;
    background-color: #e2e8f0;
    color: #475569;
    transition: all 0.18s ease-in-out;
  }
  .case-study-filter-pill.active .case-study-filter-count {
    background-color: #e0e7ff;
    color: #4338ca;
  }

  /* Single Featured Competition Tile */
  .competition-featured-card {
    border: 1px solid #e2e8f0 !important;
    border-radius: 16px !important;
  }
  .competition-hero-header {
    display: flex;
    flex-direction: column;
    gap: 1.1rem;
    align-items: stretch;
    margin-bottom: 1.25rem;
  }
  .case-study-hero-img-wrap {
    width: 100%;
    display: flex;
    justify-content: center;
    align-items: center;
    margin: 0 auto;
    flex-shrink: 0;
  }
  .case-study-hero-img {
    display: block;
    width: 100%;
    height: auto;
    aspect-ratio: 16 / 10;
    max-height: 240px;
    object-fit: cover;
    object-position: center;
    margin: 0 auto;
    border-radius: 14px;
    flex-shrink: 0;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  }
  @media (min-width: 768px) {
    .competition-hero-header {
      flex-direction: row;
      gap: 1.75rem;
      align-items: flex-start;
    }
    .case-study-hero-img-wrap {
      width: auto;
      display: inline-block;
      margin: 0;
    }
    .case-study-hero-img {
      width: 220px;
      height: 140px;
      max-height: none;
      aspect-ratio: auto;
      margin: 0;
    }
  }
  @media (max-width: 480px) {
    .case-study-filter-pill {
      padding: 0.38rem 0.7rem !important;
      font-size: 0.78rem !important;
      gap: 5px !important;
    }
  }

  /* Competition Navigation Tabs */
  .competition-nav-tabs {
    border-bottom: none !important;
    display: flex;
    gap: 0.5rem;
    flex-wrap: wrap;
  }
  .competition-nav-tabs .nav-link {
    border: none !important;
    background: transparent !important;
    color: #64748b !important;
    font-size: 0.875rem !important;
    font-weight: 600 !important;
    padding: 0.6rem 1rem !important;
    border-bottom: 2.5px solid transparent !important;
    display: inline-flex !important;
    align-items: center !important;
    gap: 0.4rem !important;
    transition: all 0.15s ease !important;
    cursor: pointer;
  }
  .competition-nav-tabs .nav-link:hover {
    color: #4f46e5 !important;
  }
  .competition-nav-tabs .nav-link.active {
    color: #4f46e5 !important;
    border-bottom-color: #4f46e5 !important;
    font-weight: 700 !important;
  }

  /* Kaggle-style Leaderboard Row */
  .leaderboard-current-user-row {
    background-color: #eff6ff !important;
    border-left: 4px solid #4f46e5 !important;
    transition: background-color 0.4s ease;
  }
  .leaderboard-current-user-row:hover {
    background-color: #e0e7ff !important;
  }
  .leaderboard-divider-row td {
    background-color: #f8fafc !important;
    color: #94a3b8 !important;
    text-align: center !important;
    padding: 0.3rem 0.5rem !important;
    letter-spacing: 5px !important;
    font-size: 0.8rem !important;
    border-top: 1px dashed #e2e8f0 !important;
    border-bottom: 1px dashed #e2e8f0 !important;
  }
  .badge-you {
    background: linear-gradient(135deg, #6366f1, #4f46e5);
    color: #ffffff;
    font-size: 0.68rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    padding: 0.2rem 0.45rem;
    border-radius: 4px;
    vertical-align: middle;
  }

  /* Quick Actions Buttons */
  .btn-competition-action {
    background-color: #f0f7ff !important;
    border: 1px solid #c7d2fe !important;
    color: #1e40af !important;
    font-weight: 600 !important;
    font-size: 0.84rem !important;
    border-radius: 9px !important;
    padding: 0.58rem 0.95rem !important;
    text-decoration: none !important;
    transition: all 0.2s ease !important;
  }
  .btn-competition-action:hover {
    background-color: #e0e7ff !important;
    border-color: #a5b4fc !important;
    color: #312e81 !important;
    transform: translateY(-1px);
    box-shadow: 0 2px 6px rgba(99, 102, 241, 0.12);
  }
  .btn-competition-submit {
    background: linear-gradient(135deg, #6366f1 0%, #4f46e5 100%) !important;
    border: 1px solid #4338ca !important;
    color: #ffffff !important;
    font-weight: 600 !important;
    font-size: 0.885rem !important;
    border-radius: 9px !important;
    padding: 0.65rem 1rem !important;
    box-shadow: 0 4px 12px rgba(79, 70, 229, 0.28) !important;
    transition: all 0.2s ease !important;
    cursor: pointer;
  }
  .btn-competition-submit:hover {
    background: linear-gradient(135deg, #4f46e5 0%, #4338ca 100%) !important;
    color: #ffffff !important;
    transform: translateY(-1px);
    box-shadow: 0 6px 16px rgba(79, 70, 229, 0.38) !important;
  }
  .btn-competition-submit:active {
    transform: scale(0.98);
  }

  /* CSV Upload Dropzone in Modal */
  .csv-dropzone {
    border: 2px dashed #cbd5e1;
    border-radius: 12px;
    background-color: #f8fafc;
    padding: 2.2rem 1.5rem;
    text-align: center;
    cursor: pointer;
    transition: all 0.2s ease;
  }
  .csv-dropzone:hover, .csv-dropzone.dragover {
    border-color: #6366f1;
    background-color: #eef2ff;
  }

  /* Black Metallic Shade Badge for Datadrix Arena */
  .badge-black-metallic {
    background: linear-gradient(135deg, #2b313e 0%, #141720 40%, #262c39 75%, #0c0e14 100%) !important;
    color: #f8fafc !important;
    border: 1px solid #475569 !important;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22), inset 0 -1px 0 rgba(0, 0, 0, 0.7), 0 2px 6px rgba(0, 0, 0, 0.25) !important;
    text-shadow: 0 1px 2px rgba(0, 0, 0, 0.85);
    font-weight: 700 !important;
    letter-spacing: 0.035em;
    padding: 0.32rem 0.85rem !important;
    border-radius: 8px !important;
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    font-size: 0.76rem;
    vertical-align: middle;
  }
  .badge-black-metallic i {
    color: #cbd5e1;
    font-size: 0.8rem;
  }

  /* Already Completed & Retake Badges/Buttons */
  .badge-already-completed {
    background-color: #dcfce7 !important;
    border: 1px solid #86efac !important;
    color: #15803d !important;
    font-size: 0.825rem !important;
    font-weight: 600 !important;
    letter-spacing: 0.01em;
    user-select: none;
  }
  .btn-retake-case-study {
    background-color: #ffffff !important;
    border: 1.5px solid #cbd5e1 !important;
    color: #334155 !important;
    font-size: 0.825rem !important;
    letter-spacing: 0.01em;
    cursor: pointer;
    transition: all 0.22s ease-in-out !important;
    outline: none !important;
    user-select: none;
  }
  .btn-retake-case-study:hover {
    background-color: #f0fdf4 !important;
    border-color: #10b981 !important;
    color: #047857 !important;
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(16, 185, 129, 0.18) !important;
  }
  .btn-retake-case-study:active {
    transform: scale(0.97);
  }
  .btn-retake-case-study.active {
    background-color: #eef2ff !important;
    border-color: #6366f1 !important;
    color: #4338ca !important;
  }

  /* Smooth & Light Unhide Animation */
  @keyframes csUnhideFadeSlide {
    0% {
      opacity: 0;
      transform: translateY(-8px);
    }
    100% {
      opacity: 1;
      transform: translateY(0);
    }
  }
  .cs-animated-unhide {
    animation: csUnhideFadeSlide 0.28s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
  }

  /* Prestigious Achievement Styling for Completed Case Study Card */
  .competition-featured-card.case-study-completed {
    background: linear-gradient(135deg, #f0fdf4 0%, #ffffff 48%, #f8fafc 100%) !important;
    border: 1.5px solid #86efac !important;
    border-left: 6px solid #10b981 !important;
    box-shadow: 0 12px 28px -6px rgba(16, 185, 129, 0.16), 0 4px 10px -2px rgba(16, 185, 129, 0.08) !important;
    margin-bottom: 2rem !important;
    transition: all 0.3s ease;
  }
  .competition-featured-card.case-study-completed .card-body {
    background: transparent !important;
    padding: 1.35rem 1.6rem !important;
  }
  .competition-featured-card.case-study-completed .competition-hero-header {
    margin-bottom: 0 !important;
  }
  .competition-featured-card.case-study-completed .case-study-hero-img {
    border: 2.5px solid #10b981 !important;
    box-shadow: 0 6px 18px rgba(16, 185, 129, 0.25) !important;
  }

  /* Top-Right Completed Ribbon Badge */
  .badge-completed-ribbon {
    background: linear-gradient(135deg, #059669 0%, #10b981 100%) !important;
    color: #ffffff !important;
    font-size: 0.74rem !important;
    font-weight: 700 !important;
    letter-spacing: 0.04em !important;
    padding: 0.35rem 0.85rem !important;
    border-radius: 9999px !important;
    box-shadow: 0 4px 12px rgba(16, 185, 129, 0.32) !important;
    display: inline-flex;
    align-items: center;
  }

  /* Confetti and Celebration Animations */
  @keyframes confetti-fall {
    0% { transform: translateY(-20px) rotate(0deg); opacity: 1; }
    100% { transform: translateY(380px) rotate(720deg); opacity: 0; }
  }
  .confetti-particle {
    position: absolute;
    width: 9px;
    height: 9px;
    border-radius: 2px;
    animation: confetti-fall 2.8s ease-out forwards;
    z-index: 1056;
    pointer-events: none;
  }
  @keyframes score-zoom-pulse {
    0% { transform: scale(0.65); opacity: 0; }
    60% { transform: scale(1.06); opacity: 1; }
    100% { transform: scale(1); opacity: 1; }
  }
  .animate-score-reveal {
    animation: score-zoom-pulse 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
  }
  @keyframes glowing-border {
    0% { box-shadow: 0 0 6px rgba(16, 185, 129, 0.3); }
    50% { box-shadow: 0 0 22px rgba(16, 185, 129, 0.7); }
    100% { box-shadow: 0 0 6px rgba(16, 185, 129, 0.3); }
  }
  .glowing-success-card {
    border: 1.5px solid #10b981 !important;
    animation: glowing-border 2.5s infinite ease-in-out;
  }

  .completed-achievement-card {
    background: #ffffff !important;
    border: 1.5px solid #bbf7d0 !important;
    border-radius: 12px !important;
    box-shadow: 0 2px 8px rgba(16, 185, 129, 0.08) !important;
    padding: 0.85rem 1.15rem;
  }
  @media (max-width: 576px) {
    .completed-achievement-card {
      border-radius: 14px !important;
      padding: 0.75rem !important;
    }
  }

  /* Expandable Case Study Overview Description Cell (Professional LMS UI/UX) */
  .case-study-expandable-wrapper {
    position: relative;
  }
  .case-study-content-box {
    transition: max-height 0.45s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.2s ease;
    overflow: hidden;
    position: relative;
  }
  .case-study-content-box.cs-collapsed {
    max-height: 180px; /* Default compact height balanced with Quick Actions */
  }
  .case-study-content-box.cs-expanded {
    max-height: 5000px; /* Smoothly unrolls to full vertical length */
    overflow-y: visible;
  }
  /* Soft fade-out overlay when collapsed */
  .case-study-content-fade {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    height: 85px;
    background: linear-gradient(to bottom, rgba(248, 250, 252, 0) 0%, rgba(248, 250, 252, 0.85) 45%, #f8fafc 100%);
    display: flex;
    align-items: flex-end;
    justify-content: center;
    padding-bottom: 0.55rem;
    border-bottom-left-radius: 0.5rem;
    border-bottom-right-radius: 0.5rem;
    pointer-events: none;
    z-index: 2;
  }
  .btn-expand-case-study {
    pointer-events: auto;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    background: #ffffff !important;
    border: 1px solid #cbd5e1 !important;
    color: #4338ca !important;
    font-size: 0.81rem !important;
    font-weight: 600 !important;
    padding: 0.32rem 0.95rem !important;
    border-radius: 50rem !important;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.04) !important;
    cursor: pointer !important;
    transition: all 0.2s ease !important;
    outline: none !important;
    user-select: none;
  }
  .btn-expand-case-study:hover {
    background: #eef2ff !important;
    border-color: #6366f1 !important;
    color: #3730a3 !important;
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(99, 102, 241, 0.2) !important;
  }
  .btn-expand-case-study:active {
    transform: translateY(0);
  }
  .cs-expand-header-btn {
    font-size: 0.77rem !important;
    font-weight: 600 !important;
    color: #64748b !important;
    border-color: #cbd5e1 !important;
    transition: all 0.18s ease;
  }
  .cs-expand-header-btn:hover, .cs-expand-header-btn.active {
    background-color: #e0e7ff !important;
    border-color: #a5b4fc !important;
    color: #4338ca !important;
  }
          `,
        }}
      />

      {/* Page Header */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3 mb-4">
        <div>
          <div className="d-flex align-items-center gap-2 mb-1">
            <h1 className="d-inline-block mb-0">
              <span className="badge-black-metallic">
                <i className="bi bi-briefcase-fill"></i> Datadrix Arena Case Study
              </span>
            </h1>
          </div>
          <p className="text-muted mb-0">
            Work on industry-grade case studies, explore datasets, build predictive Machine Learning models, and upload your results.
          </p>
        </div>
        <Link href="/dashboard" className="btn btn-secondary-datadrix">
          <i className="bi bi-arrow-left me-1"></i> Dashboard
        </Link>
      </div>

      {/* Kaggle-style Search Bar */}
      <div className="case-study-search-box d-flex align-items-center mb-4">
        <i className="bi bi-search text-muted fs-6 ms-1 me-2.5"></i>
        <input
          type="text"
          id="caseStudySearchInput"
          className="form-control case-study-search-input py-1"
          placeholder="Search case studies by title, domain, tools, or keywords (e.g., churn, analytics, python, ML)..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          autoComplete="off"
        />
        {searchQuery && (
          <button
            type="button"
            className="btn btn-link text-muted p-0 me-1 text-decoration-none"
            onClick={() => setSearchQuery("")}
          >
            <i className="bi bi-x-circle-fill fs-6"></i>
          </button>
        )}
      </div>

      {/* Task Status Filter Segmented Control (Centered below search bar) */}
      <div className="d-flex justify-content-center align-items-center mb-4">
        <div className="case-study-segmented-control" role="group" aria-label="Case Study Task Filter">
          <button
            type="button"
            className={`case-study-filter-pill ${statusFilter === "all" ? "active" : ""}`}
            id="filterBtnAll"
            onClick={() => setStatusFilter("all")}
          >
            <i className="bi bi-collection-fill"></i>
            <span>All Task</span>
            <span className="badge case-study-filter-count" id="filterCountAll">{totalCount}</span>
          </button>
          <button
            type="button"
            className={`case-study-filter-pill ${statusFilter === "completed" ? "active" : ""}`}
            id="filterBtnCompleted"
            onClick={() => setStatusFilter("completed")}
          >
            <i className="bi bi-check-circle-fill text-success"></i>
            <span>Completed</span>
            <span className="badge case-study-filter-count" id="filterCountCompleted">{completedCount}</span>
          </button>
          <button
            type="button"
            className={`case-study-filter-pill ${statusFilter === "todo" ? "active" : ""}`}
            id="filterBtnTodo"
            onClick={() => setStatusFilter("todo")}
          >
            <i className="bi bi-hourglass-split text-primary"></i>
            <span>To Do</span>
            <span className="badge case-study-filter-count" id="filterCountTodo">{todoCount}</span>
          </button>
        </div>
      </div>

      {isAdmin && (
        <div className="d-flex align-items-center justify-content-end mb-3" id="caseStudiesHeading">
          <Link href="/admin/case-studies/add" className="btn btn-sm btn-primary px-3 rounded-pill">
            <i className="bi bi-plus-circle me-1"></i> Add Case Study
          </Link>
        </div>
      )}

      {/* Case Study Cards */}
      <div id="caseStudiesWrapper"></div>
      {paginatedStudies.map((cs) => {
        const sub = submissions[cs.id];
        const isSubmitted = Boolean(sub?.passedBenchmark);
        const isRetakeOpen = Boolean(retakeStates[cs.id]);
        const currentTab = getActiveTab(cs.id);
        const isInteractiveHidden = isSubmitted && !isRetakeOpen && currentTab !== "leaderboard";

        return (
          <div
            key={cs.id}
            className={`card border shadow-sm rounded-4 overflow-hidden mb-5 competition-featured-card ${
              isSubmitted ? "case-study-completed" : "bg-white"
            }`}
            id={`caseStudyCard-${cs.id}`}
          >
            <div className="card-body p-3 p-md-4 position-relative">
              {/* Floating Top-Right Completion Ribbon Badge */}
              {isSubmitted && (
                <div
                  className="position-absolute top-0 end-0 m-3 completed-ribbon-badge"
                  style={{ zIndex: 2 }}
                >
                  <span className="badge-completed-ribbon">
                    <i className="bi bi-patch-check-fill me-1 text-white"></i> COMPLETED &bull; VERIFIED
                  </span>
                </div>
              )}

              {/* Hero / Header Row */}
              <div className="competition-hero-header">
                {/* Banner Image */}
                <div className="position-relative case-study-hero-img-wrap">
                  <img
                    src={resolveImageUrl(cs.image_url)}
                    alt={cs.title}
                    className="case-study-hero-img"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = "https://res.cloudinary.com/dellsmpan/image/upload/v1795974824/datadrix/images/ecommerce-churn-banner.jpg";
                    }}
                  />
                  {isSubmitted && (
                    <div className="completed-img-stamp position-absolute bottom-0 start-0 m-2">
                      <span
                        className="badge bg-success text-white px-2 py-1 rounded-pill small shadow-sm"
                        style={{ fontSize: "0.72rem", letterSpacing: "0.02em" }}
                      >
                        <i className="bi bi-check-circle-fill me-1"></i>Completed
                      </span>
                    </div>
                  )}
                </div>

                {/* Details & Metadata */}
                <div className="flex-grow-1 min-w-0">
                  {isAdmin && (
                    <div className="d-flex align-items-center justify-content-end mb-1">
                      <Link
                        href={`/admin/case-studies/add?edit=${cs.id}`}
                        className="btn btn-sm btn-outline-secondary py-0 px-2"
                        style={{ fontSize: "0.78rem" }}
                        title="Edit this Case Study"
                      >
                        <i className="bi bi-pencil me-1"></i> Edit
                      </Link>
                    </div>
                  )}

                  <h2 className="h5 fw-bold text-dark mb-2" style={{ letterSpacing: "-0.01em" }}>
                    {cs.title}
                  </h2>
                  <p
                    className="text-secondary small mb-3"
                    style={{ lineHeight: 1.6, fontSize: "0.85rem" }}
                  >
                    {cs.description}
                  </p>

                  <div
                    className="d-flex align-items-center flex-wrap gap-3 text-secondary small"
                    style={{ fontSize: "0.8rem" }}
                  >
                    <span className="d-inline-flex align-items-center gap-2">
                      <i className="bi bi-calendar4 text-primary"></i> <strong>Posted:</strong> 22 Nov 2026
                    </span>
                    <span className="d-inline-flex align-items-center gap-2">
                      <i className="bi bi-award-fill text-warning"></i> <strong>Prize:</strong> Certificate
                    </span>
                    {cs.min_accuracy_required && (
                      <span className="d-inline-flex align-items-center gap-2 text-success fw-semibold">
                        <i className="bi bi-bullseye"></i> <strong>Benchmark:</strong> {formatBenchmarkDisplay(cs.min_accuracy_required, cs.evaluation_metric)}
                      </span>
                    )}
                  </div>

                  {/* Completion Status Container */}
                  {isSubmitted && (
                    <div className="completion-status-container mt-3 mb-2">
                      <div
                        className="completed-achievement-card d-flex align-items-center justify-content-start flex-wrap"
                        style={{ gap: "16px", padding: "0.85rem 1.25rem" }}
                      >
                        {/* 1. View LeaderBoard */}
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary d-inline-flex align-items-center rounded-pill px-3.5 shadow-xs"
                          style={{
                            fontSize: "0.825rem",
                            fontWeight: 600,
                            gap: "7px",
                            height: "34px",
                            lineHeight: 1,
                            boxSizing: "border-box",
                          }}
                          onClick={() => {
                            setRetakeStates((prev) => ({ ...prev, [cs.id]: true }));
                            setActiveTabs((prev) => ({ ...prev, [cs.id]: "leaderboard" }));
                            setTimeout(() => {
                              const el =
                                document.getElementById(`leaderboard-pane-${cs.id}`) ||
                                document.getElementById(`caseStudyCard-${cs.id}`);
                              if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
                            }, 50);
                          }}
                        >
                          <i className="bi bi-trophy-fill text-warning"></i>
                          <span>View Leaderboard</span>
                        </button>

                        {/* 2. Retake */}
                        <button
                          type="button"
                          className={`btn-retake-case-study d-inline-flex align-items-center rounded-pill fw-semibold px-3.5 shadow-xs ${
                            isRetakeOpen ? "active" : ""
                          }`}
                          style={{
                            fontSize: "0.825rem",
                            fontWeight: 600,
                            gap: "7px",
                            height: "34px",
                            lineHeight: 1,
                            boxSizing: "border-box",
                          }}
                          onClick={() => handleRetake(cs.id)}
                        >
                          <i className="bi bi-arrow-counterclockwise fs-6"></i>
                          <span>Retake</span>
                        </button>

                        {/* 3. Accuracy / Target Metric */}
                        <span
                          className="badge bg-white text-dark border border-success-subtle d-inline-flex align-items-center rounded-pill px-3.5 shadow-xs"
                          style={{
                            fontSize: "0.825rem",
                            fontWeight: 500,
                            gap: "7px",
                            height: "34px",
                            lineHeight: 1,
                            boxSizing: "border-box",
                          }}
                        >
                          <i className="bi bi-bullseye text-success"></i>
                          <span>
                            {sub.targetMetric ? `${sub.targetMetric}: ` : "Accuracy: "}
                            <strong className="text-success ms-1">{sub.accuracy}</strong>
                          </span>
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Interactive Tabs & Content Section */}
              {!isInteractiveHidden && (
                <div
                  className={`case-study-interactive-section ${isRetakeOpen ? "cs-animated-unhide" : ""}`}
                >
                  {/* Navigation Tabs Strip */}
                  <div className="border-top border-bottom my-3 pt-1">
                    <ul className="nav competition-nav-tabs" role="tablist">
                      <li className="nav-item" role="presentation">
                        <button
                          className={`nav-link ${currentTab === "overview" ? "active" : ""}`}
                          onClick={() => setActiveTab(cs.id, "overview")}
                          type="button"
                        >
                          <i className="bi bi-file-earmark-text"></i> Overview
                        </button>
                      </li>
                      <li className="nav-item" role="presentation">
                        <button
                          className={`nav-link ${currentTab === "dataset" ? "active" : ""}`}
                          onClick={() => setActiveTab(cs.id, "dataset")}
                          type="button"
                        >
                          <i className="bi bi-table"></i> Dataset
                        </button>
                      </li>
                      <li className="nav-item" role="presentation">
                        <button
                          className={`nav-link ${currentTab === "evaluation" ? "active" : ""}`}
                          onClick={() => setActiveTab(cs.id, "evaluation")}
                          type="button"
                        >
                          <i className="bi bi-check-circle"></i> Evaluation
                        </button>
                      </li>
                      <li className="nav-item" role="presentation">
                        <button
                          className={`nav-link ${currentTab === "leaderboard" ? "active" : ""}`}
                          onClick={() => setActiveTab(cs.id, "leaderboard")}
                          type="button"
                        >
                          <i className="bi bi-trophy"></i> Leaderboard
                        </button>
                      </li>
                      <li className="nav-item" role="presentation">
                        <button
                          className={`nav-link ${currentTab === "discussion" ? "active" : ""}`}
                          onClick={() => setActiveTab(cs.id, "discussion")}
                          type="button"
                        >
                          <i className="bi bi-chat-dots"></i> Discussion
                        </button>
                      </li>
                    </ul>
                  </div>

                  {/* Tabs Content Container */}
                  <div className="tab-content pt-2">
                    {/* TAB 1: OVERVIEW */}
                    <div className={`tab-pane fade ${currentTab === "overview" ? "show active" : "d-none"}`}>
                      <div className="row g-4 align-items-start">
                        {/* Left Column: Description */}
                        <div className="col-lg-8">
                          <div className="d-flex align-items-center justify-content-between mb-2">
                            <h3
                              className="h6 fw-bold text-dark mb-0 d-flex align-items-center gap-2"
                              style={{ fontSize: "0.925rem" }}
                            >
                              <i className="bi bi-file-earmark-text text-primary" style={{ color: "#6366f1" }}></i>{" "}
                              Case Study
                            </h3>
                            {overflows[cs.id] && (
                              <button
                                type="button"
                                className={`btn btn-sm btn-outline-secondary py-0.5 px-2.5 rounded-pill cs-expand-header-btn ${
                                  expandedOverviews[cs.id] ? "active" : ""
                                }`}
                                onClick={() => toggleOverviewExpand(cs.id)}
                                title="Expand / Collapse Case Study Description"
                              >
                                <i
                                  className={`bi ${
                                    expandedOverviews[cs.id] ? "bi-arrows-collapse" : "bi-arrows-expand"
                                  } me-1`}
                                ></i>
                                <span>{expandedOverviews[cs.id] ? "Collapse" : "Expand"}</span>
                              </button>
                            )}
                          </div>

                          <div className="case-study-expandable-wrapper position-relative">
                            <div
                              ref={(el) => {
                                contentBoxRefs.current[cs.id] = el;
                              }}
                              className={`case-study-content-box p-3 rounded-3 border ${
                                overflows[cs.id] === false
                                  ? ""
                                  : expandedOverviews[cs.id]
                                  ? "cs-expanded"
                                  : "cs-collapsed"
                              }`}
                              style={{
                                background: "#f8fafc",
                                borderColor: "#e2e8f0",
                                lineHeight: 1.65,
                                color: "#334155",
                                fontSize: "0.885rem",
                                whiteSpace: "pre-wrap",
                              }}
                            >
                              {cs.overview || cs.description}
                            </div>

                            {/* Gradient Fade Overlay when collapsed & overflowing */}
                            {overflows[cs.id] && !expandedOverviews[cs.id] && (
                              <div className="case-study-content-fade">
                                <button
                                  type="button"
                                  className="btn-expand-case-study"
                                  onClick={() => toggleOverviewExpand(cs.id)}
                                >
                                  <span>Show More</span>
                                  <i className="bi bi-chevron-down"></i>
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Show Less button when expanded & overflowing */}
                          {overflows[cs.id] && expandedOverviews[cs.id] && (
                            <div className="d-flex justify-content-center mt-2.5">
                              <button
                                type="button"
                                className="btn-expand-case-study"
                                onClick={() => toggleOverviewExpand(cs.id)}
                              >
                                <span>Show Less</span>
                                <i className="bi bi-chevron-up"></i>
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Right Column: Quick Actions */}
                        <div className="col-lg-4">
                          <h3
                            className="h6 fw-bold text-dark mb-2 d-flex align-items-center gap-2"
                            style={{ fontSize: "0.925rem" }}
                          >
                            <i className="bi bi-lightning-charge-fill" style={{ color: "#6366f1" }}></i> Quick
                            Actions
                          </h3>
                          <div className="d-flex flex-column gap-2">
                            {/* 1. Download Dataset Button */}
                            <a
                              href={withBasePath(`/api/case-study/download?id=${cs.id}`)}
                              download
                              className="btn btn-competition-action w-100 d-flex align-items-center justify-content-center gap-2"
                            >
                              <i className="bi bi-download"></i>
                              <span>Download Dataset</span>
                            </a>

                            {/* 2. Sample Submission Button */}
                            <button
                              type="button"
                              className="btn btn-competition-action w-100 d-flex align-items-center justify-content-center gap-2"
                              onClick={() => openSampleImageModal(cs)}
                              title="View sample submission format image"
                            >
                              <i className="bi bi-file-earmark-image text-primary"></i>
                              <span>Sample Submission</span>
                            </button>

                            {/* 3. Upload Result Button */}
                            <button
                              type="button"
                              className="btn btn-competition-submit w-100 d-flex align-items-center justify-content-center gap-2 mt-1"
                              onClick={() => openSubmitModal(cs.id, cs.title)}
                            >
                              <i className="bi bi-upload"></i>
                              <span>Upload Result</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* TAB 2: DATASET */}
                    <div className={`tab-pane fade ${currentTab === "dataset" ? "show active" : "d-none"}`}>
                      <div className="p-3 bg-light rounded-3 border">
                        <DatasetMetadataEditor
                          caseStudyId={cs.id}
                          initialMetadata={cs.dataset_metadata}
                        />
                      </div>
                    </div>

                    {/* TAB 3: EVALUATION */}
                    <div className={`tab-pane fade ${currentTab === "evaluation" ? "show active" : "d-none"}`}>
                      <div className="p-3 bg-light rounded-3 border">
                        <h4 className="h6 fw-bold text-dark mb-2">Scoring &amp; Submission Metric</h4>
                        <p className="text-secondary small mb-2">
                          Submissions will be evaluated using {cs.evaluation_metric || "Accuracy or r2score"} on the test dataset.
                        </p>
                        <div className="alert alert-info py-2 px-3 small mb-0 border-info-subtle">
                          <i className="bi bi-info-circle me-1"></i> Baseline benchmark score to beat:{" "}
                          <strong>{formatBenchmarkDisplay(cs.min_accuracy_required, cs.evaluation_metric)}</strong>
                        </div>
                      </div>
                    </div>

                    {/* TAB 4: LEADERBOARD */}
                    <div
                      className={`tab-pane fade ${currentTab === "leaderboard" ? "show active" : "d-none"}`}
                      id={`leaderboard-pane-${cs.id}`}
                    >
                      <div className="p-3 bg-light rounded-3 border">
                        <h4 className="h6 fw-bold text-dark mb-2">Current Arena Standings</h4>
                        <div className="table-responsive">
                          <table className="table table-sm table-hover bg-white small mb-0 align-middle">
                            <thead className="table-light">
                              <tr>
                                <th style={{ width: "75px" }}>Rank</th>
                                <th>Candidate</th>
                                <th>Accuracy</th>
                                <th>Submission History</th>
                              </tr>
                            </thead>
                            <tbody>
                              {/* If user achieved Rank 1 */}
                              {sub && sub.rank === 1 && (
                                <tr className="leaderboard-current-user-row table-success">
                                  <td>
                                    <span className="badge bg-warning text-dark">
                                      <i className="bi bi-trophy-fill me-1"></i>1
                                    </span>
                                  </td>
                                  <td>
                                    <strong>{userName}</strong>
                                    <span className="badge-you ms-1">YOU</span>
                                  </td>
                                  <td>
                                    <span className="fw-bold text-success">{sub.accuracy}</span>
                                  </td>
                                  <td>
                                    <span
                                      className="badge bg-primary-subtle text-primary border border-primary-subtle px-2 py-1"
                                      role="button"
                                      style={{ cursor: "pointer" }}
                                      onClick={() => openHistoryModal(cs.id, cs.title)}
                                    >
                                      <i className="bi bi-clock-history me-1"></i>
                                      {sub.attempts || 1}
                                    </span>
                                  </td>
                                </tr>
                              )}

                              {/* Rank 1 (Rahul Sharma - shown if user is not rank 1) */}
                              {(!sub || sub.rank !== 1) && (
                                <tr>
                                  <td>
                                    <span className="badge bg-warning text-dark">
                                      <i className="bi bi-trophy-fill me-1"></i>1
                                    </span>
                                  </td>
                                  <td><strong>Rahul Sharma</strong></td>
                                  <td><span className="fw-semibold text-success">94.8%</span></td>
                                  <td>
                                    <span className="badge bg-light text-dark border px-2 py-1">
                                      <i className="bi bi-clock-history me-1 text-secondary"></i>3
                                    </span>
                                  </td>
                                </tr>
                              )}

                              {/* Rank 2 */}
                              {sub && sub.rank === 2 ? (
                                <tr className="leaderboard-current-user-row table-success">
                                  <td><span className="badge bg-secondary text-white">2</span></td>
                                  <td>
                                    <strong>{userName}</strong>
                                    <span className="badge-you ms-1">YOU</span>
                                  </td>
                                  <td><span className="fw-bold text-success">{sub.accuracy}</span></td>
                                  <td>
                                    <span
                                      className="badge bg-primary-subtle text-primary border border-primary-subtle px-2 py-1"
                                      role="button"
                                      style={{ cursor: "pointer" }}
                                      onClick={() => openHistoryModal(cs.id, cs.title)}
                                    >
                                      <i className="bi bi-clock-history me-1"></i>
                                      {sub.attempts || 1}
                                    </span>
                                  </td>
                                </tr>
                              ) : (
                                <tr>
                                  <td><span className="badge bg-secondary text-white">2</span></td>
                                  <td><strong>Priya Patel</strong></td>
                                  <td><span className="fw-semibold text-primary">93.2%</span></td>
                                  <td>
                                    <span className="badge bg-light text-dark border px-2 py-1">
                                      <i className="bi bi-clock-history me-1 text-secondary"></i>5
                                    </span>
                                  </td>
                                </tr>
                              )}

                              {/* Rank 3 */}
                              {sub && sub.rank === 3 ? (
                                <tr className="leaderboard-current-user-row table-success">
                                  <td><span className="badge bg-secondary text-white">3</span></td>
                                  <td>
                                    <strong>{userName}</strong>
                                    <span className="badge-you ms-1">YOU</span>
                                  </td>
                                  <td><span className="fw-bold text-success">{sub.accuracy}</span></td>
                                  <td>
                                    <span
                                      className="badge bg-primary-subtle text-primary border border-primary-subtle px-2 py-1"
                                      role="button"
                                      style={{ cursor: "pointer" }}
                                      onClick={() => openHistoryModal(cs.id, cs.title)}
                                    >
                                      <i className="bi bi-clock-history me-1"></i>
                                      {sub.attempts || 1}
                                    </span>
                                  </td>
                                </tr>
                              ) : (
                                <tr>
                                  <td><span className="badge bg-secondary text-white">3</span></td>
                                  <td><strong>Deepak Chahar</strong></td>
                                  <td><span className="fw-semibold text-secondary">91.6%</span></td>
                                  <td>
                                    <span className="badge bg-light text-dark border px-2 py-1">
                                      <i className="bi bi-clock-history me-1 text-secondary"></i>2
                                    </span>
                                  </td>
                                </tr>
                              )}

                              {/* Rank 4 */}
                              {sub && sub.rank === 4 ? (
                                <tr className="leaderboard-current-user-row table-success">
                                  <td><span className="badge bg-light text-dark border">4</span></td>
                                  <td>
                                    <strong>{userName}</strong>
                                    <span className="badge-you ms-1">YOU</span>
                                  </td>
                                  <td><span className="fw-bold text-success">{sub.accuracy}</span></td>
                                  <td>
                                    <span
                                      className="badge bg-primary-subtle text-primary border border-primary-subtle px-2 py-1"
                                      role="button"
                                      style={{ cursor: "pointer" }}
                                      onClick={() => openHistoryModal(cs.id, cs.title)}
                                    >
                                      <i className="bi bi-clock-history me-1"></i>
                                      {sub.attempts || 1}
                                    </span>
                                  </td>
                                </tr>
                              ) : (
                                <tr>
                                  <td><span className="badge bg-light text-dark border">4</span></td>
                                  <td><strong>Ananya Verma</strong></td>
                                  <td><span className="fw-semibold text-dark">89.4%</span></td>
                                  <td>
                                    <span className="badge bg-light text-dark border px-2 py-1">
                                      <i className="bi bi-clock-history me-1 text-secondary"></i>4
                                    </span>
                                  </td>
                                </tr>
                              )}

                              {/* If user rank > 4 */}
                              {sub && sub.rank > 4 && (
                                <>
                                  <tr className="leaderboard-divider-row">
                                    <td colSpan={4}>&bull;&bull;&bull;</td>
                                  </tr>
                                  <tr className="leaderboard-current-user-row table-success">
                                    <td>
                                      <span className="badge bg-primary text-white">{sub.rank}</span>
                                    </td>
                                    <td>
                                      <strong>{userName}</strong>
                                      <span className="badge-you ms-1">YOU</span>
                                    </td>
                                    <td>
                                      <span className="fw-bold text-primary">{sub.accuracy}</span>
                                    </td>
                                    <td>
                                      <span
                                        className="badge bg-primary-subtle text-primary border border-primary-subtle px-2 py-1"
                                        role="button"
                                        style={{ cursor: "pointer" }}
                                        onClick={() => openHistoryModal(cs.id, cs.title)}
                                      >
                                        <i className="bi bi-clock-history me-1"></i>
                                        {sub.attempts || 1}
                                      </span>
                                    </td>
                                  </tr>
                                </>
                              )}

                              {/* If user not yet submitted */}
                              {!sub && (
                                <>
                                  <tr className="leaderboard-divider-row">
                                    <td colSpan={4}>&bull;&bull;&bull;</td>
                                  </tr>
                                  <tr
                                    style={{
                                      borderLeft: "4px solid #cbd5e1",
                                      backgroundColor: "#f8fafc",
                                    }}
                                  >
                                    <td>
                                      <span className="badge bg-light text-muted border">&mdash;</span>
                                    </td>
                                    <td>
                                      <strong>{userName}</strong>
                                      <span className="badge-you ms-1">YOU</span>
                                      <span className="text-muted ms-2 small">
                                        (No submission yet &bull;{" "}
                                        <button
                                          type="button"
                                          onClick={() => openSubmitModal(cs.id, cs.title)}
                                          className="btn btn-link p-0 text-primary text-decoration-none fw-semibold"
                                          style={{ fontSize: "inherit" }}
                                        >
                                          Upload result
                                        </button>)
                                      </span>
                                    </td>
                                    <td><span className="text-muted">&mdash;</span></td>
                                    <td>
                                      <span className="badge bg-light text-muted border px-2 py-1">
                                        <i className="bi bi-clock-history me-1 text-muted"></i>0
                                      </span>
                                    </td>
                                  </tr>
                                </>
                              )}

                              {/* Kaggle Jump Divider */}
                              <tr className="leaderboard-divider-row">
                                <td colSpan={4}>&bull;&bull;&bull;</td>
                              </tr>

                              {/* Rank 156 */}
                              <tr>
                                <td><span className="badge bg-light text-secondary border">156</span></td>
                                <td><strong>Vikas Dubey</strong></td>
                                <td><span className="fw-semibold text-muted">61.4%</span></td>
                                <td>
                                  <span className="badge bg-light text-secondary border px-2 py-1">
                                    <i className="bi bi-clock-history me-1 text-secondary"></i>1
                                  </span>
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>

                    {/* TAB 5: DISCUSSION */}
                    <div className={`tab-pane fade ${currentTab === "discussion" ? "show active" : "d-none"}`}>
                      <div className="p-3 bg-light rounded-3 border">
                        <h4 className="h6 fw-bold text-dark mb-2">Case Study Discussion Forum</h4>
                        <p className="text-secondary small mb-2">
                          Post your feature engineering questions, handling imbalanced class queries, and share technical tips with fellow learners.
                        </p>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary"
                          onClick={() =>
                            alert("Discussion forum topic creator will be available during live mentor office hours.")
                          }
                        >
                          <i className="bi bi-chat-plus me-1"></i> Ask a Question
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })}

      {/* Case Study Pagination Controls */}
      {totalPages > 1 && (
        <div className="d-flex flex-column flex-sm-row justify-content-between align-items-center gap-3 py-3 px-4 bg-white border rounded-4 shadow-sm mb-5">
          <div className="text-muted small">
            Showing <span className="fw-semibold text-dark">{(currentPage - 1) * PAGE_SIZE + 1}</span> to{" "}
            <span className="fw-semibold text-dark">
              {Math.min(currentPage * PAGE_SIZE, filteredStudies.length)}
            </span>{" "}
            of <span className="fw-semibold text-dark">{filteredStudies.length}</span> case studies
          </div>
          <div className="d-flex align-items-center gap-1.5">
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary px-2.5 py-1 d-flex align-items-center gap-1"
              disabled={currentPage === 1}
              onClick={() => {
                setCurrentPage((prev) => Math.max(1, prev - 1));
                document.getElementById("caseStudiesWrapper")?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              <i className="bi bi-chevron-left"></i>
              <span className="d-none d-sm-inline">Previous</span>
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
              <button
                key={pageNum}
                type="button"
                className={`btn btn-sm px-3 py-1 fw-semibold ${
                  currentPage === pageNum
                    ? "btn-primary-datadrix text-white shadow-xs"
                    : "btn-outline-light text-dark border"
                }`}
                onClick={() => {
                  setCurrentPage(pageNum);
                  document.getElementById("caseStudiesWrapper")?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                {pageNum}
              </button>
            ))}

            <button
              type="button"
              className="btn btn-sm btn-outline-secondary px-2.5 py-1 d-flex align-items-center gap-1"
              disabled={currentPage === totalPages}
              onClick={() => {
                setCurrentPage((prev) => Math.min(totalPages, prev + 1));
                document.getElementById("caseStudiesWrapper")?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              <span className="d-none d-sm-inline">Next</span>
              <i className="bi bi-chevron-right"></i>
            </button>
          </div>
        </div>
      )}

      {/* Empty Search State */}
      {filteredStudies.length === 0 && (
        <div className="card border shadow-sm rounded-4 p-5 text-center bg-white mb-5">
          <div className="mb-3">
            <div
              className="d-inline-flex align-items-center justify-content-center rounded-circle bg-light"
              style={{ width: "64px", height: "64px" }}
            >
              <i className="bi bi-search text-muted fs-3"></i>
            </div>
          </div>
          <h3 className="h6 fw-bold text-dark mb-1">No case studies match your search</h3>
          <p className="text-muted small mb-3">
            No results found for &quot;{searchQuery}&quot;. Try searching for keywords like &quot;churn&quot;, &quot;analytics&quot;, &quot;EDA&quot;, or &quot;prediction&quot;.
          </p>
          <div>
            <button
              type="button"
              className="btn btn-sm btn-outline-primary px-3"
              onClick={() => {
                setSearchQuery("");
                setStatusFilter("all");
              }}
            >
              <i className="bi bi-arrow-counterclockwise me-1"></i> Reset Search &amp; Filters
            </button>
          </div>
        </div>
      )}

      {/* Case Study Rules & Code of Conduct */}
      <div className="card border shadow-sm rounded-4 p-4 bg-light">
        <h2 className="h6 fw-bold text-dark mb-2 d-flex align-items-center gap-2">
          <i className="bi bi-shield-check text-primary"></i> Case Study Rules &amp; Submission Policy
        </h2>
        <ul className="text-muted small mb-0 ps-3">
          <li className="mb-2">
            All case study solutions must be original work developed during the study timeline. Plagiarized code will result in immediate disqualification.
          </li>
          <li className="mb-2">
            Model weights and notebooks must be uploaded with reproducible seeds to the Datadrix submission drive or public GitHub repository.
          </li>
          <li className="mb-0">
            Top performers receive verified merit certificates recognized by Datadrix corporate hiring partners and mentor recommendations.
          </li>
        </ul>
      </div>

      {/* UPLOAD RESULT MODAL */}
      {showSubmitModal && (
        <div
          className="modal fade show d-block"
          tabIndex={-1}
          style={{ backgroundColor: "rgba(0, 0, 0, 0.5)", zIndex: 1055 }}
        >
          <div
            className="modal-dialog modal-dialog-centered"
            style={{ maxWidth: submitSuccess && lastEvaluationResult ? "410px" : "500px" }}
          >
            <div className="modal-content rounded-4 border-0 shadow">
              <div className="modal-header border-bottom px-3 py-2.5">
                <h5 className="modal-title fw-bold text-dark d-flex align-items-center gap-2 fs-6">
                  <i className="bi bi-cloud-arrow-up text-primary" style={{ color: "#6366f1" }}></i>{" "}
                  Upload Result{" "}
                  {modalTargetTitle && (
                    <span className="fw-normal text-muted fs-6">&bull; {modalTargetTitle}</span>
                  )}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowSubmitModal(false)}
                ></button>
              </div>

              {submitSuccess && lastEvaluationResult ? (
                <div>
                  <div className="modal-body px-3 py-3 position-relative overflow-hidden text-center animate-score-reveal">
                    {/* Confetti Particles (Only if Benchmark Beat) */}
                    {lastEvaluationResult.passedBenchmark && (
                      <div
                        className="position-absolute top-0 start-0 w-100 h-100 overflow-hidden"
                        style={{ zIndex: 10, pointerEvents: "none" }}
                      >
                        {[...Array(30)].map((_, i) => (
                          <div
                            key={i}
                            className="confetti-particle"
                            style={{
                              left: `${(i * 3.3) % 100}%`,
                              top: "-10px",
                              backgroundColor: [
                                "#6366f1",
                                "#10b981",
                                "#f59e0b",
                                "#ec4899",
                                "#3b82f6",
                                "#8b5cf6",
                                "#14b8a6",
                              ][i % 7],
                              animationDelay: `${(i * 0.08).toFixed(2)}s`,
                              transform: `scale(${0.7 + (i % 5) * 0.12})`,
                            }}
                          />
                        ))}
                      </div>
                    )}

                    {/* Trophy & Badges */}
                    <div className="mb-2">
                      <div
                        className={`d-inline-flex align-items-center justify-content-center rounded-circle ${
                          lastEvaluationResult.passedBenchmark
                            ? "bg-success-subtle text-success"
                            : "bg-warning-subtle text-warning"
                        } shadow-xs`}
                        style={{ width: "48px", height: "48px" }}
                      >
                        <i
                          className={`bi ${
                            lastEvaluationResult.passedBenchmark
                              ? "bi-patch-check-fill fs-3 text-success"
                              : "bi-exclamation-triangle-fill fs-4 text-warning"
                          }`}
                        ></i>
                      </div>
                    </div>

                    <div className="d-flex align-items-center justify-content-center gap-1.5 mb-2 flex-wrap">
                      {lastEvaluationResult.passedBenchmark ? (
                        <span className="badge bg-success text-white px-2 py-0.5 rounded-pill" style={{ fontSize: "0.7rem" }}>
                          <i className="bi bi-shield-fill-check me-1"></i> BENCHMARK ACHIEVED &bull; COMPLETED
                        </span>
                      ) : (
                        <span className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle px-2 py-0.5 rounded-pill" style={{ fontSize: "0.7rem" }}>
                          <i className="bi bi-exclamation-circle-fill me-1"></i> BENCHMARK NOT MET &bull; TO DO
                        </span>
                      )}
                      <span className="badge bg-primary-subtle text-primary text-uppercase px-2 py-0.5 rounded-pill" style={{ fontSize: "0.7rem" }}>
                        {lastEvaluationResult.problemType}
                      </span>
                    </div>

                    <h6 className="fw-bold text-dark mb-2">
                      {lastEvaluationResult.passedBenchmark
                        ? "Model Evaluated & Benchmark Achieved!"
                        : "Model Evaluated — Below Benchmark"}
                    </h6>

                    {!lastEvaluationResult.passedBenchmark && (
                      <div className="alert alert-warning py-2 px-3 small rounded-3 mb-2 text-start" style={{ fontSize: "0.78rem" }}>
                        <i className="bi bi-info-circle-fill me-1"></i>
                        Score of <strong>{lastEvaluationResult.formattedScore}</strong> did not reach the minimum benchmark requirement (<strong>{lastEvaluationResult.benchmarkRequired}</strong>). This case study remains in <strong>To Do</strong> until the benchmark is satisfied. Please retrain your model and retry!
                      </div>
                    )}

                    {/* Highlight Score Card */}
                    <div className="card border rounded-3 p-2.5 mb-2 bg-light-subtle glowing-success-card">
                      <div className="text-muted fw-semibold text-uppercase tracking-wide mb-1" style={{ fontSize: "0.75rem" }}>
                        {lastEvaluationResult.targetMetric}
                      </div>
                      <div
                        className="fs-2 fw-bold text-success mb-1.5"
                        style={{ letterSpacing: "-0.02em", lineHeight: 1.1 }}
                      >
                        {lastEvaluationResult.formattedScore}
                      </div>

                      <div className="d-flex align-items-center justify-content-center gap-1.5 flex-wrap">
                        <span
                          className={`badge ${
                            lastEvaluationResult.passedBenchmark
                              ? "bg-success-subtle text-success border border-success-subtle"
                              : "bg-warning-subtle text-warning-emphasis border border-warning-subtle"
                          } px-2.5 py-1 rounded-pill fw-semibold`}
                          style={{ fontSize: "0.72rem" }}
                        >
                          <i
                            className={`bi ${
                              lastEvaluationResult.passedBenchmark
                                ? "bi-check-circle-fill text-success"
                                : "bi-info-circle-fill text-warning"
                            } me-1`}
                          ></i>
                          {lastEvaluationResult.passedBenchmark
                            ? "Benchmark Beat!"
                            : "Benchmark Target"}
                          {" "}(Req: {lastEvaluationResult.benchmarkRequired})
                        </span>

                        <span
                          className="badge bg-warning text-dark px-2.5 py-1 rounded-pill fw-semibold shadow-xs"
                          style={{ fontSize: "0.72rem", cursor: "pointer" }}
                          role="button"
                          onClick={() => closeSubmitModalAndGoToLeaderboard(modalTargetId)}
                          title="Click to view on leadership board"
                        >
                          <i className="bi bi-trophy-fill me-1"></i> Rank #{lastEvaluationResult.rank} on Leaderboard &rarr;
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="modal-footer border-top px-3 py-2 bg-light d-flex justify-content-between">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-secondary py-1 px-2.5"
                      onClick={() => {
                        setShowSubmitModal(false);
                        setSubmitSuccess(false);
                        setLastEvaluationResult(null);
                        setSelectedFile(null);
                      }}
                    >
                      Close
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-primary py-1.5 px-3 d-flex align-items-center gap-1.5 shadow-sm"
                      style={{
                        backgroundColor: "#4f46e5",
                        borderColor: "#4f46e5",
                        cursor: "pointer",
                      }}
                      onClick={() => closeSubmitModalAndGoToLeaderboard(modalTargetId)}
                    >
                      <i className="bi bi-trophy-fill text-warning"></i>
                      <span className="fw-semibold">View on Leadership Board</span>
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleFormSubmit}>
                  <div className="modal-body p-4">
                    {submitError && (
                      <div className="alert alert-danger mb-3 py-2 px-3 small">
                        <i className="bi bi-exclamation-triangle-fill me-1"></i> {submitError}
                      </div>
                    )}

                    {/* Dropzone */}
                    <div
                      className={`csv-dropzone ${isDragOver ? "dragover" : ""}`}
                      onClick={() => fileInputRef.current?.click()}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragOver(true);
                      }}
                      onDragLeave={(e) => {
                        e.preventDefault();
                        setIsDragOver(false);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDragOver(false);
                        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                          handleFileSelect(e.dataTransfer.files[0]);
                        }
                      }}
                    >
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".csv"
                        className="d-none"
                        onChange={(e) => handleFileSelect(e.target.files?.[0] || null)}
                      />

                      {!selectedFile ? (
                        <div>
                          <div className="mb-2">
                            <i
                              className="bi bi-cloud-arrow-up text-primary"
                              style={{ fontSize: "2.8rem", color: "#6366f1" }}
                            ></i>
                          </div>
                          <h6 className="fw-bold text-dark mb-1">Upload Result File</h6>
                          <p className="text-muted small mb-2">
                            Drag and drop your result file here, or{" "}
                            <span
                              className="text-primary fw-semibold text-decoration-underline"
                              style={{ color: "#6366f1" }}
                            >
                              Browse
                            </span>
                          </p>
                          <div className="d-inline-flex align-items-center gap-1 badge bg-light text-secondary border px-2 py-1">
                            <i className="bi bi-file-earmark-spreadsheet text-primary" style={{ color: "#6366f1" }}></i>{" "}
                            Accepts CSV prediction files (.csv)
                          </div>
                        </div>
                      ) : (
                        <div>
                          <div className="mb-2">
                            <i className="bi bi-file-earmark-check text-success" style={{ fontSize: "2.8rem" }}></i>
                          </div>
                          <h6 className="fw-bold text-dark mb-1 text-truncate">{selectedFile.name}</h6>
                          <p className="text-muted small mb-2">
                            {(selectedFile.size / 1024).toFixed(1)} KB
                          </p>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary py-1 px-3"
                            style={{ fontSize: "0.78rem" }}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedFile(null);
                            }}
                          >
                            <i className="bi bi-arrow-repeat me-1"></i> Change File
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="modal-footer border-top p-3 bg-light d-flex justify-content-between">
                    <button
                      type="button"
                      className="btn btn-sm btn-secondary"
                      onClick={() => setShowSubmitModal(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={evaluating || !selectedFile}
                      className="btn btn-sm btn-competition-submit px-3"
                    >
                      {evaluating ? (
                        <span>
                          <span className="spinner-border spinner-border-sm me-2"></span> Checking Result with API...
                        </span>
                      ) : (
                        <span>
                          <i className="bi bi-check-circle me-1"></i> Check Result
                        </span>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SUBMISSION HISTORY MODAL */}
      {showHistoryModal && (
        <div
          className="modal fade show d-block"
          tabIndex={-1}
          style={{ backgroundColor: "rgba(0, 0, 0, 0.5)", zIndex: 1055 }}
        >
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content rounded-4 border-0 shadow">
              <div className="modal-header border-bottom p-3">
                <h5 className="modal-title fw-bold text-dark d-flex align-items-center gap-2 fs-6">
                  <i className="bi bi-clock-history text-primary" style={{ color: "#6366f1" }}></i>{" "}
                  Submission History{" "}
                  {modalTargetTitle && (
                    <span className="fw-normal text-muted fs-6">&bull; {modalTargetTitle}</span>
                  )}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowHistoryModal(false)}
                ></button>
              </div>

              <div className="modal-body p-4">
                <div className="d-flex align-items-center justify-content-between mb-3 flex-wrap gap-2">
                  <span className="text-secondary small">
                    Review past evaluations and model validation metrics across your attempts.
                  </span>
                  <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-2 py-1">
                    <i className="bi bi-layers me-1"></i>{" "}
                    {submissions[modalTargetId]?.history?.length || (submissions[modalTargetId] ? 1 : 0)}{" "}
                    Attempt(s)
                  </span>
                </div>

                <div className="table-responsive">
                  <table className="table table-sm table-hover align-middle mb-0">
                    <thead className="table-light small">
                      <tr>
                        <th style={{ width: "50px" }}>#</th>
                        <th>Submission File</th>
                        <th>Evaluation Metric</th>
                        <th>Score</th>
                        <th>Submitted At</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody className="small">
                      {submissions[modalTargetId]?.history &&
                      submissions[modalTargetId].history.length > 0 ? (
                        submissions[modalTargetId].history.map((item, idx) => (
                          <tr key={idx}>
                            <td>
                              <span className="badge bg-light text-dark border">
                                #{item.attempt}
                              </span>
                            </td>
                            <td>
                              <i className="bi bi-filetype-csv text-primary me-1"></i>
                              <strong className="text-dark">{item.file}</strong>
                            </td>
                            <td><span className="text-secondary">Accuracy / R2-Score</span></td>
                            <td><span className="fw-bold text-primary">{item.accuracy}</span></td>
                            <td><span className="text-secondary">{item.timestamp}</span></td>
                            <td>
                              <span className="badge bg-success-subtle text-success border border-success-subtle">
                                <i className="bi bi-check2 me-1"></i>Evaluated
                              </span>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={6} className="text-center text-muted py-4">
                            <i className="bi bi-inbox fs-4 d-block mb-1"></i>
                            No submissions recorded yet for this case study. Upload a result CSV to see your submission history.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="modal-footer border-top p-3 bg-light d-flex justify-content-between">
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  onClick={() => setShowHistoryModal(false)}
                >
                  Close
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-competition-submit px-3"
                  onClick={() => {
                    setShowHistoryModal(false);
                    setShowSubmitModal(true);
                  }}
                >
                  <i className="bi bi-upload me-1"></i> Upload New Result
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* COMPACT IMAGE VIEWER POPUP WINDOW */}
      {sampleModal && sampleModal.isOpen && (
        <div
          className="modal fade show d-block"
          tabIndex={-1}
          style={{
            backgroundColor: "rgba(15, 23, 42, 0.7)",
            backdropFilter: "blur(3px)",
            zIndex: 1060,
          }}
          onClick={closeSampleImageModal}
        >
          <div
            className="modal-dialog modal-dialog-centered"
            style={{ maxWidth: "416px", width: "90%" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-content rounded-4 border-0 shadow-lg overflow-hidden bg-white">
              {/* Header */}
              <div className="modal-header border-bottom px-3 py-2 bg-light d-flex align-items-center justify-content-between">
                <div className="d-flex align-items-center gap-2">
                  <div
                    className="rounded-circle bg-primary-subtle text-primary d-flex align-items-center justify-content-center"
                    style={{ width: "28px", height: "28px" }}
                  >
                    <i className="bi bi-image" style={{ fontSize: "0.85rem" }}></i>
                  </div>
                  <div>
                    <h6 className="modal-title fw-bold text-dark mb-0" style={{ fontSize: "0.92rem" }}>
                      Sample Submission Format
                    </h6>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-close"
                  onClick={closeSampleImageModal}
                  aria-label="Close"
                ></button>
              </div>

              {/* Body: Image Container */}
              <div className="modal-body p-2.5 bg-light-subtle text-center">
                <div
                  className="bg-white rounded-3 border p-2 shadow-xs d-flex align-items-center justify-content-center"
                  style={{ minHeight: "176px", maxHeight: "336px", overflow: "hidden" }}
                >
                  <img
                    src={sampleModal.imageUrl}
                    alt="Sample Submission"
                    className="img-fluid rounded"
                    style={{
                      maxHeight: "312px",
                      maxWidth: "100%",
                      objectFit: "contain",
                    }}
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.style.display = "none";
                      const parent = target.parentElement;
                      if (parent && !parent.querySelector(".fallback-box")) {
                        const fb = document.createElement("div");
                        fb.className = "fallback-box py-3 px-2 text-center";
                        fb.innerHTML = `
                          <i class="bi bi-file-earmark-image fs-3 text-primary d-block mb-1"></i>
                          <div class="fw-semibold text-dark small mb-1">Sample Submission Format</div>
                          <div class="text-muted small" style="font-size:0.75rem;">Preview reference image. Click download below to save the file.</div>
                        `;
                        parent.appendChild(fb);
                      }
                    }}
                  />
                </div>
              </div>

              {/* Footer with Download and Close buttons */}
              <div className="modal-footer border-top px-3 py-2.5 bg-light d-flex justify-content-between align-items-center">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary px-3"
                  onClick={closeSampleImageModal}
                >
                  Close
                </button>
                <a
                  href={withBasePath(`/api/case-study/download?id=${sampleModal.id}&type=sample`)}
                  download
                  className="btn btn-sm btn-primary-datadrix d-inline-flex align-items-center gap-1.5 px-3 py-1.5"
                >
                  <i className="bi bi-download"></i>
                  <span>Download</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
