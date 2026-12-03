import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import LoginView from "./LoginView";

export const metadata: Metadata = {
  title: "Student Sign In",
  alternates: {
    canonical: "https://www.datadrix.com/lms",
  },
  robots: {
    index: false,
    follow: true,
  },
};

export default async function LoginPage() {
  const session = await getSession();
  if (session && session.account.role !== "admin" && session.account.must_change_password) {
    redirect("/change-password?first_login=1");
  }
  return <LoginView embed={false} />;
}
