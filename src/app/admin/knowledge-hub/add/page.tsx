import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import ProblemFormClient from "@/app/admin/competitions/ProblemFormClient";

export default async function AdminAddKnowledgeHubPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.account.role !== "admin") {
    redirect("/dashboard");
  }

  return <ProblemFormClient isEdit={false} />;
}
