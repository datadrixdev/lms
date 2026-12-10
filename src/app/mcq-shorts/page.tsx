import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { ensureMongoSynced, getMcqShortDoneMap, getMcqShorts } from "@/lib/db";
import McqShortsClient from "./McqShortsClient";
import { slugToMcqCategory } from "./categories";

export const dynamic = "force-dynamic";

export default async function McqShortsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.account.must_change_password && session.account.role !== "admin") {
    redirect("/change-password?first_login=1");
  }
  if (session.needsOnboarding) {
    redirect("/onboarding");
  }
  if (session.deviceLocked) {
    redirect("/my-devices");
  }

  const [sp] = await Promise.all([
    searchParams,
    ensureMongoSynced({ tables: ["mcq_shorts", "mcq_short_progress"], maxAgeMs: 30000 }),
  ]);

  const shorts = getMcqShorts();
  const initialDoneMap = getMcqShortDoneMap(session.account.id);
  const initialCategory = slugToMcqCategory(sp?.category);
  const isAdmin = session.account.role === "admin";

  return (
    <McqShortsClient
      initialShorts={shorts}
      initialDoneMap={initialDoneMap}
      initialCategory={initialCategory}
      isAdmin={isAdmin}
    />
  );
}
