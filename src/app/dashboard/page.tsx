import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import {
  ensureMongoSynced,
  getAssignments,
  getAssignmentSubmissionsForAccount,
  getCaseStudies,
  getMcqShortDoneMap,
  getMcqShorts,
  getUserCaseStudySubmissions,
} from "@/lib/db";
import DashboardClient from "./DashboardClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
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

  const { account, student, deviceLocked } = session;
  if (deviceLocked) {
    redirect("/my-devices");
  }
  if (account.role === "admin") {
    redirect("/admin/dashboard");
  }

  await ensureMongoSynced({
    tables: [
      "students",
      "assignments",
      "assignment_submissions",
      "case_studies",
      "case_study_submissions",
      "mcq_shorts",
      "mcq_short_progress",
    ],
    maxAgeMs: 15000,
  });

  const course = student?.course || "Data Science & Machine Learning";

  const allAssignments = getAssignments(course);
  const assignmentSubs = getAssignmentSubmissionsForAccount(account.id);
  const completedAssignmentIds = new Set(
    assignmentSubs
      .filter((s) => s.status === "submitted" || s.status === "graded")
      .map((s) => s.assignment_id)
  );
  const totalAssignments = allAssignments.length;
  const completedAssignments = allAssignments.filter((a) => completedAssignmentIds.has(a.id)).length;

  const allCaseStudies = getCaseStudies();
  const caseStudySubs = getUserCaseStudySubmissions(account.id);
  const passedCaseStudyIds = new Set(
    caseStudySubs.filter((s) => Boolean(s.passed_benchmark)).map((s) => s.case_study_id)
  );
  const totalCaseStudies = allCaseStudies.length;
  const completedCaseStudies = allCaseStudies.filter((cs) => passedCaseStudyIds.has(cs.id)).length;

  const allMcqShorts = getMcqShorts();
  const mcqDoneMap = getMcqShortDoneMap(account.id);
  const totalMcqShorts = allMcqShorts.length;
  const completedMcqShorts = allMcqShorts.filter((s) => Boolean(mcqDoneMap[s.id])).length;

  const isFree = student?.student_type === "free";
  const isProfessional = !isFree;

  return (
    <DashboardClient
      student={
        student
          ? {
              username: student.username,
              course: student.course,
              student_id: student.student_id,
              start_date: student.start_date,
              duration: student.duration,
              email: student.email || account.email,
              is_free: isFree,
              is_professional: isProfessional,
            }
          : {
              username: account.email.split("@")[0],
              course: course,
              student_id: "DTX-2026-STUDENT",
              start_date: "2026-12-01",
              duration: "6 Months",
              email: account.email,
              is_free: false,
              is_professional: true,
            }
      }
      stats={{
        caseStudiesCompleted: completedCaseStudies,
        caseStudiesTotal: totalCaseStudies,
        mcqShortsCompleted: completedMcqShorts,
        mcqShortsTotal: totalMcqShorts,
        assignmentsCompleted: completedAssignments,
        assignmentsTotal: totalAssignments,
      }}
    />
  );
}
