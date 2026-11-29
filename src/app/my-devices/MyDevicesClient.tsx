"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { StudentRecord, LMSAccountRecord, UserDeviceRecord } from "@/lib/db";
import { withBasePath } from "@/lib/basePath";

interface MyDevicesClientProps {
  student?: StudentRecord;
  account: LMSAccountRecord;
  devices: UserDeviceRecord[];
  deviceLocked?: boolean;
}

export default function MyDevicesClient({
  student,
  account,
  devices,
  deviceLocked,
}: MyDevicesClientProps) {
  const router = useRouter();
  const [deviceList, setDeviceList] = useState<UserDeviceRecord[]>(devices);
  const [revoking, setRevoking] = useState<number | null>(null);
  const [showLockModal, setShowLockModal] = useState(Boolean(deviceLocked));
  const [message, setMessage] = useState<{ type: "success" | "danger" | "info"; text: string } | null>(null);

  // Sync active devices in background
  useEffect(() => {
    fetch(withBasePath("/api/profile/devices/sync"), { method: "POST" })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.devices) {
          setDeviceList(data.devices);
        }
      })
      .catch(() => {});
  }, []);

  async function handleRevoke(deviceId: number) {
    if (!confirm("Are you sure you want to remove this saved device?")) return;
    setRevoking(deviceId);
    setMessage(null);
    try {
      const res = await fetch(withBasePath("/api/profile/devices/revoke"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceId }),
      });
      if (res.ok) {
        const data = await res.json();
        const nextList: UserDeviceRecord[] = data.devices || deviceList.filter((d) => d.id !== deviceId);
        setDeviceList(nextList);
        if (nextList.length < 3) {
          setShowLockModal(false);
        }
        setMessage({
          type: "success",
          text: "Device removed! Access unlocked. Redirecting to dashboard...",
        });
        setTimeout(() => {
          window.location.href = withBasePath("/dashboard");
        }, 800);
      } else {
        const data = await res.json();
        setMessage({ type: "danger", text: data.error || "Failed to remove device." });
      }
    } catch (err: any) {
      setMessage({ type: "danger", text: err.message || "Failed to remove device." });
    } finally {
      setRevoking(null);
    }
  }

  const isLocked = Boolean(deviceLocked) && deviceList.length >= 3;

  return (
    <div>
      {/* 3-Device Limit Popup Modal */}
      {showLockModal && (
        <div
          className="modal fade show d-block"
          style={{ backgroundColor: "rgba(15, 23, 42, 0.75)", zIndex: 1060 }}
          tabIndex={-1}
          role="dialog"
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
              <div className="modal-header border-0 bg-warning bg-opacity-10 pb-2">
                <div className="d-flex align-items-center gap-2 text-warning-emphasis">
                  <div
                    className="bg-warning text-white rounded-circle p-2 d-flex align-items-center justify-content-center"
                    style={{ width: "38px", height: "38px" }}
                  >
                    <i className="bi bi-shield-lock-fill fs-5"></i>
                  </div>
                  <h5 className="modal-title fw-bold text-dark mb-0">3-Device Limit Reached</h5>
                </div>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowLockModal(false)}
                  aria-label="Close"
                ></button>
              </div>
              <div className="modal-body pt-2 pb-3">
                <p className="text-secondary small mb-3">
                  Your Datadrix LMS student account allows a maximum of <strong>3 registered devices</strong>. You have reached this limit.
                </p>
                <div className="p-3 bg-light rounded-3 border mb-3 small">
                  <strong className="text-dark d-block mb-1">
                    <i className="bi bi-exclamation-triangle-fill text-warning me-1"></i> Action Required:
                  </strong>
                  <span className="text-muted">
                    Please delete at least one saved device from the list below to authorize this device and unlock full access to your portal.
                  </span>
                </div>
              </div>
              <div className="modal-footer border-0 pt-0">
                <button
                  type="button"
                  className="btn btn-primary-datadrix w-100"
                  onClick={() => {
                    setShowLockModal(false);
                    document.getElementById("savedDevicesSection")?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  Manage Saved Devices
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Top Header */}
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <div>
          <h1 className="h3 fw-bold text-dark mb-1">My Authorized Devices</h1>
          <p className="text-muted mb-0">
            Manage your registered devices, browser sessions, and security access policy.
          </p>
        </div>
        {!isLocked && (
          <Link href="/dashboard" className="btn btn-secondary-datadrix">
            <i className="bi bi-grid-fill me-1"></i> Go to Dashboard
          </Link>
        )}
      </div>

      {/* Notifications */}
      {message && (
        <div className={`alert alert-${message.type} alert-dismissible fade show rounded-3 mb-4`} role="alert">
          <i className="bi bi-info-circle-fill me-2"></i>
          {message.text}
          <button type="button" className="btn-close" onClick={() => setMessage(null)}></button>
        </div>
      )}

      {/* 3-Device Locked Warning Banner */}
      {isLocked && (
        <div className="alert alert-warning border-warning-subtle shadow-sm rounded-4 p-3 mb-4">
          <div className="d-flex align-items-start gap-3">
            <div className="bg-warning text-white rounded-circle p-2 d-flex align-items-center justify-content-center shrink-0">
              <i className="bi bi-shield-exclamation fs-4"></i>
            </div>
            <div>
              <h5 className="fw-bold text-dark mb-1">3 Authorized Devices Limit Reached</h5>
              <p className="text-secondary small mb-2">
                Your account is currently authorized on 3 active devices. To access courses, dashboard, and case studies from this current device, please delete at least one older device below.
              </p>
              <button
                type="button"
                className="btn btn-sm btn-warning text-dark fw-bold"
                onClick={() => setShowLockModal(true)}
              >
                <i className="bi bi-info-circle me-1"></i> View Instructions
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Saved Devices Management Card */}
      <div className="card border shadow-sm rounded-4 p-4 bg-white" id="savedDevicesSection">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <div>
            <h3 className="h5 fw-bold text-dark mb-0">Authorized Active Devices</h3>
            <small className="text-muted">Maximum 3 concurrent devices allowed per Datadrix security policy</small>
          </div>
          <span className={`badge ${deviceList.length >= 3 ? "bg-danger-subtle text-danger border border-danger-subtle" : "bg-primary-subtle text-primary border border-primary-subtle"}`}>
            {deviceList.length} / 3 Devices
          </span>
        </div>

        {/* Small Instruction Box Under Device Header */}
        <div className="alert alert-info border-info-subtle bg-info-subtle py-2 px-3 small rounded-3 mb-3 d-flex align-items-center gap-2">
          <i className="bi bi-info-circle-fill text-primary fs-6 flex-shrink-0"></i>
          <span>
            <strong>Instruction:</strong> Click <strong>Remove Device</strong> next to any saved device below to delete it and free up an authorization slot for this device.
          </span>
        </div>

        {/* Device List */}
        <div className="d-flex flex-column gap-2">
          {deviceList.length === 0 ? (
            <div className="text-center py-4 text-muted border rounded-3 bg-light">
              <i className="bi bi-shield-check fs-2 text-primary d-block mb-2"></i>
              <div className="fw-semibold text-dark">No devices registered yet</div>
              <small>Your active device will be registered automatically upon access.</small>
            </div>
          ) : (
            deviceList.map((dev) => (
              <div
                key={dev.id}
                className="p-3 bg-light rounded-3 border d-flex justify-content-between align-items-center flex-wrap gap-2"
              >
                <div className="d-flex align-items-center gap-3">
                  <div className="bg-primary-subtle text-primary p-2 rounded-2 fs-5">
                    <i className={`bi bi-${dev.device_type === "mobile" ? "phone" : "laptop"}`}></i>
                  </div>
                  <div>
                    <div className="fw-semibold text-dark">{dev.device_name}</div>
                    <small className="text-muted">
                      {dev.browser || "Browser"} on {dev.os || "OS"} &bull; Last active: {dev.last_active_at}
                    </small>
                  </div>
                </div>
                <button
                  onClick={() => handleRevoke(dev.id)}
                  disabled={revoking === dev.id}
                  className="btn btn-sm btn-outline-danger"
                  title="Remove this device authorization"
                >
                  {revoking === dev.id ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span>
                      Removing...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-trash3 me-1"></i> Remove Device
                    </>
                  )}
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
