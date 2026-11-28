import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import AddCourseFormClient from "./AddCourseFormClient";

export default async function AddMyCoursePage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.account.role !== "admin") {
    redirect("/dashboard");
  }

  return <AddCourseFormClient />;
}
