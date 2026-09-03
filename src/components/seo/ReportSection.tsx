import { motion } from "motion/react";
import { Sparkles, Gauge } from "lucide-react";
import type { Report } from "@/lib/seo-types";
import { cn } from "@/lib/utils";

function Score({ label, value, tone }: { label: string; value: number; tone: "you" | "comp" }) {
  return (
    <div className="flex items-center gap-3">
      <div className="relative grid size-14 place-items-center">
        <svg viewBox="0 0 36 36" className="size-14 -rotate-90">
          <circle cx="18" cy="18" r="15" fill="none" stroke="var(--secondary)" strokeWidth="3" />
          <motion.circle
            cx="18"
            cy="18"
            r="15"
            fill="none"
            stroke={tone === "you" ? "var(--primary)" : "var(--accent)"}
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={94.2}
            initial={{ strokeDashoffset: 94.2 }}
            animate={{ strokeDashoffset: 94.2 - (94.2 * Math.min(100, value)) / 100 }}
            transition={{ duration: 1, ease: "easeOut" }}
          />
        </svg>
        <span className="absolute font-display text-sm">{value}</span>
      </div>
      <div>
        <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</p>
        <p className="text-sm">SEO strength</p>
      </div>
    </div>
  );
}

export function ReportSection({ report, onExport }: { report: Report; onExport: () => void }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4"
    >
      <div className="panel glow-primary card-3d sheen p-4 sm:p-6">
        <div className="flex flex-wrap items-start gap-5 sm:gap-6">
          <div className="min-w-0 flex-1 sm:min-w-64">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-primary">
              Final report
            </p>
            <h2 className="mt-1 font-display text-xl sm:text-2xl lg:text-3xl">{report.headline}</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              {report.summary}
            </p>
          </div>
          <div className="grid w-full grid-cols-2 gap-3 sm:flex sm:w-auto sm:flex-col">
            <Score label="Your site" value={report.your_score} tone="you" />
            <Score label="Competitor" value={report.competitor_score} tone="comp" />
          </div>
        </div>
        <button
          onClick={onExport}
          className="btn-3d mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-transform hover:scale-[1.02] sm:w-auto sm:py-2"
        >
          <Gauge className="size-4" /> Export report
        </button>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        {report.recommendations.map((rec, i) => (
          <motion.article
            key={rec.title}
            initial={{ opacity: 0, x: i % 2 === 0 ? -16 : 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.15 + i * 0.08 }}
            className="panel card-3d sheen flex gap-3 p-4 sm:gap-4 sm:p-5"
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/12 font-display text-primary">
              {i + 1}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-base">{rec.title}</h3>
                <span
                  className={cn(
                    "rounded-md px-1.5 py-0.5 font-mono text-[10px] uppercase",
                    rec.impact === "high"
                      ? "bg-warn/15 text-warn"
                      : "bg-secondary text-muted-foreground",
                  )}
                >
                  {rec.impact} impact
                </span>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{rec.detail}</p>
            </div>
            <Sparkles className="ml-auto size-4 shrink-0 text-primary/40" />
          </motion.article>
        ))}
      </div>
    </motion.section>
  );
}
