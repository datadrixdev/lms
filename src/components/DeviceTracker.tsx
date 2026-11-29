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
      sessionStorage.setItem("datadrix_device_synced_at", String(Date.now()));
    } catch {
      // Ignore storage access restrictions
    }
    fetch(withBasePath("/api/profile/devices/sync"), { method: "POST" }).catch(() => {});
  }, []);

  return null;
}
