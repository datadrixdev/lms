import type { Metadata } from "next";
import { Inter, Mulish } from "next/font/google";
import "./globals.css";
import AppShell from "@/components/AppShell";
import TopLoadingBar from "@/components/TopLoadingBar";
import { withBasePath } from "@/lib/basePath";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
  preload: false,
  variable: "--font-inter",
});

const mulish = Mulish({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  display: "swap",
  preload: false,
  variable: "--font-mulish",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.datadrix.com"),
  title: {
    default: "Datadrix LMS — Data Science, AI & Software Learning Portal",
    template: "%s | Datadrix LMS",
  },
  description:
    "Datadrix LMS: 6-month Data Science & Machine Learning portal with interactive PDF notes, Google Colab labs, Knowledge Hub coding tracks & Case Study Arena.",
  applicationName: "Datadrix LMS",
  authors: [{ name: "Datadrix", url: "https://www.datadrix.com" }],
  creator: "Datadrix",
  publisher: "Datadrix",
  category: "education",
  keywords: [
    "Datadrix LMS",
    "Datadrix Student Portal",
    "Data Science LMS",
    "Machine Learning Training Portal",
    "Generative AI Course LMS",
    "Python Programming Notes",
    "DSA with Java Practice",
    "Google Colab Assignments",
    "Data Science Case Study Arena",
  ],
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "Datadrix LMS",
    title: "Datadrix LMS — Data Science, AI & Software Learning Portal",
    description:
      "Interactive student portal for Data Science, Machine Learning, Generative AI, Python, SQL, and DSA with Java — complete with Google Colab labs and verified certificates.",
    url: "https://www.datadrix.com/lms",
    images: [
      {
        url: "https://res.cloudinary.com/dellsmpan/image/upload/v1795974822/datadrix/images/datadrix-hero.png",
        width: 1200,
        height: 630,
        alt: "Datadrix LMS — Learning Management System",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Datadrix LMS — Data Science, AI & Software Learning Portal",
    description:
      "Access structured AI & Data Science modules, Knowledge Hub interview tracks, Google Colab labs, and Case Study evaluations inside Datadrix LMS.",
    images: [
      "https://res.cloudinary.com/dellsmpan/image/upload/v1795974822/datadrix/images/datadrix-hero.png",
    ],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${mulish.variable}`}>
      <head>
        <link
          rel="preload"
          href={withBasePath("/fonts/bootstrap-icons.woff")}
          as="font"
          type="font/woff"
          crossOrigin="anonymous"
        />
        <link rel="alternate" type="text/plain" title="LLMs.txt" href="https://www.datadrix.com/lms/llms.txt" />
      </head>
      <body>
        <TopLoadingBar />
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
