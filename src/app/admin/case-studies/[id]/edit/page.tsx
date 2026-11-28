import { redirect, notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getCaseStudyById } from "@/lib/db";
import CaseStudyForm from "@/app/admin/case-studies/add/CaseStudyForm";

interface EditCaseStudyPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditCaseStudyPage({ params }: EditCaseStudyPageProps) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.account.role !== "admin") {
    redirect("/dashboard");
  }

  const resolvedParams = await params;
  const caseStudy = getCaseStudyById(Number(resolvedParams.id));
  if (!caseStudy) {
    notFound();
  }

  return <CaseStudyForm initialCaseStudy={caseStudy} isEdit={true} />;
}
