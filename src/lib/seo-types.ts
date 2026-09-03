export type AgentEvent =
  | { type: "log"; level: "info" | "tool" | "result" | "error"; message: string; at: number }
  | { type: "step"; id: string; status: "running" | "done" | "error"; label: string }
  | { type: "scrape"; side: "you" | "competitor"; data: ScrapeSummary }
  | { type: "comparison"; data: ComparisonData }
  | { type: "keywords"; side: "you" | "competitor"; data: Keyword[] }
  | { type: "gaps"; data: Gap[] }
  | { type: "report"; data: Report }
  | { type: "done" }
  | { type: "fatal"; message: string };

export type ScrapeSummary = {
  url: string;
  title: string;
  metaDescription: string;
  h1: string[];
  h2: string[];
  h3: string[];
  wordCount: number;
  imageCount: number;
  imagesMissingAlt: number;
  internalLinks: number;
};

export type ComparisonData = {
  shared_topics: string[];
  your_unique_topics: string[];
  competitor_unique_topics: string[];
  structure_notes: string;
};

export type Keyword = { keyword: string; relevance: number; mentions: number; intent?: string };

export type Gap = {
  topic: string;
  why_it_matters: string;
  priority: "high" | "medium" | "low";
  suggested_placement?: string;
};

export type Report = {
  headline: string;
  summary: string;
  your_score: number;
  competitor_score: number;
  recommendations: { title: string; detail: string; impact: "high" | "medium" | "low" }[];
};

export const STEPS = [
  { id: "scan_you", label: "Scanning your website" },
  { id: "scan_competitor", label: "Scanning competitor" },
  { id: "compare", label: "Comparing headings & structure" },
  { id: "keywords", label: "Extracting keywords" },
  { id: "gaps", label: "Finding content gaps" },
  { id: "report", label: "Generating final report" },
] as const;
