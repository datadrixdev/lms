import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import {
  ensureMongoSynced,
  getAssignments,
  getAssignmentSubmissionsForAccount,
} from "@/lib/db";
import AssignmentsClient from "./AssignmentsClient";
import { slugToAssignmentCategory } from "./categories";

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

  const course = student?.course || "Data Science & Machine Learning";
  const assignments = getAssignments(course);
  const initialSubmissions = getAssignmentSubmissionsForAccount(account.id);
  const initialCategory = slugToAssignmentCategory(sp?.category);

  return (
    <AssignmentsClient
      assignments={assignments}
      initialSubmissions={initialSubmissions}
      course={course}
      initialCategory={initialCategory}
    />
  );
}
