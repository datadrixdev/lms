import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getAllStudents } from "@/lib/db";
import StudentsListClient from "./StudentsListClient";

export default async function AdminStudentsListPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.account.role !== "admin") {
    redirect("/dashboard");
  }

  const students = getAllStudents();

  return <StudentsListClient initialStudents={students} />;
}
