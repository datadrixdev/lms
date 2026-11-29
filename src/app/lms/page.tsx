import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import LoginPage from "../login/page";

export default async function LMSPage() {
  const session = await getSession();

  if (session) {
    if (session.account.role === "admin") {
      redirect("/admin/dashboard");
    }
    redirect("/dashboard");
  }

  return <LoginPage />;
}
