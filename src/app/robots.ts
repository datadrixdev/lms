import type { MetadataRoute } from "next";

const DISALLOWED_PATHS = [
  "/lms/api/",
  "/lms/admin/",
  "/lms/dashboard",
  "/lms/profile",
  "/lms/my-devices",
  "/lms/my-device",
  "/lms/my-course",
  "/lms/learning-materials",
  "/lms/assignments",
  "/lms/case-study",
  "/lms/competitions",
  "/lms/mcq-shorts",
  "/lms/knowledge-hub",
  "/lms/change-password",
  "/lms/reset-password",
  "/lms/forgot-password",
  "/lms/complete-profile",
  "/lms/onboarding",
  "/lms/embed-login",
  "/lms/google/",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/lms", "/lms/", "/lms/llms.txt", "/lms/sitemap.xml"],
        disallow: DISALLOWED_PATHS,
      },
      {
        userAgent: [
          "Googlebot",
          "Google-Extended",
          "Bingbot",
          "Applebot",
          "GPTBot",
          "OAI-SearchBot",
          "ChatGPT-User",
          "PerplexityBot",
          "ClaudeBot",
          "Anthropic-AI",
        ],
        allow: ["/lms", "/lms/", "/lms/llms.txt", "/lms/sitemap.xml"],
        disallow: DISALLOWED_PATHS,
      },
    ],
    sitemap: "https://www.datadrix.com/lms/sitemap.xml",
    host: "https://www.datadrix.com",
  };
}
