import syllabusJson from "./syllabus-data.json";

export interface SyllabusPhase {
  id: string;
  name: string;
  tagline: string;
  badge: string;
  icon: string;
  accent: string;
  accent_bg: string;
  module_count: number;
}

export interface SyllabusModule {
  num: string;
  title: string;
  phase: string;
  topics_count: string;
  desc: string;
  topics: string[];
  labs: string[];
  tools: string[];
  outcome: string;
}

export interface SyllabusData {
  slug: string;
  official_url: string;
  title: string;
  badge_text: string;
  duration: string;
  summary: string;
  certification: string;
  phases: SyllabusPhase[];
  tools: string[];
  modules: SyllabusModule[];
}

export function getCourseSyllabus(course?: string): SyllabusData {
  return syllabusJson as SyllabusData;
}
