import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { ensureMongoSynced, getAssignments } from "@/lib/db";
import { getCourseSyllabus } from "@/lib/syllabus";
import DashboardClient from "./DashboardClient";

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

  await ensureMongoSynced({ tables: ["students", "assignments", "case_studies"], maxAgeMs: 20000 });
  const course = student?.course || "Data Science & Machine Learning";
  const syllabus = getCourseSyllabus(course);
  const modules = syllabus.modules || [];
  const totalModules = modules.length;
  const activeModule = modules[0] || null;

  const allAssignments = getAssignments(course);
  const totalAssignments = allAssignments.length;
  const sortedAssignments = [...allAssignments].sort((a, b) =>
    (a.due_date || "").localeCompare(b.due_date || "")
  );
  const assignments = sortedAssignments.slice(0, 3);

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
      syllabus={syllabus}
      modules={modules}
      totalModules={totalModules}
      activeModule={activeModule}
      assignments={assignments}
      totalAssignments={totalAssignments}
    />
  );
}
