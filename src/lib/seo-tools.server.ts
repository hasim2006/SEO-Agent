/**
 * Read-only scraping + parsing helpers for the SEO agent.
 * No external site is ever written to. robots.txt and SSRF protections are enforced.
 */

import dns from "node:dns/promises";
import net from "node:net";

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

const UA = "SEOAgent/1.0 (+read-only SEO analysis)";
const FETCH_TIMEOUT = 12_000;
const MAX_REDIRECTS = 5;

export function isPrivateIpAddress(rawIp: string): boolean {
  const cleaned = rawIp.trim().toLowerCase().replace(/^\[|\]$/g, "").split("%")[0] || "";
  if (!net.isIP(cleaned)) return true;

  if (cleaned.startsWith("::ffff:")) {
    return isPrivateIpAddress(cleaned.slice(7));
  }

  if (net.isIPv4(cleaned)) {
    const parts = cleaned.split(".").map(Number);
    if (parts.length !== 4 || parts.some((p) => Number.isNaN(p) || p < 0 || p > 255)) return true;
    const [a, b] = parts;
    if (a === undefined || b === undefined) return true;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }

  // IPv6 loopback, unspecified, unique local (fc00::/7), link-local (fe80::/10), multicast (ff00::/8)
  if (cleaned === "::1" || cleaned === "::") return true;
  if (cleaned.startsWith("fc") || cleaned.startsWith("fd")) return true;
  if (/^fe[89ab]/i.test(cleaned)) return true;
  if (cleaned.startsWith("ff")) return true;
  return false;
}

export function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const url = new URL(withProto);
  if (!/^https?:$/.test(url.protocol)) throw new Error("Only http(s) URLs are supported");
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) {
    throw new Error("Only public websites can be analyzed");
  }
  if (net.isIP(host)) {
    if (isPrivateIpAddress(host)) {
      throw new Error("Only public websites can be analyzed");
    }
  } else if (!host.includes(".")) {
    throw new Error("Enter a full domain, e.g. example.com");
  }
  url.hash = "";
  return url.toString();
}

export async function assertPublicDestination(rawUrl: string): Promise<string> {
  const normalized = normalizeUrl(rawUrl);
  const host = new URL(normalized).hostname.replace(/^\[|\]$/g, "");
  if (net.isIP(host)) {
    if (isPrivateIpAddress(host)) {
      throw new Error("Blocked redirect or request to private IP address");
    }
    return normalized;
  }

  const resolved = await dns.lookup(host, { all: true });
  if (!resolved.length) {
    throw new Error(`Could not resolve public host: ${host}`);
  }
  for (const record of resolved) {
    if (isPrivateIpAddress(record.address)) {
      throw new Error("Blocked request to non-public IP address");
    }
  }
  return normalized;
}

async function timedFetch(rawUrl: string) {
  let currentUrl = await assertPublicDestination(rawUrl);

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const res = await fetch(currentUrl, {
      headers: { "User-Agent": UA, Accept: "text/html,*/*" },
      redirect: "manual",
      signal: AbortSignal.timeout(FETCH_TIMEOUT),
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      if (!location) {
        throw new Error(`Redirect (${res.status}) missing Location header`);
      }
      if (hop === MAX_REDIRECTS) {
        throw new Error("Too many redirects while fetching URL");
      }
      const nextUrl = new URL(location, currentUrl).toString();
      currentUrl = await assertPublicDestination(nextUrl);
      continue;
    }

    return { res, finalUrl: currentUrl };
  }

  throw new Error("Exceeded maximum redirects");
}

export async function isAllowedByRobots(url: string): Promise<boolean> {
  try {
    const u = new URL(url);
    const { res } = await timedFetch(`${u.origin}/robots.txt`);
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
  const url = await assertPublicDestination(rawUrl);
  if (!(await isAllowedByRobots(url))) {
    throw new Error(`robots.txt disallows crawling ${url}`);
  }
  await politeDelay(url);
  const { res, finalUrl } = await timedFetch(url);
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
    finalUrl: finalUrl || url,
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
