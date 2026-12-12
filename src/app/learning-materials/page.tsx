import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { ClassNoteRecord, ensureMongoSynced, getClassNotes } from "@/lib/db";
import LearningMaterialsView from "./LearningMaterialsView";
import {
  FREE_PLAN_NOTES_LIMIT_PER_SECTION,
  LEARNING_MATERIAL_CATEGORIES,
  matchesLearningCategory,
} from "./categories";

export default async function LearningMaterialsPage() {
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

  await ensureMongoSynced({ tables: ["class_notes"], maxAgeMs: 30000 });
  const { student, account } = session;
  const isAdmin = account.role === "admin";
  const isFree = !isAdmin && student?.student_type === "free";
  const course = student?.course || "Data Science & Machine Learning";
  const allNotes = getClassNotes(course);

  const categoryTotalCounts: Record<string, number> = {};
  const lockedTitlesByCategory: Record<string, { id: number; title: string }[]> = {};
  for (const cat of LEARNING_MATERIAL_CATEGORIES) {
    const matched = allNotes.filter((n) => matchesLearningCategory(n, cat));
    categoryTotalCounts[cat.id] = matched.length;
    if (isFree) {
      lockedTitlesByCategory[cat.id] = matched
        .slice(FREE_PLAN_NOTES_LIMIT_PER_SECTION)
        .map((n) => ({ id: n.id, title: n.title }));
    }
  }

  let visibleNotes: ClassNoteRecord[] = allNotes;
  if (isFree) {
    const allowedIds = new Set<number>();
    for (const cat of LEARNING_MATERIAL_CATEGORIES) {
      const catNotes = allNotes
        .filter((n) => matchesLearningCategory(n, cat))
        .slice(0, FREE_PLAN_NOTES_LIMIT_PER_SECTION);
      for (const n of catNotes) {
        allowedIds.add(n.id);
      }
    }
    visibleNotes = allNotes.filter((n) => allowedIds.has(n.id));
  }

  const slimNotes = visibleNotes.map((n) => ({
    id: n.id,
    title: n.title,
    module_name: n.module_name,
    pdf_filename: n.pdf_filename,
    page_count: n.page_count,
    file_size_mb: n.file_size_mb,
    content: n.content || "",
  }));

  return (
    <LearningMaterialsView
      notes={slimNotes}
      totalNotesCount={allNotes.length}
      categoryTotalCounts={categoryTotalCounts}
      lockedTitlesByCategory={lockedTitlesByCategory}
      course={course}
      isAdmin={isAdmin}
      isFree={isFree}
    />
  );
}
