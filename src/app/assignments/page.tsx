import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import {
  AssignmentRecord,
  ensureMongoSynced,
  getAssignments,
  getAssignmentSubmissionsForAccount,
} from "@/lib/db";
import AssignmentsClient from "./AssignmentsClient";
import {
  ASSIGNMENT_CATEGORIES,
  AssignmentCategory,
  FREE_PLAN_ASSIGNMENTS_LIMIT_PER_CATEGORY,
  resolveAssignmentCategory,
  slugToAssignmentCategory,
} from "./categories";

export const dynamic = "force-dynamic";

export default async function AssignmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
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

  const { account, student } = session;
  if (account.role === "admin") {
    redirect("/admin/assignments");
  }

  const [sp] = await Promise.all([
    searchParams,
    ensureMongoSynced({
      tables: ["assignments", "assignment_submissions"],
      force: Boolean(process.env.VERCEL),
      maxAgeMs: process.env.VERCEL ? 3000 : 30000,
    }),
  ]);

  const isFree = student?.student_type === "free";
  const course = student?.course || "Data Science & Machine Learning";
  const allAssignments = getAssignments(course);
  const initialSubmissions = getAssignmentSubmissionsForAccount(account.id);
  const initialCategory = slugToAssignmentCategory(sp?.category);

  const groupedByCategory: Record<AssignmentCategory, AssignmentRecord[]> = {
    "Data Cleaning": [],
    "Handling Missing Values": [],
    "Classification Algo": [],
    "Regression Algo": [],
    "Bagging & Boosting": [],
    "EDA": [],
    "Optimization": [],
    "Clustering": [],
    "File Handling": [],
  };
  for (const item of allAssignments) {
    groupedByCategory[resolveAssignmentCategory(item)].push(item);
  }

  const categoryTotalCounts: Partial<Record<AssignmentCategory, number>> = {};
  const lockedTitlesByCategory: Partial<Record<AssignmentCategory, { id: number; title: string }[]>> = {};
  for (const cat of ASSIGNMENT_CATEGORIES) {
    const list = groupedByCategory[cat];
    categoryTotalCounts[cat] = list.length;
    if (isFree) {
      lockedTitlesByCategory[cat] = list
        .slice(FREE_PLAN_ASSIGNMENTS_LIMIT_PER_CATEGORY)
        .map((a) => ({ id: a.id, title: a.title }));
    }
  }

  let visibleAssignments: AssignmentRecord[] = allAssignments;
  if (isFree) {
    const allowedIds = new Set<number>();
    for (const cat of ASSIGNMENT_CATEGORIES) {
      for (const a of groupedByCategory[cat].slice(0, FREE_PLAN_ASSIGNMENTS_LIMIT_PER_CATEGORY)) {
        allowedIds.add(a.id);
      }
    }
    visibleAssignments = allAssignments.filter((a) => allowedIds.has(a.id));
  }

  return (
    <AssignmentsClient
      assignments={visibleAssignments}
      initialSubmissions={initialSubmissions}
      course={course}
      initialCategory={initialCategory}
      isFree={isFree}
      categoryTotalCounts={categoryTotalCounts}
      lockedTitlesByCategory={lockedTitlesByCategory}
    />
  );
}
