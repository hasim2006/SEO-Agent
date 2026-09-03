import { motion } from "motion/react";
import { TriangleAlert, Target } from "lucide-react";
import type { Gap } from "@/lib/seo-types";
import { cn } from "@/lib/utils";

export function GapsSection({ gaps }: { gaps: Gap[] }) {
  if (gaps.length === 0) return null;
  return (
    <motion.section
      initial={{ opacity: 0, y: 26 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="panel card-3d sheen relative overflow-hidden p-4 sm:p-6"
      style={{ boxShadow: "0 24px 80px -40px var(--warn)" }}
    >
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-2 sm:flex sm:items-center">
        <span className="grid size-8 place-items-center rounded-xl bg-warn/15 text-warn">
          <TriangleAlert className="size-4" />
        </span>
        <div className="min-w-0">
          <h2 className="font-display text-lg sm:text-xl">Missing topics</h2>
          <p className="text-sm text-muted-foreground">
            Covered by your competitor, absent from your site.
          </p>
        </div>
        <span className="col-span-2 justify-self-start rounded-full border border-warn/30 bg-warn/10 px-3 py-1 font-mono text-xs text-warn sm:col-auto sm:ml-auto sm:shrink-0">
          {gaps.length} gaps
        </span>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {gaps.map((g, i) => (
          <motion.span
            key={g.topic}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 + i * 0.06 }}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium",
              g.priority === "high"
                ? "border-destructive/40 bg-destructive/15 text-destructive"
                : "border-warn/40 bg-warn/12 text-warn",
            )}
          >
            <TriangleAlert className="size-3.5" />
            {g.topic}
          </motion.span>
        ))}
      </div>

      <div className="mt-6 grid gap-3 md:grid-cols-2">
        {gaps.map((g, i) => (
          <motion.div
            key={`${g.topic}-detail`}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 + i * 0.05 }}
            className="card-3d-flat rounded-2xl border border-border bg-surface-2/50 p-4"
          >
            <div className="flex items-start gap-2">
              <Target className="mt-0.5 size-4 shrink-0 text-warn" />
              <div>
                <p className="font-medium">{g.topic}</p>
                <p className="mt-1 text-sm text-muted-foreground">{g.why_it_matters}</p>
                {g.suggested_placement && (
                  <p className="mt-2 font-mono text-xs text-primary">
                    → {g.suggested_placement}
                  </p>
                )}
              </div>
              <span className="ml-auto shrink-0 rounded-md bg-secondary px-2 py-0.5 font-mono text-[10px] uppercase text-muted-foreground">
                {g.priority}
              </span>
            </div>
          </motion.div>
        ))}
      </div>
    </motion.section>
  );
}
