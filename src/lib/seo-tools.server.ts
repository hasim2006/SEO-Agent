/**
 * Read-only scraping + parsing helpers for the SEO agent.
 * No external site is ever written to. robots.txt is respected.
 */

export type ScrapeResult = {
  url: string;
  finalUrl: string;
  title: string;
  metaDescription: string;
  h1: string[];
  h2: string[];
  h3: string[];
  wordCount: number;
  imageCount: number;
  imagesMissingAlt: number;
  internalLinks: number;
  textSample: string;
};

const UA = "LovableSEOAgent/1.0 (+read-only SEO analysis)";
const FETCH_TIMEOUT = 12_000;

export function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const url = new URL(withProto);
  if (!/^https?:$/.test(url.protocol)) throw new Error("Only http(s) URLs are supported");
  const host = url.hostname.toLowerCase();
  const blocked =
    host === "localhost" ||
    host.endsWith(".local") ||
    /^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host);
  if (blocked) throw new Error("Only public websites can be analyzed");
  if (!host.includes(".")) throw new Error("Enter a full domain, e.g. example.com");
  url.hash = "";
  return url.toString();
}

async function timedFetch(url: string) {
  return fetch(url, {
    headers: { "User-Agent": UA, Accept: "text/html,*/*" },
    redirect: "follow",
    signal: AbortSignal.timeout(FETCH_TIMEOUT),
  });
}

export async function isAllowedByRobots(url: string): Promise<boolean> {
  try {
    const u = new URL(url);
    const res = await timedFetch(`${u.origin}/robots.txt`);
    if (!res.ok) return true;
    const txt = (await res.text()).slice(0, 100_000);
    let applies = false;
    const rules: string[] = [];
    for (const line of txt.split(/\r?\n/)) {
      const clean = (line.split("#")[0] ?? "").trim();
      if (!clean) continue;
      const [rawKey, ...rest] = clean.split(":");
      const key = (rawKey ?? "").toLowerCase().trim();
      const value = rest.join(":").trim();
      if (key === "user-agent") applies = value === "*" || value.toLowerCase().includes("seo");
      else if (applies && key === "disallow" && value) rules.push(value);
      else if (applies && key === "allow" && value) rules.push(`!${value}`);
    }
    const path = u.pathname || "/";
    let disallowed = false;
    for (const rule of rules) {
      if (rule.startsWith("!")) {
        if (path.startsWith(rule.slice(1))) return true;
      } else if (rule === "/" || path.startsWith(rule)) {
        disallowed = true;
      }
    }
    return !disallowed;
  } catch {
    return true;
  }
}

function decode(s: string) {
  return s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;|&rsquo;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&[a-z]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function matchAll(html: string, re: RegExp) {
  return [...html.matchAll(re)];
}

function headings(html: string, level: number) {
  return matchAll(html, new RegExp(`<h${level}[^>]*>([\\s\\S]*?)</h${level}>`, "gi"))
    .map((m) => decode((m[1] ?? "").replace(/<[^>]+>/g, " ")))
    .filter((t) => t.length > 0 && t.length < 200)
    .slice(0, 25);
}

/** Simple in-memory rate limiter: max 1 request per host per 1.2s. */
const lastHit = new Map<string, number>();
async function politeDelay(url: string) {
  const host = new URL(url).host;
  const now = Date.now();
  const last = lastHit.get(host) ?? 0;
  const wait = Math.max(0, 1200 - (now - last));
  lastHit.set(host, now + wait);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
}

export async function scrapeSite(rawUrl: string): Promise<ScrapeResult> {
  const url = normalizeUrl(rawUrl);
  if (!(await isAllowedByRobots(url))) {
    throw new Error(`robots.txt disallows crawling ${url}`);
  }
  await politeDelay(url);
  const res = await timedFetch(url);
  if (!res.ok) throw new Error(`Could not fetch ${url} (HTTP ${res.status})`);
  const raw = (await res.text()).slice(0, 900_000);

  const html = raw.replace(/<!--[\s\S]*?-->/g, "");
  const bodyMatch = html.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  const body = bodyMatch?.[1] ?? html;
  const stripped = body
    .replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ");
  const text = decode(stripped);

  const imgs = matchAll(html, /<img\b[^>]*>/gi);
  const title = decode((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "").slice(0, 300));
  const desc =
    html.match(
      /<meta[^>]+name=["']description["'][^>]*content=["']([\s\S]*?)["']/i,
    )?.[1] ??
    html.match(
      /<meta[^>]+content=["']([\s\S]*?)["'][^>]*name=["']description["']/i,
    )?.[1] ??
    "";

  return {
    url,
    finalUrl: res.url || url,
    title,
    metaDescription: decode(desc).slice(0, 400),
    h1: headings(html, 1),
    h2: headings(html, 2),
    h3: headings(html, 3),
    wordCount: text ? text.split(/\s+/).length : 0,
    imageCount: imgs.length,
    imagesMissingAlt: imgs.filter((m) => !/\balt=["'][^"']+["']/i.test(m[0])).length,
    internalLinks: matchAll(html, /<a\b[^>]*href=/gi).length,
    textSample: text.slice(0, 6000),
  };
}
