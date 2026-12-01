import { Suspense } from "react";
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

  return (
    <Suspense fallback={<div className="p-4 text-center text-muted">Loading form...</div>}>
      <ProblemFormClient isEdit={false} />
    </Suspense>
  );
}
