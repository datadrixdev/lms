import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getCaseStudyById, ensureMongoSynced } from "@/lib/db";
import CaseStudyForm from "@/app/admin/case-studies/add/CaseStudyForm";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function AdminAddCaseStudyPage({
  searchParams,
}: {
  searchParams?: Promise<{ edit?: string }> | { edit?: string };
}) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.account.role !== "admin") {
    redirect("/dashboard");
  }

  await ensureMongoSynced({ tables: ["case_studies"], maxAgeMs: 60000 });
  const sp = await searchParams;
  let initialCaseStudy = undefined;
  if (sp?.edit) {
    initialCaseStudy = getCaseStudyById(Number(sp.edit));
  }

  return <CaseStudyForm initialCaseStudy={initialCaseStudy} isEdit={Boolean(initialCaseStudy)} />;
}
