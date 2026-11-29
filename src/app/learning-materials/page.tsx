import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { ensureMongoSynced, getClassNotes } from "@/lib/db";
import LearningMaterialsView from "./LearningMaterialsView";

export default async function LearningMaterialsPage() {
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

  await ensureMongoSynced({ tables: ["class_notes"], maxAgeMs: 30000 });
  const { student, account } = session;
  const course = student?.course || "Data Science & Machine Learning";
  const notes = getClassNotes(course);

  return (
    <LearningMaterialsView
      notes={notes}
      course={course}
      isAdmin={account.role === "admin"}
    />
  );
}
