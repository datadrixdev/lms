import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { ensureMongoSynced, getKnowledgeProblems } from "@/lib/db";

/**
 * Shared server-side loader for Knowledge Hub routes.
 * Enforces session/onboarding/device checks and syncs knowledge_problems with a 60s SWR window.
 */
export async function loadKnowledgeHubData() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.account.must_change_password && session.account.role !== "admin") {
    redirect("/change-password?first_login=1");
  }
  if (session.needsOnboarding) {
    redirect("/onboarding");
  }
  if (session.deviceLocked) {
    redirect("/my-devices");
  }

  await ensureMongoSynced({ tables: ["knowledge_problems"], maxAgeMs: 60000 });
  const { student, account } = session;
  const course = student?.course || "Data Science & Machine Learning";
  const rawProblems = getKnowledgeProblems();
  const problems = rawProblems.map((p) => ({
    ...p,
    constraints: null,
    explanation_text: "",
    complexity_analysis: null,
    sample_input_output: p.python_code ? null : p.sample_input_output,
  }));

  return {
    problems,
    course,
    accountId: account?.id || student?.id || 1,
    isAdmin: account?.role === "admin",
  };
}
