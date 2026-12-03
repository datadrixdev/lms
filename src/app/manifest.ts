import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Datadrix LMS — Learning Management System",
    short_name: "Datadrix LMS",
    description:
      "Official Datadrix student learning portal for Data Science, Machine Learning, Generative AI, Python, SQL, DSA with Java, and Case Study evaluations.",
    start_url: "/lms",
    scope: "/lms",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#2563eb",
    icons: [
      {
        src: "/lms/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
    ],
  };
}
