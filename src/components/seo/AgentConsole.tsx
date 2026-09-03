import { motion, AnimatePresence } from "motion/react";
import { Check, Loader2, TriangleAlert, Terminal } from "lucide-react";
import { STEPS, type AgentEvent } from "@/lib/seo-types";
import { cn } from "@/lib/utils";

type LogEntry = Extract<AgentEvent, { type: "log" }>;

export function AgentConsole({
  stepStatus,
  logs,
  running,
}: {
  stepStatus: Record<string, "idle" | "running" | "done" | "error">;
  logs: LogEntry[];
  running: boolean;
}) {
  return (
    <div className="panel card-3d sheen overflow-hidden">
      <div className="flex items-center gap-2 border-b border-border px-4 py-3.5 sm:px-5">
        <span className="relative flex size-2">
          <span
            className={cn(
              "absolute inline-flex size-2 rounded-full bg-primary",
              running && "animate-ping",
            )}
          />
          <span className="relative inline-flex size-2 rounded-full bg-primary" />
        </span>
        <h3 className="text-sm font-semibold">Agent activity</h3>
        <span className="ml-auto font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
          {running ? "thinking" : "idle"}
        </span>
      </div>

      <div className="grid gap-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <ol className="space-y-1 p-3 sm:p-4">
          {STEPS.map((step, i) => {
            const status = stepStatus[step.id] ?? "idle";
            return (
              <motion.li
                key={step.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className={cn(
                  "relative flex items-center gap-3 rounded-xl px-2.5 py-2.5 text-[13px] transition-colors sm:px-3 sm:text-sm",
                  status === "running" && "bg-secondary/70",
                  status === "idle" && "opacity-45",
                )}
              >
                <span
                  className={cn(
                    "grid size-6 shrink-0 place-items-center rounded-full border border-border",
                    status === "done" && "border-primary/40 bg-primary/15 text-primary",
                    status === "error" && "border-destructive/40 bg-destructive/15 text-destructive",
                  )}
                >
                  {status === "done" ? (
                    <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }}>
                      <Check className="size-3.5" />
                    </motion.span>
                  ) : status === "error" ? (
                    <TriangleAlert className="size-3.5" />
                  ) : status === "running" ? (
                    <Loader2 className="size-3.5 animate-spin text-primary" />
                  ) : (
                    <span className="size-1.5 rounded-full bg-muted-foreground" />
                  )}
                </span>
                <span className={cn("min-w-0 truncate", status === "done" && "text-foreground")}>{step.label}</span>
                {status === "running" && (
                  <motion.span
                    layout
                    className="scan-line absolute inset-x-3 bottom-0 h-px"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: [0.2, 1, 0.2] }}
                    transition={{ repeat: Infinity, duration: 1.6 }}
                  />
                )}
              </motion.li>
            );
          })}
        </ol>

        <div className="border-t border-border p-3 sm:p-4 lg:border-l lg:border-t-0">
          <div className="mb-2 flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
            <Terminal className="size-3.5" /> tool trace
          </div>
          <div className="h-44 space-y-1.5 overflow-y-auto pr-1 font-mono text-[11px] leading-relaxed sm:h-56 sm:text-xs">
            <AnimatePresence initial={false}>
              {logs.map((log, i) => (
                <motion.div
                  key={`${log.at}-${i}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex gap-2"
                >
                  <span className="shrink-0 text-muted-foreground/60">
                    {new Date(log.at).toLocaleTimeString([], {
                      hour12: false,
                      minute: "2-digit",
                      second: "2-digit",
                    })}
                  </span>
                  <span
                    className={cn(
                      "break-words",
                      log.level === "tool" && "text-primary",
                      log.level === "result" && "text-foreground/80",
                      log.level === "error" && "text-destructive",
                      log.level === "info" && "text-muted-foreground",
                    )}
                  >
                    {log.level === "tool" ? "→ " : log.level === "result" ? "✓ " : ""}
                    {log.message}
                  </span>
                </motion.div>
              ))}
            </AnimatePresence>
            {logs.length === 0 && (
              <p className="text-muted-foreground">
                Waiting for the agent to pick its first tool…
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
