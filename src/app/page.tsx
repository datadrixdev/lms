import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import LoginView from "./login/LoginView";
import LmsPublicOverview from "@/components/LmsPublicOverview";

export const metadata: Metadata = {
  title: "Datadrix LMS — Data Science, AI & Software Learning Portal",
  description:
    "Sign in to Datadrix LMS for the 6-month Data Science & Machine Learning roadmap, interactive PDF lecture decks, Google Colab labs, Knowledge Hub tracks, and Case Study Arena.",
  alternates: {
    canonical: "https://www.datadrix.com/lms",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
      "max-video-preview": -1,
    },
  },
};

export default async function HomePage() {
  const session = await getSession();
  if (!session) {
    return (
      <>
        <LoginView />
        <LmsPublicOverview />
      </>
    );
  }

  if (session.account.role === "admin") {
    redirect("/admin/dashboard");
  }

  if (session.account.must_change_password) {
    redirect("/change-password?first_login=1");
  }

  redirect("/dashboard");
}
