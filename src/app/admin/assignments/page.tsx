import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getAssignments } from "@/lib/db";
import AssignmentsListClient from "./AssignmentsListClient";

export default async function AdminAssignmentsPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.account.role !== "admin") {
    redirect("/dashboard");
  }

  const assignments = getAssignments();
  const courses = [
    "Data Science & Machine Learning",
    "Full Stack Web Development",
    "Artificial Intelligence & GenAI",
    "Cloud Computing & DevOps",
  ];

  return (
    <AssignmentsListClient
      initialAssignments={assignments}
      courses={courses}
    />
  );
}
