"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { withBasePath } from "@/lib/basePath";

interface NavItem {
  href: string;
  label: string;
  icon: string;
  matchPaths?: string[];
  lockable?: boolean;
  isDevices?: boolean;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const ADMIN_NAV_GROUPS: NavGroup[] = [
  {
    title: "Admin Management",
    items: [
      { href: "/admin/dashboard", label: "Admin Dashboard", icon: "bi-speedometer2" },
    ],
  },
  {
    title: "Academic Management",
    items: [
      {
        href: "/admin/my-course",
        label: "My Course",
        icon: "bi-mortarboard-fill",
        matchPaths: ["/admin/my-course", "/my-course"],
      },
      { href: "/admin/my-course/add", label: "Add My Course", icon: "bi-plus-circle-fill" },
      {
        href: "/admin/learning-materials",
        label: "Learning Materials",
        icon: "bi-journal-text",
        matchPaths: ["/admin/learning-materials", "/admin/class-notes"],
      },
      {
        href: "/admin/learning-materials/add",
        label: "Add Learning Materials",
        icon: "bi-file-earmark-plus-fill",
        matchPaths: ["/admin/learning-materials/add", "/admin/class-notes/add"],
      },
      { href: "/admin/assignments", label: "Assignments", icon: "bi-clipboard-check-fill" },
      { href: "/admin/assignments/add", label: "Add Assignments", icon: "bi-plus-circle-fill" },
      {
        href: "/admin/knowledge-hub",
        label: "Knowledge Hub",
        icon: "bi-lightbulb-fill",
        matchPaths: ["/admin/knowledge-hub", "/admin/competitions", "/knowledge-hub"],
      },
      {
        href: "/admin/knowledge-hub/add",
        label: "Add Knowledge Hub",
        icon: "bi-plus-circle",
        matchPaths: ["/admin/knowledge-hub/add", "/admin/competitions/add"],
      },
      {
        href: "/admin/case-study",
        label: "Case Study",
        icon: "bi-briefcase-fill",
        matchPaths: ["/admin/case-study", "/admin/case-studies", "/case-study"],
      },
      {
        href: "/admin/case-study/add",
        label: "Add Case Study",
        icon: "bi-plus-circle-fill",
        matchPaths: ["/admin/case-study/add", "/admin/case-studies/add"],
      },
      {
        href: "/admin/mcq-shorts",
        label: "MCQ Shorts",
        icon: "bi-play-btn-fill",
        matchPaths: ["/admin/mcq-shorts", "/mcq-shorts"],
      },
    ],
  },
  {
    title: "Student Enrollment",
    items: [
      { href: "/admin/students", label: "Student Roster", icon: "bi-people-fill" },
      {
        href: "/admin/register-student",
        label: "Enroll Student",
        icon: "bi-person-plus-fill",
        matchPaths: ["/admin/register-student", "/admin/students/register"],
      },
    ],
  },
  {
    title: "Account",
    items: [
      { href: "/change-password", label: "Change Password", icon: "bi-shield-lock-fill" },
    ],
  },
];

const STUDENT_NAV_GROUPS: NavGroup[] = [
  {
    title: "Academic Portal",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: "bi-grid-fill", lockable: true },
      { href: "/my-course", label: "My Course", icon: "bi-journal-bookmark-fill", lockable: true },
      { href: "/learning-materials", label: "Learning Materials", icon: "bi-folder-fill", lockable: true },
      { href: "/knowledge-hub", label: "Knowledge Hub", icon: "bi-lightbulb-fill", lockable: true },
      { href: "/assignments", label: "Assignments", icon: "bi-clipboard-check-fill", lockable: true },
      {
        href: "/case-study",
        label: "Case Study",
        icon: "bi-briefcase-fill",
        matchPaths: ["/case-study", "/competitions"],
        lockable: true,
      },
      {
        href: "/mcq-shorts",
        label: "MCQ Shorts",
        icon: "bi-play-btn-fill",
        lockable: true,
      },
    ],
  },
  {
    title: "Account & Security",
    items: [
      { href: "/profile", label: "My Profile", icon: "bi-person-badge-fill" },
      {
        href: "/my-devices",
        label: "My Devices",
        icon: "bi-laptop-fill",
        matchPaths: ["/my-devices", "/my-device"],
        isDevices: true,
      },
      { href: "/change-password", label: "Change Password", icon: "bi-shield-lock-fill" },
    ],
  },
];

interface SidebarProps {
  isAdmin?: boolean;
  deviceLocked?: boolean;
  user?: {
    email: string;
    role: string;
    name?: string;
    course?: string;
  };
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
  onOpenMobile?: () => void;
}

export default function Sidebar({
  isAdmin,
  deviceLocked,
  user,
  mobileOpen = false,
  onCloseMobile,
  onOpenMobile,
}: SidebarProps) {
  const pathname = usePathname();

  async function handleSignOut() {
    await fetch(withBasePath("/api/auth/logout"), { method: "POST" });
    window.location.href = withBasePath("/login");
  }

  const isItemActive = (item: NavItem) => {
    if (item.matchPaths) {
      return item.matchPaths.some((p) => pathname === p || pathname.startsWith(p + "/"));
    }
    return pathname === item.href || (item.href === "/knowledge-hub" && pathname.startsWith("/knowledge-hub/"));
  };

  const groups = isAdmin ? ADMIN_NAV_GROUPS : STUDENT_NAV_GROUPS;

  const renderNavContent = (isMobileDrawer = false) => (
    <>
      {!isAdmin && deviceLocked && (
        <div className="px-2 mb-2">
          <span className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle w-100 py-1.5 px-2 text-wrap small d-flex align-items-center justify-content-center gap-1">
            <i className="bi bi-lock-fill text-warning"></i> 3-Device Limit Lock
          </span>
        </div>
      )}

      {groups.map((group, idx) => (
        <div key={group.title} className={idx > 0 ? "mt-3" : ""}>
          <div className="sidebar-section-title">{group.title}</div>
          {group.items.map((item) => {
            const active = isItemActive(item);
            const lockedStyle = !isAdmin && deviceLocked && item.lockable ? "opacity-75" : "";
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={false}
                onClick={(e) => {
                  if (isMobileDrawer && onCloseMobile) {
                    onCloseMobile();
                  }
                  if (item.href === "/knowledge-hub" && typeof window !== "undefined") {
                    window.dispatchEvent(new CustomEvent("knowledge-hub:reset"));
                  }
                  if (item.href === "/assignments" && typeof window !== "undefined") {
                    window.dispatchEvent(new CustomEvent("assignments:reset"));
                  }
                  if (item.href === "/mcq-shorts" && typeof window !== "undefined") {
                    window.dispatchEvent(new CustomEvent("mcq-shorts:reset"));
                  }
                }}
                className={`nav-link-datadrix ${active ? "active" : ""} ${lockedStyle}`}
              >
                <i className={`bi ${item.icon}`}></i>
                <span>{item.label}</span>
                {!isAdmin && deviceLocked && item.lockable && (
                  <i className="bi bi-lock-fill ms-auto small text-muted"></i>
                )}
                {!isAdmin && deviceLocked && item.isDevices && (
                  <span
                    className="badge bg-warning text-dark ms-auto rounded-pill px-2"
                    style={{ fontSize: "0.68rem" }}
                  >
                    <i className="bi bi-exclamation-circle-fill me-1"></i>3 Locked
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      ))}

      <div className="mt-4 pt-3 border-top">
        <button
          onClick={handleSignOut}
          className="nav-link-datadrix text-danger border-0 bg-transparent w-100 text-start"
        >
          <i className="bi bi-box-arrow-left"></i>
          <span>Sign Out</span>
        </button>
      </div>
    </>
  );

  const bottomTabs = isAdmin
    ? [
        { href: "/admin/dashboard", label: "Home", icon: "bi-speedometer2" },
        { href: "/admin/students", label: "Students", icon: "bi-people-fill" },
        { href: "/admin/assignments", label: "Tasks", icon: "bi-clipboard-check-fill" },
        { href: "/admin/learning-materials", label: "Notes", icon: "bi-journal-text" },
      ]
    : [
        { href: "/dashboard", label: "Home", icon: "bi-grid-fill" },
        { href: "/my-course", label: "Course", icon: "bi-journal-bookmark-fill" },
        { href: "/learning-materials", label: "Notes", icon: "bi-folder-fill" },
        { href: "/case-study", label: "Arena", icon: "bi-briefcase-fill" },
      ];

  const displayName = user?.name || user?.email || "Student";

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="app-sidebar">{renderNavContent(false)}</aside>

      {/* Mobile Slide-Over Navigation Drawer */}
      {mobileOpen && (
        <div
          className="mobile-drawer-backdrop d-lg-none"
          onClick={onCloseMobile}
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
        >
          <aside
            className="mobile-drawer-panel"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer User Header */}
            <div className="mobile-drawer-header">
              <div className="d-flex align-items-center gap-2.5 min-w-0">
                <div className="mobile-drawer-avatar">
                  {displayName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="fw-bold text-dark text-truncate" style={{ fontSize: "0.92rem" }}>
                    {displayName}
                  </div>
                  <div className="text-muted text-truncate" style={{ fontSize: "0.75rem" }}>
                    {isAdmin ? "Administrator" : user?.course || user?.email}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onCloseMobile}
                className="btn btn-sm btn-light border rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                style={{ width: "32px", height: "32px" }}
                aria-label="Close menu"
              >
                <i className="bi bi-x-lg"></i>
              </button>
            </div>

            <div className="mobile-drawer-body">{renderNavContent(true)}</div>
          </aside>
        </div>
      )}

      {/* Mobile Bottom Quick-Access Bar */}
      <nav className="mobile-bottom-nav d-lg-none" aria-label="Quick navigation">
        {bottomTabs.map((tab) => {
          const active =
            pathname === tab.href ||
            (tab.href === "/case-study" && pathname === "/competitions");
          return (
            <Link
              key={tab.href}
              href={tab.href}
              prefetch={false}
              className={`mobile-bottom-tab ${active ? "active" : ""}`}
            >
              <i className={`bi ${tab.icon}`}></i>
              <span>{tab.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={onOpenMobile}
          className={`mobile-bottom-tab border-0 bg-transparent ${mobileOpen ? "active" : ""}`}
        >
          <i className="bi bi-grid-3x3-gap-fill"></i>
          <span>Menu</span>
        </button>
      </nav>
    </>
  );
}
