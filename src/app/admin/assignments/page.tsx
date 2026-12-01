import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { ensureMongoSynced, getAssignments, getAssignmentSubmissionCounts } from "@/lib/db";
import { getGoogleDriveStatusAsync } from "@/lib/googleDrive";
import AssignmentsListClient from "./AssignmentsListClient";

export const dynamic = "force-dynamic";

export default async function AdminAssignmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ driveConnected?: string; driveError?: string }>;
}) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.account.role !== "admin") {
    redirect("/dashboard");
  }

  const sp = await searchParams;
  const forceSync = sp?.driveConnected === "1";
  await ensureMongoSynced({
    tables: ["assignments", "assignment_submissions", "app_settings"],
    force: forceSync || Boolean(process.env.VERCEL),
    maxAgeMs: process.env.VERCEL ? 2000 : 30000,
  });

  const assignments = getAssignments();
  const submissionCounts = getAssignmentSubmissionCounts();
  const driveStatus = await getGoogleDriveStatusAsync(forceSync);
  const courses = [
    "Data Science & Machine Learning",
    "Full Stack Web Development",
    "Artificial Intelligence & GenAI",
    "Cloud Computing & DevOps",
  ];

  return (
    <AssignmentsListClient
      initialAssignments={assignments}
      initialSubmissionCounts={submissionCounts}
      initialDriveStatus={driveStatus}
      driveBannerSuccess={sp?.driveConnected === "1"}
      driveBannerError={sp?.driveError || null}
      courses={courses}
    />
  );
}
