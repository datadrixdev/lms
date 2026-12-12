"use client";

import React, { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import { OPEN_UPGRADE_MODAL_EVENT } from "@/lib/upgradeModal";

const UpgradeProfessionalModal = dynamic(() => import("./UpgradeProfessionalModal"), {
  ssr: false,
});

interface PortalShellProps {
  user: {
    email: string;
    role: string;
    name?: string;
    course?: string;
    phone?: string;
    studentId?: string;
  };
  isAdmin: boolean;
  deviceLocked?: boolean;
  children: React.ReactNode;
}

export default function PortalShell({
  user,
  isAdmin,
  deviceLocked,
  children,
}: PortalShellProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [upgradeModalMounted, setUpgradeModalMounted] = useState(false);

  useEffect(() => {
    const onOpenUpgrade = () => setUpgradeModalMounted(true);
    window.addEventListener(OPEN_UPGRADE_MODAL_EVENT, onOpenUpgrade);
    return () => window.removeEventListener(OPEN_UPGRADE_MODAL_EVENT, onOpenUpgrade);
  }, []);

  // Close drawer automatically after route changes
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  // Close drawer on Escape key
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  return (
    <>
      <Navbar
        user={user}
        mobileMenuOpen={mobileMenuOpen}
        onToggleMobileMenu={() => setMobileMenuOpen((prev) => !prev)}
      />
      <div className="app-container">
        <Sidebar
          isAdmin={isAdmin}
          deviceLocked={deviceLocked}
          user={user}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          onOpenMobile={() => setMobileMenuOpen(true)}
        />
        <main className="app-main">{children}</main>
      </div>
      {upgradeModalMounted && <UpgradeProfessionalModal user={user} initialOpen={true} />}
    </>
  );
}
