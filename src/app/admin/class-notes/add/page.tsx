import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import ClassNoteFormClient from "./ClassNoteFormClient";

export default async function AddClassNotePage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.account.role !== "admin") {
    redirect("/dashboard");
  }

  return <ClassNoteFormClient />;
}
