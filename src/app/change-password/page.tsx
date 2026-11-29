import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import ChangePasswordView from "./ChangePasswordView";

export default async function ChangePasswordPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  const forceFirstLogin = Boolean(session.account.must_change_password);
  if (!forceFirstLogin && session.needsOnboarding) {
    redirect("/onboarding");
  }

  return (
    <Suspense fallback={<div className="text-center p-5 text-muted">Loading security credentials...</div>}>
      <ChangePasswordView forceFirstLogin={forceFirstLogin} />
    </Suspense>
  );
}
