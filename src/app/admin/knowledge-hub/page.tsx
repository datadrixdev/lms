import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getKnowledgeProblems } from "@/lib/db";
import CompetitionsListClient from "@/app/admin/competitions/CompetitionsListClient";

export default async function AdminKnowledgeHubPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.account.role !== "admin") {
    redirect("/dashboard");
  }

  const problems = getKnowledgeProblems();
  const courses = [
    "Data Science & Machine Learning",
    "Full Stack Web Development",
    "Artificial Intelligence & GenAI",
    "Cloud Computing & DevOps",
  ];

  return (
    <CompetitionsListClient
      initialProblems={problems}
      courses={courses}
    />
  );
}
