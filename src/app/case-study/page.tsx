import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { ensureMongoSynced, getCaseStudies, getUserCaseStudySubmissions } from "@/lib/db";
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

  await ensureMongoSynced({ tables: ["case_studies", "case_study_submissions"], maxAgeMs: 15000 });
  const { student, account } = session;
  const isAdmin = account.role === "admin";
  const isFree = !isAdmin && student?.student_type === "free";
  const FREE_PLAN_CASE_STUDY_LIMIT = 5;
  const allCaseStudies = getCaseStudies();
  const initialSubmissions = getUserCaseStudySubmissions(account.id);
  const visibleCaseStudies = isFree
    ? allCaseStudies.slice(0, FREE_PLAN_CASE_STUDY_LIMIT)
    : allCaseStudies;
  const lockedCaseStudies = isFree
    ? allCaseStudies.slice(FREE_PLAN_CASE_STUDY_LIMIT).map((cs) => ({
        id: cs.id,
        title: cs.title,
      }))
    : [];

  return (
    <CompetitionsView
      caseStudies={visibleCaseStudies}
      initialSubmissions={initialSubmissions}
      isAdmin={isAdmin}
      isFree={isFree}
      totalCaseStudiesCount={allCaseStudies.length}
      lockedCaseStudies={lockedCaseStudies}
      userName={student?.username || account.email.split("@")[0]}
      userId={account.id}
    />
  );
}
