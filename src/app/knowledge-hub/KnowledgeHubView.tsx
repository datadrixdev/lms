"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { KnowledgeProblemRecord } from "@/lib/db";
import "./knowledge-hub.css";

interface KnowledgeHubViewProps {
  problems: KnowledgeProblemRecord[];
  course: string;
  accountId?: number;
}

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

export default function KnowledgeHubView({ problems, course, accountId }: KnowledgeHubViewProps) {
  const PAGE_SIZE = 5;
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [expandedSolutions, setExpandedSolutions] = useState<{ [key: number]: boolean }>({});
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [copiedSolutionId, setCopiedSolutionId] = useState<number | null>(null);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCategory, selectedDifficulty, searchQuery]);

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

  const categories = Array.from(new Set(problems.map((p) => p.category)));

  const toggleSolution = (id: number) => {
    setExpandedSolutions((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const copyCode = (id: number, code: string) => {
    navigator.clipboard.writeText(code).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  const copySolutionCode = (id: number, code: string) => {
    navigator.clipboard.writeText(code).then(() => {
      setCopiedSolutionId(id);
      setTimeout(() => setCopiedSolutionId(null), 2000);
    });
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
      } catch (err) {}
    }
  };

  const openVideo = (problem: KnowledgeProblemRecord) => {
    setActiveVideo(problem);
    setIsPlaying(true);
    setCurrentSec(0);
    // Parse duration string e.g. "11:42"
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
      const restore = volume || 80;
      sendCommand("setVolume", [restore]);
      setVolume(restore);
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
      if (playerContainerRef.current.requestFullscreen) {
        playerContainerRef.current.requestFullscreen().catch(() => setIsFullscreen(true));
      }
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      setIsFullscreen(false);
    }
  };

  // Setup periodic timeline sync when video modal is open
  useEffect(() => {
    if (activeVideo) {
      timerRef.current = setInterval(() => {
        sendCommand("listening");
        if (isPlaying) {
          setCurrentSec((prev) => {
            if (prev < totalDurationSec) return prev + 0.5;
            return prev;
          });
        }
      }, 500);

      const handleKey = (e: KeyboardEvent) => {
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
        if (e.key === "f" || e.key === "F") {
          e.preventDefault();
          toggleFullscreen();
        } else if (e.code === "Space") {
          e.preventDefault();
          togglePlayPause();
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          handleRewind();
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          handleForward();
        } else if (e.key === "Escape") {
          closeVideo();
        }
      };

      const handleFullscreenChange = () => {
        setIsFullscreen(Boolean(document.fullscreenElement));
      };

      window.addEventListener("keydown", handleKey);
      document.addEventListener("fullscreenchange", handleFullscreenChange);

      return () => {
        if (timerRef.current) clearInterval(timerRef.current);
        window.removeEventListener("keydown", handleKey);
        document.removeEventListener("fullscreenchange", handleFullscreenChange);
      };
    }
  }, [activeVideo, isPlaying, totalDurationSec]);

  // Construct YouTube embed URL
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

  const filteredProblems = problems.filter((p) => {
    const matchCat = selectedCategory === "All" || p.category === selectedCategory;
    const matchDiff =
      selectedDifficulty === "All" || p.difficulty.toLowerCase() === selectedDifficulty.toLowerCase();
    const q = searchQuery.trim().toLowerCase();
    const matchSearch =
      !q ||
      p.title.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.problem_statement.toLowerCase().includes(q);
    return matchCat && matchDiff && matchSearch;
  });

  const totalPages = Math.ceil(filteredProblems.length / PAGE_SIZE) || 1;
  const paginatedProblems = filteredProblems.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const progressPct = totalDurationSec > 0 ? Math.min(100, Math.max(0, (currentSec / totalDurationSec) * 100)) : 0;

  return (
    <div>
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
            Production coding challenges, verified solutions, complexity analyses, and mentor video walkthroughs.
          </p>
        </div>
        <div className="d-flex align-items-center gap-2">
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
                <div className="text-muted small fw-medium text-nowrap">Curated Problems</div>
                <div className="fw-bold text-dark text-nowrap hero-stat-value" style={{ fontSize: "18px" }}>{problems.length} Challenges</div>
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
                <div className="fw-bold text-dark text-nowrap hero-stat-value" style={{ fontSize: "18px" }}>100% Verified</div>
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
                <div className="fw-bold text-dark text-nowrap hero-stat-value" style={{ fontSize: "18px" }}>Walkthrough</div>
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
                <i className="bi bi-tags-fill"></i>
              </div>
              <div className="overflow-hidden min-w-0">
                <div className="text-muted small fw-medium text-nowrap">Active Categories</div>
                <div className="fw-bold text-dark text-nowrap hero-stat-value" style={{ fontSize: "18px" }}>{categories.length} Topics</div>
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
              <i className="bi bi-filter me-1"></i>Category:
            </span>
            <button
              type="button"
              onClick={() => setSelectedCategory("All")}
              className={`category-pill flex-shrink-0 ${
                selectedCategory === "All" ? "active category-pill-active" : "category-pill-inactive"
              }`}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`category-pill flex-shrink-0 ${
                  selectedCategory === cat ? "active category-pill-active" : "category-pill-inactive"
                }`}
              >
                {cat}
              </button>
            ))}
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
                  placeholder="Search challenges by Python, DSA, Mysql, PowerBi, Excel, or keywords..."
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

      {/* Problems List */}
      <div id="problemsWrapper">
        {filteredProblems.length > 0 ? (
          <>
            <div className="d-flex flex-column gap-4 mb-4" id="problemsContainer">
              {paginatedProblems.map((p) => {
              const isExpanded = Boolean(expandedSolutions[p.id]);
              const isCopied = copiedId === p.id;
              const isSolutionCopied = copiedSolutionId === p.id;

              return (
                <div
                  key={p.id}
                  className="card border shadow-sm rounded-4 overflow-hidden problem-card-wrapper transition-hover"
                  id={`problem-${p.id}`}
                  data-title={p.title.toLowerCase()}
                  data-category={p.category.toLowerCase()}
                  data-difficulty={p.difficulty.toLowerCase()}
                  data-statement={p.problem_statement.toLowerCase()}
                >
                  {/* Card Header Strip */}
                  <div className="card-header bg-white border-bottom p-3.5 d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-2">
                    <div className="d-flex align-items-center flex-wrap gap-2">
                      <span className="badge bg-light text-secondary border font-monospace px-2.5 py-1">
                        {`#KH-${String(p.id).padStart(3, "0")}`}
                      </span>
                      <span className="badge bg-primary-subtle text-primary border border-primary-subtle fw-semibold px-2.5 py-1">
                        <i className="bi bi-tag-fill me-1"></i>
                        {p.category}
                      </span>
                      {p.difficulty.toLowerCase() === "easy" ? (
                        <span className="badge bg-success-subtle text-success border border-success-subtle px-2.5 py-1">
                          <i className="bi bi-check2 me-1"></i>Easy
                        </span>
                      ) : p.difficulty.toLowerCase() === "medium" ? (
                        <span className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle px-2.5 py-1">
                          <i className="bi bi-star-half me-1"></i>Medium
                        </span>
                      ) : (
                        <span className="badge bg-danger-subtle text-danger border border-danger-subtle px-2.5 py-1">
                          <i className="bi bi-fire me-1"></i>Hard
                        </span>
                      )}
                    </div>

                    <div className="d-flex align-items-center gap-2">
                      <span className="text-muted small">
                        <i className="bi bi-camera-video me-1 text-danger"></i>Video Walkthrough
                      </span>
                    </div>
                  </div>

                  {/* Problem Statement Body */}
                  <div className="card-body p-4">
                    <h2 className="h5 fw-bold text-dark mb-3">{p.title}</h2>

                    {/* Problem Statement */}
                    <div
                      className="problem-statement-text text-secondary mb-3"
                      style={{ whiteSpace: "pre-line", lineHeight: 1.65, fontSize: "0.95rem" }}
                    >
                      {p.problem_statement}
                    </div>

                    {/* Python Code Box (VS Code Pylance Dark Editor) */}
                    <div className="mb-4">
                      <div className="card border-0 rounded-3 overflow-hidden shadow-sm pylance-editor-card">
                        {/* Code Box Header Strip */}
                        <div className="d-flex justify-content-end align-items-center px-3 py-2 border-bottom pylance-header">
                          <button
                            type="button"
                            className={`btn btn-sm d-inline-flex align-items-center gap-1.5 py-1 px-2.5 btn-copy-code btn-pylance-copy ${
                              isCopied ? "btn-success text-white" : ""
                            }`}
                            data-code-id={`py-box-${p.id}`}
                            style={{ fontSize: "0.78rem" }}
                            onClick={() =>
                              copyCode(
                                p.id,
                                p.python_code || p.sample_input_output || "# Python code will be added here"
                              )
                            }
                          >
                            <i className={isCopied ? "bi bi-check2 text-white" : "bi bi-clipboard"}></i>
                            <span className="copy-text">{isCopied ? "Copied!" : "Copy Code"}</span>
                          </button>
                        </div>
                        {/* Code Box Body (Pylance Editor Canvas) */}
                        <div className="p-3 pylance-canvas position-relative">
                          <pre
                            className="m-0 font-monospace pylance-pre"
                            id={`py-box-${p.id}`}
                            style={{ tabSize: 4, whiteSpace: "pre", overflowX: "auto" }}
                          >
                            <code
                              className="language-python"
                              dangerouslySetInnerHTML={{
                                __html: highlightPython(
                                  p.python_code || p.sample_input_output || "# Python code will be added here"
                                ),
                              }}
                            />
                          </pre>
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons Bar */}
                    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-2 border-top">
                      <div className="d-flex flex-wrap align-items-center gap-2">
                        {/* 1. SOLUTION BUTTON */}
                        <button
                          type="button"
                          className={`btn btn-outline-primary d-inline-flex align-items-center gap-2 btn-toggle-solution ${
                            isExpanded ? "active" : ""
                          }`}
                          onClick={() => toggleSolution(p.id)}
                          title="Toggle written Python solution and breakdown"
                        >
                          <i className="bi bi-code-slash"></i>
                          <span className="btn-text">{isExpanded ? "Hide Solution" : "View Solution"}</span>
                        </button>

                        {/* 2. WATCH VIDEO BUTTON */}
                        <button
                          type="button"
                          className="btn btn-primary-datadrix d-inline-flex align-items-center gap-2 btn-open-video"
                          onClick={() => openVideo(p)}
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
                      </div>
                    </div>

                    {/* Collapsible Solution Code Drawer */}
                    {isExpanded && (
                      <div className="mt-3" id={`solutionCollapse-${p.id}`}>
                        <div
                          className="card border rounded-3 overflow-hidden solution-card shadow-sm"
                          style={{ backgroundColor: "#ffffff", borderColor: "#e2e8f0" }}
                        >
                          {/* Solution Header Strip */}
                          <div
                            className="d-flex justify-content-end align-items-center px-3 py-2 border-bottom"
                            style={{ backgroundColor: "#f8fafc", borderColor: "#e2e8f0" }}
                          >
                            <button
                              type="button"
                              className={`btn btn-sm d-inline-flex align-items-center gap-1.5 py-1 px-2.5 btn-copy-code ${
                                isSolutionCopied
                                  ? "btn-success text-white"
                                  : "btn-outline-secondary"
                              }`}
                              style={{ fontSize: "0.78rem" }}
                              onClick={() => copySolutionCode(p.id, p.solution_code)}
                            >
                              <i
                                className={
                                  isSolutionCopied
                                    ? "bi bi-check2 text-white"
                                    : "bi bi-clipboard"
                                }
                              ></i>
                              <span className="copy-text">
                                {isSolutionCopied ? "Copied!" : "Copy Code"}
                              </span>
                            </button>
                          </div>

                          {/* Code Box (White Background Window) */}
                          <div className="p-3 bg-white solution-canvas position-relative">
                            <pre
                              className="m-0 font-monospace"
                              id={`code-block-${p.id}`}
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
                                  __html: highlightPython(p.solution_code),
                                }}
                              />
                            </pre>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="d-flex flex-column flex-sm-row justify-content-between align-items-center gap-3 py-3 px-4 bg-white border rounded-4 shadow-sm mb-5">
              <div className="text-muted small">
                Showing <span className="fw-semibold text-dark">{(currentPage - 1) * PAGE_SIZE + 1}</span> to{" "}
                <span className="fw-semibold text-dark">
                  {Math.min(currentPage * PAGE_SIZE, filteredProblems.length)}
                </span>{" "}
                of <span className="fw-semibold text-dark">{filteredProblems.length}</span> challenges
              </div>
              <div className="d-flex align-items-center gap-1.5">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary px-2.5 py-1 d-flex align-items-center gap-1"
                  disabled={currentPage === 1}
                  onClick={() => {
                    setCurrentPage((prev) => Math.max(1, prev - 1));
                    document.getElementById("problemsWrapper")?.scrollIntoView({ behavior: "smooth" });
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
                      document.getElementById("problemsWrapper")?.scrollIntoView({ behavior: "smooth" });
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
                    document.getElementById("problemsWrapper")?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  <span className="d-none d-sm-inline">Next</span>
                  <i className="bi bi-chevron-right"></i>
                </button>
              </div>
            </div>
          )}
        </>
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
                      <i className="bi bi-shield-check me-1"></i>Datadrix Stream
                    </span>
                    <span className="text-secondary small d-none d-sm-inline" style={{ fontSize: "0.75rem" }}>
                      &bull; Masterclass Walkthrough
                    </span>
                  </div>
                  <h2
                    className="modal-title h6 fw-bold text-white mb-0 text-truncate"
                    id="videoPlayerModalLabel"
                    style={{ fontSize: "0.95rem" }}
                  >
                    {activeVideo ? activeVideo.video_title || activeVideo.title : "Video Explanation"}
                  </h2>
                </div>
              </div>

              {/* Close Button (Top-Right) */}
              <button
                type="button"
                className="btn btn-sm btn-outline-light rounded-circle d-flex align-items-center justify-content-center"
                onClick={closeVideo}
                aria-label="Close"
                style={{ width: "34px", height: "34px" }}
                title="Close Video Player"
              >
                <i className="bi bi-x-lg"></i>
              </button>
            </div>

            {/* Modal Body: Centered 16:9 Custom Unbranded Video Player */}
            <div className="modal-body p-0 bg-black position-relative d-flex flex-column align-items-center justify-content-center">
              {/* Datadrix Custom Video Player Container */}
              <div
                ref={playerContainerRef}
                className={`datadrix-custom-player w-100 ${isFullscreen ? "is-fullscreen" : ""}`}
                id="datadrixPlayerContainer"
              >
                {/* 1. Player Top Bar */}
                <div className="datadrix-player-topbar d-flex justify-content-between align-items-center px-3 py-2">
                  <div className="d-flex align-items-center gap-2">
                    <span className="d-flex align-items-center justify-content-center text-primary" style={{ fontSize: "1rem" }}>
                      <i className="bi bi-shield-play-fill"></i>
                    </span>
                    <span className="text-white small fw-bold font-monospace">Datadrix Stream Engine</span>
                    <span className="badge bg-primary text-white rounded-pill px-2 py-0.5" style={{ fontSize: "0.625rem" }}>
                      1080p HD
                    </span>
                  </div>
                  <div className="d-flex align-items-center gap-2">
                    <span className="text-white-50 small font-monospace" style={{ fontSize: "0.7rem" }}>
                      <i className="bi bi-lock-fill text-success me-1"></i>Protected Stream Feed
                    </span>
                  </div>
                </div>

                {/* 2. Video Viewport with YouTube Cropper */}
                <div className="datadrix-iframe-viewport position-relative w-100">
                  <div className="datadrix-iframe-cropper">
                    <iframe
                      ref={iframeRef}
                      id="modalVideoIframe"
                      src={activeVideo ? getEmbedUrl(activeVideo) : "about:blank"}
                      title="Datadrix Stream Walkthrough"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="datadrix-hidden-yt-iframe"
                    />
                  </div>

                  {/* 3. Transparent Click Shield */}
                  <div
                    className="datadrix-click-shield d-flex align-items-center justify-content-center"
                    id="datadrixClickShield"
                    title="Click to Play / Pause"
                    onClick={togglePlayPause}
                    onDoubleClick={toggleFullscreen}
                    onContextMenu={(e) => e.preventDefault()}
                  >
                    <div
                      className={`datadrix-center-play-indicator ${!isPlaying ? "show-state" : ""}`}
                      id="datadrixCenterPlayIndicator"
                    >
                      <i className="bi bi-play-fill"></i>
                    </div>
                  </div>

                  {/* 4. Floating Confidential Security Watermark */}
                  <div className="datadrix-screen-watermark">
                    <span>Datadrix LMS &bull; Session Verified &bull; #DX-{accountId || "2026"}</span>
                  </div>
                </div>

                {/* 5. Sleek Custom Datadrix HTML5 Player Controls Bar */}
                <div className="datadrix-custom-controls px-3.5 py-2.5" id="datadrixControlsBar">
                  {/* Scrubbable Timeline Progress Bar */}
                  <div
                    className="datadrix-timeline-wrapper mb-2"
                    id="datadrixTimelineWrapper"
                    title="Seek video timeline"
                    onClick={handleSeek}
                  >
                    <div className="datadrix-timeline-track">
                      <div className="datadrix-timeline-buffered" id="datadrixBufferedBar" />
                      <div
                        className="datadrix-timeline-progress"
                        id="datadrixProgressBar"
                        style={{ width: `${progressPct}%` }}
                      />
                      <div
                        className="datadrix-timeline-handle"
                        id="datadrixProgressHandle"
                        style={{ left: `${progressPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Controls Row */}
                  <div className="d-flex justify-content-between align-items-center">
                    {/* Left Controls: Play/Pause, -10s, +10s, Volume, Time */}
                    <div className="d-flex align-items-center gap-2">
                      <button
                        type="button"
                        className="datadrix-ctrl-btn datadrix-play-btn"
                        id="customPlayPauseBtn"
                        title="Play / Pause"
                        onClick={togglePlayPause}
                      >
                        <i
                          className={isPlaying ? "bi bi-pause-fill fs-5" : "bi bi-play-fill fs-5"}
                          id="customPlayPauseIcon"
                        />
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
                      {/* Playback Speed Dropdown */}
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

                      {/* Fullscreen Toggle */}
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

              {/* Mentor Conceptual Explanation Drawer below Video */}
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
