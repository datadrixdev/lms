import type { ClassNoteRecord } from "@/lib/db";

export interface LearningCategoryInfo {
  id: string;
  name: string;
  icon: string;
  description: string;
}

export const LEARNING_MATERIAL_CATEGORIES: LearningCategoryInfo[] = [
  {
    id: "python-programming",
    name: "Python Programming",
    icon: "bi-filetype-py",
    description: "Core syntax, data structures, OOP principles, and vectorized NumPy computing.",
  },
  {
    id: "mysql-database",
    name: "Mysql Database",
    icon: "bi-database-fill",
    description: "Relational schema design, SQL queries, complex joins, views, and index optimization.",
  },
  {
    id: "data-visualisation",
    name: "Data Visualisation",
    icon: "bi-pie-chart-fill",
    description: "Interactive charts, Matplotlib, Seaborn, Plotly dashboards, and visual storytelling.",
  },
  {
    id: "statistics",
    name: "Statistics",
    icon: "bi-bar-chart-line-fill",
    description: "Descriptive statistics, probability distributions, hypothesis testing, and exploratory analysis.",
  },
  {
    id: "machine-learning",
    name: "Machine Learning",
    icon: "bi-cpu-fill",
    description: "Supervised & unsupervised models, Scikit-Learn pipelines, regression, and model evaluation.",
  },
  {
    id: "deep-learning",
    name: "Deep Learning",
    icon: "bi-diagram-3-fill",
    description: "Artificial Neural Networks, backpropagation, CNNs for computer vision, RNNs, and PyTorch.",
  },
  {
    id: "projects",
    name: "Projects",
    icon: "bi-laptop-fill",
    description: "Real-world portfolio capstones, enterprise case studies, and end-to-end MLOps systems.",
  },
];

export const FREE_PLAN_NOTES_LIMIT_PER_SECTION = 6;

export function matchesLearningCategory(
  note: Pick<ClassNoteRecord, "title" | "module_name">,
  cat: LearningCategoryInfo
): boolean {
  const catLower = cat.name.toLowerCase();
  const catIdLower = cat.id.toLowerCase().replace(/-/g, " ");
  const modLower = (note.module_name || "").toLowerCase();
  const titleLower = (note.title || "").toLowerCase();

  return Boolean(
    (modLower && (modLower.includes(catLower) || catLower.includes(modLower) || modLower.includes(catIdLower))) ||
      titleLower.includes(catLower) ||
      titleLower.includes(catIdLower)
  );
}
