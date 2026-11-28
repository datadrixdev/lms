import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getAllCaseStudies } from "@/lib/db";
import CaseStudiesListClient from "@/app/admin/case-studies/CaseStudiesListClient";

export default async function AdminCaseStudyPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.account.role !== "admin") {
    redirect("/dashboard");
  }

  const caseStudies = getAllCaseStudies();

  return <CaseStudiesListClient initialCaseStudies={caseStudies} />;
}
