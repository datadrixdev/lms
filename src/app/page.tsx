import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import LoginView from "./login/LoginView";

export default async function HomePage() {
  const session = await getSession();
  if (!session) {
    return <LoginView />;
  }

  if (session.account.role === "admin") {
    redirect("/admin/dashboard");
  }

  if (session.account.must_change_password) {
    redirect("/change-password?first_login=1");
  }

  redirect("/dashboard");
}
