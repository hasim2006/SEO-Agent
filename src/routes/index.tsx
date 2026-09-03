import { useCallback, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { motion, AnimatePresence } from "motion/react";
import { Globe, Swords, Sparkles, Loader2, ShieldCheck } from "lucide-react";
import { AgentConsole } from "@/components/seo/AgentConsole";
import { ComparisonSection } from "@/components/seo/ComparisonSection";
import { GapsSection } from "@/components/seo/GapsSection";
import { KeywordTable } from "@/components/seo/KeywordTable";
import { ReportSection } from "@/components/seo/ReportSection";
import {
  STEPS,
  type AgentEvent,
  type ComparisonData,
  type Gap,
  type Keyword,
  type Report,
  type ScrapeSummary,
} from "@/lib/seo-types";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SEO Gap Agent — AI Competitor Content Analysis" },
      {
        name: "description",
        content:
          "Paste your site and a competitor's. An AI agent scans both, compares headings, extracts keywords and shows the exact content gaps to fix.",
      },
      { property: "og:title", content: "SEO Gap Agent — AI Competitor Content Analysis" },
      {
        property: "og:description",
        content:
          "Autonomous SEO agent: live scanning, keyword extraction, content gap detection and an actionable report.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

type StepState = Record<string, "idle" | "running" | "done" | "error">;
type LogEntry = Extract<AgentEvent, { type: "log" }>;

const initialSteps = (): StepState =>
  Object.fromEntries(STEPS.map((s) => [s.id, "idle"])) as StepState;

function Dashboard() {
  const [yourUrl, setYourUrl] = useState("");
  const [competitorUrl, setCompetitorUrl] = useState("");
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [steps, setSteps] = useState<StepState>(initialSteps);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [scrapes, setScrapes] = useState<{ you?: ScrapeSummary; competitor?: ScrapeSummary }>({});
  const [comparison, setComparison] = useState<ComparisonData | undefined>();
  const [keywords, setKeywords] = useState<{ you: Keyword[]; competitor: Keyword[] }>({
    you: [],
    competitor: [],
  });
  const [gaps, setGaps] = useState<Gap[]>([]);
  const [report, setReport] = useState<Report | undefined>();
  const resultsRef = useRef<HTMLDivElement>(null);

  const handleEvent = useCallback((event: AgentEvent) => {
    switch (event.type) {
      case "log":
        setLogs((l) => [...l.slice(-60), event]);
        break;
      case "step":
        setSteps((s) => ({ ...s, [event.id]: event.status }));
        break;
      case "scrape":
        setScrapes((s) => ({ ...s, [event.side]: event.data }));
        break;
      case "comparison":
        setComparison(event.data);
        break;
      case "keywords":
        setKeywords((k) => ({ ...k, [event.side]: event.data }));
        break;
      case "gaps":
        setGaps(event.data);
        break;
      case "report":
        setReport(event.data);
        break;
      case "fatal":
        setError(event.message);
        break;
      default:
        break;
    }
  }, []);

  const run = async () => {
    if (running) return;
    setError(null);
    setSteps(initialSteps());
    setLogs([]);
    setScrapes({});
    setComparison(undefined);
    setKeywords({ you: [], competitor: [] });
    setGaps([]);
    setReport(undefined);
    setRunning(true);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ yourUrl, competitorUrl }),
      });
      if (!res.ok || !res.body) {
        const msg = await res.text();
        try {
          setError(JSON.parse(msg).error ?? "Analysis failed");
        } catch {
          setError(msg.slice(0, 200) || "Analysis failed");
        }
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            handleEvent(JSON.parse(line) as AgentEvent);
          } catch {
            /* ignore partial */
          }
        }
      }
      setTimeout(
        () => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
        400,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Network error");
    } finally {
      setRunning(false);
    }
  };

  const exportReport = () => {
    const lines = [
      `SEO GAP REPORT`,
      `Your site: ${scrapes.you?.url ?? yourUrl}`,
      `Competitor: ${scrapes.competitor?.url ?? competitorUrl}`,
      ``,
      report?.headline ?? "",
      report?.summary ?? "",
      ``,
      `MISSING TOPICS`,
      ...gaps.map((g) => `- [${g.priority}] ${g.topic} — ${g.why_it_matters}`),
      ``,
      `YOUR KEYWORDS`,
      ...keywords.you.map((k) => `- ${k.keyword} (${k.relevance})`),
      ``,
      `COMPETITOR KEYWORDS`,
      ...keywords.competitor.map((k) => `- ${k.keyword} (${k.relevance})`),
      ``,
      `RECOMMENDATIONS`,
      ...(report?.recommendations ?? []).map((r, i) => `${i + 1}. ${r.title} — ${r.detail}`),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "seo-gap-report.txt";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const started = running || logs.length > 0;

  return (
    <main className="bg-app-grid min-h-screen overflow-x-hidden">
      <div className="stage-3d mx-auto max-w-7xl px-4 py-10 sm:px-5 sm:py-12 lg:px-8 lg:py-16">
        <motion.header
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center text-center"
        >
          <span className="inline-flex max-w-full items-center gap-2 rounded-full border border-border bg-surface/70 px-3 py-1 text-[11px] text-muted-foreground sm:text-xs">
            <Sparkles className="size-3.5 shrink-0 text-primary" /> Autonomous agent · read-only
          </span>
          <h1 className="text-gradient hero-3d mt-5 max-w-3xl font-display text-[2rem] leading-[1.08] sm:text-4xl lg:text-6xl">
            Find every content gap between you and your competitor
          </h1>
          <p className="mt-4 max-w-xl text-sm text-muted-foreground sm:text-base">
            Two URLs in. The agent scans both sites, compares structure, ranks keywords and hands
            you the topics you're missing.
          </p>
        </motion.header>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="panel glow-primary card-3d sheen mx-auto mt-8 max-w-4xl p-4 sm:mt-10 sm:p-5"
        >
          <div className="grid gap-3 lg:grid-cols-[1fr_1fr_auto]">
            <label className="flex min-w-0 items-center gap-2.5 rounded-xl border border-input bg-surface-2/60 px-3.5 py-3">
              <Globe className="size-4 shrink-0 text-primary" />
              <input
                value={yourUrl}
                onChange={(e) => setYourUrl(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && run()}
                maxLength={300}
                inputMode="url"
                autoCapitalize="none"
                autoCorrect="off"
                placeholder="yoursite.com"
                className="w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted-foreground sm:text-sm"
              />
            </label>
            <label className="flex min-w-0 items-center gap-2.5 rounded-xl border border-input bg-surface-2/60 px-3.5 py-3">
              <Swords className="size-4 shrink-0 text-accent" />
              <input
                value={competitorUrl}
                onChange={(e) => setCompetitorUrl(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && run()}
                maxLength={300}
                inputMode="url"
                autoCapitalize="none"
                autoCorrect="off"
                placeholder="competitor.com"
                className="w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted-foreground sm:text-sm"
              />
            </label>
            <button
              onClick={run}
              disabled={running || !yourUrl.trim() || !competitorUrl.trim()}
              className="btn-3d inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground transition-all hover:scale-[1.02] disabled:opacity-50 disabled:hover:scale-100 sm:py-3 lg:w-auto"
            >
              {running ? (
                <>
                  <Loader2 className="size-4 animate-spin" /> Analyzing
                </>
              ) : (
                <>
                  <Sparkles className="size-4" /> Run agent
                </>
              )}
            </button>
          </div>
          <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted-foreground sm:text-xs">
            <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-primary" />
            Public URLs only · robots.txt respected · rate-limited · nothing is ever written to
            either site
          </p>
          <AnimatePresence>
            {error && (
              <motion.p
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-3 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
              >
                {error}
              </motion.p>
            )}
          </AnimatePresence>
        </motion.div>

        <AnimatePresence>
          {started && (
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              className="mx-auto mt-6 max-w-4xl"
            >
              <AgentConsole stepStatus={steps} logs={logs} running={running} />
            </motion.div>
          )}
        </AnimatePresence>

        <div ref={resultsRef} className="mt-8 space-y-6 sm:mt-10 sm:space-y-8">
          <ComparisonSection
            you={scrapes.you}
            competitor={scrapes.competitor}
            comparison={comparison}
          />
          <GapsSection gaps={gaps} />
          <KeywordTable yours={keywords.you} competitor={keywords.competitor} />
          {report && <ReportSection report={report} onExport={exportReport} />}
        </div>

        <footer className="mt-12 text-center text-[11px] text-muted-foreground sm:mt-16 sm:text-xs">
          Powered by Gemini Flash Lite tool-calling · read-only SEO analysis
        </footer>
      </div>
    </main>
  );
}
