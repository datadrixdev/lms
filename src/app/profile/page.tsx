import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { ensureMongoSynced, getUserEarnedCaseStudyCertificates } from "@/lib/db";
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

  // Ensure case studies and submissions are synced from MongoDB Atlas
  await ensureMongoSynced({ tables: ["case_studies", "case_study_submissions"], maxAgeMs: 60000 });

  const { student, account } = session;
  const initialEarnedCertificates = getUserEarnedCaseStudyCertificates(account.id);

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
      initialEarnedCertificates={initialEarnedCertificates}
    />
  );
}
