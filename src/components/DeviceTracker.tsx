"use client";

import { useEffect } from "react";
import { withBasePath } from "@/lib/basePath";

export default function DeviceTracker() {
  useEffect(() => {
    fetch(withBasePath("/api/profile/devices/sync"), { method: "POST" }).catch(() => {});
  }, []);

  return null;
}
