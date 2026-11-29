import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getAllCaseStudies, ensureMongoSynced } from "@/lib/db";
import CaseStudiesListClient from "@/app/admin/case-studies/CaseStudiesListClient";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function AdminCaseStudyPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.account.role !== "admin") {
    redirect("/dashboard");
  }

  await ensureMongoSynced({ tables: ["case_studies"], maxAgeMs: 60000 });
  const caseStudies = getAllCaseStudies();

  return <CaseStudiesListClient initialCaseStudies={caseStudies} />;
}
