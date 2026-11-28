import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { getCourseSyllabus } from "@/lib/syllabus";
import CourseRoadmapView from "@/app/my-course/CourseRoadmapView";

export default async function AdminMyCoursePage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.account.role !== "admin") {
    redirect("/dashboard");
  }

  const syllabus = getCourseSyllabus();

  const mockStudent = {
    id: 1,
    student_id: "DTX-ADMIN-01",
    username: "Administrator",
    email: session.account.email,
    phone: "+91 99999 99999",
    course: "Data Science & Machine Learning",
    start_date: "2026-01-01",
    duration: "6 Months",
    is_active: 1,
    created_at: "",
    updated_at: "",
    student_type: "professional",
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <div>
          <div className="d-flex align-items-center gap-2 mb-1">
            <span className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle px-2.5 py-1 fw-semibold">
              <i className="bi bi-mortarboard-fill text-warning me-1"></i> Course Curriculum
            </span>
            <span className="badge bg-light text-secondary border px-2 py-1">
              Active Syllabus
            </span>
          </div>
          <h1 className="h3 fw-bold text-dark mb-0">My Course Management</h1>
        </div>
        <div className="d-flex gap-2">
          <Link href="/admin/dashboard" className="btn btn-secondary-datadrix">
            <i className="bi bi-arrow-left me-1"></i> Dashboard
          </Link>
          <Link href="/admin/my-course/add" className="btn btn-primary-datadrix">
            <i className="bi bi-plus-circle me-1"></i> Add My Course
          </Link>
        </div>
      </div>

      <CourseRoadmapView syllabus={syllabus} student={mockStudent} />
    </div>
  );
}
