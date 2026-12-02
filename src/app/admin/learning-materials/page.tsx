import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { ensureMongoSynced, getClassNotes } from "@/lib/db";
import ClassNotesListClient from "@/app/admin/class-notes/ClassNotesListClient";

export const dynamic = "force-dynamic";

export default async function AdminLearningMaterialsPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.account.role !== "admin") {
    redirect("/dashboard");
  }

  await ensureMongoSynced({ tables: ["class_notes"], maxAgeMs: 15000 });
  const notes = getClassNotes();
  const courses = [
    "Data Science & Machine Learning",
    "Full Stack Web Development",
    "Artificial Intelligence & GenAI",
    "Cloud Computing & DevOps",
  ];

  const catSet = new Set<string>();
  notes.forEach((n) => {
    if (n.module_name) catSet.add(n.module_name);
  });
  const categories = Array.from(catSet);

  return (
    <ClassNotesListClient
      initialNotes={notes}
      courses={courses}
      categories={categories}
    />
  );
}
