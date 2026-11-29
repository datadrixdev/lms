import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { ADMIN_STUDENT_SYNC_TABLES, getAllStudents, ensureMongoSynced } from "@/lib/db";
import StudentsListClient from "./StudentsListClient";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function AdminStudentsListPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.account.role !== "admin") {
    redirect("/dashboard");
  }

  await ensureMongoSynced({ tables: ADMIN_STUDENT_SYNC_TABLES, maxAgeMs: 30000 });
  const students = getAllStudents();

  return <StudentsListClient initialStudents={students} />;
}
