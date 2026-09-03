import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { ArrowDown, ArrowUp, Search } from "lucide-react";
import type { Keyword } from "@/lib/seo-types";
import { cn } from "@/lib/utils";

type Row = Keyword & { side: "you" | "competitor" };
type SortKey = "keyword" | "relevance" | "mentions" | "side";

export function KeywordTable({
  yours,
  competitor,
}: {
  yours: Keyword[];
  competitor: Keyword[];
}) {
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({
    key: "relevance",
    dir: "desc",
  });
  const [filter, setFilter] = useState("");

  const rows = useMemo<Row[]>(() => {
    const all: Row[] = [
      ...yours.map((k) => ({ ...k, side: "you" as const })),
      ...competitor.map((k) => ({ ...k, side: "competitor" as const })),
    ].filter((r) => r.keyword?.toLowerCase().includes(filter.toLowerCase()));
    const dir = sort.dir === "asc" ? 1 : -1;
    return all.sort((a, b) => {
      const av = a[sort.key] ?? "";
      const bv = b[sort.key] ?? "";
      if (typeof av === "number" && typeof bv === "number") return (av - bv) * dir;
      return String(av).localeCompare(String(bv)) * dir;
    });
  }, [yours, competitor, sort, filter]);

  if (yours.length === 0 && competitor.length === 0) return null;

  const toggle = (key: SortKey) =>
    setSort((s) => ({ key, dir: s.key === key && s.dir === "desc" ? "asc" : "desc" }));

  const head: { key: SortKey; label: string; className?: string }[] = [
    { key: "keyword", label: "Keyword" },
    { key: "side", label: "Site" },
    { key: "relevance", label: "Relevance" },
    { key: "mentions", label: "Mentions", className: "hidden md:table-cell" },
  ];

  return (
    <motion.section
      initial={{ opacity: 0, y: 22 }}
      animate={{ opacity: 1, y: 0 }}
      className="panel card-3d sheen overflow-hidden"
    >
      <div className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-4 sm:px-5">
        <h2 className="font-display text-lg sm:text-xl">Keyword landscape</h2>
        <span className="rounded-full bg-secondary px-2.5 py-0.5 font-mono text-xs text-muted-foreground">
          {rows.length}
        </span>
        <label className="flex w-full items-center gap-2 rounded-xl border border-input bg-surface-2/60 px-3 py-2 sm:ml-auto sm:w-auto sm:py-1.5">
          <Search className="size-3.5 text-muted-foreground" />
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter keywords"
            className="w-full bg-transparent text-base outline-none placeholder:text-muted-foreground sm:w-40 sm:text-sm"
          />
        </label>
      </div>

      <div className="max-h-[24rem] overflow-y-auto sm:max-h-[28rem]">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-surface/95 backdrop-blur">
            <tr>
              {head.map((h) => (
                <th
                  key={h.key}
                  className={cn(
                    "px-3 py-2.5 sm:px-5 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground",
                    h.className,
                  )}
                >
                  <button
                    onClick={() => toggle(h.key)}
                    className="inline-flex items-center gap-1 transition-colors hover:text-foreground"
                  >
                    {h.label}
                    {sort.key === h.key &&
                      (sort.dir === "desc" ? (
                        <ArrowDown className="size-3" />
                      ) : (
                        <ArrowUp className="size-3" />
                      ))}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr
                key={`${r.side}-${r.keyword}-${i}`}
                className="border-t border-border transition-colors hover:bg-secondary/50"
              >
                <td className="px-3 py-2.5 sm:px-5 font-medium">
                  {r.keyword}
                  {r.intent && (
                    <span className="ml-2 font-mono text-[10px] uppercase text-muted-foreground">
                      {r.intent}
                    </span>
                  )}
                </td>
                <td className="px-3 py-2.5 sm:px-5">
                  <span
                    className={cn(
                      "rounded-full border px-2 py-0.5 text-xs",
                      r.side === "you"
                        ? "border-primary/30 bg-primary/10 text-primary"
                        : "border-accent/30 bg-accent/10 text-accent",
                    )}
                  >
                    {r.side === "you" ? "You" : "Competitor"}
                  </span>
                </td>
                <td className="px-3 py-2.5 sm:px-5">
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-14 overflow-hidden sm:w-24 rounded-full bg-secondary">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.max(0, Math.min(100, r.relevance))}%` }}
                        transition={{ duration: 0.7, delay: Math.min(i * 0.02, 0.4) }}
                        className={cn(
                          "h-full rounded-full",
                          r.side === "you" ? "bg-primary" : "bg-accent",
                        )}
                      />
                    </div>
                    <span className="font-mono text-xs text-muted-foreground">{r.relevance}</span>
                  </div>
                </td>
                <td className="hidden px-3 py-2.5 sm:px-5 font-mono text-xs text-muted-foreground md:table-cell">
                  {r.mentions}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </motion.section>
  );
}
