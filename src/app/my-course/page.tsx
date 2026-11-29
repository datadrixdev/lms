import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getCourseSyllabus } from "@/lib/syllabus";
import CourseRoadmapView from "./CourseRoadmapView";

export default async function MyCoursePage() {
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

  const { student, account } = session;

  const syllabus = getCourseSyllabus(student?.course);

  return (
    <CourseRoadmapView
      syllabus={syllabus}
      student={
        student || {
          id: 1,
          student_id: "DTX-2026-NITIN",
          username: "Student",
          email: account.email,
          phone: "9999999999",
          course: "Data Science & Machine Learning",
          start_date: "2026-01-01",
          duration: "6 Months",
          is_active: 1,
          created_at: "",
          updated_at: "",
          student_type: "professional",
        }
      }
    />
  );
}
