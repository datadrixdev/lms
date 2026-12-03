export const ASSIGNMENT_CATEGORIES = [
  "Data Cleaning",
  "Handling Missing Values",
  "Classification Algo",
  "Regression Algo",
  "Bagging & Boosting",
  "EDA",
  "Optimization",
  "Clustering",
  "File Handling",
] as const;

export type AssignmentCategory = (typeof ASSIGNMENT_CATEGORIES)[number];

export const FREE_PLAN_ASSIGNMENTS_LIMIT_PER_CATEGORY = 2;

export interface AssignmentCategoryMeta {
  title: AssignmentCategory;
  slug: string;
  color: string;
  glowColor: string;
  desc: string;
}

export const ASSIGNMENT_CATEGORY_META: Record<AssignmentCategory, AssignmentCategoryMeta> = {
  "Data Cleaning": {
    title: "Data Cleaning",
    slug: "data-cleaning",
    color: "#2563eb",
    glowColor: "rgba(37, 99, 235, 0.14)",
    desc: "Deduplication, data type normalization, string cleanup, and outlier treatment notebooks.",
  },
  "Handling Missing Values": {
    title: "Handling Missing Values",
    slug: "handling-missing-values",
    color: "#0891b2",
    glowColor: "rgba(8, 145, 178, 0.14)",
    desc: "Mean/median/mode imputation, KNN imputer, forward fill, and missingness patterns.",
  },
  "Classification Algo": {
    title: "Classification Algo",
    slug: "classification-algo",
    color: "#7c3aed",
    glowColor: "rgba(124, 58, 237, 0.14)",
    desc: "Logistic Regression, SVM, Decision Trees, KNN, Naive Bayes, and ROC-AUC evaluation.",
  },
  "Regression Algo": {
    title: "Regression Algo",
    slug: "regression-algo",
    color: "#059669",
    glowColor: "rgba(5, 150, 105, 0.14)",
    desc: "Linear, Polynomial, Ridge, Lasso regression, residual diagnostics, and RMSE tuning.",
  },
  "Bagging & Boosting": {
    title: "Bagging & Boosting",
    slug: "bagging-and-boosting",
    color: "#d97706",
    glowColor: "rgba(217, 119, 6, 0.14)",
    desc: "Random Forest, Gradient Boosting, XGBoost, LightGBM, and CatBoost ensemble labs.",
  },
  "EDA": {
    title: "EDA",
    slug: "eda",
    color: "#db2777",
    glowColor: "rgba(219, 39, 119, 0.14)",
    desc: "Univariate & bivariate distributions, correlation heatmaps, and feature storytelling.",
  },
  "Optimization": {
    title: "Optimization",
    slug: "optimization",
    color: "#ea580c",
    glowColor: "rgba(234, 88, 12, 0.14)",
    desc: "Gradient Descent, GridSearchCV, RandomizedSearchCV, and hyperparameter tuning.",
  },
  "Clustering": {
    title: "Clustering",
    slug: "clustering",
    color: "#0d9488",
    glowColor: "rgba(13, 148, 136, 0.14)",
    desc: "K-Means, Hierarchical clustering, DBSCAN, Elbow method, and Silhouette scores.",
  },
  "File Handling": {
    title: "File Handling",
    slug: "file-handling",
    color: "#4f46e5",
    glowColor: "rgba(79, 70, 229, 0.14)",
    desc: "Reading and writing CSV, JSON, Excel, text, and pickle files safely in Python.",
  },
};

export function assignmentCategoryToSlug(category: string): string {
  const found = ASSIGNMENT_CATEGORIES.find(
    (c) => c.toLowerCase() === category.trim().toLowerCase()
  );
  if (found) return ASSIGNMENT_CATEGORY_META[found].slug;
  return category
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function slugToAssignmentCategory(slug?: string | null): AssignmentCategory | null {
  if (!slug) return null;
  const clean = slug.trim().toLowerCase();
  for (const cat of ASSIGNMENT_CATEGORIES) {
    if (
      ASSIGNMENT_CATEGORY_META[cat].slug === clean ||
      cat.toLowerCase() === clean
    ) {
      return cat;
    }
  }
  return null;
}

export function resolveAssignmentCategory(a: {
  category?: string | null;
  title?: string | null;
}): AssignmentCategory {
  if (a.category) {
    const exact = ASSIGNMENT_CATEGORIES.find(
      (c) => c.toLowerCase() === a.category!.trim().toLowerCase()
    );
    if (exact) return exact;
  }

  const t = (a.title || "").toLowerCase();
  if (/missing|imput|nan|null/.test(t)) return "Handling Missing Values";
  if (/bagging|boosting|xgboost|random forest|lightgbm|catboost/.test(t)) return "Bagging & Boosting";
  if (/classif|logistic|svm|decision tree|naive bayes/.test(t)) return "Classification Algo";
  if (/regress|ridge|lasso|linear model/.test(t)) return "Regression Algo";
  if (/optimiz|hyperparameter|gridsearch|gradient descent/.test(t)) return "Optimization";
  if (/cluster|k-means|kmeans|dbscan|hierarchical/.test(t)) return "Clustering";
  if (/file handling|csv|json|pickle|read\/write/.test(t)) return "File Handling";
  if (/\beda\b|exploratory data/.test(t)) return "EDA";
  return "Data Cleaning";
}
