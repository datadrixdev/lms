"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { withBasePath } from "@/lib/basePath";

interface SidebarProps {
  isAdmin?: boolean;
  deviceLocked?: boolean;
}

export default function Sidebar({ isAdmin, deviceLocked }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleSignOut() {
    await fetch(withBasePath("/api/auth/logout"), { method: "POST" });
    window.location.href = withBasePath("/login");
  }

  const isActive = (path: string) => pathname === path;
  const isStartsWith = (prefix: string) => pathname.startsWith(prefix);

  if (isAdmin) {
    return (
      <aside className="app-sidebar">
        <div className="sidebar-section-title">Admin Management</div>
        <Link
          href="/admin/dashboard"
          className={`nav-link-datadrix ${isActive("/admin/dashboard") ? "active" : ""}`}
        >
          <i className="bi bi-speedometer2"></i>
          <span>Admin Dashboard</span>
        </Link>

        <div className="sidebar-section-title mt-3">Academic Management</div>
        <Link
          href="/admin/my-course"
          className={`nav-link-datadrix ${isActive("/admin/my-course") || isActive("/my-course") ? "active" : ""}`}
        >
          <i className="bi bi-mortarboard-fill"></i>
          <span>My Course</span>
        </Link>
        <Link
          href="/admin/my-course/add"
          className={`nav-link-datadrix ${isActive("/admin/my-course/add") ? "active" : ""}`}
        >
          <i className="bi bi-plus-circle-fill"></i>
          <span>Add My Course</span>
        </Link>

        <Link
          href="/admin/learning-materials"
          className={`nav-link-datadrix ${isActive("/admin/learning-materials") || isActive("/admin/class-notes") ? "active" : ""}`}
        >
          <i className="bi bi-journal-text"></i>
          <span>Learning Materials</span>
        </Link>
        <Link
          href="/admin/learning-materials/add"
          className={`nav-link-datadrix ${isActive("/admin/learning-materials/add") || isActive("/admin/class-notes/add") ? "active" : ""}`}
        >
          <i className="bi bi-file-earmark-plus-fill"></i>
          <span>Add Learning Materials</span>
        </Link>

        <Link
          href="/admin/assignments"
          className={`nav-link-datadrix ${isActive("/admin/assignments") ? "active" : ""}`}
        >
          <i className="bi bi-clipboard-check-fill"></i>
          <span>Assignments</span>
        </Link>
        <Link
          href="/admin/assignments/add"
          className={`nav-link-datadrix ${isActive("/admin/assignments/add") ? "active" : ""}`}
        >
          <i className="bi bi-plus-circle-fill"></i>
          <span>Add Assignments</span>
        </Link>

        <Link
          href="/admin/knowledge-hub"
          className={`nav-link-datadrix ${isActive("/admin/knowledge-hub") || isActive("/admin/competitions") || isActive("/knowledge-hub") ? "active" : ""}`}
        >
          <i className="bi bi-lightbulb-fill"></i>
          <span>knowledge Hub</span>
        </Link>
        <Link
          href="/admin/knowledge-hub/add"
          className={`nav-link-datadrix ${isActive("/admin/knowledge-hub/add") || isActive("/admin/competitions/add") ? "active" : ""}`}
        >
          <i className="bi bi-plus-circle"></i>
          <span>Add knowledge Hub</span>
        </Link>

        <Link
          href="/admin/case-study"
          className={`nav-link-datadrix ${isActive("/admin/case-study") || isActive("/admin/case-studies") || isActive("/case-study") ? "active" : ""}`}
        >
          <i className="bi bi-briefcase-fill"></i>
          <span>Case Study</span>
        </Link>
        <Link
          href="/admin/case-study/add"
          className={`nav-link-datadrix ${isActive("/admin/case-study/add") || isActive("/admin/case-studies/add") ? "active" : ""}`}
        >
          <i className="bi bi-plus-circle-fill"></i>
          <span>Add Case Study</span>
        </Link>

        <div className="sidebar-section-title mt-3">Student Enrollment</div>
        <Link
          href="/admin/students"
          className={`nav-link-datadrix ${isActive("/admin/students") ? "active" : ""}`}
        >
          <i className="bi bi-people-fill"></i>
          <span>Student Roster</span>
        </Link>
        <Link
          href="/admin/register-student"
          className={`nav-link-datadrix ${isActive("/admin/register-student") || isActive("/admin/students/register") ? "active" : ""}`}
        >
          <i className="bi bi-person-plus-fill"></i>
          <span>Enroll Student</span>
        </Link>

        <div className="sidebar-section-title mt-3">Account</div>
        <Link
          href="/change-password"
          className={`nav-link-datadrix ${isActive("/change-password") ? "active" : ""}`}
        >
          <i className="bi bi-shield-lock-fill"></i>
          <span>Change Password</span>
        </Link>

        <div className="mt-4 pt-3 border-top">
          <button
            onClick={handleSignOut}
            className="nav-link-datadrix text-danger border-0 bg-transparent w-100 text-start"
          >
            <i className="bi bi-box-arrow-left"></i>
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    );
  }

  // Student Navigation
  return (
    <aside className="app-sidebar">
      <div className="sidebar-section-title">Academic Portal</div>
      {deviceLocked && (
        <div className="px-2 mb-2">
          <span className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle w-100 py-1.5 px-2 text-wrap small d-flex align-items-center justify-content-center gap-1">
            <i className="bi bi-lock-fill text-warning"></i> 3-Device Limit Lock
          </span>
        </div>
      )}
      <Link
        href="/dashboard"
        className={`nav-link-datadrix ${isActive("/dashboard") ? "active" : ""} ${deviceLocked ? "opacity-75" : ""}`}
      >
        <i className="bi bi-grid-fill"></i>
        <span>Dashboard</span>
        {deviceLocked && <i className="bi bi-lock-fill ms-auto small text-muted"></i>}
      </Link>
      <Link
        href="/my-course"
        className={`nav-link-datadrix ${isActive("/my-course") ? "active" : ""} ${deviceLocked ? "opacity-75" : ""}`}
      >
        <i className="bi bi-journal-bookmark-fill"></i>
        <span>My Course</span>
        {deviceLocked && <i className="bi bi-lock-fill ms-auto small text-muted"></i>}
      </Link>
      <Link
        href="/learning-materials"
        className={`nav-link-datadrix ${isActive("/learning-materials") ? "active" : ""} ${deviceLocked ? "opacity-75" : ""}`}
      >
        <i className="bi bi-folder-fill"></i>
        <span>Learning Materials</span>
        {deviceLocked && <i className="bi bi-lock-fill ms-auto small text-muted"></i>}
      </Link>
      <Link
        href="/knowledge-hub"
        className={`nav-link-datadrix ${isActive("/knowledge-hub") ? "active" : ""} ${deviceLocked ? "opacity-75" : ""}`}
      >
        <i className="bi bi-lightbulb-fill"></i>
        <span>Knowledge Hub</span>
        {deviceLocked && <i className="bi bi-lock-fill ms-auto small text-muted"></i>}
      </Link>
      <Link
        href="/assignments"
        className={`nav-link-datadrix ${isActive("/assignments") ? "active" : ""} ${deviceLocked ? "opacity-75" : ""}`}
      >
        <i className="bi bi-clipboard-check-fill"></i>
        <span>Assignments</span>
        {deviceLocked && <i className="bi bi-lock-fill ms-auto small text-muted"></i>}
      </Link>
      <Link
        href="/case-study"
        className={`nav-link-datadrix ${isActive("/case-study") || isActive("/competitions") ? "active" : ""} ${deviceLocked ? "opacity-75" : ""}`}
      >
        <i className="bi bi-briefcase-fill"></i>
        <span>Case Study</span>
        {deviceLocked && <i className="bi bi-lock-fill ms-auto small text-muted"></i>}
      </Link>

      <div className="sidebar-section-title mt-4">Account &amp; Security</div>
      <Link
        href="/profile"
        className={`nav-link-datadrix ${isActive("/profile") ? "active" : ""}`}
      >
        <i className="bi bi-person-badge-fill"></i>
        <span>My Profile</span>
      </Link>
      <Link
        href="/my-devices"
        className={`nav-link-datadrix ${isActive("/my-devices") || isActive("/my-device") ? "active" : ""}`}
      >
        <i className="bi bi-laptop-fill"></i>
        <span>My Devices</span>
        {deviceLocked && (
          <span className="badge bg-warning text-dark ms-auto rounded-pill px-2" style={{ fontSize: "0.68rem" }}>
            <i className="bi bi-exclamation-circle-fill me-1"></i>3 Locked
          </span>
        )}
      </Link>
      <Link
        href="/change-password"
        className={`nav-link-datadrix ${isActive("/change-password") ? "active" : ""}`}
      >
        <i className="bi bi-shield-lock-fill"></i>
        <span>Change Password</span>
      </Link>

      <div className="mt-4 pt-3 border-top">
        <button
          onClick={handleSignOut}
          className="nav-link-datadrix text-danger border-0 bg-transparent w-100 text-start"
        >
          <i className="bi bi-box-arrow-left"></i>
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
