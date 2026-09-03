import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { scrapeSite, normalizeUrl } from "@/lib/seo-tools.server";
import type { AgentEvent } from "@/lib/seo-types";

const MODEL = "google/gemini-3.1-flash-lite";
const GATEWAY = "https://ai.gateway.lovable.dev/v1/chat/completions";

const BodySchema = z.object({
  yourUrl: z.string().min(3).max(300),
  competitorUrl: z.string().min(3).max(300),
});

const tools = [
  {
    type: "function",
    function: {
      name: "scrape_site",
      description:
        "Fetch and parse a website (read-only, respects robots.txt). Returns title, meta description, headings, word count and image alt stats.",
      parameters: {
        type: "object",
        properties: {
          side: { type: "string", enum: ["you", "competitor"] },
          url: { type: "string" },
        },
        required: ["side", "url"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "compare_headings",
      description:
        "Record the side-by-side heading/structure comparison you derived from the two scrapes.",
      parameters: {
        type: "object",
        properties: {
          shared_topics: { type: "array", items: { type: "string" } },
          your_unique_topics: { type: "array", items: { type: "string" } },
          competitor_unique_topics: { type: "array", items: { type: "string" } },
          structure_notes: { type: "string" },
        },
        required: [
          "shared_topics",
          "your_unique_topics",
          "competitor_unique_topics",
          "structure_notes",
        ],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "extract_keywords",
      description:
        "Record the ranking-relevant keywords for one site, ordered by relevance (0-100).",
      parameters: {
        type: "object",
        properties: {
          side: { type: "string", enum: ["you", "competitor"] },
          keywords: {
            type: "array",
            items: {
              type: "object",
              properties: {
                keyword: { type: "string" },
                relevance: { type: "number" },
                mentions: { type: "number" },
                intent: { type: "string" },
              },
              required: ["keyword", "relevance", "mentions"],
            },
          },
        },
        required: ["side", "keywords"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "find_gaps",
      description:
        "Record topics/keywords the competitor covers that are missing from the user's site.",
      parameters: {
        type: "object",
        properties: {
          gaps: {
            type: "array",
            items: {
              type: "object",
              properties: {
                topic: { type: "string" },
                why_it_matters: { type: "string" },
                priority: { type: "string", enum: ["high", "medium", "low"] },
                suggested_placement: { type: "string" },
              },
              required: ["topic", "why_it_matters", "priority"],
            },
          },
        },
        required: ["gaps"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "generate_report",
      description: "Produce the final SEO report. Call this last to finish the analysis.",
      parameters: {
        type: "object",
        properties: {
          headline: { type: "string" },
          summary: { type: "string" },
          your_score: { type: "number" },
          competitor_score: { type: "number" },
          recommendations: {
            type: "array",
            items: {
              type: "object",
              properties: {
                title: { type: "string" },
                detail: { type: "string" },
                impact: { type: "string", enum: ["high", "medium", "low"] },
              },
              required: ["title", "detail", "impact"],
            },
          },
        },
        required: ["headline", "summary", "your_score", "competitor_score", "recommendations"],
      },
    },
  },
];

const SYSTEM = `You are an autonomous SEO analyst agent. You compare a user's website against a competitor's.

You decide the order of tool calls. A sound sequence is:
1. scrape_site for the user's site, then scrape_site for the competitor.
2. compare_headings once you have both scrapes.
3. extract_keywords once per side (10-14 keywords each, relevance 0-100, ordered high to low).
4. find_gaps with 4-8 topics the competitor covers and the user does not. This is the most valuable output — be specific and concrete, never generic.
5. generate_report with 3-5 actionable recommendations (mention concrete issues such as short/missing title tags, thin content, missing alt text, missing topic sections). Scores are 0-100.

Rules: never invent page content you did not receive from scrape_site. Keep strings short and human. Only ever read sites; never suggest automated publishing. Always end by calling generate_report.`;

type Msg = Record<string, unknown>;

export const Route = createFileRoute("/api/analyze")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const apiKey = process.env["LOVABLE_API_KEY"] || process.env["GEMINI_API_KEY"];
        if (!apiKey) {
          return new Response(
            JSON.stringify({
              error:
                "AI is not configured. Please add your GEMINI_API_KEY or LOVABLE_API_KEY in the .env file.",
            }),
            { status: 500, headers: { "Content-Type": "application/json" } },
          );
        }

        const isDirectGemini =
          !process.env["LOVABLE_API_KEY"] &&
          (apiKey.startsWith("AIzaSy") || Boolean(process.env["GEMINI_API_KEY"]));
        const gatewayUrl = isDirectGemini
          ? "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions"
          : GATEWAY;
        const modelName = isDirectGemini ? "gemini-3.1-flash-lite" : MODEL;
        const authHeaders: Record<string, string> = isDirectGemini
          ? { Authorization: `Bearer ${apiKey}` }
          : { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "fetch" };

        let parsed: z.infer<typeof BodySchema>;
        try {
          parsed = BodySchema.parse(await request.json());
          normalizeUrl(parsed.yourUrl);
          normalizeUrl(parsed.competitorUrl);
        } catch (e) {
          return new Response(
            JSON.stringify({ error: e instanceof Error ? e.message : "Invalid input" }),
            { status: 400, headers: { "Content-Type": "application/json" } },
          );
        }

        const encoder = new TextEncoder();
        const stream = new ReadableStream({
          async start(controller) {
            const send = (event: AgentEvent) =>
              controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
            const log = (
              level: "info" | "tool" | "result" | "error",
              message: string,
            ) => send({ type: "log", level, message, at: Date.now() });

            try {
              const messages: Msg[] = [
                { role: "system", content: SYSTEM },
                {
                  role: "user",
                  content: `My website: ${parsed.yourUrl}\nCompetitor website: ${parsed.competitorUrl}\n\nRun the full competitive SEO gap analysis.`,
                },
              ];

              log("info", `Agent initialized · model ${modelName}`);

              for (let step = 0; step < 14; step++) {
                const res = await fetch(gatewayUrl, {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                    ...authHeaders,
                  },
                  body: JSON.stringify({ model: modelName, messages, tools, tool_choice: "auto" }),
                });

                if (!res.ok) {
                  const text = await res.text();
                  if (res.status === 429) throw new Error("AI rate limit reached. Try again shortly.");
                  if (res.status === 402)
                    throw new Error("AI credits exhausted. Add credits to continue.");
                  throw new Error(`AI request failed (${res.status}): ${text.slice(0, 300)}`);
                }

                const json = (await res.json()) as {
                  choices?: { message?: Msg }[];
                };
                const message = json.choices?.[0]?.message;
                if (!message) throw new Error("Empty response from the AI model");
                messages.push(message);

                const calls = (message["tool_calls"] as
                  | { id: string; function: { name: string; arguments: string } }[]
                  | undefined) ?? [];

                if (calls.length === 0) {
                  const content = String(message["content"] ?? "");
                  if (content) log("info", content.slice(0, 400));
                  break;
                }

                let finished = false;

                for (const call of calls) {
                  const name = call.function.name;
                  let args: Record<string, unknown> = {};
                  try {
                    args = JSON.parse(call.function.arguments || "{}");
                  } catch {
                    /* tolerate */
                  }

                  let result: unknown = { ok: true };

                  if (name === "scrape_site") {
                    const side = args["side"] === "competitor" ? "competitor" : "you";
                    const url = String(args["url"] ?? "");
                    send({
                      type: "step",
                      id: side === "you" ? "scan_you" : "scan_competitor",
                      status: "running",
                      label: `Scanning ${side === "you" ? "your website" : "competitor"}`,
                    });
                    log("tool", `scrape_site({ side: "${side}", url: "${url}" })`);
                    try {
                      const data = await scrapeSite(url);
                      const { textSample, finalUrl: _f, ...summary } = data;
                      send({ type: "scrape", side, data: summary });
                      send({
                        type: "step",
                        id: side === "you" ? "scan_you" : "scan_competitor",
                        status: "done",
                        label: `Scanned ${side === "you" ? "your website" : "competitor"}`,
                      });
                      log(
                        "result",
                        `${new URL(data.url).hostname} → ${data.wordCount} words · ${data.h1.length} H1 · ${data.h2.length} H2 · ${data.imagesMissingAlt} images missing alt`,
                      );
                      result = { ...summary, content_excerpt: textSample };
                    } catch (e) {
                      const msg = e instanceof Error ? e.message : "scrape failed";
                      send({
                        type: "step",
                        id: side === "you" ? "scan_you" : "scan_competitor",
                        status: "error",
                        label: `Could not scan ${side === "you" ? "your website" : "competitor"}`,
                      });
                      log("error", msg);
                      result = { error: msg };
                    }
                  } else if (name === "compare_headings") {
                    log("tool", "compare_headings(...)");
                    send({ type: "step", id: "compare", status: "done", label: "Compared structure" });
                    send({
                      type: "comparison",
                      data: {
                        shared_topics: (args["shared_topics"] as string[]) ?? [],
                        your_unique_topics: (args["your_unique_topics"] as string[]) ?? [],
                        competitor_unique_topics:
                          (args["competitor_unique_topics"] as string[]) ?? [],
                        structure_notes: String(args["structure_notes"] ?? ""),
                      },
                    });
                    log("result", "Heading overlap map built");
                  } else if (name === "extract_keywords") {
                    const side = args["side"] === "competitor" ? "competitor" : "you";
                    log("tool", `extract_keywords({ side: "${side}" })`);
                    const kws = (args["keywords"] as never[]) ?? [];
                    send({ type: "keywords", side, data: kws });
                    send({ type: "step", id: "keywords", status: "done", label: "Keywords extracted" });
                    log("result", `${kws.length} keywords ranked for ${side}`);
                  } else if (name === "find_gaps") {
                    log("tool", "find_gaps(...)");
                    const gaps = (args["gaps"] as never[]) ?? [];
                    send({ type: "gaps", data: gaps });
                    send({ type: "step", id: "gaps", status: "done", label: "Content gaps found" });
                    log("result", `${gaps.length} missing topics identified`);
                  } else if (name === "generate_report") {
                    log("tool", "generate_report(...)");
                    send({
                      type: "report",
                      data: {
                        headline: String(args["headline"] ?? "SEO gap analysis"),
                        summary: String(args["summary"] ?? ""),
                        your_score: Number(args["your_score"] ?? 0),
                        competitor_score: Number(args["competitor_score"] ?? 0),
                        recommendations: (args["recommendations"] as never[]) ?? [],
                      },
                    });
                    send({ type: "step", id: "report", status: "done", label: "Report ready" });
                    log("result", "Final report generated");
                    finished = true;
                  } else {
                    result = { error: `Unknown tool ${name}` };
                  }

                  messages.push({
                    role: "tool",
                    tool_call_id: call.id,
                    content: JSON.stringify(result).slice(0, 12_000),
                  });
                }

                if (finished) break;
              }

              send({ type: "done" });
            } catch (e) {
              send({
                type: "fatal",
                message: e instanceof Error ? e.message : "The agent stopped unexpectedly",
              });
            } finally {
              controller.close();
            }
          },
        });

        return new Response(stream, {
          headers: {
            "Content-Type": "application/x-ndjson; charset=utf-8",
            "Cache-Control": "no-store",
          },
        });
      },
    },
  },
});
