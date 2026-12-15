export const MCQ_SHORT_CATEGORIES = [
  "Python",
  "MySQL",
  "Excel",
  "PowerBI",
  "Machine Learning",
  "Deep Learning",
  "Statistics",
  "Spark",
  "Kafka",
  "Pandas",
  "NumPy",
] as const;

export type McqShortCategory = (typeof MCQ_SHORT_CATEGORIES)[number];

export interface McqShortCategoryMeta {
  title: McqShortCategory;
  slug: string;
  icon: string;
  color: string;
  glowColor: string;
  desc: string;
}

export const MCQ_SHORT_CATEGORY_META: Record<McqShortCategory, McqShortCategoryMeta> = {
  Python: {
    title: "Python",
    slug: "python",
    icon: "bi-filetype-py",
    color: "#2563eb",
    glowColor: "rgba(37, 99, 235, 0.16)",
    desc: "Quick 60-second YouTube Shorts MCQs on Python syntax, data structures, OOP, and tricky output questions.",
  },
  MySQL: {
    title: "MySQL",
    slug: "mysql",
    icon: "bi-database-fill",
    color: "#0891b2",
    glowColor: "rgba(8, 145, 178, 0.16)",
    desc: "Rapid-fire SQL Shorts covering JOINs, window functions, GROUP BY, subqueries, and query optimization.",
  },
  Excel: {
    title: "Excel",
    slug: "excel",
    icon: "bi-file-earmark-spreadsheet-fill",
    color: "#16a34a",
    glowColor: "rgba(22, 163, 74, 0.16)",
    desc: "Bite-sized Excel MCQ Shorts on XLOOKUP, Pivot Tables, dynamic formulas, and data cleaning shortcuts.",
  },
  PowerBI: {
    title: "PowerBI",
    slug: "powerbi",
    icon: "bi-bar-chart-fill",
    color: "#ca8a04",
    glowColor: "rgba(202, 138, 4, 0.16)",
    desc: "Quick Power BI MCQs testing DAX measures, CALCULATE filter context, data modeling, and visuals.",
  },
  "Machine Learning": {
    title: "Machine Learning",
    slug: "machine-learning",
    icon: "bi-cpu-fill",
    color: "#7c3aed",
    glowColor: "rgba(124, 58, 237, 0.16)",
    desc: "Interview-ready ML Shorts covering bias-variance, regression, trees, gradient boosting, and metrics.",
  },
  "Deep Learning": {
    title: "Deep Learning",
    slug: "deep-learning",
    icon: "bi-diagram-3-fill",
    color: "#db2777",
    glowColor: "rgba(219, 39, 119, 0.16)",
    desc: "Concept-check Shorts on neural networks, backpropagation, CNNs, RNNs, transformers, and activation functions.",
  },
  Statistics: {
    title: "Statistics",
    slug: "statistics",
    icon: "bi-graph-up-arrow",
    color: "#ea580c",
    glowColor: "rgba(234, 88, 12, 0.16)",
    desc: "Quick Shorts on probability, distributions, hypothesis testing, p-values, confidence intervals, and A/B testing.",
  },
  Spark: {
    title: "Spark",
    slug: "spark",
    icon: "bi-lightning-charge-fill",
    color: "#d97706",
    glowColor: "rgba(217, 119, 6, 0.16)",
    desc: "Rapid-fire Apache Spark Shorts on RDDs, DataFrames, transformations, partitioning, and performance tuning.",
  },
  Kafka: {
    title: "Kafka",
    slug: "kafka",
    icon: "bi-broadcast",
    color: "#0f766e",
    glowColor: "rgba(15, 118, 110, 0.16)",
    desc: "Bite-sized Apache Kafka MCQs covering topics, partitions, consumer groups, offsets, and event streaming.",
  },
  Pandas: {
    title: "Pandas",
    slug: "pandas",
    icon: "bi-table",
    color: "#4338ca",
    glowColor: "rgba(67, 56, 202, 0.16)",
    desc: "Rapid-fire Pandas Shorts covering DataFrames, groupby, merge, indexing, missing values, and data wrangling.",
  },
  NumPy: {
    title: "NumPy",
    slug: "numpy",
    icon: "bi-grid-3x3-gap-fill",
    color: "#0284c7",
    glowColor: "rgba(2, 132, 199, 0.16)",
    desc: "Quick NumPy Shorts on ndarrays, broadcasting, vectorization, slicing, shapes, and numerical computing.",
  },
};

export function mcqCategoryToSlug(category: string): string {
  const normalized = normalizeMcqCategory(category);
  if (normalized) return MCQ_SHORT_CATEGORY_META[normalized].slug;
  return category.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

export function slugToMcqCategory(slug?: string | null): McqShortCategory | null {
  if (!slug) return null;
  const clean = slug.toLowerCase().trim();
  for (const cat of MCQ_SHORT_CATEGORIES) {
    if (
      MCQ_SHORT_CATEGORY_META[cat].slug === clean ||
      cat.toLowerCase() === clean ||
      cat.toLowerCase().replace(/\s+/g, "") === clean.replace(/[\s-]+/g, "")
    ) {
      return cat;
    }
  }
  return null;
}

export function normalizeMcqCategory(input?: string | null): McqShortCategory | null {
  if (!input) return null;
  const clean = input.toLowerCase().trim().replace(/[\s_-]+/g, "");
  for (const cat of MCQ_SHORT_CATEGORIES) {
    if (cat.toLowerCase().replace(/[\s_-]+/g, "") === clean) {
      return cat;
    }
  }
  return null;
}

/**
 * Extracts an 11-character YouTube video ID from Shorts, watch, share, or embed URLs.
 */
export function extractYouTubeVideoId(rawUrl?: string | null): string | null {
  if (!rawUrl || !rawUrl.trim()) return null;
  const trimmed = rawUrl.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  const patterns = [
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
    /youtu\.be\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/live\/([a-zA-Z0-9_-]{11})/,
    /[?&]v=([a-zA-Z0-9_-]{11})/,
  ];

  for (const re of patterns) {
    const match = trimmed.match(re);
    if (match && match[1]) {
      return match[1];
    }
  }
  return null;
}

export function getYouTubeShortEmbedUrl(videoId: string): string {
  const params = new URLSearchParams({
    autoplay: "1",
    mute: "1",
    controls: "0",
    disablekb: "1",
    fs: "0",
    iv_load_policy: "3",
    modestbranding: "1",
    rel: "0",
    playsinline: "1",
    enablejsapi: "1",
  });
  return `https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`;
}

export function getYouTubeShortThumbnailUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}
