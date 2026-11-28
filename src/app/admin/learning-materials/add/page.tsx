import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import ClassNoteFormClient from "@/app/admin/class-notes/add/ClassNoteFormClient";

export default async function AdminAddLearningMaterialsPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.account.role !== "admin") {
    redirect("/dashboard");
  }

  return <ClassNoteFormClient />;
}
