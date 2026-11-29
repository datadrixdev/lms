"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { StudentRecord } from "@/lib/db";
import { withBasePath } from "@/lib/basePath";

interface StudentsListClientProps {
  initialStudents: StudentRecord[];
}

export default function StudentsListClient({ initialStudents }: StudentsListClientProps) {
  const router = useRouter();
  const [students, setStudents] = useState<StudentRecord[]>(initialStudents);
  const [syncing, setSyncing] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "danger" | "info"; text: string } | null>(null);

  // Sync state whenever server component re-renders with fresh initialStudents
  useEffect(() => {
    setStudents(initialStudents);
  }, [initialStudents]);

  // Client-side fetch to guarantee freshest records on mount or manual refresh
  const refreshStudents = async (showSuccessMsg = false) => {
    setRefreshing(true);
    try {
      const res = await fetch(withBasePath("/api/admin/students"));
      if (res.ok) {
        const data = await res.json();
        if (data.students) {
          setStudents(data.students);
          if (showSuccessMsg) {
            setMessage({ type: "success", text: "Student roster refreshed successfully." });
          }
        }
      }
    } catch (err: any) {
      console.error("Failed to refresh student roster:", err);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    refreshStudents();
  }, []);

  async function handleSync() {
    setSyncing(true);
    setMessage(null);
    try {
      const res = await fetch(withBasePath("/api/admin/students"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sync" }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Sync failed");
      }
      setMessage({ type: "info", text: data.message || `Sync completed. ${data.count} accounts provisioned.` });
      await refreshStudents();
      router.refresh();
    } catch (err: any) {
      setMessage({ type: "danger", text: err.message || "Failed to sync student accounts" });
    } finally {
      setSyncing(false);
    }
  }

  async function handleToggleStatus(id: number, currentActive: boolean, username: string) {
    if (currentActive && !confirm(`Revoke portal access for ${username}?`)) {
      return;
    }

    setActionLoading(id);
    setMessage(null);
    try {
      const res = await fetch(withBasePath("/api/admin/students"), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to update status");
      }

      setStudents((prev) =>
        prev.map((s) => (s.id === id ? { ...s, is_active: s.is_active === 1 ? 0 : 1 } : s))
      );
      router.refresh();
    } catch (err: any) {
      setMessage({ type: "danger", text: err.message || "Failed to update student status" });
    } finally {
      setActionLoading(null);
    }
  }

  async function handleDeleteStudent(id: number, username: string, studentId: string) {
    if (
      !confirm(
        `Are you sure you want to permanently delete student "${username}" (${studentId})?\n\nThis will remove their enrollment record, active sessions, and associated student LMS account.`
      )
    ) {
      return;
    }

    setDeletingId(id);
    setMessage(null);
    try {
      const res = await fetch(withBasePath("/api/admin/students"), {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to delete student");
      }

      setMessage({ type: "success", text: `Student ${username} (${studentId}) was permanently deleted.` });
      setStudents((prev) => prev.filter((s) => s.id !== id));
      router.refresh();
    } catch (err: any) {
      setMessage({ type: "danger", text: err.message || "Failed to delete student" });
    } finally {
      setDeletingId(null);
    }
  }

  function formatDate(dateStr: string) {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  }

  return (
    <div>
      {/* Top Header & Actions */}
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <div>
          <h1 className="h3 fw-bold text-dark mb-1">Registered Students Directory</h1>
          <p className="text-muted mb-0">
            Official Datadrix registration database records and synchronized LMS accounts.
          </p>
        </div>
        <div className="d-flex gap-2">
          <button
            type="button"
            onClick={() => refreshStudents(true)}
            disabled={refreshing}
            className="btn btn-secondary-datadrix"
            title="Fetch latest student roster from database"
          >
            <i className={`bi bi-arrow-clockwise me-1 ${refreshing ? "spin-icon" : ""}`}></i>
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
          <button
            type="button"
            onClick={handleSync}
            disabled={syncing}
            className="btn btn-secondary-datadrix"
            title="Scan for unprovisioned students and create LMS accounts"
          >
            <i className={`bi bi-arrow-repeat me-1 ${syncing ? "spin-icon" : ""}`}></i>
            {syncing ? "Syncing..." : "Sync LMS Accounts"}
          </button>
          <Link
            href="/admin/register-student"
            className="btn btn-primary-datadrix"
            style={{ width: "auto" }}
          >
            <i className="bi bi-person-plus-fill me-1"></i> Add Professional User
          </Link>
        </div>
      </div>

      {message && (
        <div className={`alert alert-${message.type} alert-dismissible fade show rounded-3 mb-4`} role="alert">
          <i className="bi bi-info-circle-fill me-2"></i>
          {message.text}
          <button type="button" className="btn-close" onClick={() => setMessage(null)}></button>
        </div>
      )}

      {/* Roster Table Card */}
      <div className="card border shadow-sm rounded-4 overflow-hidden">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light text-muted small text-uppercase">
              <tr>
                <th className="ps-4">Student ID</th>
                <th>Student Name</th>
                <th>Plan / Tier</th>
                <th>Email &amp; Mobile</th>
                <th>Course &amp; Duration</th>
                <th>LMS Account</th>
                <th className="text-end pe-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {students && students.length > 0 ? (
                students.map((s) => (
                  <tr key={s.id}>
                    <td className="ps-4 fw-bold text-primary">{s.student_id}</td>
                    <td>
                      <div className="fw-semibold text-dark">{s.username}</div>
                    </td>
                    <td>
                      {s.student_type === "professional" ? (
                        <span className="badge badge-professional-plan">
                          <svg
                            className="crown-icon me-1"
                            viewBox="0 0 24 24"
                            width="13"
                            height="13"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            style={{ verticalAlign: "-0.15em" }}
                          >
                            <path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14" />
                          </svg>
                          Professional Plan
                        </span>
                      ) : (
                        <span className="badge badge-free-plan">
                          <i className="bi bi-gift-fill me-1"></i> Free Plan ( Limited Access )
                        </span>
                      )}
                    </td>
                    <td>
                      <div className="small text-dark">{s.email}</div>
                      <div className="small text-muted">{s.phone}</div>
                    </td>
                    <td>
                      <div className="small fw-semibold text-dark">{s.course}</div>
                      <div className="small text-muted">{s.duration}</div>
                    </td>
                    <td>
                      {s.account_id ? (
                        s.must_change_password ? (
                          <span
                            className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle"
                            title="Initial password 'Datadrix@123' must be changed at first login"
                          >
                            <i className="bi bi-key me-1"></i> Initial Password
                          </span>
                        ) : (
                          <span className="badge bg-success-subtle text-success border border-success-subtle">
                            <i className="bi bi-shield-check me-1"></i> Activated
                          </span>
                        )
                      ) : (
                        <span className="badge bg-danger-subtle text-danger border border-danger-subtle">
                          <i className="bi bi-x-circle me-1"></i> Not Provisioned
                        </span>
                      )}
                    </td>
                    <td className="text-end pe-4">
                      <div className="d-inline-flex gap-2 justify-content-end">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(s.id, s.is_active === 1, s.username)}
                          disabled={actionLoading === s.id || deletingId === s.id}
                          className={`btn btn-sm ${
                            s.is_active === 1 ? "btn-outline-secondary" : "btn-outline-success"
                          }`}
                          title={s.is_active === 1 ? "Suspend access" : "Restore access"}
                        >
                          {actionLoading === s.id ? (
                            <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                          ) : s.is_active === 1 ? (
                            "Disable"
                          ) : (
                            "Activate"
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteStudent(s.id, s.username, s.student_id)}
                          disabled={actionLoading === s.id || deletingId === s.id}
                          className="btn btn-sm btn-outline-danger"
                          title="Permanently delete student"
                        >
                          {deletingId === s.id ? (
                            <>
                              <span className="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span>
                              Deleting...
                            </>
                          ) : (
                            <>
                              <i className="bi bi-trash me-1"></i> Delete
                            </>
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="text-center py-5 text-muted">
                    <i className="bi bi-people fs-1 d-block mb-2 text-muted"></i>
                    No students enrolled yet. Use the &quot;Add Professional User&quot; button or sign in via Google to create student accounts.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
