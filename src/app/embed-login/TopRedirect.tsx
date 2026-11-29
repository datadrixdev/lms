"use client";

import { useEffect } from "react";
import { withBasePath } from "@/lib/basePath";

export default function TopRedirect({ to }: { to: string }) {
  useEffect(() => {
    const dest = withBasePath(to);
    try {
      if (window.top && window.top !== window) {
        window.top.location.href = dest;
        return;
      }
    } catch {
      // fallback to current window if cross-origin
    }
    window.location.href = dest;
  }, [to]);

  return (
    <div
      className="d-flex align-items-center justify-content-center text-white"
      style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #0b1329 0%, #111e38 50%, #0b1329 100%)",
      }}
    >
      <div className="text-center">
        <div className="spinner-border text-primary mb-2" role="status" />
        <div className="small text-white-50">Opening your Datadrix LMS portal...</div>
      </div>
    </div>
  );
}
