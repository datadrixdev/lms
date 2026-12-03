"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { KnowledgeProblemRecord } from "@/lib/db";
import { withBasePath } from "@/lib/basePath";
import {
  categoryToSlug,
  slugToCategory,
  sectionToSlug,
  slugToSection,
} from "./slugs";
import "./knowledge-hub.css";

interface KnowledgeHubViewProps {
  problems: KnowledgeProblemRecord[];
  course: string;
  accountId?: number;
  isAdmin?: boolean;
  initialSelectedTile?: string | null;
  initialSubSection?: string | null;
}

interface CategoryMetaItem {
  label: string;
  icon: string;
  logoSrc?: string;
  badgeClass: string;
  color: string;
  glowColor?: string;
  desc: string;
  tags?: string[];
}

const CATEGORY_META: Record<string, CategoryMetaItem> = {
  "Core Python": {
    label: "Core Python",
    icon: "bi-filetype-py",
    logoSrc: "/images/python.svg",
    badgeClass: "bg-primary-subtle text-primary border-primary-subtle",
    color: "#2563eb",
    glowColor: "rgba(37, 99, 235, 0.16)",
    desc: "Core Python algorithms, data structures, object-oriented architecture, and concurrency.",
    tags: ["Decorators", "Generators", "OOP & Async"],
  },
  "Java Programming": {
    label: "Java Programming",
    icon: "bi-cup-hot-fill",
    logoSrc: "/images/java.svg",
    badgeClass: "bg-danger-subtle text-danger border-danger-subtle",
    color: "#ea580c",
    glowColor: "rgba(234, 88, 12, 0.16)",
    desc: "Core Java OOP, Collections framework, multithreading, concurrency, and JVM internals.",
    tags: ["Multithreading", "Collections", "JVM Internals"],
  },
  "DSA with Java": {
    label: "DSA with Java",
    icon: "bi-diagram-3-fill",
    badgeClass: "bg-purple-subtle text-purple border-purple-subtle",
    color: "#7c3aed",
    glowColor: "rgba(124, 58, 237, 0.16)",
    desc: "Data structures, algorithms, heaps, dynamic programming, and graphs implemented in Java.",
    tags: ["Binary Heaps", "Dynamic Prog", "Graphs & BFS"],
  },
  MySQL: {
    label: "MySQL",
    icon: "bi-database-fill-gear",
    logoSrc: "/images/mysql.svg",
    badgeClass: "bg-info-subtle text-info border-info-subtle",
    color: "#0284c7",
    glowColor: "rgba(2, 132, 199, 0.16)",
    desc: "Complex window functions, indexing, running aggregations, CTEs, and query optimization.",
    tags: ["Window Funcs", "Recursive CTEs", "Indexing"],
  },
  "Apache Pyspark": {
    label: "Apache Pyspark",
    icon: "bi-lightning-charge-fill",
    logoSrc: "/images/apachespark.svg",
    badgeClass: "bg-warning-subtle text-warning-emphasis border-warning-subtle",
    color: "#d97706",
    glowColor: "rgba(217, 119, 6, 0.16)",
    desc: "Distributed computing, PySpark DataFrames, partitions, broadcast joins, and RDD operations.",
    tags: ["DataFrames", "Broadcast Joins", "Skew Salting"],
  },
  Pandas: {
    label: "Pandas",
    icon: "bi-table",
    logoSrc: "/images/pandas.svg",
    badgeClass: "bg-success-subtle text-success border-success-subtle",
    color: "#059669",
    glowColor: "rgba(5, 150, 105, 0.16)",
    desc: "Vectorized operations, time-series data analysis, grouping, pivoting, and missing data imputation.",
    tags: ["Vectorization", "Rolling Windows", "Cohort Pivots"],
  },
  // Backward-compatible aliases
  "Python List": {
    label: "Core Python",
    icon: "bi-filetype-py",
    logoSrc: "/images/python.svg",
    badgeClass: "bg-primary-subtle text-primary border-primary-subtle",
    color: "#2563eb",
    glowColor: "rgba(37, 99, 235, 0.16)",
    desc: "Core Python algorithms, data structures, object-oriented architecture, and concurrency.",
    tags: ["Decorators", "Generators", "OOP & Async"],
  },
  Python: {
    label: "Core Python",
    icon: "bi-filetype-py",
    logoSrc: "/images/python.svg",
    badgeClass: "bg-primary-subtle text-primary border-primary-subtle",
    color: "#2563eb",
    glowColor: "rgba(37, 99, 235, 0.16)",
    desc: "Core Python algorithms, data structures, object-oriented architecture, and concurrency.",
    tags: ["Decorators", "Generators", "OOP & Async"],
  },
  DSA: {
    label: "DSA with Java",
    icon: "bi-diagram-3-fill",
    badgeClass: "bg-purple-subtle text-purple border-purple-subtle",
    color: "#7c3aed",
    glowColor: "rgba(124, 58, 237, 0.16)",
    desc: "Data structures, algorithms, heaps, dynamic programming, and graphs implemented in Java.",
    tags: ["Binary Heaps", "Dynamic Prog", "Graphs & BFS"],
  },
  Mysql: {
    label: "MySQL",
    icon: "bi-database-fill-gear",
    logoSrc: "/images/mysql.svg",
    badgeClass: "bg-info-subtle text-info border-info-subtle",
    color: "#0284c7",
    glowColor: "rgba(2, 132, 199, 0.16)",
    desc: "Complex window functions, indexing, running aggregations, CTEs, and query optimization.",
    tags: ["Window Funcs", "Recursive CTEs", "Indexing"],
  },
};

const DEFAULT_CATEGORIES = [
  "Core Python",
  "Java Programming",
  "DSA with Java",
  "MySQL",
  "Apache Pyspark",
  "Pandas",
];

export interface CorePythonSubSection {
  id: string;
  title: string;
  icon: string;
  color: string;
  glowColor: string;
  desc: string;
  problemIds: number[];
}

export const CORE_PYTHON_SECTIONS: CorePythonSubSection[] = [
  {
    id: "python-list",
    title: "Python List",
    icon: "bi-list-ol",
    color: "#2563eb",
    glowColor: "rgba(37, 99, 235, 0.14)",
    desc: "Slicing, indexing, two-pointer techniques, nested lists, and in-place transformations.",
    problemIds: [1, 4],
  },
  {
    id: "python-dictionary",
    title: "Python Dictionary",
    icon: "bi-braces",
    color: "#ea580c",
    glowColor: "rgba(234, 88, 12, 0.14)",
    desc: "Key-value mappings, hash lookups, frequency counters, and nested dictionary traversal.",
    problemIds: [25, 26, 27],
  },
  {
    id: "python-string",
    title: "Python String",
    icon: "bi-fonts",
    color: "#059669",
    glowColor: "rgba(5, 150, 105, 0.14)",
    desc: "String manipulation, formatting, sliding window substrings, and regex pattern tokenization.",
    problemIds: [28, 29],
  },
  {
    id: "tuple-sets",
    title: "Tuple & Sets",
    icon: "bi-intersect",
    color: "#7c3aed",
    glowColor: "rgba(124, 58, 237, 0.14)",
    desc: "Immutability, hashable keys, set algebra (unions, intersections), and rapid deduplication.",
    problemIds: [30, 31],
  },
  {
    id: "list-comprehension",
    title: "List Comprehension",
    icon: "bi-lightning-charge",
    color: "#0891b2",
    glowColor: "rgba(8, 145, 178, 0.14)",
    desc: "Single-line list generators, conditional filtering, and nested 2D matrix comprehensions.",
    problemIds: [36, 37],
  },
  {
    id: "dict-comprehension",
    title: "Dict Comprehension",
    icon: "bi-gear-wide-connected",
    color: "#d97706",
    glowColor: "rgba(217, 119, 6, 0.14)",
    desc: "Dynamic key-value construction, dictionary inversion, and conditioned dict expressions.",
    problemIds: [38, 39],
  },
  {
    id: "python-functions",
    title: "Python Functions",
    icon: "bi-code-square",
    color: "#4f46e5",
    glowColor: "rgba(79, 70, 229, 0.14)",
    desc: "Def statements, positional/keyword arguments (*args, **kwargs), decorators, and scopes.",
    problemIds: [16, 32, 33, 34, 35],
  },
  {
    id: "while-loop",
    title: "While Loop",
    icon: "bi-arrow-repeat",
    color: "#dc2626",
    glowColor: "rgba(220, 38, 38, 0.14)",
    desc: "Condition-controlled iterations, convergence algorithms, break/continue, and sentinel loops.",
    problemIds: [40, 41],
  },
  {
    id: "lambda-function",
    title: "Lambda Function",
    icon: "bi-cursor-fill",
    color: "#be185d",
    glowColor: "rgba(190, 24, 93, 0.14)",
    desc: "Anonymous inline functions, multi-key record sorting, map, filter, and fold pipelines.",
    problemIds: [42, 43],
  },
  {
    id: "pattern-programming",
    title: "Pattern Programming",
    icon: "bi-grid-3x3",
    color: "#0d9488",
    glowColor: "rgba(13, 148, 136, 0.14)",
    desc: "Star triangles, hollow diamonds, Floyd's triangle, and alternating binary coordinate grids.",
    problemIds: [44, 45],
  },
];

export const APACHE_PYSPARK_SECTIONS: CorePythonSubSection[] = [
  {
    id: "dataframe-manipulation",
    title: "Data Manipulation",
    icon: "bi-table",
    color: "#d97706",
    glowColor: "rgba(217, 119, 6, 0.14)",
    desc: "Schema definition with StructType, repartition vs coalesce, cache & persist, and two-phase salting.",
    problemIds: [24, 46],
  },
  {
    id: "data-selection-filtering",
    title: "Selection & Filtering",
    icon: "bi-funnel-fill",
    color: "#2563eb",
    glowColor: "rgba(37, 99, 235, 0.14)",
    desc: "Compound predicate filtering (col, isin, like, between), selectExpr, dynamic projections, and null checks.",
    problemIds: [47],
  },
  {
    id: "data-cleaning",
    title: "Data Cleaning",
    icon: "bi-brush-fill",
    color: "#059669",
    glowColor: "rgba(5, 150, 105, 0.14)",
    desc: "Null handling with dropna and fillna, duplicate removal with dropDuplicates, and data type casting.",
    problemIds: [48],
  },
  {
    id: "column-transformations",
    title: "Column Transformations",
    icon: "bi-arrow-left-right",
    color: "#7c3aed",
    glowColor: "rgba(124, 58, 237, 0.14)",
    desc: "withColumn pipelines, array transformation with higher-order functions, and vectorized Pandas UDFs.",
    problemIds: [49],
  },
  {
    id: "grouping-aggregation",
    title: "Group By",
    icon: "bi-collection-fill",
    color: "#dc2626",
    glowColor: "rgba(220, 38, 38, 0.14)",
    desc: "Multi-metric aggregations with agg(), dynamic pivots, rollup, and multi-dimensional cube rollups.",
    problemIds: [50],
  },
  {
    id: "joins-union-operations",
    title: "Joins Operations",
    icon: "bi-diagram-2-fill",
    color: "#0891b2",
    glowColor: "rgba(8, 145, 178, 0.14)",
    desc: "Broadcast hash joins, shuffle sort merge joins, full outer joins, and unionByName with schema evolution.",
    problemIds: [22, 51],
  },
  {
    id: "window-functions-ranking",
    title: "Windows Functions",
    icon: "bi-sort-numeric-down",
    color: "#4f46e5",
    glowColor: "rgba(79, 70, 229, 0.14)",
    desc: "row_number, dense_rank, lead & lag with rowsBetween/rangeBetween bounds over partitioned big data.",
    problemIds: [23, 52],
  },
  {
    id: "string-conditional-functions",
    title: "String Functions",
    icon: "bi-code-slash",
    color: "#be185d",
    glowColor: "rgba(190, 24, 93, 0.14)",
    desc: "Regex extraction with regexp_extract, concat_ws, split, and multi-branch when/otherwise evaluations.",
    problemIds: [53],
  },
  {
    id: "complex-data-types",
    title: "Complex Data Types",
    icon: "bi-boxes",
    color: "#ea580c",
    glowColor: "rgba(234, 88, 12, 0.14)",
    desc: "Nested structs, array explosion with explode/explode_outer, map lookups, and from_json schema parsing.",
    problemIds: [54],
  },
  {
    id: "file-handling-data-export",
    title: "File Handling Export",
    icon: "bi-file-earmark-arrow-down-fill",
    color: "#0d9488",
    glowColor: "rgba(13, 148, 136, 0.14)",
    desc: "Partitioned Parquet and Delta Lake I/O, compression codecs (Snappy, GZIP), and dynamic partition overwriting.",
    problemIds: [55],
  },
];

export const PANDAS_SECTIONS: CorePythonSubSection[] = [
  {
    id: "conditional-data-analysis",
    title: "Conditional Analysis",
    icon: "bi-sliders",
    color: "#059669",
    glowColor: "rgba(5, 150, 105, 0.14)",
    desc: "Boolean indexing, np.where & np.select branching, query expressions, and multi-condition filtering.",
    problemIds: [],
  },
  {
    id: "data-cleaning-eda",
    title: "Data Cleaning & EDA",
    icon: "bi-brush-fill",
    color: "#2563eb",
    glowColor: "rgba(37, 99, 235, 0.14)",
    desc: "Missing value imputation, duplicate detection, outlier removal, and exploratory summary profiling.",
    problemIds: [2],
  },
  {
    id: "grouping-aggregation",
    title: "Groupby",
    icon: "bi-collection-fill",
    color: "#dc2626",
    glowColor: "rgba(220, 38, 38, 0.14)",
    desc: "GroupBy split-apply-combine, named aggregations, pivot tables, crosstabs, and multi-index summaries.",
    problemIds: [18],
  },
  {
    id: "datetime-operation",
    title: "Datetime Operation",
    icon: "bi-calendar-event-fill",
    color: "#0891b2",
    glowColor: "rgba(8, 145, 178, 0.14)",
    desc: "Timestamp parsing, dt accessor extraction, resampling, rolling time windows, and timezone shifts.",
    problemIds: [],
  },
  {
    id: "data-transformation",
    title: "Data Transformation",
    icon: "bi-arrow-left-right",
    color: "#7c3aed",
    glowColor: "rgba(124, 58, 237, 0.14)",
    desc: "Melt, stack/unstack reshaping, merge/join pipelines, vectorized z-scores, and feature scaling.",
    problemIds: [17],
  },
  {
    id: "apply-map-lambda",
    title: "Apply, Map & Lambda",
    icon: "bi-lightning-charge-fill",
    color: "#d97706",
    glowColor: "rgba(217, 119, 6, 0.14)",
    desc: "Row-wise & column-wise apply(), Series.map(), assign() method chaining, and custom lambda logic.",
    problemIds: [],
  },
];

export const MYSQL_SECTIONS: CorePythonSubSection[] = [
  {
    id: "filtering-sorting",
    title: "Filtering & Sorting",
    icon: "bi-funnel-fill",
    color: "#0284c7",
    glowColor: "rgba(2, 132, 199, 0.14)",
    desc: "WHERE predicates, LIKE/REGEXP pattern matching, BETWEEN, IN/NOT IN, NULL handling, and ORDER BY LIMIT offsets.",
    problemIds: [],
  },
  {
    id: "functions-grouping",
    title: "Functions & Grouping",
    icon: "bi-calculator-fill",
    color: "#2563eb",
    glowColor: "rgba(37, 99, 235, 0.14)",
    desc: "Scalar string/date functions, CASE WHEN conditional logic, GROUP BY, HAVING filters, and ROLLUP aggregations.",
    problemIds: [],
  },
  {
    id: "subqueries",
    title: "Subqueries",
    icon: "bi-diagram-3-fill",
    color: "#7c3aed",
    glowColor: "rgba(124, 58, 237, 0.14)",
    desc: "Scalar and correlated subqueries, EXISTS/NOT EXISTS, derived tables, and recursive organizational CTEs.",
    problemIds: [11],
  },
  {
    id: "window-functions",
    title: "Window Functions",
    icon: "bi-window-stack",
    color: "#0891b2",
    glowColor: "rgba(8, 145, 178, 0.14)",
    desc: "ROW_NUMBER, RANK, DENSE_RANK, LAG/LEAD, gaps-and-islands analytics, and ROWS/RANGE frame clauses.",
    problemIds: [5, 10],
  },
  {
    id: "stored-procedures",
    title: "Stored Procedures",
    icon: "bi-terminal-fill",
    color: "#059669",
    glowColor: "rgba(5, 150, 105, 0.14)",
    desc: "Parameterized IN/OUT/INOUT procedures, control flow loops, cursors, transactions, and error handlers.",
    problemIds: [],
  },
  {
    id: "triggers-functions",
    title: "Triggers & Functions",
    icon: "bi-lightning-fill",
    color: "#d97706",
    glowColor: "rgba(217, 119, 6, 0.14)",
    desc: "BEFORE/AFTER DML triggers with OLD/NEW row guards, audit logging, and deterministic stored functions.",
    problemIds: [],
  },
];

export const DSA_WITH_JAVA_SECTIONS: CorePythonSubSection[] = [
  {
    id: "array-manipulation",
    title: "Array Manipulation",
    icon: "bi-grid-1x2-fill",
    color: "#2563eb",
    glowColor: "rgba(37, 99, 235, 0.14)",
    desc: "Two pointers, prefix sums, Kadane's algorithm, in-place rotations, and subarray partitioning.",
    problemIds: [],
  },
  {
    id: "sorting-algorithms",
    title: "Sorting Algorithms",
    icon: "bi-sort-down",
    color: "#7c3aed",
    glowColor: "rgba(124, 58, 237, 0.14)",
    desc: "Merge sort, quicksort partitions, counting/radix sort, and custom Comparator ordering.",
    problemIds: [],
  },
  {
    id: "recursion-backtracking",
    title: "Recursion & Backtracking",
    icon: "bi-arrow-return-left",
    color: "#dc2626",
    glowColor: "rgba(220, 38, 38, 0.14)",
    desc: "Decision trees, permutations, combinations, N-Queens, Sudoku solver, and pruning strategies.",
    problemIds: [],
  },
  {
    id: "stacks-queues",
    title: "Stacks & Queues",
    icon: "bi-layers-fill",
    color: "#0891b2",
    glowColor: "rgba(8, 145, 178, 0.14)",
    desc: "Monotonic stacks, ArrayDeque patterns, min-stack design, and circular queue buffers.",
    problemIds: [],
  },
  {
    id: "hashing-hashmap",
    title: "Hashing & HashMap",
    icon: "bi-key-fill",
    color: "#059669",
    glowColor: "rgba(5, 150, 105, 0.14)",
    desc: "O(1) frequency maps, HashSet deduplication, prefix-sum lookups, and collision handling.",
    problemIds: [],
  },
  {
    id: "graph-algorithms",
    title: "Graph Algorithms",
    icon: "bi-diagram-3-fill",
    color: "#4f46e5",
    glowColor: "rgba(79, 70, 229, 0.14)",
    desc: "BFS/DFS traversals, Kahn's topological sort, Dijkstra shortest paths, and Union-Find.",
    problemIds: [9],
  },
  {
    id: "greedy-algorithms",
    title: "Greedy Algorithms",
    icon: "bi-lightning-charge-fill",
    color: "#d97706",
    glowColor: "rgba(217, 119, 6, 0.14)",
    desc: "Activity selection, interval scheduling, Huffman coding, and PriorityQueue greedy choices.",
    problemIds: [],
  },
  {
    id: "bit-manipulation",
    title: "Bit Manipulation",
    icon: "bi-cpu-fill",
    color: "#be185d",
    glowColor: "rgba(190, 24, 93, 0.14)",
    desc: "XOR parity tricks, bitmasks, Brian Kernighan's set-bit counting, and power-of-two checks.",
    problemIds: [],
  },
  {
    id: "sliding-window",
    title: "Sliding Window",
    icon: "bi-window-sidebar",
    color: "#0284c7",
    glowColor: "rgba(2, 132, 199, 0.14)",
    desc: "Fixed and variable-size windows, longest substring without repeats, and deque maximums.",
    problemIds: [],
  },
  {
    id: "matrix-problem",
    title: "Matrix Problem",
    icon: "bi-grid-3x3",
    color: "#0d9488",
    glowColor: "rgba(13, 148, 136, 0.14)",
    desc: "Spiral traversal, 2D binary search, island flood-fill, and in-place matrix rotation.",
    problemIds: [],
  },
  {
    id: "trees-search-problems",
    title: "Trees Search Problems",
    icon: "bi-bezier2",
    color: "#ea580c",
    glowColor: "rgba(234, 88, 12, 0.14)",
    desc: "Binary search trees, lowest common ancestor, level-order BFS, and balanced tree validation.",
    problemIds: [],
  },
  {
    id: "linked-lists",
    title: "Linked Lists",
    icon: "bi-link-45deg",
    color: "#6d28d9",
    glowColor: "rgba(109, 40, 217, 0.14)",
    desc: "Fast/slow pointer cycle detection, K-way heap merge, LRU doubly linked lists, and reversal.",
    problemIds: [3, 8],
  },
];

export const JAVA_PROGRAMMING_SECTIONS: CorePythonSubSection[] = [
  {
    id: "iteration-based-problems",
    title: "Iteration-Based Problems",
    icon: "bi-arrow-repeat",
    color: "#ea580c",
    glowColor: "rgba(234, 88, 12, 0.14)",
    desc: "Loop control patterns, number manipulation, prime sieves, matrix traversal, and multi-pass counters.",
    problemIds: [],
  },
  {
    id: "methods-recursion",
    title: "Methods & Recursion",
    icon: "bi-code-square",
    color: "#2563eb",
    glowColor: "rgba(37, 99, 235, 0.14)",
    desc: "Method overloading, call-stack frames, object graph deep cloning, and divide-and-conquer recursion.",
    problemIds: [21],
  },
  {
    id: "string-manipulation",
    title: "String Manipulation",
    icon: "bi-fonts",
    color: "#059669",
    glowColor: "rgba(5, 150, 105, 0.14)",
    desc: "StringBuilder optimization, immutability, tokenization, regex parsing, and character frequency arrays.",
    problemIds: [],
  },
  {
    id: "collections-framework",
    title: "Collections Framework",
    icon: "bi-collection-fill",
    color: "#7c3aed",
    glowColor: "rgba(124, 58, 237, 0.14)",
    desc: "List, Set, Map, PriorityQueue, Concurrent collections, thread-safe object pools, and custom Comparators.",
    problemIds: [19, 20],
  },
];

export function getSubSectionsForCategory(category: string | null): CorePythonSubSection[] | null {
  if (!category) return null;
  const normalized = category.toLowerCase().trim();
  if (normalized === "core python" || normalized === "python") {
    return CORE_PYTHON_SECTIONS;
  }
  if (
    normalized === "apache pyspark" ||
    normalized === "pyspark" ||
    normalized === "apache-pyspark"
  ) {
    return APACHE_PYSPARK_SECTIONS;
  }
  if (normalized === "pandas") {
    return PANDAS_SECTIONS;
  }
  if (normalized === "mysql" || normalized === "sql") {
    return MYSQL_SECTIONS;
  }
  if (
    normalized === "dsa with java" ||
    normalized === "dsa" ||
    normalized === "dsa-with-java"
  ) {
    return DSA_WITH_JAVA_SECTIONS;
  }
  if (
    normalized === "java programming" ||
    normalized === "java" ||
    normalized === "java-programming"
  ) {
    return JAVA_PROGRAMMING_SECTIONS;
  }
  return null;
}

function hashSeed(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (h * 31 + input.charCodeAt(i)) | 0;
  }
  return Math.abs(h) + 1000;
}

function buildDummySectionProblems(
  category: string,
  sectionTitle: string,
  sectionId: string,
  tier: "Basic" | "Advance"
): KnowledgeProblemRecord[] {
  const catLower = category.toLowerCase();
  const isSql = catLower === "mysql" || catLower === "sql";
  const isJava = catLower === "java programming" || catLower === "dsa with java";
  const lang = isSql ? "sql" : isJava ? "java" : "python";

  const makeCode = (num: number, isSolution: boolean): string => {
    if (isSql) {
      return isSolution
        ? `-- Dummy ${tier} Solution #${num} for ${sectionTitle}\nSELECT id, name, metric_value\nFROM analytics_records\nWHERE topic = '${sectionId}'\nORDER BY metric_value DESC\nLIMIT 10;`
        : `-- Dummy ${tier} Problem #${num}: ${sectionTitle}\n-- TODO: Write your MySQL query below\nSELECT *\nFROM analytics_records\nWHERE 1 = 1;`;
    }
    if (isJava) {
      return isSolution
        ? `// Dummy ${tier} Solution #${num} for ${sectionTitle}\npublic class Solution {\n    public static int solve(int[] nums) {\n        int ans = 0;\n        for (int n : nums) ans += n;\n        return ans;\n    }\n}`
        : `// Dummy ${tier} Problem #${num}: ${sectionTitle}\npublic class Solution {\n    public static int solve(int[] nums) {\n        // TODO: Implement ${tier.toLowerCase()} logic\n        return 0;\n    }\n}`;
    }
    return isSolution
      ? `# Dummy ${tier} Solution #${num} for ${sectionTitle}\ndef solve_${tier.toLowerCase()}_${num}(data):\n    """Verified dummy solution for ${sectionTitle}."""\n    return [item for item in data if item is not None]`
      : `# Dummy ${tier} Problem #${num}: ${sectionTitle}\ndef solve_${tier.toLowerCase()}_${num}(data):\n    # TODO: Implement ${tier.toLowerCase()} logic here\n    pass`;
  };

  return [1, 2].map((num) => {
    const uniqueId = -hashSeed(`${category}:${sectionId}:${tier}:${num}`);
    return {
      id: uniqueId,
      title: `${sectionTitle} — Dummy ${tier} Practice Problem ${num}`,
      category,
      sub_section: sectionId,
      course: "All Courses",
      difficulty: tier === "Basic" ? "Easy" : "Hard",
      problem_statement: `Sample ${tier.toLowerCase()} practice problem #${num} for ${sectionTitle} (${category}).\nUse this dummy problem to test Previous / Next navigation, Copy Code, View Solution, and Watch Video inside the ${tier} Problem section.`,
      constraints: "Dummy test bounds: 1 <= N <= 10^5",
      sample_input_output: null,
      solution_code: makeCode(num, true),
      solution_language: lang,
      complexity_analysis: "Time: O(N) | Space: O(1)",
      explanation_text: `Walkthrough notes for Dummy ${tier} Problem #${num} under ${sectionTitle}.`,
      video_url: "https://www.youtube.com/embed/KLlXCFG5TnA",
      video_title: `${sectionTitle} — ${tier} Walkthrough ${num}`,
      video_duration: "08:00",
      created_at: "2026-12-01T00:00:00.000Z",
      created_by_id: null,
      python_code: makeCode(num, false),
    };
  });
}

function escapeHtml(str: string): string {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

const HIGHLIGHT_CACHE = new Map<string, string>();
const MAX_HIGHLIGHT_CACHE = 300;

function highlightPython(code: string): string {
  if (!code) return "";
  const cached = HIGHLIGHT_CACHE.get(code);
  if (cached !== undefined) return cached;
  const lines = code.split("\n");
  const highlightedLines = lines.map((line) => {
    let result = "";
    let i = 0;
    while (i < line.length) {
      // 1. Comment
      if (line[i] === "#" || (line[i] === "/" && line[i + 1] === "/") || (line[i] === "-" && line[i + 1] === "-")) {
        result += '<span class="token comment">' + escapeHtml(line.slice(i)) + "</span>";
        break;
      }

      // 2. String
      if (line[i] === '"' || line[i] === "'") {
        const quote = line[i];
        let strEnd = i + 1;
        while (strEnd < line.length) {
          if (line[strEnd] === "\\") {
            strEnd += 2;
          } else if (line[strEnd] === quote) {
            strEnd++;
            break;
          } else {
            strEnd++;
          }
        }
        result += '<span class="token string">' + escapeHtml(line.slice(i, strEnd)) + "</span>";
        i = strEnd;
        continue;
      }

      // 3. Decorator
      if (line[i] === "@" && /[a-zA-Z_]/.test(line[i + 1] || "")) {
        let decEnd = i + 1;
        while (decEnd < line.length && /\w/.test(line[decEnd])) decEnd++;
        result += '<span class="token decorator">' + escapeHtml(line.slice(i, decEnd)) + "</span>";
        i = decEnd;
        continue;
      }

      // 4. Word (keyword, builtin, function, identifier)
      if (/[a-zA-Z_]/.test(line[i])) {
        let wordEnd = i;
        while (wordEnd < line.length && /\w/.test(line[wordEnd])) wordEnd++;
        const word = line.slice(i, wordEnd);

        const controlKws = new Set([
          "return", "if", "elif", "else", "for", "while", "try", "except", "catch",
          "finally", "raise", "with", "as", "yield", "pass", "break", "continue",
          "in", "is", "not", "and", "or",
          "public", "private", "protected", "static", "final", "void", "new", "this", "super",
          "extends", "implements", "interface", "throws", "throw", "package", "synchronized",
          "SELECT", "FROM", "WHERE", "JOIN", "LEFT", "RIGHT", "INNER", "ON", "GROUP", "BY",
          "ORDER", "HAVING", "LIMIT", "OVER", "PARTITION", "WITH", "RECURSIVE", "UNION", "ALL", "DISTINCT",
        ]);
        const defKws = new Set([
          "def", "class", "import", "from", "async", "await", "global",
          "nonlocal", "lambda", "del", "assert",
        ]);
        const booleans = new Set(["True", "False", "None", "true", "false", "null", "NULL"]);
        const builtins = new Set([
          "int", "str", "float", "bool", "list", "dict", "set", "tuple",
          "len", "range", "print", "enumerate", "zip", "min", "max", "sum",
          "sorted", "open", "isinstance", "type", "abs", "round",
          "map", "filter", "any", "all",
          "String", "Integer", "Long", "Double", "Boolean", "List", "Map", "Set", "Queue",
          "ArrayList", "HashMap", "PriorityQueue", "AtomicLong", "AtomicReferenceArray",
          "DataFrame", "Series", "SparkSession", "Window", "Node", "ListNode",
        ]);

        if (controlKws.has(word)) {
          result += '<span class="token keyword token-control">' + escapeHtml(word) + "</span>";
        } else if (defKws.has(word)) {
          result += '<span class="token keyword">' + escapeHtml(word) + "</span>";
        } else if (booleans.has(word)) {
          result += '<span class="token boolean">' + escapeHtml(word) + "</span>";
        } else if (builtins.has(word)) {
          result += '<span class="token builtin">' + escapeHtml(word) + "</span>";
        } else {
          let nextCharIdx = wordEnd;
          while (nextCharIdx < line.length && line[nextCharIdx] === " ") nextCharIdx++;
          if (line[nextCharIdx] === "(") {
            result += '<span class="token function">' + escapeHtml(word) + "</span>";
          } else {
            result += escapeHtml(word);
          }
        }
        i = wordEnd;
        continue;
      }

      // 5. Numbers
      if (/\d/.test(line[i])) {
        let numEnd = i;
        while (numEnd < line.length && /[\d.xXa-fA-FeE+-]/.test(line[numEnd])) numEnd++;
        result += '<span class="token number">' + escapeHtml(line.slice(i, numEnd)) + "</span>";
        i = numEnd;
        continue;
      }

      // 6. Brackets
      if ("()[]{}".includes(line[i])) {
        result += '<span class="token punctuation token-bracket">' + escapeHtml(line[i]) + "</span>";
        i++;
        continue;
      }

      // 7. Arrow operator ->
      if (line.slice(i, i + 2) === "->") {
        result += '<span class="token operator">-&gt;</span>';
        i += 2;
        continue;
      }

      // 8. Other operators
      if ("=+-*/%&|^~<>!".includes(line[i])) {
        let opEnd = i;
        while (opEnd < line.length && "=+-*/%&|^~<>!".includes(line[opEnd])) opEnd++;
        result += '<span class="token operator">' + escapeHtml(line.slice(i, opEnd)) + "</span>";
        i = opEnd;
        continue;
      }

      // 9. Other punctuation
      if (":,.;".includes(line[i])) {
        result += '<span class="token punctuation">' + escapeHtml(line[i]) + "</span>";
        i++;
        continue;
      }

      result += escapeHtml(line[i]);
      i++;
    }
    return result;
  });

  const html = highlightedLines.join("\n");
  if (HIGHLIGHT_CACHE.size >= MAX_HIGHLIGHT_CACHE) {
    const firstKey = HIGHLIGHT_CACHE.keys().next().value;
    if (firstKey !== undefined) HIGHLIGHT_CACHE.delete(firstKey);
  }
  HIGHLIGHT_CACHE.set(code, html);
  return html;
}

function formatTime(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return "00:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return (m < 10 ? "0" + m : m) + ":" + (s < 10 ? "0" + s : s);
}

export default function KnowledgeHubView({
  problems: initialProblems,
  course,
  isAdmin = false,
  initialSelectedTile = null,
  initialSubSection = null,
}: KnowledgeHubViewProps) {
  const pathname = usePathname();
  const [problemsList, setProblemsList] = useState<KnowledgeProblemRecord[]>(initialProblems);
  const [selectedTile, setSelectedTile] = useState<string | null>(initialSelectedTile);
  const [activeSubSection, setActiveSubSection] = useState<string | null>(initialSubSection);

  // Sync state when Next.js route changes, props change, or browser back/forward buttons are pressed
  useEffect(() => {
    const syncFromPath = (pathToCheck: string) => {
      // 1. Check nested route: /knowledge-hub/:category/:section
      const sectionMatch = pathToCheck.match(/\/knowledge-hub\/([^/?#]+)\/([^/?#]+)/);
      if (sectionMatch && sectionMatch[1] && sectionMatch[2]) {
        setSelectedTile(slugToCategory(sectionMatch[1]));
        setActiveSubSection(slugToSection(sectionMatch[2]));
        return;
      }

      // 2. Check single category route: /knowledge-hub/:slug
      const match = pathToCheck.match(/\/knowledge-hub\/([^/?#]+)/);
      if (match && match[1]) {
        setSelectedTile(slugToCategory(match[1]));
        setActiveSubSection(null);
      } else {
        if (typeof window !== "undefined") {
          const params = new URLSearchParams(window.location.search);
          const queryTopic = params.get("topic") || params.get("slug") || params.get("category");
          if (queryTopic) {
            setSelectedTile(slugToCategory(queryTopic));
            setActiveSubSection(null);
            return;
          }
        }
        setSelectedTile(null);
        setActiveSubSection(null);
      }
    };

    syncFromPath(pathname || (typeof window !== "undefined" ? window.location.pathname : "/knowledge-hub"));
  }, [pathname, initialSelectedTile, initialSubSection]);

  useEffect(() => {
    const handlePopState = () => {
      if (typeof window === "undefined") return;
      const currentPath = window.location.pathname;
      const sectionMatch = currentPath.match(/\/knowledge-hub\/([^/?#]+)\/([^/?#]+)/);
      if (sectionMatch && sectionMatch[1] && sectionMatch[2]) {
        setSelectedTile(slugToCategory(sectionMatch[1]));
        setActiveSubSection(slugToSection(sectionMatch[2]));
        return;
      }
      const match = currentPath.match(/\/knowledge-hub\/([^/?#]+)/);
      if (match && match[1]) {
        setSelectedTile(slugToCategory(match[1]));
        setActiveSubSection(null);
        return;
      }
      setSelectedTile(null);
      setActiveSubSection(null);
    };

    const handleResetToMain = () => {
      setSelectedTile(null);
      setActiveSubSection(null);
      if (typeof window !== "undefined") {
        const mainUrl = withBasePath("/knowledge-hub");
        if (window.location.pathname !== mainUrl) {
          window.history.pushState({}, "", mainUrl);
        }
      }
    };

    window.addEventListener("popstate", handlePopState);
    window.addEventListener("knowledge-hub:reset", handleResetToMain);
    return () => {
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener("knowledge-hub:reset", handleResetToMain);
    };
  }, []);

  const handleSelectTile = (category: string | null) => {
    setSelectedTile(category);
    setActiveSubSection(null);
    if (typeof window !== "undefined") {
      if (category) {
        const slug = categoryToSlug(category);
        const newUrl = withBasePath(`/knowledge-hub/${slug}`);
        if (window.location.pathname !== newUrl) {
          window.history.pushState({ category }, "", newUrl);
        }
      } else {
        const newUrl = withBasePath("/knowledge-hub");
        if (window.location.pathname !== newUrl) {
          window.history.pushState({}, "", newUrl);
        }
      }
    }
  };

  const handleSelectSubSection = (secId: string | null) => {
    setActiveSubSection(secId);
    if (selectedTile) {
      setTileIndices((prev) => ({ ...prev, [selectedTile]: 0 }));
    }
    if (typeof window !== "undefined" && selectedTile) {
      const catSlug = categoryToSlug(selectedTile);
      if (secId) {
        const secSlug = sectionToSlug(secId);
        const newUrl = withBasePath(`/knowledge-hub/${catSlug}/${secSlug}`);
        if (window.location.pathname !== newUrl) {
          window.history.pushState({ category: selectedTile, section: secId }, "", newUrl);
        }
      } else {
        const newUrl = withBasePath(`/knowledge-hub/${catSlug}`);
        if (window.location.pathname !== newUrl) {
          window.history.pushState({ category: selectedTile }, "", newUrl);
        }
      }
    }
  };

  // Per-tile active question index
  const [tileIndices, setTileIndices] = useState<Record<string, number>>({});
  const [expandedSolutions, setExpandedSolutions] = useState<{ [key: number]: boolean }>({});
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [copiedSolutionId, setCopiedSolutionId] = useState<number | null>(null);

  // Add Question Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [modalCategory, setModalCategory] = useState("Core Python");
  const [formTitle, setFormTitle] = useState("");
  const [formDifficulty, setFormDifficulty] = useState("Medium");
  const [formCourse, setFormCourse] = useState("All Courses");
  const [formProblemStatement, setFormProblemStatement] = useState("");
  const [formPythonCode, setFormPythonCode] = useState("");
  const [formSolutionCode, setFormSolutionCode] = useState("");
  const [formSolutionLanguage, setFormSolutionLanguage] = useState("python");
  const [formExplanationText, setFormExplanationText] = useState("");
  const [formVideoUrl, setFormVideoUrl] = useState("");
  const [formVideoTitle, setFormVideoTitle] = useState("");
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [videoNotification, setVideoNotification] = useState<{ title: string } | null>(null);
  const videoNotificationTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Discover all unique categories dynamically (memoized so toggles don't re-scan problemsList)
  const { allCategories } = useMemo(() => {
    const dyn = Array.from(new Set(problemsList.map((p) => p.category)));
    return {
      allCategories: Array.from(new Set([...DEFAULT_CATEGORIES, ...dyn])),
    };
  }, [problemsList]);

  // Memoize active tile & section problem partitioning so UI toggles (copy, toast, pagination) stay instant
  const activeSectionData = useMemo(() => {
    if (!selectedTile) return null;

    const category = selectedTile;
    const meta = CATEGORY_META[category] || {
      label: category,
      icon: "bi-journal-code",
      badgeClass: "bg-primary-subtle text-primary border-primary-subtle",
      color: "#2563eb",
      desc: `Curated challenge questions and solutions for ${category}.`,
    };

    const subSections = getSubSectionsForCategory(category);
    const activeSectionObj =
      subSections && activeSubSection
        ? subSections.find((s) => s.id === activeSubSection)
        : null;

    const allCatProblems = problemsList.filter(
      (p) => p.category.toLowerCase() === category.toLowerCase()
    );

    const catProblems = activeSectionObj
      ? allCatProblems.filter(
        (p) =>
          p.sub_section === activeSectionObj.id ||
          activeSectionObj.problemIds.includes(p.id)
      )
      : allCatProblems;

    let basicProblems: KnowledgeProblemRecord[] = [];
    let advanceProblems: KnowledgeProblemRecord[] = [];

    const explicitBasic = catProblems.filter((p) => p.problem_level === "Basic");
    const explicitAdvance = catProblems.filter((p) => p.problem_level === "Advance");
    const legacyProblems = catProblems.filter(
      (p) => p.problem_level !== "Basic" && p.problem_level !== "Advance"
    );

    if (legacyProblems.length > 0) {
      const hasEasy = legacyProblems.some((p) => p.difficulty === "Easy");
      const hasHard = legacyProblems.some((p) => p.difficulty === "Hard");
      if (hasHard) {
        basicProblems = [...explicitBasic, ...legacyProblems.filter((p) => p.difficulty !== "Hard")];
        advanceProblems = [...explicitAdvance, ...legacyProblems.filter((p) => p.difficulty === "Hard")];
      } else if (hasEasy) {
        basicProblems = [...explicitBasic, ...legacyProblems.filter((p) => p.difficulty === "Easy")];
        advanceProblems = [...explicitAdvance, ...legacyProblems.filter((p) => p.difficulty !== "Easy")];
      } else {
        const splitIdx = Math.ceil(legacyProblems.length / 2);
        basicProblems = [...explicitBasic, ...legacyProblems.slice(0, splitIdx)];
        advanceProblems = [...explicitAdvance, ...legacyProblems.slice(splitIdx)];
      }
    } else {
      basicProblems = explicitBasic;
      advanceProblems = explicitAdvance;
    }

    const displayTitle = activeSectionObj ? activeSectionObj.title : meta.label;
    const displayColor = activeSectionObj ? activeSectionObj.color : (meta.color || "#2563eb");
    const sectionKeyId = activeSectionObj ? activeSectionObj.id : categoryToSlug(category);

    const basicWithDummy = [
      ...basicProblems,
      ...buildDummySectionProblems(category, displayTitle, sectionKeyId, "Basic"),
    ];
    const advanceWithDummy = [
      ...advanceProblems,
      ...buildDummySectionProblems(category, displayTitle, sectionKeyId, "Advance"),
    ];

    const problemSections = [
      {
        key: `${category}:${activeSubSection || "all"}:basic`,
        title: "Basic Problem",
        badgeNum: "01",
        badgeClass: "bg-success-subtle text-success border border-success-subtle",
        problems: basicWithDummy,
      },
      {
        key: `${category}:${activeSubSection || "all"}:advance`,
        title: "Advance Problem",
        badgeNum: "02",
        badgeClass: "bg-warning-subtle text-warning-emphasis border border-warning-subtle",
        problems: advanceWithDummy,
      },
    ];

    return {
      category,
      meta,
      activeSectionObj,
      allCatProblems,
      catProblems,
      displayTitle,
      displayColor,
      problemSections,
    };
  }, [problemsList, selectedTile, activeSubSection]);

  const toggleSolution = (id: number) => {
    setExpandedSolutions((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const copyCode = (id: number, code: string) => {
    if (typeof window !== "undefined" && navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(code).then(() => {
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 2000);
      });
    }
  };

  const copySolutionCode = (id: number, code: string) => {
    if (typeof window !== "undefined" && navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(code).then(() => {
        setCopiedSolutionId(id);
        setTimeout(() => setCopiedSolutionId(null), 2000);
      });
    }
  };

  const openVideo = (problem: KnowledgeProblemRecord) => {
    if (videoNotificationTimerRef.current) {
      clearTimeout(videoNotificationTimerRef.current);
    }
    setVideoNotification({ title: problem.title });
    videoNotificationTimerRef.current = setTimeout(() => {
      setVideoNotification(null);
    }, 4000);
  };

  // Next / Previous Navigation Helpers per Tile
  const handlePrevQuestion = (category: string) => {
    setTileIndices((prev) => ({
      ...prev,
      [category]: Math.max(0, (prev[category] || 0) - 1),
    }));
  };

  const handleNextQuestion = (category: string, total: number) => {
    setTileIndices((prev) => ({
      ...prev,
      [category]: Math.min(total - 1, (prev[category] || 0) + 1),
    }));
  };

  const handleJumpQuestion = (category: string, index: number) => {
    setTileIndices((prev) => ({
      ...prev,
      [category]: index,
    }));
  };

  // Open Add Question Modal (Admin Only)
  const openAddModal = (cat: string) => {
    if (!isAdmin) return;
    setModalCategory(cat);
    setFormTitle("");
    setFormDifficulty("Medium");
    setFormCourse(course || "Data Science & Machine Learning");
    setFormProblemStatement("");
    setFormPythonCode("");
    setFormSolutionCode("");
    setFormSolutionLanguage(
      cat.toLowerCase() === "mysql"
        ? "sql"
        : cat.toLowerCase() === "powerbi"
          ? "dax"
          : cat.toLowerCase() === "excel"
            ? "excel"
            : "python"
    );
    setFormExplanationText("");
    setFormVideoUrl("");
    setFormVideoTitle("");
    setFormError(null);
    setIsAddModalOpen(true);
  };

  // Submit New Question to MongoDB + SQLite
  const handleAddQuestionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formProblemStatement.trim() || !formSolutionCode.trim() || !formExplanationText.trim()) {
      setFormError("Please fill out all required fields (Title, Problem Statement, Solution Code, and Walkthrough).");
      return;
    }

    setFormLoading(true);
    setFormError(null);

    try {
      const payload = {
        title: formTitle.trim(),
        category: modalCategory,
        course: formCourse,
        difficulty: formDifficulty,
        problem_statement: formProblemStatement.trim(),
        python_code: formPythonCode.trim() || null,
        solution_code: formSolutionCode.trim(),
        solution_language: formSolutionLanguage,
        explanation_text: formExplanationText.trim(),
        video_url: formVideoUrl.trim() || null,
        video_title: formVideoTitle.trim() || null,
        video_duration: "10:00",
      };

      const res = await fetch(withBasePath("/api/admin/competitions"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Failed to add new question.");
        setFormLoading(false);
        return;
      }

      const newRecord: KnowledgeProblemRecord = {
        id: data.id || Date.now(),
        title: payload.title,
        category: payload.category,
        course: payload.course,
        difficulty: payload.difficulty,
        problem_statement: payload.problem_statement,
        constraints: null,
        sample_input_output: null,
        solution_code: payload.solution_code,
        solution_language: payload.solution_language,
        complexity_analysis: null,
        explanation_text: payload.explanation_text,
        video_url: payload.video_url,
        video_title: payload.video_title,
        video_duration: "10:00",
        created_at: new Date().toISOString(),
        created_by_id: null,
        python_code: payload.python_code,
      };

      setProblemsList((prev) => [...prev, newRecord]);

      // Count existing problems in this category and navigate to the newly added question
      const existingInCat = problemsList.filter((p) => p.category.toLowerCase() === modalCategory.toLowerCase());
      setTileIndices((prev) => ({
        ...prev,
        [modalCategory]: existingInCat.length,
      }));

      setIsAddModalOpen(false);
      setToastMessage(`Question successfully added to "${modalCategory}" tile!`);
      setTimeout(() => setToastMessage(null), 4000);
    } catch {
      setFormError("A network error occurred while publishing the question.");
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <div>
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className="position-fixed top-0 end-0 p-3"
          style={{ zIndex: 1080, marginTop: "70px" }}
        >
          <div className="alert alert-success shadow-lg border-0 rounded-4 d-flex align-items-center gap-2 py-3 px-4">
            <i className="bi bi-check-circle-fill fs-5 text-success"></i>
            <span className="fw-semibold small">{toastMessage}</span>
          </div>
        </div>
      )}

      {/* Basic Coming Soon Notification */}
      {videoNotification && (
        <div
          className="position-fixed top-0 end-0 p-2 p-sm-3"
          style={{ zIndex: 9999, marginTop: "64px", maxWidth: "100vw" }}
        >
          <div
            className="alert alert-info shadow-lg border-0 rounded-4 d-flex align-items-center justify-content-between gap-2 gap-sm-3 py-2.5 py-sm-3 px-3 px-sm-4 mb-0"
            role="alert"
            style={{ width: "min(420px, calc(100vw - 16px))" }}
          >
            <div className="d-flex align-items-center gap-3">
              <div
                className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center flex-shrink-0 shadow-sm"
                style={{ width: "36px", height: "36px" }}
              >
                <i className="bi bi-camera-video-fill fs-6"></i>
              </div>
              <div>
                <div className="d-flex align-items-center gap-2">
                  <strong className="text-dark small" style={{ fontSize: "0.875rem" }}>
                    Video Walkthrough Coming Soon!
                  </strong>
                  <span className="badge bg-warning text-dark px-1.5 py-0.5" style={{ fontSize: "0.65rem" }}>
                    Soon
                  </span>
                </div>
                <div className="text-secondary small mt-0.5" style={{ fontSize: "0.8rem" }}>
                  Video explanation for &ldquo;{videoNotification.title}&rdquo; is coming soon.
                </div>
              </div>
            </div>
            <button
              type="button"
              className="btn-close ms-2"
              style={{ fontSize: "0.75rem" }}
              aria-label="Close"
              onClick={() => setVideoNotification(null)}
            />
          </div>
        </div>
      )}

      {/* Page Header */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3 mb-3 mb-md-4">
        <div className="min-w-0">
          <div className="d-flex align-items-center gap-2 mb-1">
            <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-2.5 py-1 fw-semibold">
              <i className="bi bi-lightbulb-fill me-1"></i> Academic Portal
            </span>
          </div>
          <h1 className="h3 fw-bold text-dark mb-0 kh-page-title">Knowledge Hub &amp; Interview Deep Dives</h1>
        </div>
        <div className="d-flex flex-wrap align-items-center gap-2">
          {isAdmin && (
            <button
              type="button"
              className="btn btn-primary-datadrix d-inline-flex align-items-center gap-2"
              onClick={() => openAddModal("Core Python")}
            >
              <i className="bi bi-plus-circle-fill"></i>
              <span>Add Question</span>
            </button>
          )}
          <Link href="/dashboard" className="btn btn-secondary-datadrix">
            <i className="bi bi-arrow-left me-1"></i> Dashboard
          </Link>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 1. ONLY 6 TILES DISPLAYED ON INITIAL LOAD                                 */}
      {/* ========================================================================= */}
      {selectedTile === null ? (
        <div id="knowledgeTopicTiles" className="mb-5">
          <div className="row g-4">
            {DEFAULT_CATEGORIES.map((cat) => {
              const meta = CATEGORY_META[cat] || {
                label: cat,
                icon: "bi-journal-code",
                badgeClass: "bg-primary-subtle text-primary border-primary-subtle",
                color: "#2563eb",
                glowColor: "rgba(37, 99, 235, 0.16)",
                desc: `Curated challenge questions for ${cat}.`,
                tags: ["Practice", "Challenges", "Code"],
              };
              const catProblems = problemsList.filter(
                (p) => p.category.toLowerCase() === cat.toLowerCase()
              );
              const total = catProblems.length;

              return (
                <div key={cat} className="col-12 col-md-6 col-lg-4">
                  <div
                    onClick={() => handleSelectTile(cat)}
                    role="button"
                    tabIndex={0}
                    className="kh-topic-card h-100 p-4"
                    style={{
                      ["--tile-color" as any]: meta.color,
                      ["--tile-glow" as any]: meta.glowColor || "rgba(37, 99, 235, 0.14)",
                    }}
                  >
                    {/* Ambient Glow in corner */}
                    <div className="kh-topic-ambient-glow" />

                    {/* Top Row: Icon + Title (Always in one line, no question count) */}
                    <div className="d-flex align-items-center gap-3 mb-3 position-relative">
                      {Boolean(meta.logoSrc || meta.icon) && (
                        <div className="kh-topic-icon-box">
                          {meta.logoSrc ? (
                            <img
                              src={withBasePath(meta.logoSrc)}
                              alt={meta.label}
                              style={{ width: "30px", height: "30px", objectFit: "contain" }}
                            />
                          ) : (
                            <i className={`bi ${meta.icon}`} style={{ fontSize: "1.45rem", color: meta.color }}></i>
                          )}
                        </div>
                      )}
                      <div className="flex-grow-1 overflow-hidden">
                        <h2
                          className="h5 fw-bold text-dark mb-0 kh-topic-title text-nowrap"
                          style={{
                            whiteSpace: "nowrap",
                            fontSize: "1.15rem",
                            letterSpacing: "-0.01em",
                          }}
                        >
                          {meta.label}
                        </h2>
                      </div>
                    </div>

                    {/* Description */}
                    <p className="text-muted small mb-4 position-relative kh-topic-desc" style={{ minHeight: "44px", lineHeight: 1.55 }}>
                      {meta.desc}
                    </p>

                    {/* Footer Row: Only Start Practice button in one line */}
                    <div className="pt-3 border-top mt-auto position-relative">
                      <button
                        type="button"
                        className="kh-topic-action-btn w-100 justify-content-center py-2.5"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectTile(cat);
                        }}
                      >
                        <span>Start Practice</span>
                        <i className="bi bi-arrow-right"></i>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* ========================================================================= */
        /* 2. INSIDE THE SELECTED TILE: SECTIONS OR QUESTIONS                        */
        /* ========================================================================= */
        <div id="selectedTileContainer" className="mb-5">
          {(() => {
            const currentSubSections = getSubSectionsForCategory(selectedTile);

            if (currentSubSections && activeSubSection === null) {
              return (
                <div id="domainSectionsView">
                  {/* Top Bar with Back Button */}
                  <div className="mb-4 pb-2 border-bottom">
                    <button
                      type="button"
                      className="btn btn-outline-secondary btn-sm rounded-pill px-3.5 py-1.5 d-inline-flex align-items-center gap-2 fw-semibold shadow-xs"
                      onClick={() => handleSelectTile(null)}
                    >
                      <i className="bi bi-arrow-left"></i>
                      <span>Back to All 6 Tiles</span>
                    </button>
                  </div>

                  {/* 10 Section Tiles Grid */}
                  <div className="row g-4">
                    {currentSubSections.map((sec) => (
                      <div key={sec.id} className="col-12 col-md-6 col-lg-4">
                        <div
                          onClick={() => {
                            handleSelectSubSection(sec.id);
                          }}
                          role="button"
                          tabIndex={0}
                          className="kh-topic-card h-100 p-4"
                          style={{
                            ["--tile-color" as any]: sec.color,
                            ["--tile-glow" as any]: sec.glowColor,
                          }}
                        >
                          <div className="kh-topic-ambient-glow" />

                          {/* Top Row: Icon + Title */}
                          <div className="d-flex align-items-center gap-3 mb-3 position-relative">
                            <div
                              className="kh-topic-icon-box"
                              style={{
                                backgroundColor: `${sec.color}10`,
                                borderColor: `${sec.color}25`,
                              }}
                            >
                              <i className={`bi ${sec.icon}`} style={{ fontSize: "1.35rem", color: sec.color }}></i>
                            </div>
                            <div className="flex-grow-1 overflow-hidden">
                              <h2
                                className="h6 fw-bold text-dark mb-0 kh-topic-title text-nowrap"
                                style={{
                                  whiteSpace: "nowrap",
                                  fontSize:
                                    selectedTile === "DSA with Java"
                                      ? "calc(0.96rem - 1px)"
                                      : selectedTile === "Apache Pyspark"
                                        ? "0.94rem"
                                        : "0.96rem",
                                  letterSpacing: "-0.01em",
                                }}
                              >
                                {sec.title}
                              </h2>
                            </div>
                          </div>

                          {/* Description */}
                          <p className="text-muted small mb-4 position-relative kh-topic-desc" style={{ minHeight: "44px", lineHeight: 1.55 }}>
                            {sec.desc}
                          </p>

                          {/* Footer Row: Start Practice button */}
                          <div className="pt-3 border-top mt-auto position-relative">
                            <button
                              type="button"
                              className="kh-topic-action-btn w-100 justify-content-center py-2.5"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSelectSubSection(sec.id);
                              }}
                            >
                              <span>Start Practice</span>
                              <i className="bi bi-arrow-right"></i>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            }

            return (
              /* B. When a section is chosen OR other topic selected -> Render Question Viewer */
              <div>
                {/* Top Bar with Back Button & Quick Switcher */}
                <div className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-3 mb-4 pb-2 border-bottom">
                  <div className="d-flex align-items-center gap-2">
                    {currentSubSections && activeSubSection !== null ? (
                      <button
                        type="button"
                        className="btn btn-outline-secondary btn-sm rounded-pill px-3.5 py-1.5 d-inline-flex align-items-center gap-2 fw-semibold shadow-xs"
                        onClick={() => handleSelectSubSection(null)}
                      >
                        <i className="bi bi-arrow-left"></i>
                        <span>Back to {selectedTile} Topics</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-outline-secondary btn-sm rounded-pill px-3.5 py-1.5 d-inline-flex align-items-center gap-2 fw-semibold shadow-xs"
                        onClick={() => handleSelectTile(null)}
                      >
                        <i className="bi bi-arrow-left"></i>
                        <span>Back to All 6 Tiles</span>
                      </button>
                    )}
                    {currentSubSections && activeSubSection !== null && (
                      <button
                        type="button"
                        className="btn btn-light btn-sm rounded-pill px-2.5 py-1 text-muted border small"
                        onClick={() => handleSelectTile(null)}
                      >
                        All 6 Tiles
                      </button>
                    )}
                  </div>

                  {/* Quick Domain Switcher (hide when under a sub-section category) */}
                  {!currentSubSections && (
                    <div className="d-flex align-items-center gap-1.5 overflow-x-auto pb-1">
                      <span className="small text-muted fw-semibold me-1 d-none d-md-inline">Tiles:</span>
                      {DEFAULT_CATEGORIES.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          className={`btn btn-sm rounded-pill px-2.5 py-1 fw-semibold ${selectedTile === cat
                            ? "btn-primary-datadrix text-white shadow-xs"
                            : "btn-light text-secondary border"
                            }`}
                          style={{ fontSize: "0.8rem", whiteSpace: "nowrap" }}
                          onClick={() => handleSelectTile(cat)}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Render selected tile's question card */}
                {activeSectionData && (() => {
                  const {
                    category,
                    meta,
                    activeSectionObj,
                    displayTitle,
                    displayColor,
                    problemSections,
                  } = activeSectionData;

                  return (
                    <div
                      key={category + (activeSubSection ? `-${activeSubSection}` : "")}
                      id={`tile-${category.toLowerCase().replace(/[^a-z0-9]/g, "-")}`}
                    >
                      {/* 1. TOPIC HEADER STRIP */}
                      <div
                        className="tile-card-wrapper overflow-hidden mb-4"
                        style={{
                          borderLeft: `4px solid ${displayColor}`,
                        }}
                      >
                        <div className="tile-header-strip py-3.5 px-4 d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3 border-bottom-0">
                          <div className="d-flex align-items-center gap-3 flex-wrap">
                            {activeSectionObj ? (
                              <div
                                className="d-flex align-items-center justify-content-center bg-white rounded-3 border p-1 shadow-xs"
                                style={{ width: "42px", height: "42px" }}
                              >
                                <i className={`bi ${activeSectionObj.icon}`} style={{ fontSize: "1.3rem", color: activeSectionObj.color }}></i>
                              </div>
                            ) : (
                              Boolean(meta.logoSrc || meta.icon) && (
                                <div
                                  className="d-flex align-items-center justify-content-center bg-white rounded-3 border p-1 shadow-xs"
                                  style={{ width: "42px", height: "42px" }}
                                >
                                  {meta.logoSrc ? (
                                    <img
                                      src={withBasePath(meta.logoSrc)}
                                      alt={meta.label}
                                      style={{ width: "26px", height: "26px", objectFit: "contain" }}
                                    />
                                  ) : (
                                    <i className={`bi ${meta.icon}`} style={{ fontSize: "1.3rem", color: meta.color }}></i>
                                  )}
                                </div>
                              )
                            )}
                            <div>
                              <h2
                                className="fw-bold mb-0 kh-section-heading"
                                style={{
                                  color: "#0f172a",
                                  fontSize: "1.35rem",
                                  fontWeight: 700,
                                  letterSpacing: "-0.015em",
                                }}
                              >
                                {displayTitle}
                              </h2>
                            </div>
                          </div>

                          {/* Tile Top Controls */}
                          <div className="d-flex align-items-center gap-2 flex-wrap">
                            {isAdmin && (
                              <button
                                type="button"
                                className="btn btn-outline-primary btn-sm rounded-pill px-3 py-1 d-inline-flex align-items-center gap-1.5 fw-semibold"
                                onClick={() => openAddModal(category)}
                                title={`Add another question to ${meta.label}`}
                              >
                                <i className="bi bi-plus-lg"></i>
                                <span>Add Question</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* 2. TWO STACKED SECTIONS: BASIC PROBLEM & ADVANCE PROBLEM */}
                      <div className="d-flex flex-column gap-4">
                        {problemSections.map((sec) => {
                          const totalInSec = sec.problems.length;
                          const secIndex = Math.min(
                            Math.max(0, tileIndices[sec.key] || 0),
                            Math.max(0, totalInSec - 1)
                          );
                          const problem = sec.problems[secIndex] as KnowledgeProblemRecord | undefined;
                          const isExpanded = problem ? Boolean(expandedSolutions[problem.id]) : false;
                          const isCopied = problem ? copiedId === problem.id : false;
                          const isSolutionCopied = problem ? copiedSolutionId === problem.id : false;

                          return (
                            <div
                              key={sec.key}
                              className="tile-card-wrapper overflow-hidden"
                              style={{
                                borderLeft: `4px solid ${displayColor}`,
                              }}
                            >
                              <div className="tile-header-strip py-2.5 px-4 d-flex justify-content-between align-items-center gap-2">
                                <div className="d-flex align-items-center gap-2">
                                  <span
                                    className={`badge rounded-pill px-2.5 py-1 fw-bold ${sec.badgeClass}`}
                                    style={{ fontSize: "0.78rem" }}
                                  >
                                    {sec.badgeNum}
                                  </span>
                                  <h3
                                    className="h6 fw-bold mb-0 text-dark"
                                    style={{ fontSize: "1.02rem" }}
                                  >
                                    {sec.title}
                                  </h3>
                                </div>
                                <div className="d-flex align-items-center gap-2">
                                  {problem?.video_url && (
                                    <span className="text-muted small d-none d-sm-inline-flex align-items-center gap-1">
                                      <i className="bi bi-camera-video me-1 text-danger"></i>Video Walkthrough
                                    </span>
                                  )}
                                </div>
                              </div>

                              {problem ? (
                                <div className="card-body p-4">
                                  <h4 className="h5 fw-bold text-dark mb-3">{problem.title}</h4>

                                  {/* Problem Statement */}
                                  <div
                                    className="problem-statement-text text-secondary mb-3"
                                    style={{ whiteSpace: "pre-line", lineHeight: 1.65, fontSize: "0.95rem" }}
                                  >
                                    {problem.problem_statement}
                                  </div>

                                  {/* Code Box Canvas (VS Code Pylance Dark Editor) */}
                                  <div className="mb-4">
                                    <div className="card border-0 rounded-3 overflow-hidden shadow-sm pylance-editor-card">
                                      <div className="d-flex justify-content-end align-items-center px-3 py-2 border-bottom pylance-header">
                                        <button
                                          type="button"
                                          className={`btn btn-sm d-inline-flex align-items-center gap-1.5 py-1 px-2.5 btn-copy-code btn-pylance-copy ${isCopied ? "btn-success text-white" : ""
                                            }`}
                                          style={{ fontSize: "0.78rem" }}
                                          onClick={() =>
                                            copyCode(
                                              problem.id,
                                              problem.python_code ||
                                              problem.sample_input_output ||
                                              "# Code snippet for " + problem.title
                                            )
                                          }
                                        >
                                          <i className={isCopied ? "bi bi-check2 text-white" : "bi bi-clipboard"}></i>
                                          <span className="copy-text">{isCopied ? "Copied!" : "Copy Code"}</span>
                                        </button>
                                      </div>
                                      <div className="p-3 pylance-canvas position-relative">
                                        <pre
                                          className="m-0 font-monospace pylance-pre"
                                          style={{ tabSize: 4, whiteSpace: "pre", overflowX: "auto" }}
                                        >
                                          <code
                                            className="language-python"
                                            dangerouslySetInnerHTML={{
                                              __html: highlightPython(
                                                problem.python_code ||
                                                problem.sample_input_output ||
                                                "# Code will be loaded here"
                                              ),
                                            }}
                                          />
                                        </pre>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Action Buttons Bar: Left (View Solution & Watch Video), Middle (Question Counter), Right (Previous & Next) */}
                                  <div className="kh-action-bar pt-3 border-top">
                                    {/* Left: View Solution & Watch Video */}
                                    <div className="kh-action-primary">
                                      <button
                                        type="button"
                                        className={`btn btn-outline-primary d-inline-flex align-items-center gap-2 btn-toggle-solution ${isExpanded ? "active" : ""
                                          }`}
                                        onClick={() => toggleSolution(problem.id)}
                                        title="Toggle verified solution code and approach"
                                      >
                                        <i className="bi bi-code-slash"></i>
                                        <span className="btn-text">
                                          {isExpanded ? "Hide Solution" : "View Solution"}
                                        </span>
                                      </button>

                                      <button
                                        type="button"
                                        className="btn btn-primary-datadrix d-inline-flex align-items-center gap-2 btn-open-video"
                                        onClick={() => openVideo(problem)}
                                        title="Watch mentor step-by-step video walkthrough"
                                      >
                                        <svg
                                          className="btn-video-outline-icon"
                                          width="15"
                                          height="15"
                                          viewBox="0 0 24 24"
                                          fill="none"
                                          stroke="currentColor"
                                          strokeWidth="2.2"
                                          strokeLinecap="round"
                                          strokeLinejoin="round"
                                          aria-hidden="true"
                                        >
                                          <polygon points="6 3 20 12 6 21 6 3"></polygon>
                                        </svg>
                                        <span>Watch Video</span>
                                      </button>
                                    </div>

                                    {/* Middle: Question counter indicator */}
                                    <div className="kh-action-counter">
                                      <span className="badge bg-light text-secondary border px-2.5 py-1.5 font-monospace" style={{ fontSize: "0.8rem" }}>
                                        Question {secIndex + 1} of {totalInSec}
                                      </span>
                                    </div>

                                    {/* Right: Previous & Next buttons */}
                                    <div className="kh-action-nav">
                                      <button
                                        type="button"
                                        className="btn btn-outline-secondary d-inline-flex align-items-center gap-1 fw-semibold"
                                        style={{ height: "38px", borderRadius: "8px", fontSize: "0.875rem", padding: "0.375rem 0.85rem" }}
                                        disabled={secIndex === 0}
                                        onClick={() => handlePrevQuestion(sec.key)}
                                        title="Previous question"
                                      >
                                        <i className="bi bi-chevron-left"></i>
                                        <span>Previous</span>
                                      </button>

                                      <button
                                        type="button"
                                        className="btn btn-outline-secondary d-inline-flex align-items-center gap-1 fw-semibold"
                                        style={{ height: "38px", borderRadius: "8px", fontSize: "0.875rem", padding: "0.375rem 0.85rem" }}
                                        disabled={secIndex >= totalInSec - 1}
                                        onClick={() => handleNextQuestion(sec.key, totalInSec)}
                                        title="Next question"
                                      >
                                        <span>Next</span>
                                        <i className="bi bi-chevron-right"></i>
                                      </button>
                                    </div>
                                  </div>

                                  {/* Collapsible Solution Drawer */}
                                  {isExpanded && (
                                    <div className="mt-3" id={`solutionCollapse-${problem.id}`}>
                                      <div
                                        className="card border rounded-3 overflow-hidden solution-card shadow-sm"
                                        style={{ backgroundColor: "#ffffff", borderColor: "#e2e8f0" }}
                                      >
                                        <div
                                          className="d-flex justify-content-between align-items-center px-3 py-2 border-bottom"
                                          style={{ backgroundColor: "#f8fafc", borderColor: "#e2e8f0" }}
                                        >
                                          <span className="small fw-semibold text-dark">
                                            <i className="bi bi-check2-circle text-success me-1"></i> Verified Solution
                                          </span>
                                          <button
                                            type="button"
                                            className={`btn btn-sm d-inline-flex align-items-center gap-1.5 py-1 px-2.5 btn-copy-code ${isSolutionCopied ? "btn-success text-white" : "btn-outline-secondary"
                                              }`}
                                            style={{ fontSize: "0.78rem" }}
                                            onClick={() => copySolutionCode(problem.id, problem.solution_code)}
                                          >
                                            <i className={isSolutionCopied ? "bi bi-check2 text-white" : "bi bi-clipboard"}></i>
                                            <span className="copy-text">
                                              {isSolutionCopied ? "Copied!" : "Copy Code"}
                                            </span>
                                          </button>
                                        </div>

                                        <div className="p-3 bg-white solution-canvas position-relative">
                                          <pre
                                            className="m-0 font-monospace"
                                            style={{
                                              tabSize: 4,
                                              whiteSpace: "pre",
                                              overflowX: "auto",
                                              backgroundColor: "#ffffff",
                                              fontSize: "0.885rem",
                                              lineHeight: 1.65,
                                              color: "#0f172a",
                                            }}
                                          >
                                            <code
                                              className="language-python"
                                              style={{ color: "#0f172a", backgroundColor: "transparent" }}
                                              dangerouslySetInnerHTML={{
                                                __html: highlightPython(problem.solution_code),
                                              }}
                                            />
                                          </pre>
                                        </div>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <div className="card-body p-4 text-center py-4">
                                  <div className="mb-2 text-muted fs-2">
                                    <i className="bi bi-journal-plus"></i>
                                  </div>
                                  <h4 className="h6 fw-bold text-dark mb-1">No {sec.title} Questions Yet</h4>
                                  <p className="text-muted small mb-3">
                                    Add a challenge question to populate this {sec.title.toLowerCase()} section.
                                  </p>
                                  {isAdmin && (
                                    <button
                                      type="button"
                                      className="btn btn-primary-datadrix btn-sm px-3"
                                      onClick={() => openAddModal(category)}
                                    >
                                      <i className="bi bi-plus-circle me-1"></i> Add First Question
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
              })()}
            </div>
          );
        })()}
      </div>
    )}

      {/* ========================================================================= */}
      {/* ADD QUESTION MODAL (ADMIN ONLY)                                           */}
      {/* ========================================================================= */}
      {isAdmin && isAddModalOpen && (
        <div
          className="modal fade show d-block modal-backdrop-blur"
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget && !formLoading) setIsAddModalOpen(false);
          }}
        >
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
              {/* Modal Header */}
              <div className="modal-header border-bottom py-3 px-4 bg-light d-flex justify-content-between align-items-center">
                <div className="d-flex align-items-center gap-2">
                  <div className="rounded-circle bg-primary text-white p-2 d-flex align-items-center justify-content-center" style={{ width: "36px", height: "36px" }}>
                    <i className="bi bi-plus-lg fw-bold"></i>
                  </div>
                  <div>
                    <h5 className="modal-title fw-bold text-dark mb-0">
                      Add Question to &quot;{modalCategory}&quot; Tile
                    </h5>
                    <small className="text-muted">
                      Published questions will appear directly in this tile with Next / Previous navigation.
                    </small>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-close"
                  disabled={formLoading}
                  onClick={() => setIsAddModalOpen(false)}
                ></button>
              </div>

              {/* Modal Body Form */}
              <form onSubmit={handleAddQuestionSubmit}>
                <div className="modal-body p-4" style={{ maxHeight: "70vh", overflowY: "auto" }}>
                  {formError && (
                    <div className="alert alert-danger py-2.5 px-3 small rounded-3 mb-3 d-flex align-items-center">
                      <i className="bi bi-exclamation-triangle-fill me-2 fs-6 flex-shrink-0"></i>
                      <div>{formError}</div>
                    </div>
                  )}

                  <div className="row g-3 mb-3">
                    <div className="col-md-8">
                      <label className="form-label small fw-semibold text-dark">
                        Question Title <span className="text-danger">*</span>
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. Longest Substring Without Repeating Characters"
                        value={formTitle}
                        onChange={(e) => setFormTitle(e.target.value)}
                        required
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small fw-semibold text-dark">
                        Tile Category <span className="text-danger">*</span>
                      </label>
                      <select
                        className="form-select"
                        value={modalCategory}
                        onChange={(e) => setModalCategory(e.target.value)}
                        required
                      >
                        {allCategories.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="row g-3 mb-3">
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold text-dark">
                        Difficulty Level <span className="text-danger">*</span>
                      </label>
                      <select
                        className="form-select"
                        value={formDifficulty}
                        onChange={(e) => setFormDifficulty(e.target.value)}
                        required
                      >
                        <option value="Easy">Easy</option>
                        <option value="Medium">Medium</option>
                        <option value="Hard">Hard</option>
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold text-dark">
                        Enrolled Track / Course
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        value={formCourse}
                        onChange={(e) => setFormCourse(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-semibold text-dark">
                      Problem Statement &amp; Requirements <span className="text-danger">*</span>
                    </label>
                    <textarea
                      className="form-control font-monospace"
                      rows={4}
                      placeholder="Describe the challenge statement, constraints, and business context..."
                      value={formProblemStatement}
                      onChange={(e) => setFormProblemStatement(e.target.value)}
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-semibold text-dark">
                      Starter / Playground Code (Optional)
                    </label>
                    <textarea
                      className="form-control font-monospace"
                      rows={3}
                      placeholder="# def solution_template(): pass"
                      value={formPythonCode}
                      onChange={(e) => setFormPythonCode(e.target.value)}
                    />
                  </div>

                  <div className="row g-3 mb-3">
                    <div className="col-md-8">
                      <label className="form-label small fw-semibold text-dark">
                        Verified Solution Code <span className="text-danger">*</span>
                      </label>
                    </div>
                    <div className="col-md-4">
                      <select
                        className="form-select form-select-sm"
                        value={formSolutionLanguage}
                        onChange={(e) => setFormSolutionLanguage(e.target.value)}
                      >
                        <option value="python">Python 3</option>
                        <option value="java">Java</option>
                        <option value="sql">SQL (MySQL)</option>
                        <option value="pyspark">PySpark</option>
                        <option value="dax">DAX</option>
                        <option value="excel">Excel Formula</option>
                      </select>
                    </div>
                  </div>
                  <div className="mb-3">
                    <textarea
                      className="form-control font-monospace"
                      rows={5}
                      placeholder="Paste the optimal, production-ready solution code here..."
                      value={formSolutionCode}
                      onChange={(e) => setFormSolutionCode(e.target.value)}
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-semibold text-dark">
                      Mentor Step-by-Step Walkthrough &amp; Explanation <span className="text-danger">*</span>
                    </label>
                    <textarea
                      className="form-control"
                      rows={3}
                      placeholder="Detailed explanation of the approach, algorithmic intuition, and time/space complexity..."
                      value={formExplanationText}
                      onChange={(e) => setFormExplanationText(e.target.value)}
                      required
                    />
                  </div>

                  <div className="row g-3 mb-2">
                    <div className="col-md-8">
                      <label className="form-label small fw-semibold text-dark">
                        YouTube Video Walkthrough URL (Optional)
                      </label>
                      <input
                        type="url"
                        className="form-control"
                        placeholder="https://www.youtube.com/watch?v=..."
                        value={formVideoUrl}
                        onChange={(e) => setFormVideoUrl(e.target.value)}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small fw-semibold text-dark">
                        Video Title (Optional)
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. Masterclass Video"
                        value={formVideoTitle}
                        onChange={(e) => setFormVideoTitle(e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                {/* Modal Footer */}
                <div className="modal-footer border-top bg-light py-2.5 px-4 d-flex justify-content-between">
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm px-3"
                    disabled={formLoading}
                    onClick={() => setIsAddModalOpen(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary-datadrix btn-sm px-4 fw-semibold"
                    disabled={formLoading}
                  >
                    {formLoading ? (
                      <span>
                        <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                        Saving to {modalCategory}...
                      </span>
                    ) : (
                      <span>
                        <i className="bi bi-cloud-arrow-up-fill me-1.5"></i>
                        Publish Question to {modalCategory}
                      </span>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
