import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import ProfileView from "./ProfileView";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function ProfilePage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.account.must_change_password && session.account.role !== "admin") {
    redirect("/change-password?first_login=1");
  }
  if (session.needsOnboarding) {
    redirect("/onboarding");
  }

  const { student, account } = session;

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
    />
  );
}
