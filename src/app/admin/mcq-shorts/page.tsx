import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { ensureMongoSynced, getMcqShorts } from "@/lib/db";
import AdminMcqShortsClient from "./AdminMcqShortsClient";

export const dynamic = "force-dynamic";

export default async function AdminMcqShortsPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.account.role !== "admin") {
    redirect("/mcq-shorts");
  }

  await ensureMongoSynced({ tables: ["mcq_shorts"], maxAgeMs: 15000 });
  const initialShorts = getMcqShorts();

  return <AdminMcqShortsClient initialShorts={initialShorts} />;
}
