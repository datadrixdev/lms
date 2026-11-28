import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getAllCaseStudies } from "@/lib/db";
import CaseStudiesListClient from "./CaseStudiesListClient";

export default async function AdminCaseStudiesListPage() {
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
