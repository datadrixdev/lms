import KnowledgeHubView from "./KnowledgeHubView";
import { loadKnowledgeHubData } from "./loadKnowledgeHub";
import { slugToCategory } from "./slugs";

interface KnowledgeHubPageProps {
  searchParams?: Promise<{ topic?: string; slug?: string; category?: string }>;
}

export default async function KnowledgeHubPage({ searchParams }: KnowledgeHubPageProps) {
  const [{ problems, course, accountId, isAdmin }, sp] = await Promise.all([
    loadKnowledgeHubData(),
    searchParams ?? Promise.resolve(undefined),
  ]);

  const rawSlug = sp?.slug || sp?.topic || sp?.category;
  const initialCategory = rawSlug ? slugToCategory(rawSlug) : null;

  return (
    <KnowledgeHubView
      problems={problems}
      course={course}
      accountId={accountId}
      isAdmin={isAdmin}
      initialSelectedTile={initialCategory}
    />
  );
}
