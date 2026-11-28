import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import ProblemFormClient from "../ProblemFormClient";

export default async function AddProblemPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.account.role !== "admin") {
    redirect("/dashboard");
  }

  return <ProblemFormClient isEdit={false} />;
}
