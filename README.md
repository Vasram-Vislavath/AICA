# AICA — Artificial Intelligence Concept Academy

**Tagline:** Understand Everything. Memorize Less. Learn Smarter.

AICA is an AI-powered conceptual learning platform designed to help students, third-year engineering learners, exam aspirants, and self-learners build deep intuition from first principles rather than memorizing definitions.

## Problem Statement

Traditional textbooks and quick summaries often jump straight into jargon or formulas without explaining *why* a concept exists, *when* to apply it, or *how* it connects to everyday life. Beginners struggle to bridge intuition, math, code, and interview/exam readiness in one place.

## Proposed Solution

AICA combines:
- **Universal Concept Learning Engine**: Generates or loads 15-section structured lessons (prerequisites, intuition, real-world analogies, 5W1H, visual flows, mistakes, code, interviews, GATE exam patterns, practice, active recall, memory models, and 3–5 line summaries).
- **Special Mathematical Concept Engine**: KaTeX-rendered formulas, variable breakdowns, formula selection cues, worked calculations, and interactive calculators.
- **Bomma AI Companion**: Patient, context-aware learning partner supporting Simple English, Telugu, and English + Telugu explanations, streaming chat, quick actions, and floating drawer access.
- **Interactive Learning Tools**: 12 deterministic Visual Learning Labs, isolated browser JavaScript Coding Lab + AI Python review, Practice Arena (MCQ, MSQ, Numerical, T/F), Interview Simulator, Competitive Exam Centre (GATE CS/DA/ECE), Spaced-Repetition Flashcards, Revision Centre (0/1/3/7/14/30-day cycle), Notes, Bookmarks, and Analytics.

## Technology Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, KaTeX, Recharts
- **Backend**: Express + TypeScript (`server.ts`), `@google/genai` SDK (`ai.interactions.create`)
- **Storage**: Guest Mode (`localStorage`) + Optional Supabase Free Tier (Auth + PostgreSQL with Row-Level Security)
- **Testing**: Node built-in test runner (`node:test`) via `tsx` + Playwright browser verification

## Architecture Overview

```text
[Browser React SPA]
   ├── Local Guest Store (localStorage)  <── Optional Sync ──> [Supabase Auth & Postgres RLS]
   └── HTTPS /api/* Requests ──> [Express Server (server.ts)]
                                     ├── Rate Limiter & Input Validation
                                     ├── Non-Private Lesson Cache (TTL 30m)
                                     └── [@google/genai Interactions API] ──> Gemini API
```

## Quick Start (Local Development)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and set `GEMINI_API_KEY`:
   ```bash
   cp .env.example .env
   ```
3. Start the full-stack development server on port `3000`:
   ```bash
   npm run dev
   ```
4. Run unit tests:
   ```bash
   npx --yes tsx --test src/utils/*.test.ts
   ```
5. Build for production:
   ```bash
   npm run build
   npm start
   ```

## Free-Tier Limitations & Design Choices

- Server-side TTL caching prevents duplicate Gemini calls for identical non-private lesson queries.
- Per-IP sliding-window rate limiting (`AI_RATE_LIMIT_PER_MINUTE=30`) guards free-tier quota.
- Guest Mode runs completely offline/locally for curated starter lessons, math labs, coding JS sandbox, notes, and flashcards.
- When free-tier quota is exhausted (`429 RESOURCE_EXHAUSTED`), AICA displays a clear retry message instead of faking responses.

## Documentation Index

- `ARCHITECTURE.md` — System & module breakdown
- `API.md` — Server-side `/api/*` endpoints & schemas
- `DATABASE.md` — Full PostgreSQL + Supabase RLS schema
- `DEPLOYMENT.md` — Step-by-step free-tier deployment guide
- `TESTING.md` — Unit, UI, and AI quality evaluation suite
- `BEGINNER_GUIDE.md` — Plain-English guide with everyday analogies

## Screenshots & Demo

- Live Demo URL: Configure after deployment (`APP_URL`)
- Screenshots: Capture via Playwright or browser preview for your GitHub portfolio.
