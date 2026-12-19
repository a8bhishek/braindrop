# BrainDrop

A full-stack personal knowledge workspace for saving Markdown notes and web links, powered by **SSRF-safe content ingestion**, **Gemini AI enrichment**, **`pgvector` hybrid semantic search**, and **grounded streaming RAG Q&A**.

---

## Core Features

- **Workspace & Markdown Editor:** Bento overview + 3-pane split workspace (`All`, `Notes`, `Links`, status filters, live search with `⌘K`, light/dark themes, slash commands, and autosave).
- **SSRF-Safe Link Ingestion & Reader Mode:** Automatically fetches saved URLs in the background (`after()`), validates DNS/IPs against private/metadata ranges, enforces a 2 MB streaming size cap and redirect hop checks, and converts readable HTML into clean Markdown.
- **Applied AI Summaries & Tagging:** Generates concise summaries and 2–5 normalized topic tags using `gemini-3.5-flash-lite` with structured JSON schemas + Zod validation, combined with user-scoped manual tags (`@@unique([userId, name])`) and fail-soft status tracking.
- **Hybrid Semantic Search (`pgvector`):** Splits notes and ingested articles into overlapping 900-char chunks, embeds them into 768-dimension vectors (`gemini-embedding-001`), indexes them in PostgreSQL using HNSW (`vector_cosine_ops`), and ranks results by combining SQL keyword matching with cosine similarity.
- **Grounded Streaming RAG (`POST /api/ask`):** Retrieves up to 6 diverse chunks (max 2 per card, strictly scoped by `userId`), guards against prompt injection, short-circuits on empty matches to prevent hallucinations, and streams cited answers (`[1]`, `[2]`) word-by-word via NDJSON.
- **Auth & Per-Card Public Sharing:** Argon2id password hashing, SHA-256 hashed HTTP-only session cookies, ownership-verified Server Actions, rate limiting, and revocable read-only share links (`/share/[token]`).

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack, Server Actions, Route Handlers) & React 19
- **Database & Vector Store:** PostgreSQL + `pgvector` (`vector(768)` + HNSW index) with Prisma ORM 7 (`@prisma/adapter-pg`)
- **AI & Embeddings:** Google `@google/genai` (`gemini-3.5-flash-lite`, `gemini-embedding-001`)
- **Parsing & Validation:** `cheerio`, `zod`, `@node-rs/argon2`
- **Styling & Runtime:** Tailwind CSS v4, Lucide Icons, Bun

---

## Architecture & Data Flow

```text
Note / Link Capture
   ├──▶ Link Ingestion (lib/ingest.ts): SSRF DNS/IP check → stream cap → Markdown
   ├──▶ AI Enrichment (lib/ai.ts): Structured JSON + Zod → summary + M:N Tags
   └──▶ Vector Indexing (lib/embeddings.ts): 900-char chunks → vector(768) → Postgres HNSW

Search & RAG
   ├──▶ Hybrid Search (/dashboard?q=...): SQL ILIKE + pgvector cosine similarity
   └──▶ Streaming RAG (POST /api/ask): Auth + rate limit → top chunks → NDJSON stream + citations
```

---

## Local Setup

### Prerequisites

- [Bun](https://bun.sh/) (v1.2+) or Node.js 22+
- PostgreSQL database with `pgvector` enabled (e.g., [Neon](https://neon.tech/))
- A [Google AI Studio](https://aistudio.google.com/apikey) Gemini API key

### 1. Install dependencies

```bash
bun install
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

Fill in `DATABASE_URL` and `GEMINI_API_KEY` inside `.env`.

### 3. Run database migrations & generate Prisma client

```bash
bun --bun x prisma migrate deploy --config prisma7.config.ts
bun --bun x prisma generate --config prisma7.config.ts
```

### 4. Start the development server

```bash
bun dev
```

Open [http://localhost:3000](http://localhost:3000).
