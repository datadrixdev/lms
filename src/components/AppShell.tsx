import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import DeviceTracker from "./DeviceTracker";
import DatadrixPublicNavbar from "./DatadrixPublicNavbar";
import { getSession } from "@/lib/auth";

interface AppShellProps {
  children: React.ReactNode;
}

export default async function AppShell({ children }: AppShellProps) {
  const session = await getSession();

  if (!session) {
    return (
      <>
        <DatadrixPublicNavbar />
        <main>{children}</main>
      </>
    );
  }

  const { account, student, deviceLocked, needsOnboarding } = session;
  const isAdmin = account.role === "admin";

  const userObj = {
    email: account.email,
    role: account.role,
    name: isAdmin ? "Datadrix Administrator" : student?.username,
    course: student?.course,
  };

  // If student needs onboarding, render Navbar with Sign Out button and no sidebar, exactly like Python base.html
  if (needsOnboarding) {
    return (
      <>
        <DeviceTracker />
        <Navbar user={userObj} needsOnboarding={true} />
        <main>{children}</main>
      </>
    );
  }

  return (
    <>
      <DeviceTracker />
      <Navbar user={userObj} />
      <div className="app-container">
        <Sidebar isAdmin={isAdmin} deviceLocked={deviceLocked} />
        <main className="app-main">{children}</main>
      </div>
    </>
  );
}
