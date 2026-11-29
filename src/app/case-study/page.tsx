import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { ensureMongoSynced, getCaseStudies } from "@/lib/db";
import CompetitionsView from "../competitions/CompetitionsView";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function CaseStudyPage() {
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
  if (session.deviceLocked) {
    redirect("/my-devices");
  }

  await ensureMongoSynced({ tables: ["case_studies", "case_study_submissions"], maxAgeMs: 60000 });
  const { student, account } = session;
  const isAdmin = account.role === "admin";
  // Display all active case studies for every user (Google accounts and Professional accounts)
  const caseStudies = getCaseStudies();

  return (
    <CompetitionsView
      caseStudies={caseStudies}
      isAdmin={isAdmin}
      userName={student?.username || account.email.split("@")[0]}
      userId={account.id}
    />
  );
}
