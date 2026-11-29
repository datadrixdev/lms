import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import LoginPage from "./login/page";

export default async function HomePage() {
  const session = await getSession();
  if (!session) {
    return <LoginPage />;
  }

  if (session.account.role === "admin") {
    redirect("/admin/dashboard");
  }

  redirect("/dashboard");
}
