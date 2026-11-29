import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import CompleteProfileForm from "./CompleteProfileForm";

export default async function CompleteProfilePage() {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  if (session.account.must_change_password && session.account.role !== "admin") {
    redirect("/change-password?first_login=1");
  }

  // If student already completed onboarding, send to dashboard
  if (!session.needsOnboarding) {
    redirect(session.account.role === "admin" ? "/admin/dashboard" : "/dashboard");
  }

  const { account, student } = session;

  return (
    <CompleteProfileForm
      email={account.email}
      name={student?.username || account.email.split("@")[0]}
      currentCourse={student?.course}
      currentPhone={student?.phone}
    />
  );
}
