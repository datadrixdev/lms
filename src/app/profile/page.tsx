import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getUserDevices } from "@/lib/db";
import ProfileView from "./ProfileView";

export default async function ProfilePage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.needsOnboarding) {
    redirect("/onboarding");
  }

  const { student, account, deviceLocked } = session;
  const devices = getUserDevices(account.id);

  return (
    <ProfileView
      student={
        student || {
          id: 1,
          student_id: "DTX-ADMIN",
          username: "Administrator",
          email: account.email,
          phone: "9999999999",
          course: "Administration",
          start_date: "2026-01-01",
          duration: "Permanent",
          is_active: 1,
          created_at: "",
          updated_at: "",
          student_type: "professional",
        }
      }
      account={account}
      devices={devices}
      deviceLocked={deviceLocked}
    />
  );
}
