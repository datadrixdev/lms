import { redirect, notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getKnowledgeProblemById } from "@/lib/db";
import ProblemFormClient from "../../ProblemFormClient";

interface EditProblemPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditProblemPage({ params }: EditProblemPageProps) {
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

  return <ProblemFormClient initialProblem={problem} isEdit={true} />;
}
