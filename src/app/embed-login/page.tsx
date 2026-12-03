import type { Metadata } from "next";
import { getSession } from "@/lib/auth";
import LoginView from "../login/LoginView";
import TopRedirect from "./TopRedirect";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

export default async function EmbedLoginPage() {
  const session = await getSession();

  if (session) {
    const dest =
      session.account.role === "admin"
        ? "/admin/dashboard"
        : session.account.must_change_password
        ? "/change-password?first_login=1"
        : "/dashboard";
    return <TopRedirect to={dest} />;
  }

  return <LoginView embed={true} />;
}
