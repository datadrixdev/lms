import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import AssignmentFormClient from "./AssignmentFormClient";

export default async function AddAssignmentPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.account.role !== "admin") {
    redirect("/dashboard");
  }

  return <AssignmentFormClient />;
}
