"use client";

import { useEffect } from "react";

export default function DeviceTracker() {
  useEffect(() => {
    fetch("/api/profile/devices/sync", { method: "POST" }).catch(() => {});
  }, []);

  return null;
}
