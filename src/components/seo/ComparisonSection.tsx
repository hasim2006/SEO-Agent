import { motion } from "motion/react";
import { FileText, Hash, ImageOff, Link2, Type } from "lucide-react";
import type { ScrapeSummary, ComparisonData } from "@/lib/seo-types";
import { cn } from "@/lib/utils";

function Metric({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Hash;
  label: string;
  value: string | number;
}) {
  return (
    <div className="card-3d-flat rounded-xl border border-border bg-surface-2/50 px-2.5 py-2.5 sm:px-3">
      <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-muted-foreground">
        <Icon className="size-3.5" /> {label}
      </div>
      <div className="mt-1 font-display text-lg sm:text-xl">{value}</div>
    </div>
  );
}

function SiteCard({
  data,
  side,
  delay,
}: {
  data: ScrapeSummary;
  side: "you" | "competitor";
  delay: number;
}) {
  const mine = side === "you";
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.5, ease: "easeOut" }}
      className={cn("panel card-3d sheen p-4 sm:p-5", mine && "glow-primary")}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p
            className={cn(
              "text-[11px] font-semibold uppercase tracking-widest",
              mine ? "text-primary" : "text-accent",
            )}
          >
            {mine ? "Your site" : "Competitor"}
          </p>
          <p className="truncate font-display text-base sm:text-lg">{new URL(data.url).hostname}</p>
        </div>
      </div>

      <dl className="mt-4 space-y-3 text-sm">
        <div>
          <dt className="text-[11px] uppercase tracking-wider text-muted-foreground">Title tag</dt>
          <dd className="mt-0.5">
            {data.title || <span className="text-destructive">Missing</span>}
            <span className="ml-2 font-mono text-xs text-muted-foreground">
              {data.title.length} chars
            </span>
          </dd>
        </div>
        <div>
          <dt className="text-[11px] uppercase tracking-wider text-muted-foreground">
            Meta description
          </dt>
          <dd className="mt-0.5 text-muted-foreground">
            {data.metaDescription || <span className="text-destructive">Missing</span>}
          </dd>
        </div>
      </dl>

      <div className="mt-4 grid grid-cols-2 gap-2 lg:grid-cols-4">
        <Metric icon={FileText} label="Words" value={data.wordCount.toLocaleString()} />
        <Metric icon={Type} label="H1 / H2" value={`${data.h1.length} / ${data.h2.length}`} />
        <Metric icon={ImageOff} label="No alt" value={data.imagesMissingAlt} />
        <Metric icon={Link2} label="Links" value={data.internalLinks} />
      </div>

      <div className="mt-4">
        <p className="mb-2 text-[11px] uppercase tracking-wider text-muted-foreground">
          Heading structure
        </p>
        <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1 text-[13px] sm:max-h-48 sm:text-sm">
          {[
            ...data.h1.map((t) => ({ t, l: 1 })),
            ...data.h2.map((t) => ({ t, l: 2 })),
            ...data.h3.map((t) => ({ t, l: 3 })),
          ].map((h, i) => (
            <div key={i} className="flex gap-2">
              <span
                className={cn(
                  "shrink-0 rounded px-1.5 font-mono text-[10px] leading-5",
                  h.l === 1 ? "bg-primary/15 text-primary" : "bg-secondary text-muted-foreground",
                )}
              >
                H{h.l}
              </span>
              <span className={cn("truncate", h.l > 1 && "text-muted-foreground")}>{h.t}</span>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

export function ComparisonSection({
  you,
  competitor,
  comparison,
}: {
  you?: ScrapeSummary | undefined;
  competitor?: ScrapeSummary | undefined;
  comparison?: ComparisonData | undefined;
}) {
  if (!you && !competitor) return null;
  return (
    <section className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        {you && <SiteCard data={you} side="you" delay={0} />}
        {competitor && <SiteCard data={competitor} side="competitor" delay={0.12} />}
      </div>

      {comparison && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="panel card-3d sheen p-4 sm:p-5"
        >
          <h3 className="font-display text-lg">Topic overlap</h3>
          <p className="mt-1 text-sm text-muted-foreground">{comparison.structure_notes}</p>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {(
              [
                ["Shared", comparison.shared_topics, "primary"],
                ["Only you", comparison.your_unique_topics, "accent"],
                ["Only competitor", comparison.competitor_unique_topics, "warn"],
              ] as const
            ).map(([label, items, tone]) => (
              <div key={label}>
                <p className="mb-2 text-[11px] uppercase tracking-wider text-muted-foreground">
                  {label}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {items.length === 0 && <span className="text-sm text-muted-foreground">—</span>}
                  {items.map((t) => (
                    <span
                      key={t}
                      className={cn(
                        "rounded-full border px-2.5 py-1 text-xs",
                        tone === "primary" && "border-primary/30 bg-primary/10 text-primary",
                        tone === "accent" && "border-accent/30 bg-accent/10 text-accent",
                        tone === "warn" && "border-warn/30 bg-warn/10 text-warn",
                      )}
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </section>
  );
}
