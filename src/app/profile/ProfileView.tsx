"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { StudentRecord, LMSAccountRecord, UserDeviceRecord } from "@/lib/db";

interface ProfileViewProps {
  student: StudentRecord;
  account: LMSAccountRecord;
  devices: UserDeviceRecord[];
  deviceLocked?: boolean;
}

export default function ProfileView({ student, account, devices, deviceLocked }: ProfileViewProps) {
  const router = useRouter();
  const [deviceList, setDeviceList] = useState<UserDeviceRecord[]>(devices);
  const [revoking, setRevoking] = useState<number | null>(null);

  useEffect(() => {
    fetch("/api/profile/devices/sync", { method: "POST" })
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
    try {
      const res = await fetch("/api/profile/devices/revoke", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceId }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.devices) {
          setDeviceList(data.devices);
        } else {
          setDeviceList((prev) => prev.filter((d) => d.id !== deviceId));
        }
        router.refresh();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setRevoking(null);
    }
  }

  const isProfessional = student.student_type !== "free";

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="h3 fw-bold text-dark mb-1">Student Profile</h1>
          <p className="text-muted mb-0">
            Official registration records and student identity details on file with Datadrix Institute.
          </p>
        </div>
      </div>

      <div className="row g-4">
        {/* Profile Summary Card */}
        <div className="col-lg-4">
          <div className="card border shadow-sm rounded-4 p-4 text-center bg-white">
            <div
              className="bg-primary text-white rounded-circle mx-auto d-flex align-items-center justify-content-center mb-3"
              style={{ width: "80px", height: "80px", fontSize: "2rem", fontWeight: 700 }}
            >
              {student.username.charAt(0).toUpperCase()}
            </div>
            <h2 className="h5 fw-bold text-dark mb-1">{student.username}</h2>
            <p className="text-muted small mb-2">{student.course}</p>
            <div>
              <span className="badge bg-success-subtle text-success border border-success-subtle px-3 py-1">
                <i className="bi bi-patch-check-fill me-1"></i> Active Student
              </span>
            </div>

            <hr className="my-4" />

            <div className="text-start small">
              <div className="d-flex justify-content-between py-2 border-bottom">
                <span className="text-muted">Student ID</span>
                <span className="fw-bold text-dark">{student.student_id}</span>
              </div>
              <div className="d-flex justify-content-between py-2 border-bottom">
                <span className="text-muted">Plan Tier</span>
                <span className={`fw-bold ${isProfessional ? "text-primary" : "text-secondary"}`}>
                  {isProfessional ? "Professional Plan" : "Free Plan"}
                </span>
              </div>
              <div className="d-flex justify-content-between py-2 border-bottom">
                <span className="text-muted">Saved Devices</span>
                <span className={`fw-bold ${deviceList.length >= 3 ? "text-danger" : "text-success"}`}>
                  {deviceList.length} / 3 Active
                </span>
              </div>
              <div className="d-flex justify-content-between py-2">
                <span className="text-muted">Registered Email</span>
                <span className="text-dark">{student.email}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Detailed Enrollment & Devices */}
        <div className="col-lg-8">
          {deviceLocked && (
            <div className="alert alert-warning border-warning-subtle bg-warning bg-opacity-10 rounded-4 p-4 mb-4 shadow-sm">
              <div className="d-flex align-items-start gap-3">
                <div
                  className="rounded-circle bg-warning bg-opacity-25 p-2 text-warning fs-3 flex-shrink-0 d-flex align-items-center justify-content-center"
                  style={{ width: "48px", height: "48px" }}
                >
                  <i className="bi bi-shield-exclamation text-warning"></i>
                </div>
                <div className="flex-grow-1">
                  <div className="d-flex align-items-center gap-2 mb-1">
                    <h4 className="h6 fw-bold text-dark mb-0">Multiple Devices Detected &bull; Action Required</h4>
                    <span className="badge bg-danger text-white rounded-pill px-2.5 py-1 small">Portal Locked</span>
                  </div>
                  <p className="small text-secondary mb-2" style={{ lineHeight: 1.6 }}>
                    You have logged in from a new device, but your account already has <strong>3 authorized devices</strong>.
                    Kindly <strong>delete at least one of your saved devices below</strong> to authorize this device and unlock full access.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Official Info */}
          <div className="card border shadow-sm rounded-4 p-4 mb-4 bg-white">
            <h3 className="h5 fw-bold text-dark mb-3">Official Enrollment Information</h3>
            <div className="row g-3">
              <div className="col-md-6">
                <div className="p-3 bg-light rounded-3 border">
                  <small className="text-muted d-block mb-1">Student Full Name</small>
                  <div className="fw-semibold text-dark">{student.username}</div>
                </div>
              </div>
              <div className="col-md-6">
                <div className="p-3 bg-light rounded-3 border">
                  <small className="text-muted d-block mb-1">Registered Student ID</small>
                  <div className="fw-semibold text-dark">{student.student_id}</div>
                </div>
              </div>
              <div className="col-md-6">
                <div className="p-3 bg-light rounded-3 border">
                  <small className="text-muted d-block mb-1">Registered Email Address</small>
                  <div className="fw-semibold text-dark">{student.email}</div>
                </div>
              </div>
              <div className="col-md-6">
                <div className="p-3 bg-light rounded-3 border">
                  <small className="text-muted d-block mb-1">Registered Mobile Number</small>
                  <div className="fw-semibold text-dark">{student.phone}</div>
                </div>
              </div>
              <div className="col-md-6">
                <div className="p-3 bg-light rounded-3 border">
                  <small className="text-muted d-block mb-1">Enrolled Course</small>
                  <div className="fw-semibold text-dark">{student.course}</div>
                </div>
              </div>
              <div className="col-md-6">
                <div className="p-3 bg-light rounded-3 border">
                  <small className="text-muted d-block mb-1">Program Duration</small>
                  <div className="fw-semibold text-dark">{student.duration || "6 Months"}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Saved Devices Management */}
          <div className="card border shadow-sm rounded-4 p-4 bg-white" id="savedDevicesSection">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div>
                <h3 className="h5 fw-bold text-dark mb-0">Authorized Active Devices</h3>
                <small className="text-muted">Maximum 3 concurrent devices allowed per student policy</small>
              </div>
              <span className="badge bg-primary-subtle text-primary border border-primary-subtle">
                {deviceList.length} / 3 Devices
              </span>
            </div>

            <div className="d-flex flex-column gap-2">
              {deviceList.length === 0 ? (
                <div className="text-center py-4 text-muted border rounded-3 bg-light">
                  <i className="bi bi-shield-check fs-2 text-primary d-block mb-2"></i>
                  <div className="fw-semibold text-dark">No devices registered yet</div>
                  <small>Your active device will be registered automatically.</small>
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
                    >
                      <i className="bi bi-trash3 me-1"></i> Remove Device
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
