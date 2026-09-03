# ⚡ SEO Gap Agent — Autonomous Competitor Content Intelligence

<p align="center">
  <a href="https://seo-gap-agent.vercel.app/">
    <img src="https://img.shields.io/badge/🚀%20Live%20Demo-seo--gap--agent.vercel.app-00dfa2?style=for-the-badge&logo=vercel&logoColor=black" alt="Live Demo" />
  </a>
  <a href="https://github.com/hasim2006/SEO-Agent">
    <img src="https://img.shields.io/badge/GitHub-SEO--Agent-181717?style=for-the-badge&logo=github" alt="GitHub Repo" />
  </a>
  <a href="LICENSE">
    <img src="https://img.shields.io/badge/License-Apache_2.0-blue.svg?style=for-the-badge" alt="License" />
  </a>
  <a href="https://tanstack.com/start">
    <img src="https://img.shields.io/badge/TanStack%20Start-React%2019-ff4154?style=for-the-badge&logo=react" alt="TanStack Start" />
  </a>
  <a href="https://tailwindcss.com">
    <img src="https://img.shields.io/badge/Tailwind%20CSS-v4-38bdf8?style=for-the-badge&logo=tailwindcss" alt="Tailwind CSS v4" />
  </a>
  <a href="https://ai.google.dev">
    <img src="https://img.shields.io/badge/LLM-Gemini%20Flash%20Lite-8e44ad?style=for-the-badge&logo=google-gemini" alt="Gemini AI" />
  </a>
</p>

<h3 align="center">
  Autonomous AI Agent that scans your website against your competitor's, extracts keywords, maps heading structures, discovers content gaps, and delivers an actionable SEO strategy.
</h3>

<p align="center">
  <a href="https://seo-gap-agent.vercel.app/"><strong>Explore The Live App »</strong></a>
  <br />
  <br />
  <a href="#-key-features">Key Features</a> •
  <a href="#-how-the-agent-thinks">How It Works</a> •
  <a href="#-agent-workflow--architecture">Architecture</a> •
  <a href="#-tech-stack">Tech Stack</a> •
  <a href="#-getting-started">Getting Started</a> •
  <a href="#-guardrails--safety">Guardrails</a>
</p>

---

## 🌟 Overview

**SEO Gap Agent** is an autonomous competitive intelligence agent. Give it **two URLs** — your website and a competitor's — and the agent will independently reason, call tools, inspect page architectures, and extract actionable content gaps to help you rank higher.

Unlike traditional SEO software with rigid, static pipelines, this agent executes in an **autonomous tool-calling loop** powered by **Google Gemini Flash Lite**. Every tool invocation, parameter payload, and scrape result is streamed live to the user interface via an interactive terminal-style console.

🔗 **Try it live:** [https://seo-gap-agent.vercel.app/](https://seo-gap-agent.vercel.app/)

---

## ✨ Key Features

- 🤖 **Autonomous Tool-Calling Loop**: Uses LLM function calling to dynamically decide which tools to run, validate outputs, and determine next steps.
- 📡 **Real-Time NDJSON Streaming Trace**: Watch the agent "think" in real-time with an interactive terminal console showing step-by-step tool executions.
- 🔍 **Safe Ethical Web Scraper**: Built-in scraper that respects `robots.txt`, enforces per-host rate limiting, extracts metadata, headings (H1–H3), word counts, and image alt text coverage without expensive paid third-party APIs.
- ⚔️ **Head-to-Head Comparative Cards**: Direct side-by-side breakdown comparing structural depth, title tags, meta descriptions, and content length.
- 🎯 **Pinpoint Content Gap Detection**: Pinpoints exact topic voids where your competitor out-indexes you, paired with rationale, priority tags (High / Medium / Low), and recommended page placement.
- 📊 **Keyword Relevance & Intent Classification**: Extracts 10–14 high-impact keywords for each site, ranked 0–100 by topical relevance with search intent classification.
- 📋 **Executive Audit Report & Recommendations**: Synthesizes a comprehensive score (0–100) for each domain alongside 3–5 high-priority, concrete recommendations.
- 🎨 **Sleek 3D Glassmorphic Interface**: Built with modern dark mode aesthetics, smooth Motion transitions, and clean typography (`Space Grotesk`, `DM Sans`, `JetBrains Mono`).

---

## 🧠 How the Agent Thinks

The agent's execution path is **not hardcoded**. It receives the two target URLs, reviews its available tool definitions, and initiates an autonomous iterative cycle:

| Step | Tool Invoked | Autonomous Objective & Output |
| :--- | :--- | :--- |
| **1** | `scrape_site` *(×2)* | Fetches and parses both sites safely. Extracts title, meta description, H1/H2/H3 hierarchy, word count, and image alt attributes. |
| **2** | `compare_headings` | Compares semantic structures between both sites to isolate shared topics vs. unique topical clusters. |
| **3** | `extract_keywords` *(×2)* | Extracts and ranks top keywords for each site with topical relevance scores (0–100), occurrence frequency, and search intent. |
| **4** | `find_gaps` | Identifies high-value topics and concepts present in the competitor's content but absent on your site. |
| **5** | `generate_report` | Calculates comparative SEO health scores and generates 3–5 strategic, actionable recommendations to bridge the gaps. |

---

## 🏗️ Agent Workflow & Architecture

```mermaid
flowchart TD
    User([User Enters 2 URLs]) -->|POST /api/analyze| Server[Server-Side Agent Runtime]
    Server --> Loop{Autonomous LLM Loop<br/>Gemini Flash Lite}
    
    subgraph Tool Calling Suite
        Loop -->|1. scrape_site| ToolScrape[Fetch HTML + Parse DOM<br/>Validate robots.txt]
        ToolScrape --> Loop
        
        Loop -->|2. compare_headings| ToolHeadings[Derive Topic Clusters<br/>Shared vs Unique Topics]
        ToolHeadings --> Loop
        
        Loop -->|3. extract_keywords| ToolKeywords[Extract Ranked Keywords<br/>Relevance 0-100 + Intent]
        ToolKeywords --> Loop
        
        Loop -->|4. find_gaps| ToolGaps[Detect Missing Topics<br/>Priority & Placement Advice]
        ToolGaps --> Loop
        
        Loop -->|5. generate_report| ToolReport[Generate Scores &<br/>3-5 Actionable Recommendations]
        ToolReport --> Loop
    end
    
    Loop -->|Stream NDJSON Events| UI[React 19 Frontend Dashboard]
    UI --> Console[Live Agent Console]
    UI --> Cards[Comparison Cards]
    UI --> Table[Ranked Keyword Table]
    UI --> Gaps[Content Gap Badges]
    UI --> Report[Final Strategy Report]
```

---

## 🛠️ Tech Stack

| Layer | Technology | Description |
| :--- | :--- | :--- |
| **Framework** | [TanStack Start](https://tanstack.com/start) + [Vite](https://vite.dev) | Next-generation fullstack React framework with SSR and streaming endpoints |
| **UI Library** | [React 19](https://react.dev) | Latest React release with native component architecture |
| **Styling** | [Tailwind CSS v4](https://tailwindcss.com) | Cutting-edge styling engine with CSS-first configuration and custom themes |
| **Animations** | [Motion](https://motion.dev) | Smooth spring physics and enter/exit animations |
| **Agent LLM** | Google Gemini 3.1 Flash Lite | High-speed, cost-effective reasoning engine utilizing native function calling |
| **Icons & UI** | [Lucide React](https://lucide.dev) + Radix UI | Accessible primitives and consistent modern iconography |
| **Runtime & Deployment** | [Nitro](https://nitro.unjs.io) / [Vercel](https://vercel.com) | Zero-cold-start serverless streaming edge deployment |

---

## 📁 Project Structure

```
seo-agent/
├── src/
│   ├── routes/
│   │   ├── __root.tsx              # Root HTML shell, fonts, and metadata
│   │   ├── index.tsx               # Main single-page interactive dashboard
│   │   └── api/
│   │       └── analyze.ts          # Server-side streaming agent runtime (NDJSON)
│   ├── lib/
│   │   ├── seo-tools.server.ts     # Scraper: fetch, DOM parsing, robots.txt, rate limits
│   │   ├── seo-types.ts            # TypeScript interfaces for agent events & tool payloads
│   │   └── utils.ts                # Tailwind class utility helpers
│   ├── components/
│   │   └── seo/
│   │       ├── AgentConsole.tsx    # Live streaming terminal & tool execution timeline
│   │       ├── ComparisonSection.tsx # Side-by-side domain cards & topic overlap
│   │       ├── GapsSection.tsx     # High/Medium/Low prioritized content gap badges
│   │       ├── KeywordTable.tsx    # Interactive sortable, filterable keyword matrix
│   │       └── ReportSection.tsx   # Final audit scorecards, strategic fixes & export
│   └── styles.css                  # Dark glassmorphic design system & typography tokens
├── public/                         # Static assets and favicon
├── .env.example                    # Template for environment configuration
├── vite.config.ts                  # Vite + TanStack Start configuration
├── package.json                    # Dependencies and automation scripts
└── README.md                       # Documentation and setup guide
```

---

## 🚀 Getting Started

### Prerequisites

Ensure you have one of the following installed:
- [Bun](https://bun.sh/) *(Recommended)* or [Node.js](https://nodejs.org/) (v18.18+ or v20+)
- A Google Gemini API Key from [Google AI Studio](https://aistudio.google.com/)

### 1. Clone the Repository

```bash
git clone https://github.com/hasim2006/SEO-Agent.git
cd SEO-Agent
```

### 2. Install Dependencies

Using **Bun**:
```bash
bun install
```

Or using **npm**:
```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file from `.env.example`:

```bash
cp .env.example .env
```

Add your API key:
```env
# Google Gemini API key (server-side only, never exposed to client)
GEMINI_API_KEY=your_gemini_api_key_here
```

> 💡 *Note: If deployed via Lovable or custom AI Gateway, `LOVABLE_API_KEY` is also automatically supported.*

### 4. Run Development Server

```bash
bun run dev
# or: npm run dev
```

Open your browser and navigate to:
```
http://localhost:8080
```

---

## 🛡️ Guardrails & Safety

This agent is built with robust safety measures:

1. **Strictly Read-Only**: The agent only reads publicly accessible web pages. It never attempts login, form submissions, or write operations.
2. **Robots.txt Adherence**: Before scraping any page, `robots.txt` is fetched and checked. Disallowed paths are respected.
3. **Per-Host Rate Limiting**: Built-in throttling limits outbound requests to at most 1 request per 1.2 seconds per host to prevent traffic spikes on target servers.
4. **SSRF & Private IP Protection**: URLs are strictly validated to public HTTP(S) domains; requests targeting `localhost`, `127.0.0.1`, or RFC-1918 private subnets are blocked immediately.
5. **Secure API Key Handling**: All AI gateway keys exist solely in server-side handlers and are never bundled, logged, or exposed to the client.

---

## 🌐 Deploy to Vercel

The project is pre-configured for instant zero-config deployment on Vercel:

1. Push your repository to GitHub.
2. Import the project in your [Vercel Dashboard](https://vercel.com/dashboard).
3. Set the Environment Variable:
   - `GEMINI_API_KEY`: Your Gemini API Key.
4. Deploy!

Or deploy via the Vercel CLI:
```bash
vercel
```

🔗 Check out the production deployment: **[https://seo-gap-agent.vercel.app/](https://seo-gap-agent.vercel.app/)**

---

## 🤝 Contributing

Contributions are welcome! If you'd like to improve the agent prompt, add new SEO inspection tools, or refine the UI:

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'feat: add amazing new feature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📄 License

Distributed under the **Apache 2.0 License**. See [`LICENSE`](LICENSE) for more information.

---

<p align="center">
  Crafted with ❤️ by <a href="https://github.com/hasim2006">Hasim</a>
</p>
