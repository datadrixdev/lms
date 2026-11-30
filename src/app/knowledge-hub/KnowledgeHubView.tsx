"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { KnowledgeProblemRecord } from "@/lib/db";
import { withBasePath } from "@/lib/basePath";
import "./knowledge-hub.css";

interface KnowledgeHubViewProps {
  problems: KnowledgeProblemRecord[];
  course: string;
  accountId?: number;
  isAdmin?: boolean;
}

const CATEGORY_META: Record<
  string,
  { label: string; icon: string; badgeClass: string; color: string; desc: string }
> = {
  Python: {
    label: "Python & Data Science",
    icon: "bi-filetype-py",
    badgeClass: "bg-primary-subtle text-primary border-primary-subtle",
    color: "#2563eb",
    desc: "Core Python algorithms, Pandas vectorized operations, and feature transformations.",
  },
  DSA: {
    label: "Data Structures & Algorithms (DSA)",
    icon: "bi-diagram-3-fill",
    badgeClass: "bg-purple-subtle text-purple border-purple-subtle",
    color: "#7c3aed",
    desc: "Memory management, two-pointers, hash tables, linked lists, and tree structures.",
  },
  Mysql: {
    label: "MySQL Database & SQL",
    icon: "bi-database-fill-gear",
    badgeClass: "bg-info-subtle text-info border-info-subtle",
    color: "#0284c7",
    desc: "Complex window functions, running aggregations, top-K analytics, and indexing.",
  },
  PowerBi: {
    label: "Power BI & Business Intelligence",
    icon: "bi-bar-chart-fill",
    badgeClass: "bg-warning-subtle text-warning-emphasis border-warning-subtle",
    color: "#d97706",
    desc: "DAX formulas, time-intelligence calculations, and enterprise reporting models.",
  },
  Excel: {
    label: "Excel Advanced Analytics",
    icon: "bi-file-earmark-spreadsheet-fill",
    badgeClass: "bg-success-subtle text-success border-success-subtle",
    color: "#059669",
    desc: "Dynamic arrays, XLOOKUP nested matrices, and financial modeling equations.",
  },
  "Machine Learning": {
    label: "Machine Learning & AI",
    icon: "bi-cpu-fill",
    badgeClass: "bg-danger-subtle text-danger border-danger-subtle",
    color: "#dc2626",
    desc: "Cross-validation leak prevention, pipeline transformers, and gradient optimization.",
  },
};

const DEFAULT_CATEGORIES = ["Python", "DSA", "Mysql", "PowerBi", "Excel"];

function escapeHtml(str: string): string {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function highlightPython(code: string): string {
  if (!code) return "";
  const lines = code.split("\n");
  const highlightedLines = lines.map((line) => {
    let result = "";
    let i = 0;
    while (i < line.length) {
      // 1. Comment
      if (line[i] === "#") {
        result += '<span class="token comment">' + escapeHtml(line.slice(i)) + "</span>";
        break;
      }

      // 2. String
      if (line[i] === '"' || line[i] === "'") {
        const quote = line[i];
        let strEnd = i + 1;
        while (strEnd < line.length) {
          if (line[strEnd] === "\\") {
            strEnd += 2;
          } else if (line[strEnd] === quote) {
            strEnd++;
            break;
          } else {
            strEnd++;
          }
        }
        result += '<span class="token string">' + escapeHtml(line.slice(i, strEnd)) + "</span>";
        i = strEnd;
        continue;
      }

      // 3. Decorator
      if (line[i] === "@" && /[a-zA-Z_]/.test(line[i + 1] || "")) {
        let decEnd = i + 1;
        while (decEnd < line.length && /\w/.test(line[decEnd])) decEnd++;
        result += '<span class="token decorator">' + escapeHtml(line.slice(i, decEnd)) + "</span>";
        i = decEnd;
        continue;
      }

      // 4. Word (keyword, builtin, function, identifier)
      if (/[a-zA-Z_]/.test(line[i])) {
        let wordEnd = i;
        while (wordEnd < line.length && /\w/.test(line[wordEnd])) wordEnd++;
        const word = line.slice(i, wordEnd);

        const controlKws = new Set([
          "return", "if", "elif", "else", "for", "while", "try", "except",
          "finally", "raise", "with", "as", "yield", "pass", "break", "continue",
          "in", "is", "not", "and", "or",
        ]);
        const defKws = new Set([
          "def", "class", "import", "from", "async", "await", "global",
          "nonlocal", "lambda", "del", "assert",
        ]);
        const booleans = new Set(["True", "False", "None"]);
        const builtins = new Set([
          "int", "str", "float", "bool", "list", "dict", "set", "tuple",
          "len", "range", "print", "enumerate", "zip", "min", "max", "sum",
          "sorted", "open", "isinstance", "type", "super", "abs", "round",
          "map", "filter", "any", "all",
        ]);

        if (controlKws.has(word)) {
          result += '<span class="token keyword token-control">' + escapeHtml(word) + "</span>";
        } else if (defKws.has(word)) {
          result += '<span class="token keyword">' + escapeHtml(word) + "</span>";
        } else if (booleans.has(word)) {
          result += '<span class="token boolean">' + escapeHtml(word) + "</span>";
        } else if (builtins.has(word)) {
          result += '<span class="token builtin">' + escapeHtml(word) + "</span>";
        } else {
          let nextCharIdx = wordEnd;
          while (nextCharIdx < line.length && line[nextCharIdx] === " ") nextCharIdx++;
          if (line[nextCharIdx] === "(") {
            result += '<span class="token function">' + escapeHtml(word) + "</span>";
          } else {
            result += escapeHtml(word);
          }
        }
        i = wordEnd;
        continue;
      }

      // 5. Numbers
      if (/\d/.test(line[i])) {
        let numEnd = i;
        while (numEnd < line.length && /[\d.xXa-fA-FeE+-]/.test(line[numEnd])) numEnd++;
        result += '<span class="token number">' + escapeHtml(line.slice(i, numEnd)) + "</span>";
        i = numEnd;
        continue;
      }

      // 6. Brackets
      if ("()[]{}".includes(line[i])) {
        result += '<span class="token punctuation token-bracket">' + escapeHtml(line[i]) + "</span>";
        i++;
        continue;
      }

      // 7. Arrow operator ->
      if (line.slice(i, i + 2) === "->") {
        result += '<span class="token operator">-&gt;</span>';
        i += 2;
        continue;
      }

      // 8. Other operators
      if ("=+-*/%&|^~<>!".includes(line[i])) {
        let opEnd = i;
        while (opEnd < line.length && "=+-*/%&|^~<>!".includes(line[opEnd])) opEnd++;
        result += '<span class="token operator">' + escapeHtml(line.slice(i, opEnd)) + "</span>";
        i = opEnd;
        continue;
      }

      // 9. Other punctuation
      if (":,.;".includes(line[i])) {
        result += '<span class="token punctuation">' + escapeHtml(line[i]) + "</span>";
        i++;
        continue;
      }

      result += escapeHtml(line[i]);
      i++;
    }
    return result;
  });

  return highlightedLines.join("\n");
}

function formatTime(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return "00:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return (m < 10 ? "0" + m : m) + ":" + (s < 10 ? "0" + s : s);
}

export default function KnowledgeHubView({
  problems: initialProblems,
  course,
  isAdmin = false,
}: KnowledgeHubViewProps) {
  const [problemsList, setProblemsList] = useState<KnowledgeProblemRecord[]>(initialProblems);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Per-tile active question index
  const [tileIndices, setTileIndices] = useState<Record<string, number>>({});
  const [expandedSolutions, setExpandedSolutions] = useState<{ [key: number]: boolean }>({});
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [copiedSolutionId, setCopiedSolutionId] = useState<number | null>(null);

  // Add Question Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [modalCategory, setModalCategory] = useState("Python");
  const [formTitle, setFormTitle] = useState("");
  const [formDifficulty, setFormDifficulty] = useState("Medium");
  const [formCourse, setFormCourse] = useState("All Courses");
  const [formProblemStatement, setFormProblemStatement] = useState("");
  const [formPythonCode, setFormPythonCode] = useState("");
  const [formSolutionCode, setFormSolutionCode] = useState("");
  const [formSolutionLanguage, setFormSolutionLanguage] = useState("python");
  const [formExplanationText, setFormExplanationText] = useState("");
  const [formVideoUrl, setFormVideoUrl] = useState("");
  const [formVideoTitle, setFormVideoTitle] = useState("");
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Video Modal State
  const [activeVideo, setActiveVideo] = useState<KnowledgeProblemRecord | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [volume, setVolume] = useState<number>(100);
  const [currentSec, setCurrentSec] = useState<number>(0);
  const [totalDurationSec, setTotalDurationSec] = useState<number>(600);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [speedDropdownOpen, setSpeedDropdownOpen] = useState<boolean>(false);

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const playerContainerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Discover all unique categories dynamically
  const dynamicCategories = Array.from(new Set(problemsList.map((p) => p.category)));
  const allCategories = Array.from(new Set([...DEFAULT_CATEGORIES, ...dynamicCategories]));

  const toggleSolution = (id: number) => {
    setExpandedSolutions((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const copyCode = (id: number, code: string) => {
    if (typeof window !== "undefined" && navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(code).then(() => {
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 2000);
      });
    }
  };

  const copySolutionCode = (id: number, code: string) => {
    if (typeof window !== "undefined" && navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(code).then(() => {
        setCopiedSolutionId(id);
        setTimeout(() => setCopiedSolutionId(null), 2000);
      });
    }
  };

  // Video Player postMessage command helper
  const sendCommand = (func: string, args: any[] = []) => {
    if (iframeRef.current && iframeRef.current.contentWindow) {
      try {
        iframeRef.current.contentWindow.postMessage(
          JSON.stringify({
            event: "command",
            func: func,
            args: args,
          }),
          "*"
        );
      } catch {}
    }
  };

  const openVideo = (problem: KnowledgeProblemRecord) => {
    setActiveVideo(problem);
    setIsPlaying(true);
    setCurrentSec(0);
    if (problem.video_duration) {
      const parts = problem.video_duration.split(":");
      if (parts.length === 2) {
        setTotalDurationSec(parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10));
      }
    } else {
      setTotalDurationSec(600);
    }
    document.body.classList.add("modal-open");
  };

  const closeVideo = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    sendCommand("pauseVideo");
    setActiveVideo(null);
    setIsPlaying(false);
    setCurrentSec(0);
    document.body.classList.remove("modal-open");
  };

  const togglePlayPause = () => {
    if (isPlaying) {
      sendCommand("pauseVideo");
      setIsPlaying(false);
    } else {
      sendCommand("playVideo");
      setIsPlaying(true);
    }
  };

  const handleRewind = () => {
    const next = Math.max(0, currentSec - 10);
    setCurrentSec(next);
    sendCommand("seekTo", [next, true]);
  };

  const handleForward = () => {
    const next = Math.min(totalDurationSec, currentSec + 10);
    setCurrentSec(next);
    sendCommand("seekTo", [next, true]);
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (totalDurationSec <= 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const pct = Math.max(0, Math.min(1, clickX / rect.width));
    const next = pct * totalDurationSec;
    setCurrentSec(next);
    sendCommand("seekTo", [next, true]);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value, 10);
    setVolume(val);
    sendCommand("setVolume", [val]);
    if (val === 0) {
      setIsMuted(true);
      sendCommand("mute");
    } else {
      setIsMuted(false);
      sendCommand("unMute");
    }
  };

  const toggleMute = () => {
    if (isMuted) {
      setIsMuted(false);
      sendCommand("unMute");
      sendCommand("setVolume", [volume]);
    } else {
      setIsMuted(true);
      sendCommand("mute");
    }
  };

  const changeSpeed = (speed: number) => {
    setPlaybackSpeed(speed);
    sendCommand("setPlaybackRate", [speed]);
    setSpeedDropdownOpen(false);
  };

  const toggleFullscreen = () => {
    if (!playerContainerRef.current) return;
    if (!document.fullscreenElement) {
      playerContainerRef.current.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  useEffect(() => {
    if (activeVideo && isPlaying) {
      timerRef.current = setInterval(() => {
        setCurrentSec((prev) => {
          if (prev >= totalDurationSec) {
            setIsPlaying(false);
            return totalDurationSec;
          }
          return prev + 1;
        });
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [activeVideo, isPlaying, totalDurationSec]);

  // Next / Previous Navigation Helpers per Tile
  const handlePrevQuestion = (category: string) => {
    setTileIndices((prev) => ({
      ...prev,
      [category]: Math.max(0, (prev[category] || 0) - 1),
    }));
  };

  const handleNextQuestion = (category: string, total: number) => {
    setTileIndices((prev) => ({
      ...prev,
      [category]: Math.min(total - 1, (prev[category] || 0) + 1),
    }));
  };

  const handleJumpQuestion = (category: string, index: number) => {
    setTileIndices((prev) => ({
      ...prev,
      [category]: index,
    }));
  };

  // Open Add Question Modal
  const openAddModal = (cat: string) => {
    setModalCategory(cat);
    setFormTitle("");
    setFormDifficulty("Medium");
    setFormCourse(course || "Data Science & Machine Learning");
    setFormProblemStatement("");
    setFormPythonCode("");
    setFormSolutionCode("");
    setFormSolutionLanguage(
      cat.toLowerCase() === "mysql"
        ? "sql"
        : cat.toLowerCase() === "powerbi"
        ? "dax"
        : cat.toLowerCase() === "excel"
        ? "excel"
        : "python"
    );
    setFormExplanationText("");
    setFormVideoUrl("");
    setFormVideoTitle("");
    setFormError(null);
    setIsAddModalOpen(true);
  };

  // Submit New Question to MongoDB + SQLite
  const handleAddQuestionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formProblemStatement.trim() || !formSolutionCode.trim() || !formExplanationText.trim()) {
      setFormError("Please fill out all required fields (Title, Problem Statement, Solution Code, and Walkthrough).");
      return;
    }

    setFormLoading(true);
    setFormError(null);

    try {
      const payload = {
        title: formTitle.trim(),
        category: modalCategory,
        course: formCourse,
        difficulty: formDifficulty,
        problem_statement: formProblemStatement.trim(),
        python_code: formPythonCode.trim() || null,
        solution_code: formSolutionCode.trim(),
        solution_language: formSolutionLanguage,
        explanation_text: formExplanationText.trim(),
        video_url: formVideoUrl.trim() || null,
        video_title: formVideoTitle.trim() || null,
        video_duration: "10:00",
      };

      const res = await fetch(withBasePath("/api/admin/competitions"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Failed to add new question.");
        setFormLoading(false);
        return;
      }

      const newRecord: KnowledgeProblemRecord = {
        id: data.id || Date.now(),
        title: payload.title,
        category: payload.category,
        course: payload.course,
        difficulty: payload.difficulty,
        problem_statement: payload.problem_statement,
        constraints: null,
        sample_input_output: null,
        solution_code: payload.solution_code,
        solution_language: payload.solution_language,
        complexity_analysis: null,
        explanation_text: payload.explanation_text,
        video_url: payload.video_url,
        video_title: payload.video_title,
        video_duration: "10:00",
        created_at: new Date().toISOString(),
        created_by_id: null,
        python_code: payload.python_code,
      };

      setProblemsList((prev) => [...prev, newRecord]);

      // Count existing problems in this category and navigate to the newly added question
      const existingInCat = problemsList.filter((p) => p.category.toLowerCase() === modalCategory.toLowerCase());
      setTileIndices((prev) => ({
        ...prev,
        [modalCategory]: existingInCat.length,
      }));

      setIsAddModalOpen(false);
      setToastMessage(`Question successfully added to "${modalCategory}" tile!`);
      setTimeout(() => setToastMessage(null), 4000);
    } catch {
      setFormError("A network error occurred while publishing the question.");
    } finally {
      setFormLoading(false);
    }
  };

  const getEmbedUrl = (problem: KnowledgeProblemRecord | null) => {
    if (!problem || !problem.video_url) return "";
    let videoId = "";
    const match = problem.video_url.match(/(?:embed\/|watch\?v=|youtu\.be\/|shorts\/)([a-zA-Z0-9_-]{11})/);
    if (match) videoId = match[1];

    if (videoId) {
      const origin = typeof window !== "undefined" ? encodeURIComponent(window.location.origin) : "";
      return `https://www.youtube.com/embed/${videoId}?autoplay=1&controls=0&disablekb=1&enablejsapi=1&fs=0&iv_load_policy=3&modestbranding=1&rel=0&showinfo=0&playsinline=1&origin=${origin}`;
    }
    const sep = problem.video_url.includes("?") ? "&" : "?";
    return problem.video_url + sep + "autoplay=1&controls=0&modestbranding=1&rel=0&enablejsapi=1";
  };

  // Filter problems across all tiles based on Search & Difficulty
  const filteredProblems = problemsList.filter((p) => {
    const matchDiff =
      selectedDifficulty === "All" || p.difficulty.toLowerCase() === selectedDifficulty.toLowerCase();
    const q = searchQuery.trim().toLowerCase();
    const matchSearch =
      !q ||
      p.title.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.problem_statement.toLowerCase().includes(q);
    return matchDiff && matchSearch;
  });

  // Determine active category tiles to display
  const activeTileCategories = allCategories.filter((cat) => {
    if (selectedCategory !== "All" && selectedCategory.toLowerCase() !== cat.toLowerCase()) {
      return false;
    }
    // If a search query is active, only show tiles that contain matching questions
    if (searchQuery.trim()) {
      const hasMatch = filteredProblems.some((p) => p.category.toLowerCase() === cat.toLowerCase());
      return hasMatch;
    }
    return true;
  });

  const progressPct =
    totalDurationSec > 0 ? Math.min(100, Math.max(0, (currentSec / totalDurationSec) * 100)) : 0;

  return (
    <div>
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className="position-fixed top-0 end-0 p-3"
          style={{ zIndex: 1080, marginTop: "70px" }}
        >
          <div className="alert alert-success shadow-lg border-0 rounded-4 d-flex align-items-center gap-2 py-3 px-4">
            <i className="bi bi-check-circle-fill fs-5 text-success"></i>
            <span className="fw-semibold small">{toastMessage}</span>
          </div>
        </div>
      )}

      {/* Page Header */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3 mb-4">
        <div>
          <div className="d-flex align-items-center gap-2 mb-1">
            <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-2.5 py-1 fw-semibold">
              <i className="bi bi-lightbulb-fill me-1"></i> Academic Portal
            </span>
            <span className="badge bg-light text-secondary border px-2.5 py-1">{course}</span>
          </div>
          <h1 className="h3 fw-bold text-dark mb-1">Knowledge Hub &amp; Interview Deep Dives</h1>
          <p className="text-muted mb-0">
            Topic tiles with verified challenge questions, Next/Previous controls, interactive solutions, and mentor walkthroughs.
          </p>
        </div>
        <div className="d-flex align-items-center gap-2">
          <button
            type="button"
            className="btn btn-primary-datadrix d-inline-flex align-items-center gap-2"
            onClick={() => openAddModal("Python")}
          >
            <i className="bi bi-plus-circle-fill"></i>
            <span>Add Question</span>
          </button>
          <Link href="/dashboard" className="btn btn-secondary-datadrix">
            <i className="bi bi-arrow-left me-1"></i> Dashboard
          </Link>
        </div>
      </div>

      {/* Knowledge Hub Quick Stats Bar */}
      <div className="row g-3 mb-4" id="knowledgeHeroStats">
        <div className="col-6 col-md-3">
          <div className="card border shadow-sm rounded-4 p-3 bg-white h-100">
            <div className="d-flex align-items-center gap-3">
              <div
                className="rounded-3 p-2 bg-primary-subtle text-primary fs-4 d-flex align-items-center justify-content-center flex-shrink-0"
                style={{ width: "44px", height: "44px" }}
              >
                <i className="bi bi-collection-play-fill"></i>
              </div>
              <div className="overflow-hidden min-w-0">
                <div className="text-muted small fw-medium text-nowrap">Curated Questions</div>
                <div className="fw-bold text-dark text-nowrap hero-stat-value" style={{ fontSize: "18px" }}>
                  {problemsList.length} Challenges
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="card border shadow-sm rounded-4 p-3 bg-white h-100">
            <div className="d-flex align-items-center gap-3">
              <div
                className="rounded-3 p-2 bg-success-subtle text-success fs-4 d-flex align-items-center justify-content-center flex-shrink-0"
                style={{ width: "44px", height: "44px" }}
              >
                <i className="bi bi-check2-circle"></i>
              </div>
              <div className="overflow-hidden min-w-0">
                <div className="text-muted small fw-medium text-nowrap">Solutions Included</div>
                <div className="fw-bold text-dark text-nowrap hero-stat-value" style={{ fontSize: "18px" }}>
                  100% Verified
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="card border shadow-sm rounded-4 p-3 bg-white h-100">
            <div className="d-flex align-items-center gap-3">
              <div
                className="rounded-3 p-2 bg-danger-subtle text-danger fs-4 d-flex align-items-center justify-content-center flex-shrink-0"
                style={{ width: "44px", height: "44px" }}
              >
                <i className="bi bi-play-circle-fill"></i>
              </div>
              <div className="overflow-hidden min-w-0">
                <div className="text-muted small fw-medium text-nowrap">Video Explanations</div>
                <div className="fw-bold text-dark text-nowrap hero-stat-value" style={{ fontSize: "18px" }}>
                  Walkthrough
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="card border shadow-sm rounded-4 p-3 bg-white h-100">
            <div className="d-flex align-items-center gap-3">
              <div
                className="rounded-3 p-2 bg-info-subtle text-info fs-4 d-flex align-items-center justify-content-center flex-shrink-0"
                style={{ width: "44px", height: "44px" }}
              >
                <i className="bi bi-grid-3x3-gap-fill"></i>
              </div>
              <div className="overflow-hidden min-w-0">
                <div className="text-muted small fw-medium text-nowrap">Subject Tiles</div>
                <div className="fw-bold text-dark text-nowrap hero-stat-value" style={{ fontSize: "18px" }}>
                  {allCategories.length} Topics
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Category Filter Pills Bar */}
      <div className="card border shadow-sm rounded-4 p-3 mb-4 bg-white" id="knowledgeFilterBar">
        <div className="d-flex flex-column gap-3">
          {/* Category Navigation Pills */}
          <div className="d-flex align-items-center gap-2 overflow-x-auto pb-1 category-scroll-container">
            <span className="text-muted small fw-semibold me-2 d-none d-lg-inline flex-shrink-0">
              <i className="bi bi-filter me-1"></i>Focus Tile:
            </span>
            <button
              type="button"
              onClick={() => setSelectedCategory("All")}
              className={`category-pill flex-shrink-0 ${
                selectedCategory === "All" ? "active category-pill-active" : "category-pill-inactive"
              }`}
            >
              All Tiles
            </button>
            {allCategories.map((cat) => {
              const meta = CATEGORY_META[cat];
              const count = problemsList.filter(
                (p) => p.category.toLowerCase() === cat.toLowerCase()
              ).length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`category-pill flex-shrink-0 ${
                    selectedCategory === cat ? "active category-pill-active" : "category-pill-inactive"
                  }`}
                >
                  <i className={`bi ${meta?.icon || "bi-tag-fill"} me-1`}></i>
                  {cat} ({count})
                </button>
              );
            })}
          </div>

          {/* Live Search & Difficulty Filter Controls */}
          <div className="row g-2 align-items-center pt-2 border-top">
            <div className="col-md-7">
              <div className="input-group">
                <span className="input-group-text bg-light border-end-0 text-muted">
                  <i className="bi bi-search"></i>
                </span>
                <input
                  ref={searchInputRef}
                  type="text"
                  id="knowledgeSearchInput"
                  className="form-control bg-light border-start-0"
                  placeholder="Search questions across tiles (e.g. hash map, window functions, XLOOKUP, LRU)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
            <div className="col-md-5 d-flex justify-content-md-end align-items-center gap-2 flex-wrap">
              {/* Difficulty Filter Segmented Control */}
              <div className="difficulty-segmented-control" role="group" aria-label="Difficulty Filter">
                <button
                  type="button"
                  onClick={() => setSelectedDifficulty("All")}
                  className={`difficulty-pill diff-all ${selectedDifficulty === "All" ? "active" : ""}`}
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDifficulty("Easy")}
                  className={`difficulty-pill diff-easy ${selectedDifficulty === "Easy" ? "active" : ""}`}
                >
                  <span className="diff-dot dot-easy"></span>Easy
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDifficulty("Medium")}
                  className={`difficulty-pill diff-medium ${selectedDifficulty === "Medium" ? "active" : ""}`}
                >
                  <span className="diff-dot dot-medium"></span>Medium
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDifficulty("Hard")}
                  className={`difficulty-pill diff-hard ${selectedDifficulty === "Hard" ? "active" : ""}`}
                >
                  <span className="diff-dot dot-hard"></span>Hard
                </button>
              </div>

              {searchQuery && (
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary"
                  id="clearSearchBtn"
                  onClick={() => {
                    setSearchQuery("");
                    searchInputRef.current?.focus();
                  }}
                >
                  <i className="bi bi-x-circle me-1"></i> Clear
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* TILES CONTAINER: ONE DEDICATED TILE PER CATEGORY WITH MULTIPLE QUESTIONS */}
      {/* ========================================================================= */}
      <div id="problemsWrapper" className="d-flex flex-column gap-4 mb-5">
        {activeTileCategories.length > 0 ? (
          activeTileCategories.map((category) => {
            const meta = CATEGORY_META[category] || {
              label: category,
              icon: "bi-journal-code",
              badgeClass: "bg-primary-subtle text-primary border-primary-subtle",
              color: "#2563eb",
              desc: `Curated challenge questions and solutions for ${category}.`,
            };

            const catProblems = filteredProblems.filter(
              (p) => p.category.toLowerCase() === category.toLowerCase()
            );

            const totalInCat = catProblems.length;
            const currentQIndex = Math.min(
              Math.max(0, tileIndices[category] || 0),
              Math.max(0, totalInCat - 1)
            );
            const currentProblem = catProblems[currentQIndex] as KnowledgeProblemRecord | undefined;

            const isExpanded = currentProblem ? Boolean(expandedSolutions[currentProblem.id]) : false;
            const isCopied = currentProblem ? copiedId === currentProblem.id : false;
            const isSolutionCopied = currentProblem ? copiedSolutionId === currentProblem.id : false;

            return (
              <div
                key={category}
                className="tile-card-wrapper overflow-hidden"
                id={`tile-${category.toLowerCase().replace(/[^a-z0-9]/g, "-")}`}
              >
                {/* 1. TILE HEADER */}
                <div className="tile-header-strip p-3.5 px-4 d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3">
                  <div className="d-flex align-items-center gap-3">
                    <div
                      className="rounded-3 d-flex align-items-center justify-content-center text-white flex-shrink-0 shadow-sm"
                      style={{
                        width: "44px",
                        height: "44px",
                        backgroundColor: meta.color,
                        fontSize: "1.35rem",
                      }}
                    >
                      <i className={`bi ${meta.icon}`}></i>
                    </div>
                    <div>
                      <div className="d-flex align-items-center gap-2 flex-wrap">
                        <h2 className="h5 fw-bold text-dark mb-0">{meta.label}</h2>
                        <span className={`badge ${meta.badgeClass} px-2.5 py-1`}>
                          {totalInCat} {totalInCat === 1 ? "Question" : "Questions"}
                        </span>
                      </div>
                      <p className="text-muted small mb-0 mt-0.5 d-none d-sm-block">{meta.desc}</p>
                    </div>
                  </div>

                  {/* Tile Top Controls: Current Question Info + Add Question Button */}
                  <div className="d-flex align-items-center gap-2 flex-wrap">
                    {currentProblem && (
                      <>
                        <span className="badge bg-light text-secondary border font-monospace px-2.5 py-1">
                          {`#KH-${String(currentProblem.id).padStart(3, "0")}`}
                        </span>
                        {currentProblem.difficulty.toLowerCase() === "easy" ? (
                          <span className="badge bg-success-subtle text-success border border-success-subtle px-2.5 py-1">
                            <i className="bi bi-check2 me-1"></i>Easy
                          </span>
                        ) : currentProblem.difficulty.toLowerCase() === "medium" ? (
                          <span className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle px-2.5 py-1">
                            <i className="bi bi-star-half me-1"></i>Medium
                          </span>
                        ) : (
                          <span className="badge bg-danger-subtle text-danger border border-danger-subtle px-2.5 py-1">
                            <i className="bi bi-fire me-1"></i>Hard
                          </span>
                        )}
                      </>
                    )}

                    <button
                      type="button"
                      className="btn btn-outline-primary btn-sm rounded-pill px-3 py-1 d-inline-flex align-items-center gap-1.5 fw-semibold"
                      onClick={() => openAddModal(category)}
                      title={`Add another question to ${meta.label}`}
                    >
                      <i className="bi bi-plus-lg"></i>
                      <span>Add Question</span>
                    </button>
                  </div>
                </div>

                {/* 2. TILE QUESTION CONTENT */}
                <div className="card-body p-4">
                  {currentProblem ? (
                    <div>
                      {/* Question Subheader Strip */}
                      <div className="d-flex justify-content-between align-items-center gap-2 mb-2">
                        <span className="text-muted small fw-semibold">
                          <i className="bi bi-patch-question-fill text-primary me-1"></i>
                          Question {currentQIndex + 1} of {totalInCat}
                        </span>
                        {currentProblem.video_url && (
                          <span className="text-muted small d-inline-flex align-items-center gap-1">
                            <i className="bi bi-camera-video me-1 text-danger"></i>Video Walkthrough
                          </span>
                        )}
                      </div>

                      <h3 className="h5 fw-bold text-dark mb-3">{currentProblem.title}</h3>

                      {/* Problem Statement */}
                      <div
                        className="problem-statement-text text-secondary mb-3"
                        style={{ whiteSpace: "pre-line", lineHeight: 1.65, fontSize: "0.95rem" }}
                      >
                        {currentProblem.problem_statement}
                      </div>

                      {/* Code Box Canvas (VS Code Pylance Dark Editor) */}
                      <div className="mb-4">
                        <div className="card border-0 rounded-3 overflow-hidden shadow-sm pylance-editor-card">
                          <div className="d-flex justify-content-between align-items-center px-3 py-2 border-bottom pylance-header">
                            <span className="small text-white-50 font-monospace">
                              <i className="bi bi-terminal-fill me-1 text-primary"></i>
                              {category} Code Playground
                            </span>
                            <button
                              type="button"
                              className={`btn btn-sm d-inline-flex align-items-center gap-1.5 py-1 px-2.5 btn-copy-code btn-pylance-copy ${
                                isCopied ? "btn-success text-white" : ""
                              }`}
                              style={{ fontSize: "0.78rem" }}
                              onClick={() =>
                                copyCode(
                                  currentProblem.id,
                                  currentProblem.python_code ||
                                    currentProblem.sample_input_output ||
                                    "# Code snippet for " + currentProblem.title
                                )
                              }
                            >
                              <i className={isCopied ? "bi bi-check2 text-white" : "bi bi-clipboard"}></i>
                              <span className="copy-text">{isCopied ? "Copied!" : "Copy Code"}</span>
                            </button>
                          </div>
                          <div className="p-3 pylance-canvas position-relative">
                            <pre
                              className="m-0 font-monospace pylance-pre"
                              style={{ tabSize: 4, whiteSpace: "pre", overflowX: "auto" }}
                            >
                              <code
                                className="language-python"
                                dangerouslySetInnerHTML={{
                                  __html: highlightPython(
                                    currentProblem.python_code ||
                                      currentProblem.sample_input_output ||
                                      "# Code will be loaded here"
                                  ),
                                }}
                              />
                            </pre>
                          </div>
                        </div>
                      </div>

                      {/* Action Buttons Bar: View Solution & Watch Video */}
                      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-2 border-top">
                        <div className="d-flex flex-wrap align-items-center gap-2">
                          <button
                            type="button"
                            className={`btn btn-outline-primary d-inline-flex align-items-center gap-2 btn-toggle-solution ${
                              isExpanded ? "active" : ""
                            }`}
                            onClick={() => toggleSolution(currentProblem.id)}
                            title="Toggle verified solution code and approach"
                          >
                            <i className="bi bi-code-slash"></i>
                            <span className="btn-text">
                              {isExpanded ? "Hide Solution" : "View Solution"}
                            </span>
                          </button>

                          {currentProblem.video_url && (
                            <button
                              type="button"
                              className="btn btn-primary-datadrix d-inline-flex align-items-center gap-2 btn-open-video"
                              onClick={() => openVideo(currentProblem)}
                              title="Watch mentor step-by-step video walkthrough"
                            >
                              <svg
                                className="btn-video-outline-icon"
                                width="15"
                                height="15"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <polygon points="6 3 20 12 6 21 6 3"></polygon>
                              </svg>
                              <span>Watch Video</span>
                            </button>
                          )}

                          {/* Navigation Buttons: Directly to the right of Watch Video */}
                          <div className="d-inline-flex align-items-center gap-2 ms-sm-2">
                            <button
                              type="button"
                              className="btn btn-outline-secondary d-inline-flex align-items-center gap-1.5 px-3 py-1.5 fw-semibold"
                              style={{ borderRadius: "50rem", fontSize: "0.85rem" }}
                              disabled={currentQIndex === 0}
                              onClick={() => handlePrevQuestion(category)}
                              title="Previous question"
                            >
                              <i className="bi bi-chevron-left"></i>
                              <span>Previous</span>
                            </button>

                            <button
                              type="button"
                              className="btn btn-primary-datadrix d-inline-flex align-items-center gap-1.5 px-3.5 py-1.5 fw-semibold"
                              style={{ borderRadius: "50rem", fontSize: "0.85rem" }}
                              disabled={totalInCat <= 1 || currentQIndex >= totalInCat - 1}
                              onClick={() => handleNextQuestion(category, totalInCat)}
                              title="Next question"
                            >
                              <span>Next</span>
                              <i className="bi bi-chevron-right"></i>
                            </button>
                          </div>
                        </div>

                        {/* Question counter & direct jump pills */}
                        <div className="d-flex align-items-center gap-2">
                          <span className="badge bg-light text-secondary border px-2.5 py-1.5 font-monospace" style={{ fontSize: "0.8rem" }}>
                            Question {currentQIndex + 1} of {totalInCat}
                          </span>
                          {totalInCat > 1 && (
                            <div className="d-flex align-items-center gap-1">
                              {catProblems.map((_, idx) => (
                                <button
                                  key={idx}
                                  type="button"
                                  className={`btn btn-sm p-0 rounded-circle d-inline-flex align-items-center justify-content-center ${
                                    idx === currentQIndex
                                      ? "btn-primary-datadrix text-white fw-bold shadow-xs"
                                      : "btn-outline-secondary border text-muted"
                                  }`}
                                  style={{ width: "26px", height: "26px", fontSize: "0.75rem" }}
                                  onClick={() => handleJumpQuestion(category, idx)}
                                  title={`Jump to Question ${idx + 1}`}
                                >
                                  {idx + 1}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Collapsible Solution Drawer */}
                      {isExpanded && (
                        <div className="mt-3" id={`solutionCollapse-${currentProblem.id}`}>
                          <div
                            className="card border rounded-3 overflow-hidden solution-card shadow-sm"
                            style={{ backgroundColor: "#ffffff", borderColor: "#e2e8f0" }}
                          >
                            <div
                              className="d-flex justify-content-between align-items-center px-3 py-2 border-bottom"
                              style={{ backgroundColor: "#f8fafc", borderColor: "#e2e8f0" }}
                            >
                              <span className="small fw-semibold text-dark">
                                <i className="bi bi-check2-circle text-success me-1"></i> Verified Solution
                              </span>
                              <button
                                type="button"
                                className={`btn btn-sm d-inline-flex align-items-center gap-1.5 py-1 px-2.5 btn-copy-code ${
                                  isSolutionCopied ? "btn-success text-white" : "btn-outline-secondary"
                                }`}
                                style={{ fontSize: "0.78rem" }}
                                onClick={() => copySolutionCode(currentProblem.id, currentProblem.solution_code)}
                              >
                                <i className={isSolutionCopied ? "bi bi-check2 text-white" : "bi bi-clipboard"}></i>
                                <span className="copy-text">
                                  {isSolutionCopied ? "Copied!" : "Copy Code"}
                                </span>
                              </button>
                            </div>

                            <div className="p-3 bg-white solution-canvas position-relative">
                              <pre
                                className="m-0 font-monospace"
                                style={{
                                  tabSize: 4,
                                  whiteSpace: "pre",
                                  overflowX: "auto",
                                  backgroundColor: "#ffffff",
                                  fontSize: "0.885rem",
                                  lineHeight: 1.65,
                                  color: "#0f172a",
                                }}
                              >
                                <code
                                  className="language-python"
                                  style={{ color: "#0f172a", backgroundColor: "transparent" }}
                                  dangerouslySetInnerHTML={{
                                    __html: highlightPython(currentProblem.solution_code),
                                  }}
                                />
                              </pre>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-5">
                      <div className="mb-2 text-muted fs-1">
                        <i className="bi bi-journal-plus"></i>
                      </div>
                      <h4 className="h6 fw-bold text-dark mb-1">No Questions Under This Tile Yet</h4>
                      <p className="text-muted small mb-3">
                        Be the first to add a practice challenge question to this topic tile.
                      </p>
                      <button
                        type="button"
                        className="btn btn-primary-datadrix btn-sm px-3"
                        onClick={() => openAddModal(category)}
                      >
                        <i className="bi bi-plus-circle me-1"></i> Add First Question
                      </button>
                    </div>
                  )}
                </div>

                {/* 3. TILE FOOTER: PREVIOUS / NEXT QUESTION BUTTONS & JUMP CONTROLS */}
                {totalInCat > 0 && (
                  <div className="tile-footer-bar p-3 px-4 d-flex flex-column flex-sm-row justify-content-between align-items-center gap-3">
                    {/* Previous Button */}
                    <button
                      type="button"
                      className="btn btn-outline-secondary btn-tile-nav shadow-xs"
                      disabled={currentQIndex === 0}
                      onClick={() => handlePrevQuestion(category)}
                      title="Navigate to previous question under this tile"
                    >
                      <i className="bi bi-chevron-left"></i>
                      <span>Previous Question</span>
                    </button>

                    {/* Quick Question Select Indicator */}
                    <div className="d-flex align-items-center gap-2 flex-wrap justify-content-center">
                      <span className="text-muted small fw-semibold">
                        Question <strong className="text-dark">{currentQIndex + 1}</strong> of{" "}
                        <strong className="text-dark">{totalInCat}</strong>
                      </span>
                      {totalInCat > 1 && (
                        <div className="d-flex align-items-center gap-1 ms-1">
                          {catProblems.map((_, idx) => (
                            <button
                              key={idx}
                              type="button"
                              className={`tile-q-btn border ${
                                idx === currentQIndex
                                  ? "btn-primary-datadrix text-white shadow-xs border-primary"
                                  : "btn-light text-secondary border"
                              }`}
                              onClick={() => handleJumpQuestion(category, idx)}
                              title={`Jump directly to Question ${idx + 1}`}
                            >
                              {idx + 1}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Next Button & Add Question CTA */}
                    <div className="d-flex align-items-center gap-2">
                      <button
                        type="button"
                        className="btn btn-primary-datadrix btn-tile-nav shadow-xs"
                        disabled={currentQIndex >= totalInCat - 1}
                        onClick={() => handleNextQuestion(category, totalInCat)}
                        title="Navigate to next question under this tile"
                      >
                        <span>Next Question</span>
                        <i className="bi bi-chevron-right"></i>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="card border shadow-sm rounded-4 p-5 text-center bg-white mb-5">
            <div className="mb-3 text-muted display-4">
              <i className="bi bi-journal-x"></i>
            </div>
            <h2 className="h5 fw-bold text-dark mb-1">No Challenges Found</h2>
            <p className="text-muted mb-3">No problems match your selected category or search filter.</p>
            <button
              type="button"
              className="btn btn-primary-datadrix"
              onClick={() => {
                setSelectedCategory("All");
                setSelectedDifficulty("All");
                setSearchQuery("");
              }}
            >
              <i className="bi bi-arrow-counterclockwise me-1"></i> Reset Filters
            </button>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* ADD QUESTION MODAL (DYNAMICALLY ADDS MULTIPLE QUESTIONS UNDER ANY TILE)  */}
      {/* ========================================================================= */}
      {isAddModalOpen && (
        <div
          className="modal fade show d-block modal-backdrop-blur"
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget && !formLoading) setIsAddModalOpen(false);
          }}
        >
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
              {/* Modal Header */}
              <div className="modal-header border-bottom py-3 px-4 bg-light d-flex justify-content-between align-items-center">
                <div className="d-flex align-items-center gap-2">
                  <div className="rounded-circle bg-primary text-white p-2 d-flex align-items-center justify-content-center" style={{ width: "36px", height: "36px" }}>
                    <i className="bi bi-plus-lg fw-bold"></i>
                  </div>
                  <div>
                    <h5 className="modal-title fw-bold text-dark mb-0">
                      Add Question to &quot;{modalCategory}&quot; Tile
                    </h5>
                    <small className="text-muted">
                      Published questions will appear directly in this tile with Next / Previous navigation.
                    </small>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-close"
                  disabled={formLoading}
                  onClick={() => setIsAddModalOpen(false)}
                ></button>
              </div>

              {/* Modal Body Form */}
              <form onSubmit={handleAddQuestionSubmit}>
                <div className="modal-body p-4" style={{ maxHeight: "70vh", overflowY: "auto" }}>
                  {formError && (
                    <div className="alert alert-danger py-2.5 px-3 small rounded-3 mb-3 d-flex align-items-center">
                      <i className="bi bi-exclamation-triangle-fill me-2 fs-6 flex-shrink-0"></i>
                      <div>{formError}</div>
                    </div>
                  )}

                  <div className="row g-3 mb-3">
                    <div className="col-md-8">
                      <label className="form-label small fw-semibold text-dark">
                        Question Title <span className="text-danger">*</span>
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. Longest Substring Without Repeating Characters"
                        value={formTitle}
                        onChange={(e) => setFormTitle(e.target.value)}
                        required
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small fw-semibold text-dark">
                        Tile Category <span className="text-danger">*</span>
                      </label>
                      <select
                        className="form-select"
                        value={modalCategory}
                        onChange={(e) => setModalCategory(e.target.value)}
                        required
                      >
                        {allCategories.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="row g-3 mb-3">
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold text-dark">
                        Difficulty Level <span className="text-danger">*</span>
                      </label>
                      <select
                        className="form-select"
                        value={formDifficulty}
                        onChange={(e) => setFormDifficulty(e.target.value)}
                        required
                      >
                        <option value="Easy">Easy</option>
                        <option value="Medium">Medium</option>
                        <option value="Hard">Hard</option>
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold text-dark">
                        Enrolled Track / Course
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        value={formCourse}
                        onChange={(e) => setFormCourse(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-semibold text-dark">
                      Problem Statement &amp; Requirements <span className="text-danger">*</span>
                    </label>
                    <textarea
                      className="form-control font-monospace"
                      rows={4}
                      placeholder="Describe the challenge statement, constraints, and business context..."
                      value={formProblemStatement}
                      onChange={(e) => setFormProblemStatement(e.target.value)}
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-semibold text-dark">
                      Starter / Playground Code (Optional)
                    </label>
                    <textarea
                      className="form-control font-monospace"
                      rows={3}
                      placeholder="# def solution_template(): pass"
                      value={formPythonCode}
                      onChange={(e) => setFormPythonCode(e.target.value)}
                    />
                  </div>

                  <div className="row g-3 mb-3">
                    <div className="col-md-8">
                      <label className="form-label small fw-semibold text-dark">
                        Verified Solution Code <span className="text-danger">*</span>
                      </label>
                    </div>
                    <div className="col-md-4">
                      <select
                        className="form-select form-select-sm"
                        value={formSolutionLanguage}
                        onChange={(e) => setFormSolutionLanguage(e.target.value)}
                      >
                        <option value="python">Python 3</option>
                        <option value="sql">SQL</option>
                        <option value="dax">DAX</option>
                        <option value="excel">Excel Formula</option>
                      </select>
                    </div>
                  </div>
                  <div className="mb-3">
                    <textarea
                      className="form-control font-monospace"
                      rows={5}
                      placeholder="Paste the optimal, production-ready solution code here..."
                      value={formSolutionCode}
                      onChange={(e) => setFormSolutionCode(e.target.value)}
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-semibold text-dark">
                      Mentor Step-by-Step Walkthrough &amp; Explanation <span className="text-danger">*</span>
                    </label>
                    <textarea
                      className="form-control"
                      rows={3}
                      placeholder="Detailed explanation of the approach, algorithmic intuition, and time/space complexity..."
                      value={formExplanationText}
                      onChange={(e) => setFormExplanationText(e.target.value)}
                      required
                    />
                  </div>

                  <div className="row g-3 mb-2">
                    <div className="col-md-8">
                      <label className="form-label small fw-semibold text-dark">
                        YouTube Video Walkthrough URL (Optional)
                      </label>
                      <input
                        type="url"
                        className="form-control"
                        placeholder="https://www.youtube.com/watch?v=..."
                        value={formVideoUrl}
                        onChange={(e) => setFormVideoUrl(e.target.value)}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small fw-semibold text-dark">
                        Video Title (Optional)
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. Masterclass Video"
                        value={formVideoTitle}
                        onChange={(e) => setFormVideoTitle(e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                {/* Modal Footer */}
                <div className="modal-footer border-top bg-light py-2.5 px-4 d-flex justify-content-between">
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm px-3"
                    disabled={formLoading}
                    onClick={() => setIsAddModalOpen(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary-datadrix btn-sm px-4 fw-semibold"
                    disabled={formLoading}
                  >
                    {formLoading ? (
                      <span>
                        <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                        Saving to {modalCategory}...
                      </span>
                    ) : (
                      <span>
                        <i className="bi bi-cloud-arrow-up-fill me-1.5"></i>
                        Publish Question to {modalCategory}
                      </span>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* CENTERED CINEMA VIDEO PLAYER MODAL (OPENS EXACTLY IN CENTER OF SCREEN) */}
      {/* ========================================================================= */}
      <div
        className={`modal fade ${activeVideo ? "show d-block" : ""}`}
        id="videoPlayerModal"
        tabIndex={-1}
        aria-labelledby="videoPlayerModalLabel"
        aria-modal={activeVideo ? "true" : undefined}
        aria-hidden={!activeVideo}
        role="dialog"
        style={{
          display: activeVideo ? "block" : "none",
          backgroundColor: activeVideo ? "rgba(0, 0, 0, 0.75)" : "transparent",
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) closeVideo();
        }}
      >
        <div className="modal-dialog modal-dialog-centered modal-xl">
          <div
            className="modal-content border-0 shadow-lg rounded-4 overflow-hidden bg-dark text-white"
            style={{ boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.75) !important" }}
          >
            {/* Modal Header */}
            <div className="modal-header border-bottom border-secondary bg-black py-2.5 px-4 d-flex justify-content-between align-items-center">
              <div className="d-flex align-items-center gap-3 overflow-hidden me-3">
                <div
                  className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center shadow-sm"
                  style={{ width: "36px", height: "36px", flexShrink: 0 }}
                >
                  <i className="bi bi-camera-video-fill fs-5"></i>
                </div>
                <div className="overflow-hidden">
                  <div className="d-flex align-items-center gap-2 mb-0.5">
                    <span
                      className="badge bg-primary text-uppercase"
                      id="modalVideoCategory"
                      style={{ fontSize: "0.65rem", letterSpacing: "0.5px" }}
                    >
                      {activeVideo?.category || "Category"}
                    </span>
                    <span
                      className="badge bg-secondary text-light font-monospace d-none"
                      id="modalVideoDuration"
                      style={{ fontSize: "0.675rem" }}
                    >
                      {activeVideo?.video_duration || "10:00"}
                    </span>
                    <span
                      className="badge bg-success-subtle text-success border border-success-subtle px-2 py-0.5"
                      style={{ fontSize: "0.65rem" }}
                    >
                      Official Video Solution
                    </span>
                  </div>
                  <h2
                    className="modal-title h6 fw-bold text-white text-truncate mb-0"
                    id="videoPlayerModalLabel"
                    style={{ fontSize: "0.95rem" }}
                  >
                    {activeVideo?.video_title || activeVideo?.title || "Video Walkthrough"}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                className="btn-close btn-close-white"
                aria-label="Close modal"
                onClick={closeVideo}
              />
            </div>

            {/* Video Viewport Frame */}
            <div className="modal-body p-0 bg-black">
              <div
                ref={playerContainerRef}
                className="video-player-container position-relative bg-black"
                style={{ width: "100%", aspectRatio: "16 / 9" }}
              >
                {activeVideo && (
                  <iframe
                    ref={iframeRef}
                    id="youtubePlayerIframe"
                    src={getEmbedUrl(activeVideo)}
                    title="YouTube video player"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    style={{
                      width: "100%",
                      height: "100%",
                      border: "none",
                      display: "block",
                      pointerEvents: "auto",
                    }}
                  />
                )}

                {/* Custom Overlay Controls */}
                <div
                  className="custom-video-controls position-absolute bottom-0 start-0 end-0 p-3"
                  style={{
                    background: "linear-gradient(to top, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.6) 70%, transparent 100%)",
                    zIndex: 20,
                  }}
                >
                  {/* Timeline Scrubber */}
                  <div
                    className="datadrix-progress-bar mb-2 position-relative"
                    onClick={handleSeek}
                    style={{ height: "6px", backgroundColor: "rgba(255, 255, 255, 0.2)", cursor: "pointer", borderRadius: "3px" }}
                  >
                    <div
                      className="datadrix-progress-fill"
                      style={{
                        height: "100%",
                        width: `${progressPct}%`,
                        backgroundColor: "#2563eb",
                        borderRadius: "3px",
                      }}
                    />
                  </div>

                  <div className="d-flex justify-content-between align-items-center">
                    {/* Left Controls: Play, Rewind, Forward, Volume, Time */}
                    <div className="d-flex align-items-center gap-2">
                      <button
                        type="button"
                        className="datadrix-ctrl-btn"
                        id="customPlayBtn"
                        title="Play / Pause"
                        onClick={togglePlayPause}
                      >
                        <i className={isPlaying ? "bi bi-pause-fill fs-4" : "bi bi-play-fill fs-4"} />
                      </button>

                      <button
                        type="button"
                        className="datadrix-ctrl-btn"
                        id="customRewindBtn"
                        title="Rewind 10s"
                        onClick={handleRewind}
                      >
                        <i className="bi bi-arrow-counterclockwise fs-5"></i>
                      </button>

                      <button
                        type="button"
                        className="datadrix-ctrl-btn"
                        id="customForwardBtn"
                        title="Forward 10s"
                        onClick={handleForward}
                      >
                        <i className="bi bi-arrow-clockwise fs-5"></i>
                      </button>

                      {/* Volume Group */}
                      <div className="d-flex align-items-center gap-1.5 ms-1">
                        <button
                          type="button"
                          className="datadrix-ctrl-btn p-0"
                          id="customMuteBtn"
                          title="Mute / Unmute"
                          style={{ width: "28px" }}
                          onClick={toggleMute}
                        >
                          <i
                            className={
                              isMuted
                                ? "bi bi-volume-mute-fill fs-5"
                                : volume < 50
                                ? "bi bi-volume-down-fill fs-5"
                                : "bi bi-volume-up-fill fs-5"
                            }
                            id="customVolumeIcon"
                          />
                        </button>
                        <input
                          type="range"
                          className="form-range"
                          id="customVolumeSlider"
                          min="0"
                          max="100"
                          value={isMuted ? 0 : volume}
                          onChange={handleVolumeChange}
                          style={{ width: "70px", height: "4px", accentColor: "#2563eb", cursor: "pointer" }}
                        />
                      </div>

                      {/* Time Readout */}
                      <div className="text-white-50 font-monospace small ms-2" style={{ fontSize: "0.775rem" }}>
                        <span className="text-white fw-bold" id="customCurrentTime">
                          {formatTime(currentSec)}
                        </span>{" "}
                        / <span id="customTotalTime">{formatTime(totalDurationSec)}</span>
                      </div>
                    </div>

                    {/* Right Controls: Speed, Fullscreen */}
                    <div className="d-flex align-items-center gap-2">
                      <div className="dropdown position-relative">
                        <button
                          className="btn btn-sm btn-dark border-secondary rounded-pill px-2.5 py-1 text-white small font-monospace dropdown-toggle"
                          type="button"
                          id="customSpeedDropdown"
                          onClick={() => setSpeedDropdownOpen(!speedDropdownOpen)}
                          style={{ fontSize: "0.75rem" }}
                        >
                          <span id="customSpeedText">{playbackSpeed}x</span>
                        </button>
                        {speedDropdownOpen && (
                          <ul
                            className="dropdown-menu dropdown-menu-dark dropdown-menu-end shadow show position-absolute"
                            style={{ fontSize: "0.8rem", right: 0, bottom: "100%", marginBottom: "5px" }}
                          >
                            {[0.75, 1.0, 1.25, 1.5, 2.0].map((s) => (
                              <li key={s}>
                                <button
                                  className={`dropdown-item py-1.5 custom-speed-opt ${
                                    playbackSpeed === s ? "active" : ""
                                  }`}
                                  type="button"
                                  onClick={() => changeSpeed(s)}
                                >
                                  {s === 1.0 ? "1.0x (Normal)" : `${s}x`}
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <button
                        type="button"
                        className="datadrix-ctrl-btn"
                        id="customFullscreenBtn"
                        title="Toggle Fullscreen"
                        onClick={toggleFullscreen}
                      >
                        <i
                          className={isFullscreen ? "bi bi-fullscreen-exit fs-5" : "bi bi-fullscreen fs-5"}
                          id="customFullscreenIcon"
                        />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Mentor Explanation Drawer */}
              <div className="w-100 p-4 bg-dark border-top border-secondary" style={{ maxHeight: "24vh", overflowY: "auto" }}>
                <h3 className="h6 fw-bold text-white mb-2 d-flex align-items-center gap-2" style={{ fontSize: "0.875rem" }}>
                  <i className="bi bi-mortarboard-fill text-primary"></i> Mentor Step-by-Step Logic &amp; Approach
                </h3>
                <div
                  className="text-light small explanation-body"
                  id="modalVideoExplanation"
                  style={{ whiteSpace: "pre-line", lineHeight: 1.6, color: "#cbd5e1 !important", fontSize: "0.85rem" }}
                >
                  {activeVideo?.explanation_text || ""}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="modal-footer border-top border-secondary bg-black py-2.5 px-4 d-flex justify-content-between align-items-center">
              <span className="text-secondary small" style={{ fontSize: "0.775rem" }}>
                <i className="bi bi-shield-lock-fill text-primary me-1"></i>Official Datadrix LMS Academic Resource &bull; Confidential
              </span>
              <button type="button" className="btn btn-sm btn-secondary px-3" onClick={closeVideo}>
                <i className="bi bi-x-lg me-1"></i>Close Player
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
