"use client";

import { useEffect } from "react";
import { withBasePath } from "@/lib/basePath";

const SYNC_TTL_MS = 5 * 60 * 1000;

export default function DeviceTracker() {
  useEffect(() => {
    try {
      const last = Number(sessionStorage.getItem("datadrix_device_synced_at") || "0");
      if (last && Date.now() - last < SYNC_TTL_MS) {
        return;
      }
    } catch {
      // Ignore storage access restrictions
    }

    const syncDevice = () => {
      try {
        sessionStorage.setItem("datadrix_device_synced_at", String(Date.now()));
      } catch {
        // Ignore storage access restrictions
      }
      fetch(withBasePath("/api/profile/devices/sync"), { method: "POST" }).catch(() => {});
    };

    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof win.requestIdleCallback === "function") {
      const id = win.requestIdleCallback(syncDevice, { timeout: 2500 });
      return () => win.cancelIdleCallback?.(id);
    }

    const timer = window.setTimeout(syncDevice, 1500);
    return () => window.clearTimeout(timer);
  }, []);

  return null;
}
