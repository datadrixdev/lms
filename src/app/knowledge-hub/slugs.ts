export const SLUG_TO_CATEGORY: Record<string, string> = {
  "core-python": "Core Python",
  "python": "Core Python",
  "python-list": "Core Python",
  "java-programming": "Java Programming",
  "java": "Java Programming",
  "dsa-with-java": "DSA with Java",
  "dsa": "DSA with Java",
  "mysql": "MySQL",
  "sql": "MySQL",
  "apache-pyspark": "Apache Pyspark",
  "pyspark": "Apache Pyspark",
  "pandas": "Pandas",
};

export const CATEGORY_TO_SLUG: Record<string, string> = {
  "Core Python": "core-python",
  "Java Programming": "java-programming",
  "DSA with Java": "dsa-with-java",
  "MySQL": "mysql",
  "Apache Pyspark": "apache-pyspark",
  "Pandas": "pandas",
};

export function categoryToSlug(category: string): string {
  if (CATEGORY_TO_SLUG[category]) {
    return CATEGORY_TO_SLUG[category];
  }
  return category
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function slugToCategory(slug: string): string {
  const normalized = (slug || "").toLowerCase().trim();
  if (SLUG_TO_CATEGORY[normalized]) {
    return SLUG_TO_CATEGORY[normalized];
  }
  // Try matching by replacing hyphens with spaces
  const unhyphenated = normalized.replace(/-/g, " ");
  for (const [key, val] of Object.entries(CATEGORY_TO_SLUG)) {
    if (key.toLowerCase() === unhyphenated || val === normalized) {
      return key;
    }
  }
  return "Core Python";
}

export const SECTION_TO_SLUG: Record<string, string> = {
  "python-list": "python-list",
  "python-dictionary": "python-dictionary",
  "python-string": "python-string",
  "tuple-sets": "tuple-sets",
  "list-comprehension": "list-comprehension",
  "dict-comprehension": "dict-comprehension",
  "dictionary-comprehension": "dict-comprehension",
  "python-functions": "python-functions",
  "while-loop": "while-loop",
  "lambda-function": "lambda-function",
  "pattern-programming": "pattern-programming",
  // Apache PySpark
  "dataframe-manipulation": "dataframe-manipulation",
  "data-selection-filtering": "data-selection-filtering",
  "data-cleaning": "data-cleaning",
  "column-transformations": "column-transformations",
  "grouping-aggregation": "grouping-aggregation",
  "joins-union-operations": "joins-union-operations",
  "window-functions-ranking": "window-functions-ranking",
  "string-conditional-functions": "string-conditional-functions",
  "complex-data-types": "complex-data-types",
  "file-handling-data-export": "file-handling-data-export",
  // Pandas
  "conditional-data-analysis": "conditional-data-analysis",
  "conditional-analysis": "conditional-data-analysis",
  "data-cleaning-eda": "data-cleaning-eda",
  "datetime-operation": "datetime-operation",
  "data-transformation": "data-transformation",
  "apply-map-lambda": "apply-map-lambda",
  // MySQL
  "filtering-sorting": "filtering-sorting",
  "functions-grouping": "functions-grouping",
  "subqueries": "subqueries",
  "window-functions": "window-functions",
  "stored-procedures": "stored-procedures",
  "triggers-functions": "triggers-functions",
  // DSA with Java
  "array-manipulation": "array-manipulation",
  "sorting-algorithms": "sorting-algorithms",
  "recursion-backtracking": "recursion-backtracking",
  "stacks-queues": "stacks-queues",
  "hashing-hashmap": "hashing-hashmap",
  "graph-algorithms": "graph-algorithms",
  "greedy-algorithms": "greedy-algorithms",
  "bit-manipulation": "bit-manipulation",
  "sliding-window": "sliding-window",
  "matrix-problem": "matrix-problem",
  "trees-search-problems": "trees-search-problems",
  "linked-lists": "linked-lists",
  // Java Programming
  "iteration-based-problems": "iteration-based-problems",
  "methods-recursion": "methods-recursion",
  "string-manipulation": "string-manipulation",
  "collections-framework": "collections-framework",
  // Legacy aliases
  lists: "python-list",
  dictionaries: "python-dictionary",
  strings: "python-string",
  "tuples-sets": "tuple-sets",
  "functions-oop": "python-functions",
  "exceptions-io": "exception-handling",
};

export const SLUG_TO_SECTION: Record<string, string> = {
  "python-list": "python-list",
  "python-lists": "python-list",
  lists: "python-list",
  "python-dictionary": "python-dictionary",
  "python-dictionaries": "python-dictionary",
  "python-dict": "python-dictionary",
  dictionaries: "python-dictionary",
  "python-string": "python-string",
  "python-strings": "python-string",
  strings: "python-string",
  "tuple-sets": "tuple-sets",
  "tuples-sets": "tuple-sets",
  "tuples-and-sets": "tuple-sets",
  "list-comprehension": "list-comprehension",
  "list-comprehensions": "list-comprehension",
  "dict-comprehension": "dict-comprehension",
  "dict-comprehensions": "dict-comprehension",
  "dictionary-comprehension": "dict-comprehension",
  "dictionary-comprehensions": "dict-comprehension",
  "python-functions": "python-functions",
  "functions-oop": "python-functions",
  functions: "python-functions",
  "while-loop": "while-loop",
  "while-loops": "while-loop",
  loops: "while-loop",
  "lambda-function": "lambda-function",
  "lambda-functions": "lambda-function",
  lambda: "lambda-function",
  lambdas: "lambda-function",
  "pattern-programming": "pattern-programming",
  patterns: "pattern-programming",
  // Apache PySpark
  "dataframe-manipulation": "dataframe-manipulation",
  "dataframe-manipulations": "dataframe-manipulation",
  "data-manipulation": "dataframe-manipulation",
  "dataframe": "dataframe-manipulation",
  "data-selection-filtering": "data-selection-filtering",
  "data-selection-and-filtering": "data-selection-filtering",
  "selection-filtering": "data-selection-filtering",
  "selection-and-filtering": "data-selection-filtering",
  "filtering": "data-selection-filtering",
  "data-cleaning": "data-cleaning",
  "cleaning": "data-cleaning",
  "column-transformations": "column-transformations",
  "column-transformation": "column-transformations",
  "transformations": "column-transformations",
  "grouping-aggregation": "grouping-aggregation",
  "grouping-and-aggregation": "grouping-aggregation",
  "group-by": "grouping-aggregation",
  "groupby": "grouping-aggregation",
  "aggregation": "grouping-aggregation",
  "joins-union-operations": "joins-union-operations",
  "joins-and-union-operations": "joins-union-operations",
  "joins-operations": "joins-union-operations",
  "joins": "joins-union-operations",
  "window-functions-ranking": "window-functions-ranking",
  "window-functions-and-ranking": "window-functions-ranking",
  "window-functions": "window-functions",
  "windows-functions": "window-functions-ranking",
  "string-conditional-functions": "string-conditional-functions",
  "string-and-conditional-functions": "string-conditional-functions",
  "string-functions": "string-conditional-functions",
  "complex-data-types": "complex-data-types",
  "complex-types": "complex-data-types",
  "file-handling-data-export": "file-handling-data-export",
  "file-handling-and-data-export": "file-handling-data-export",
  "file-handling-export": "file-handling-data-export",
  "file-handling": "file-handling-data-export",
  // Pandas
  "conditional-data-analysis": "conditional-data-analysis",
  "conditional-analysis": "conditional-data-analysis",
  "data-cleaning-eda": "data-cleaning-eda",
  "data-cleaning-and-eda": "data-cleaning-eda",
  "datetime-operation": "datetime-operation",
  "datetime-operations": "datetime-operation",
  "data-transformation": "data-transformation",
  "data-transformations": "data-transformation",
  "apply-map-lambda": "apply-map-lambda",
  "apply-map-and-lambda": "apply-map-lambda",
  // MySQL
  "filtering-sorting": "filtering-sorting",
  "filtering-and-sorting": "filtering-sorting",
  "functions-grouping": "functions-grouping",
  "functions-and-grouping": "functions-grouping",
  "subqueries": "subqueries",
  "subquery": "subqueries",
  "stored-procedures": "stored-procedures",
  "stored-procedure": "stored-procedures",
  "triggers-functions": "triggers-functions",
  "triggers-and-functions": "triggers-functions",
  // DSA with Java
  "array-manipulation": "array-manipulation",
  "sorting-algorithms": "sorting-algorithms",
  "recursion-backtracking": "recursion-backtracking",
  "recursion-and-backtracking": "recursion-backtracking",
  "stacks-queues": "stacks-queues",
  "stacks-and-queues": "stacks-queues",
  "hashing-hashmap": "hashing-hashmap",
  "hashing-and-hashmap": "hashing-hashmap",
  "graph-algorithms": "graph-algorithms",
  "greedy-algorithms": "greedy-algorithms",
  "bit-manipulation": "bit-manipulation",
  "sliding-window": "sliding-window",
  "matrix-problem": "matrix-problem",
  "matrix-problems": "matrix-problem",
  "trees-search-problems": "trees-search-problems",
  "linked-lists": "linked-lists",
  "linked-list": "linked-lists",
  // Java Programming
  "iteration-based-problems": "iteration-based-problems",
  "iteration-based": "iteration-based-problems",
  "methods-recursion": "methods-recursion",
  "methods-and-recursion": "methods-recursion",
  "string-manipulation": "string-manipulation",
  "collections-framework": "collections-framework",
  "collections": "collections-framework",
};

export function sectionToSlug(sectionId: string): string {
  return SECTION_TO_SLUG[sectionId] || sectionId;
}

export function slugToSection(slug: string): string {
  const normalized = (slug || "").toLowerCase().trim();
  return SLUG_TO_SECTION[normalized] || normalized;
}
