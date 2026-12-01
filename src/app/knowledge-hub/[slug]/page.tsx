import KnowledgeHubView from "../KnowledgeHubView";
import { loadKnowledgeHubData } from "../loadKnowledgeHub";
import { slugToCategory } from "../slugs";

interface DynamicKnowledgeHubPageProps {
  params: Promise<{ slug: string }>;
}

export default async function DynamicKnowledgeHubPage({ params }: DynamicKnowledgeHubPageProps) {
  const [{ problems, course, accountId, isAdmin }, { slug }] = await Promise.all([
    loadKnowledgeHubData(),
    params,
  ]);
  const initialCategory = slugToCategory(slug);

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
