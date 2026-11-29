import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { ensureMongoSynced, getAssignments } from "@/lib/db";
import AssignmentsClient from "./AssignmentsClient";

export default async function AssignmentsPage() {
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

  await ensureMongoSynced({ tables: ["assignments"], maxAgeMs: 30000 });
  const course = student?.course || "Data Science & Machine Learning";
  const assignments = getAssignments(course);

  return <AssignmentsClient assignments={assignments} course={course} />;
}
