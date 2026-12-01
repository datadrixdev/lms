import { Suspense } from "react";
import { redirect, notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getKnowledgeProblemById } from "@/lib/db";
import ProblemFormClient from "@/app/admin/competitions/ProblemFormClient";

interface EditKnowledgeProblemPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditKnowledgeProblemPage({ params }: EditKnowledgeProblemPageProps) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.account.role !== "admin") {
    redirect("/dashboard");
  }

  const resolvedParams = await params;
  const problem = getKnowledgeProblemById(Number(resolvedParams.id));
  if (!problem) {
    notFound();
  }

  return (
    <Suspense fallback={<div className="p-4 text-center text-muted">Loading form...</div>}>
      <ProblemFormClient initialProblem={problem} isEdit={true} />
    </Suspense>
  );
}
