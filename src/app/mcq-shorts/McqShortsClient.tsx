"use client";

import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import Link from "next/link";
import { McqShortRecord } from "@/lib/db";
import { withBasePath } from "@/lib/basePath";
import {
  MCQ_SHORT_CATEGORIES,
  MCQ_SHORT_CATEGORY_META,
  McqShortCategory,
  getYouTubeShortEmbedUrl,
  getYouTubeShortThumbnailUrl,
  mcqCategoryToSlug,
  normalizeMcqCategory,
  slugToMcqCategory,
} from "./categories";
import "../knowledge-hub/knowledge-hub.css";
import "./mcq-shorts.css";

interface McqShortsClientProps {
  initialShorts: McqShortRecord[];
  initialDoneMap?: Record<number, string>;
  initialCategory?: McqShortCategory | null;
  isAdmin?: boolean;
}

export default function McqShortsClient({
  initialShorts,
  initialDoneMap = {},
  initialCategory = null,
  isAdmin = false,
}: McqShortsClientProps) {
  const SHORTS_PAGE_SIZE = 12;
  const [selectedCategory, setSelectedCategory] = useState<McqShortCategory | null>(initialCategory);
  const [activeShortId, setActiveShortId] = useState<number | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [duration, setDuration] = useState(0);
  const [doneMap, setDoneMap] = useState<Record<number, string>>(initialDoneMap);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const iframeRefs = useRef<Record<number, HTMLIFrameElement | null>>({});
  const trackRef = useRef<HTMLDivElement | null>(null);
  const fillRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef(false);
  const lastCommandSeekAtRef = useRef(0);
  const durationRef = useRef(0);
  const playbackAnchorRef = useRef({ time: 0, perfNow: 0 });
  const playerStateRef = useRef<number | null>(null);
  const lastSeekAtRef = useRef(0);

  const applySliderPosition = useCallback((timeSec: number, durSec: number) => {
    const ratio = durSec > 0 ? Math.min(1, Math.max(0, timeSec / durSec)) : 0;
    if (fillRef.current) {
      fillRef.current.style.transform = `scaleX(${ratio})`;
    }
    if (dotRef.current && trackRef.current) {
      const xPx = ratio * trackRef.current.clientWidth;
      dotRef.current.style.transform = `translate3d(${xPx}px, 0, 0)`;
    }
  }, []);

  const getEstimatedTime = useCallback(() => {
    const anchor = playbackAnchorRef.current;
    const isAdvancing =
      !isPaused && (playerStateRef.current === 1 || playerStateRef.current === null);
    const elapsed = isAdvancing && anchor.perfNow > 0 ? (performance.now() - anchor.perfNow) / 1000 : 0;
    const maxT = durationRef.current > 0 ? durationRef.current : 60;
    return Math.min(Math.max(0, anchor.time + elapsed), maxT);
  }, [isPaused]);

  const resetActivePlayback = useCallback(() => {
    setActiveShortId(null);
    setIsPaused(false);
    setDuration(0);
    durationRef.current = 0;
    playbackAnchorRef.current = { time: 0, perfNow: 0 };
    playerStateRef.current = null;
    lastSeekAtRef.current = 0;
  }, []);

  useEffect(() => {
    const syncFromUrl = () => {
      if (typeof window === "undefined") return;
      const params = new URLSearchParams(window.location.search);
      setSelectedCategory(slugToMcqCategory(params.get("category")));
      resetActivePlayback();
      setCurrentPage(1);
    };

    const handleReset = () => {
      setSelectedCategory(null);
      resetActivePlayback();
      setCurrentPage(1);
      if (typeof window !== "undefined") {
        const base = withBasePath("/mcq-shorts");
        if (window.location.pathname + window.location.search !== base) {
          window.history.pushState({}, "", base);
        }
      }
    };

    window.addEventListener("popstate", syncFromUrl);
    window.addEventListener("mcq-shorts:reset", handleReset);
    return () => {
      window.removeEventListener("popstate", syncFromUrl);
      window.removeEventListener("mcq-shorts:reset", handleReset);
    };
  }, []);

  const handleSelectCategory = (cat: McqShortCategory | null) => {
    setSelectedCategory(cat);
    resetActivePlayback();
    setCurrentPage(1);
    if (typeof window !== "undefined") {
      const nextUrl = cat
        ? withBasePath(`/mcq-shorts?category=${mcqCategoryToSlug(cat)}`)
        : withBasePath("/mcq-shorts");
      if (window.location.pathname + window.location.search !== nextUrl) {
        window.history.pushState({ category: cat }, "", nextUrl);
      }
    }
  };

  const shortsByCategory = useMemo(() => {
    const grouped: Record<McqShortCategory, McqShortRecord[]> = {
      Python: [],
      MySQL: [],
      Excel: [],
      PowerBI: [],
      "Machine Learning": [],
      "Deep Learning": [],
      Statistics: [],
      Spark: [],
      Kafka: [],
    };
    for (const s of initialShorts) {
      const cat = normalizeMcqCategory(s.category);
      if (cat) {
        grouped[cat].push(s);
      }
    }
    return grouped;
  }, [initialShorts]);

  const activeCategoryShorts = useMemo(() => {
    if (!selectedCategory) return [];
    const list = shortsByCategory[selectedCategory] || [];
    const undone: McqShortRecord[] = [];
    const done: McqShortRecord[] = [];
    for (const item of list) {
      if (doneMap[item.id]) {
        done.push(item);
      } else {
        undone.push(item);
      }
    }
    done.sort((a, b) => (doneMap[a.id] || "").localeCompare(doneMap[b.id] || ""));
    return [...undone, ...done];
  }, [selectedCategory, shortsByCategory, doneMap]);

  const handleToggleDone = async (shortId: number) => {
    const prevTimestamp = doneMap[shortId];
    const nextDone = !prevTimestamp;
    const optimisticTimestamp = new Date().toISOString();

    setDoneMap((prev) => {
      const next = { ...prev };
      if (nextDone) {
        next[shortId] = optimisticTimestamp;
      } else {
        delete next[shortId];
      }
      return next;
    });

    if (activeShortId === shortId) {
      resetActivePlayback();
    }

    try {
      const res = await fetch(withBasePath("/api/mcq-shorts/progress"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shortId, done: nextDone }),
      });
      if (!res.ok) {
        throw new Error("Failed to save progress");
      }
      const data = await res.json();
      if (data?.doneMap && typeof data.doneMap === "object") {
        setDoneMap(data.doneMap);
      }
    } catch {
      setDoneMap((prev) => {
        const reverted = { ...prev };
        if (prevTimestamp) {
          reverted[shortId] = prevTimestamp;
        } else {
          delete reverted[shortId];
        }
        return reverted;
      });
    }
  };

  const totalPages = Math.ceil(activeCategoryShorts.length / SHORTS_PAGE_SIZE) || 1;
  const paginatedShorts = useMemo(
    () =>
      activeCategoryShorts.slice(
        (currentPage - 1) * SHORTS_PAGE_SIZE,
        currentPage * SHORTS_PAGE_SIZE
      ),
    [activeCategoryShorts, currentPage]
  );

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    resetActivePlayback();
    document.getElementById("mcqShortsWrapper")?.scrollIntoView({ behavior: "smooth" });
  };

  const sendPlayerCommand = useCallback(
    (iframe: HTMLIFrameElement | null, func: string, args: unknown[] = []) => {
      if (!iframe?.contentWindow) return;
      try {
        iframe.contentWindow.postMessage(
          JSON.stringify({ event: "command", func, args }),
          "*"
        );
      } catch {
        // Ignore cross-origin postMessage restrictions
      }
    },
    []
  );

  const enforceMutedIframe = useCallback(
    (iframe: HTMLIFrameElement | null, shortId?: number) => {
      if (!iframe?.contentWindow) return;
      try {
        if (typeof shortId === "number") {
          iframe.contentWindow.postMessage(
            JSON.stringify({ event: "listening", id: shortId, channel: "widget" }),
            "*"
          );
        }
        sendPlayerCommand(iframe, "mute");
        sendPlayerCommand(iframe, "setVolume", [0]);
      } catch {
        // Ignore cross-origin postMessage restrictions
      }
    },
    [sendPlayerCommand]
  );

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (
        typeof event.origin === "string" &&
        !event.origin.includes("youtube-nocookie.com") &&
        !event.origin.includes("youtube.com")
      ) {
        return;
      }
      if (typeof event.data !== "string" || !activeShortId) return;
      try {
        const payload = JSON.parse(event.data);
        if (payload?.id != null && Number(payload.id) !== activeShortId) {
          return;
        }
        const state =
          payload?.event === "onStateChange"
            ? payload.info
            : payload?.event === "infoDelivery"
              ? payload?.info?.playerState
              : undefined;
        if (typeof state === "number") {
          const prevState = playerStateRef.current;
          if (state !== prevState) {
            playbackAnchorRef.current = {
              time: getEstimatedTime(),
              perfNow: performance.now(),
            };
            playerStateRef.current = state;
          }
        }
        const info = payload?.info;
        if (info && typeof info === "object") {
          if (typeof info.duration === "number" && info.duration > 0) {
            durationRef.current = info.duration;
            setDuration(info.duration);
          }
          if (
            typeof info.currentTime === "number" &&
            !isDraggingRef.current &&
            Date.now() - lastSeekAtRef.current > 500
          ) {
            const est = getEstimatedTime();
            const drift = Math.abs(info.currentTime - est);
            if (playbackAnchorRef.current.perfNow === 0 || drift > 0.6 || playerStateRef.current !== 1) {
              playbackAnchorRef.current = {
                time: info.currentTime,
                perfNow: performance.now(),
              };
              applySliderPosition(info.currentTime, durationRef.current);
            }
          }
        }
        // Loop cleanly when video ends (state === 0) without using playlist= param
        if (state === 0 && !isPaused) {
          const activeFrame = iframeRefs.current[activeShortId] || null;
          playbackAnchorRef.current = { time: 0, perfNow: performance.now() };
          applySliderPosition(0, durationRef.current);
          sendPlayerCommand(activeFrame, "seekTo", [0, true]);
          sendPlayerCommand(activeFrame, "playVideo");
          sendPlayerCommand(activeFrame, "mute");
        }
      } catch {
        // Ignore non-JSON messages
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [activeShortId, isPaused, sendPlayerCommand, applySliderPosition, getEstimatedTime]);

  useEffect(() => {
    if (!activeShortId || isPaused || duration <= 0) return;
    let rafId = 0;
    const tick = () => {
      applySliderPosition(getEstimatedTime(), duration);
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [activeShortId, isPaused, duration, applySliderPosition, getEstimatedTime]);

  const handleTogglePlayPause = (shortId: number) => {
    if (activeShortId !== shortId) {
      durationRef.current = 0;
      playbackAnchorRef.current = { time: 0, perfNow: performance.now() };
      playerStateRef.current = null;
      lastSeekAtRef.current = 0;
      setDuration(0);
      setActiveShortId(shortId);
      setIsPaused(false);
      return;
    }
    const activeFrame = iframeRefs.current[shortId] || null;
    if (isPaused) {
      playbackAnchorRef.current = {
        time: playbackAnchorRef.current.time,
        perfNow: performance.now(),
      };
      sendPlayerCommand(activeFrame, "mute");
      sendPlayerCommand(activeFrame, "setVolume", [0]);
      sendPlayerCommand(activeFrame, "playVideo");
      setIsPaused(false);
    } else {
      const frozen = getEstimatedTime();
      playbackAnchorRef.current = { time: frozen, perfNow: performance.now() };
      applySliderPosition(frozen, durationRef.current);
      sendPlayerCommand(activeFrame, "pauseVideo");
      setIsPaused(true);
    }
  };

  const handleSeek = (shortId: number, targetSeconds: number, forceCommand = true) => {
    const activeFrame = iframeRefs.current[shortId] || null;
    const nowMs = Date.now();
    lastSeekAtRef.current = nowMs;
    playbackAnchorRef.current = { time: targetSeconds, perfNow: performance.now() };
    applySliderPosition(targetSeconds, durationRef.current);
    if (forceCommand || nowMs - lastCommandSeekAtRef.current > 100) {
      lastCommandSeekAtRef.current = nowMs;
      sendPlayerCommand(activeFrame, "seekTo", [targetSeconds, forceCommand]);
      sendPlayerCommand(activeFrame, "mute");
      sendPlayerCommand(activeFrame, "setVolume", [0]);
    }
  };

  const seekFromClientX = (shortId: number, clientX: number, forceCommand: boolean) => {
    if (!trackRef.current || durationRef.current <= 0) return;
    const rect = trackRef.current.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    handleSeek(shortId, ratio * durationRef.current, forceCommand);
  };

  return (
    <div id="mcqShortsWrapper">
      {/* Page Header */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3 mb-4">
        <div className="min-w-0">
          <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
            <span
              className="badge border px-2.5 py-1 fw-semibold"
              style={{
                backgroundColor: "#fef2f2",
                color: "#991b1b",
                borderColor: "#fecaca",
              }}
            >
              <i className="bi bi-play-btn-fill me-1"></i> 60-Sec Practice Bites
            </span>
            <span
              className="badge border px-2.5 py-1 fw-semibold"
              style={{
                backgroundColor: "#f8fafc",
                color: "#334155",
                borderColor: "#cbd5e1",
              }}
            >
              {initialShorts.length} {initialShorts.length === 1 ? "Short" : "Shorts"} Available
            </span>
          </div>
          <h1
            className="h3 fw-bold text-dark mb-0 kh-page-title"
            style={{ fontSize: "clamp(1.2375rem, calc((1.3rem + 0.6vw) * 0.99), 1.7325rem)" }}
          >
            MCQ Shorts &amp; Quick Revisions
          </h1>
        </div>
        <div className="d-flex align-items-center gap-2 flex-wrap">
          {isAdmin && (
            <Link href="/admin/mcq-shorts" className="btn btn-primary-datadrix d-inline-flex align-items-center gap-1.5">
              <i className="bi bi-plus-circle-fill"></i>
              <span>Manage Shorts</span>
            </Link>
          )}
          <Link href={isAdmin ? "/admin/dashboard" : "/dashboard"} className="btn btn-secondary-datadrix">
            <i className="bi bi-arrow-left me-1"></i> Dashboard
          </Link>
        </div>
      </div>

      {/* Category Tiles */}
      {selectedCategory === null ? (
        <div className="row g-3 g-md-4 mb-5">
          {MCQ_SHORT_CATEGORIES.map((cat) => {
            const meta = MCQ_SHORT_CATEGORY_META[cat];
            const count = shortsByCategory[cat]?.length || 0;

            return (
              <div key={cat} className="col-12 col-sm-6 col-lg-4">
                <div
                  onClick={() => handleSelectCategory(cat)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleSelectCategory(cat);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  className="kh-topic-card h-100 p-3 p-sm-4"
                  style={{
                    ["--tile-color" as any]: meta.color,
                    ["--tile-glow" as any]: meta.glowColor,
                  }}
                >
                  <div className="kh-topic-ambient-glow" />

                  <div className="d-flex align-items-center justify-content-between gap-2 mb-3 position-relative">
                    <div className="d-flex align-items-center gap-3 min-w-0">
                      <div
                        className="kh-topic-icon-box flex-shrink-0"
                        style={{
                          backgroundColor: `${meta.color}12`,
                          borderColor: `${meta.color}2a`,
                        }}
                      >
                        <i className={`bi ${meta.icon}`} style={{ fontSize: "1.4rem", color: meta.color }}></i>
                      </div>
                      <div className="min-w-0">
                        <h2 className="h5 fw-bold text-dark mb-0 kh-topic-title">
                          {meta.title}
                        </h2>
                        <small className="text-muted">
                          {count} {count === 1 ? "Short" : "Shorts"}
                        </small>
                      </div>
                    </div>
                  </div>

                  <p
                    className="text-muted small mb-4 position-relative kh-topic-desc"
                    style={{ minHeight: "44px", lineHeight: 1.55 }}
                  >
                    {meta.desc}
                  </p>

                  <div className="pt-3 border-top mt-auto position-relative">
                    <button
                      type="button"
                      className="kh-topic-action-btn w-100 justify-content-center py-2.5"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectCategory(cat);
                      }}
                    >
                      <span>Watch MCQ Shorts</span>
                      <i className="bi bi-play-circle-fill"></i>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* 2. Selected Category YouTube Shorts Feed */
        <div className="mb-5">
          {/* Top Bar: Back Button */}
          <div className="d-flex justify-content-start align-items-center mb-4 pb-3 border-bottom">
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm rounded-pill px-3.5 py-1.5 d-inline-flex align-items-center gap-2 fw-semibold shadow-xs flex-shrink-0"
              onClick={() => handleSelectCategory(null)}
            >
              <i className="bi bi-arrow-left"></i>
              <span>All MCQ Categories</span>
            </button>
          </div>

          {/* Selected Category Header */}
          <div
            className="tile-card-wrapper overflow-hidden mb-4"
            style={{
              borderLeft: `4px solid ${MCQ_SHORT_CATEGORY_META[selectedCategory].color}`,
            }}
          >
            <div className="tile-header-strip py-3 px-3 px-sm-4 d-flex align-items-center justify-content-between gap-3 border-bottom-0">
              <div className="d-flex align-items-center gap-3 min-w-0">
                <div
                  className="d-flex align-items-center justify-content-center rounded-3 border bg-white flex-shrink-0"
                  style={{ width: "42px", height: "42px" }}
                >
                  <i
                    className={`bi ${MCQ_SHORT_CATEGORY_META[selectedCategory].icon}`}
                    style={{
                      fontSize: "1.35rem",
                      color: MCQ_SHORT_CATEGORY_META[selectedCategory].color,
                    }}
                  ></i>
                </div>
                <div className="min-w-0">
                  <h2 className="fw-bold mb-0 kh-section-heading text-dark" style={{ fontSize: "1.3rem" }}>
                    {selectedCategory} MCQ Shorts
                  </h2>
                  <p className="text-muted small mb-0">
                    {MCQ_SHORT_CATEGORY_META[selectedCategory].desc}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 9:16 Vertical YouTube Shorts Grid */}
          {activeCategoryShorts.length > 0 ? (
            <>
              <div className="row g-3 g-md-4 mb-4">
                {paginatedShorts.map((short, idx) => {
                  const globalIdx = (currentPage - 1) * SHORTS_PAGE_SIZE + idx + 1;
                  const isPlaying = activeShortId === short.id;
                  const isDone = Boolean(doneMap[short.id]);
                  return (
                    <div key={short.id} className="col-6 col-md-4 col-lg-3">
                      <div className="card border shadow-sm rounded-top-4 rounded-bottom-0 overflow-hidden bg-white h-100 d-flex flex-column">
                        {/* 9:16 Vertical Short Container */}
                        <div
                          className="position-relative w-100 bg-dark overflow-hidden"
                          style={{ aspectRatio: "9 / 16" }}
                        >
                          {isPlaying ? (
                            <>
                              <iframe
                                ref={(el) => {
                                  iframeRefs.current[short.id] = el;
                                }}
                                src={getYouTubeShortEmbedUrl(short.video_id)}
                                title={short.title}
                                tabIndex={-1}
                                onLoad={(e) => {
                                  const frame = e.currentTarget;
                                  enforceMutedIframe(frame, short.id);
                                  window.setTimeout(() => enforceMutedIframe(frame, short.id), 400);
                                  window.setTimeout(() => enforceMutedIframe(frame, short.id), 1200);
                                }}
                                className="position-absolute start-0 border-0"
                                style={{
                                  top: "-64px",
                                  width: "100%",
                                  height: "calc(100% + 128px)",
                                }}
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              />
                              <button
                                type="button"
                                onClick={() => handleTogglePlayPause(short.id)}
                                className="position-absolute top-0 start-0 w-100 h-100 p-0 border-0 bg-transparent"
                                style={{
                                  zIndex: 2,
                                  cursor: "pointer",
                                }}
                                aria-label={`${isPaused ? "Play" : "Pause"} ${short.title}`}
                                title={isPaused ? "Play" : "Pause"}
                              />

                              {/* Timeline Scrubber Slider Only (No Surrounding Box) */}
                              <div
                                className="position-absolute bottom-0 start-0 w-100 px-2 pb-1.5"
                                style={{ zIndex: 3 }}
                                onClick={(e) => e.stopPropagation()}
                              >
                                <div
                                  role="slider"
                                  tabIndex={duration > 0 ? 0 : -1}
                                  aria-label="Jump to video timeline"
                                  aria-valuemin={0}
                                  aria-valuemax={duration > 0 ? Math.round(duration) : 60}
                                  className="mcq-scrubber"
                                  style={{ opacity: duration > 0 ? 1 : 0.45 }}
                                  onPointerDown={(e) => {
                                    if (durationRef.current <= 0) return;
                                    e.stopPropagation();
                                    isDraggingRef.current = true;
                                    e.currentTarget.setPointerCapture(e.pointerId);
                                    seekFromClientX(short.id, e.clientX, true);
                                  }}
                                  onPointerMove={(e) => {
                                    if (!isDraggingRef.current) return;
                                    seekFromClientX(short.id, e.clientX, false);
                                  }}
                                  onPointerUp={(e) => {
                                    if (!isDraggingRef.current) return;
                                    isDraggingRef.current = false;
                                    seekFromClientX(short.id, e.clientX, true);
                                  }}
                                  onPointerCancel={() => {
                                    isDraggingRef.current = false;
                                  }}
                                >
                                  <div ref={trackRef} className="mcq-scrubber-track">
                                    <div ref={fillRef} className="mcq-scrubber-fill" />
                                    <div ref={dotRef} className="mcq-scrubber-dot" />
                                  </div>
                                </div>
                              </div>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleTogglePlayPause(short.id)}
                              className="mcq-short-trigger w-100 h-100 p-0 border-0 bg-transparent position-relative d-block text-start"
                              aria-label={`Play ${short.title}`}
                            >
                              <img
                                src={getYouTubeShortThumbnailUrl(short.video_id)}
                                alt={short.title}
                                loading={idx < 4 ? "eager" : "lazy"}
                                decoding="async"
                                className="w-100 h-100 object-fit-cover"
                              />
                              <div
                                className="position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
                                style={{ background: "linear-gradient(180deg, rgba(15,23,42,0.08) 0%, rgba(15,23,42,0.52) 100%)" }}
                              >
                                <span className="mcq-play-orb">
                                  <i className="bi bi-play-fill fs-2 ms-1"></i>
                                </span>
                              </div>
                              <span
                                className="badge position-absolute top-0 start-0 m-2 px-2 py-1"
                                style={{
                                  backgroundColor: isDone ? "rgba(22, 163, 74, 0.9)" : "rgba(15, 23, 42, 0.78)",
                                  color: "#ffffff",
                                  fontSize: "0.7rem",
                                }}
                              >
                                {isDone ? (
                                  <>
                                    <i className="bi bi-check-circle-fill me-1"></i> Done
                                  </>
                                ) : (
                                  <>
                                    <i className="bi bi-youtube text-danger me-1"></i> Short #{globalIdx}
                                  </>
                                )}
                              </span>
                            </button>
                          )}
                        </div>

                        {/* Card Footer: Mark Done */}
                        <div className="bg-white border-top mt-auto rounded-bottom-0">
                          <button
                            type="button"
                            onClick={() => handleToggleDone(short.id)}
                            className={`btn btn-sm w-100 py-2 border-0 rounded-0 fw-semibold d-inline-flex align-items-center justify-content-center gap-1.5 ${
                              isDone ? "btn-success text-white" : "btn-outline-success"
                            }`}
                            style={{ fontSize: "0.78rem", borderRadius: 0 }}
                            title={
                              isDone
                                ? "Marked done (moved to last). Click to undo."
                                : "Mark Done and move to last"
                            }
                          >
                            <i className={`bi ${isDone ? "bi-check-circle-fill" : "bi-check2-circle"}`}></i>
                            <span>{isDone ? "Already Done" : "Mark Done"}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {totalPages > 1 && (
                <div className="d-flex flex-column flex-sm-row justify-content-between align-items-center gap-2 gap-sm-3 py-2.5 px-3 py-sm-3 px-sm-4 bg-white border rounded-4 shadow-sm mb-4">
                  <div className="text-muted small text-center text-sm-start">
                    Showing <span className="fw-semibold text-dark">{(currentPage - 1) * SHORTS_PAGE_SIZE + 1}</span> to{" "}
                    <span className="fw-semibold text-dark">
                      {Math.min(currentPage * SHORTS_PAGE_SIZE, activeCategoryShorts.length)}
                    </span>{" "}
                    of <span className="fw-semibold text-dark">{activeCategoryShorts.length}</span> shorts
                  </div>
                  <div className="d-flex align-items-center flex-wrap justify-content-center gap-1.5">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-secondary px-2.5 py-1 d-flex align-items-center gap-1"
                      disabled={currentPage === 1}
                      onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
                    >
                      <i className="bi bi-chevron-left"></i>
                      <span className="d-none d-sm-inline">Previous</span>
                    </button>

                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                      <button
                        key={pageNum}
                        type="button"
                        className={`btn btn-sm px-2.5 py-1 fw-semibold ${
                          currentPage === pageNum
                            ? "btn-primary-datadrix text-white shadow-xs"
                            : "btn-outline-light text-dark border"
                        }`}
                        onClick={() => handlePageChange(pageNum)}
                      >
                        {pageNum}
                      </button>
                    ))}

                    <button
                      type="button"
                      className="btn btn-sm btn-outline-secondary px-2.5 py-1 d-flex align-items-center gap-1"
                      disabled={currentPage === totalPages}
                      onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
                    >
                      <span className="d-none d-sm-inline">Next</span>
                      <i className="bi bi-chevron-right"></i>
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="card border shadow-sm rounded-4 p-4 p-sm-5 text-center bg-white">
              <div
                className="mx-auto mb-3 text-danger bg-danger-subtle p-3 rounded-circle d-flex align-items-center justify-content-center"
                style={{ width: "64px", height: "64px" }}
              >
                <i className="bi bi-play-btn-fill fs-2"></i>
              </div>
              <h3 className="h5 fw-bold text-dark">
                No {selectedCategory} MCQ Shorts uploaded yet
              </h3>
              <p className="text-muted small mx-auto mb-3" style={{ maxWidth: "480px" }}>
                YouTube Shorts MCQs for <strong>{selectedCategory}</strong> will appear here as soon as your instructor publishes them.
              </p>
              <div className="d-flex justify-content-center gap-2 flex-wrap">
                {isAdmin && (
                  <Link href="/admin/mcq-shorts" className="btn btn-sm btn-primary-datadrix px-3">
                    <i className="bi bi-plus-circle me-1"></i> Add {selectedCategory} Short
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => handleSelectCategory(null)}
                  className="btn btn-sm btn-outline-secondary px-3"
                >
                  <i className="bi bi-grid me-1"></i> View All Categories
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
