"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

export default function TopLoadingBar() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = () => {
    for (const id of timersRef.current) {
      clearTimeout(id);
    }
    timersRef.current = [];
  };

  useEffect(() => {
    clearTimers();
    if (!visible) return;
    setProgress(1);
    const hideTimer = setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, 180);
    timersRef.current.push(hideTimer);
    return clearTimers;
  }, [pathname]);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      const target = (e.target as HTMLElement | null)?.closest("a");
      if (!target || !target.href || target.target === "_blank" || target.hasAttribute("download")) return;

      try {
        const url = new URL(target.href, window.location.href);
        if (url.origin === window.location.origin && url.pathname !== window.location.pathname) {
          clearTimers();
          setVisible(true);
          setProgress(0.32);
          timersRef.current.push(setTimeout(() => setProgress(0.68), 90));
          timersRef.current.push(setTimeout(() => setProgress(0.88), 260));
          // Safety fallback so bar never hangs if navigation is aborted
          timersRef.current.push(
            setTimeout(() => {
              setVisible(false);
              setProgress(0);
            }, 6000)
          );
        }
      } catch {
        // Ignore malformed URLs
      }
    };

    const handlePageShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        clearTimers();
        setVisible(false);
        setProgress(0);
      }
    };

    document.addEventListener("click", handleClick, { capture: true, passive: true });
    window.addEventListener("pageshow", handlePageShow);
    return () => {
      document.removeEventListener("click", handleClick, { capture: true });
      window.removeEventListener("pageshow", handlePageShow);
      clearTimers();
    };
  }, []);

  if (!visible && progress === 0) return null;

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100%",
        height: "3px",
        transform: `scaleX(${progress})`,
        transformOrigin: "left center",
        background: "linear-gradient(90deg, #2563eb, #38bdf8, #6366f1)",
        boxShadow: "0 0 10px rgba(56, 189, 248, 0.7)",
        zIndex: 999999,
        transition: progress === 1 ? "transform 140ms ease-out, opacity 180ms ease" : "transform 220ms ease-out",
        opacity: progress === 1 ? 0 : 1,
        pointerEvents: "none",
      }}
    />
  );
}
