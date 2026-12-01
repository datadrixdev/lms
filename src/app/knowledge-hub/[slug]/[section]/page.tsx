import KnowledgeHubView from "../../KnowledgeHubView";
import { loadKnowledgeHubData } from "../../loadKnowledgeHub";
import { slugToCategory, slugToSection } from "../../slugs";

interface DynamicSectionKnowledgeHubPageProps {
  params: Promise<{ slug: string; section: string }>;
}

export default async function DynamicSectionKnowledgeHubPage({
  params,
}: DynamicSectionKnowledgeHubPageProps) {
  const [{ problems, course, accountId, isAdmin }, { slug, section }] = await Promise.all([
    loadKnowledgeHubData(),
    params,
  ]);
  const initialCategory = slugToCategory(slug);
  const initialSubSection = slugToSection(section);

  return (
    <KnowledgeHubView
      problems={problems}
      course={course}
      accountId={accountId}
      isAdmin={isAdmin}
      initialSelectedTile={initialCategory}
      initialSubSection={initialSubSection}
    />
  );
}
