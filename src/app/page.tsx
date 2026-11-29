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

  redirect("/dashboard");
}
