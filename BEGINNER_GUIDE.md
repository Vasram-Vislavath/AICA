# AICA Beginner's Architecture Guide (With Everyday Analogies)

Welcome! If you are a third-year engineering student or beginner building and showcasing AICA, this guide explains how every piece works in plain English.

## 1. What Every Technology Does (Like Running a Restaurant)

- **React + TypeScript (Frontend — The Dining Room)**: Everything you see and click in the browser—cards, buttons, math graphs, and Bomma's chat window. TypeScript checks that our data shapes match before the code even runs.
- **Tailwind CSS (Interior Design)**: Utility classes that style dark mode, light mode, spacing, and mobile layouts cleanly.
- **Express (`server.ts`, Backend — The Kitchen)**: Runs safely on the server. When the browser needs AI help, it sends an order to `/api/*`, and Express prepares the request cleanly.
- **API (Application Programming Interface — The Waiter)**: A structured menu of routes (`/api/ai/lesson`, `/api/ai/bomma`) carrying requests between the browser and the server.
- **Gemini API (`@google/genai` — The Expert Professor)**: Reads our structured teaching instructions and generates clear explanations, examples, or practice questions.
- **localStorage & Supabase (Database — Your Personal Notebook vs. Cloud Locker)**:
  - In **Guest Mode**, `localStorage` keeps your notes, flashcards, and progress inside your own browser.
  - When **Supabase** is configured, it acts like a secure cloud locker so your progress follows you across devices.
- **GitHub (Code Vault)**: Stores every version of your source code safely so employers can inspect your engineering work and you can roll back mistakes anytime.

## 2. How Bomma & Concept Lessons Work Step by Step

1. You type `"Explain probability"` and click **Teach Me**.
2. First, AICA checks if a curated starter lesson or local cache already exists (fast & saves free-tier AI quota!).
3. If new, React sends a `POST /api/ai/lesson` request to `server.ts`.
4. `server/middleware.ts` checks rate limits and cleans the input.
5. `server/aiService.ts` calls `ai.interactions.create(...)` on Gemini with a strict JSON Schema so all 15 AICA sections come back cleanly structured.
6. React renders the lesson safely using `KaTeX` for formulas and `SafeRichText` for prose—never running raw HTML or scripts.

## 3. How to Modify Features Yourself

- **Add a new subject or topic**: Edit `SUBJECT_CATEGORIES` in `src/data/curriculum.ts`.
- **Add a new coding exercise**: Add an entry to `CODING_EXERCISES` in `src/data/curriculum.ts`.
- **Change Bomma's personality or teaching rules**: Edit `BOMMA_SYSTEM_INSTRUCTION` in `server/aiService.ts`.

## 4. Troubleshooting Common Errors

- **"AI service is not configured yet"**: Add `GEMINI_API_KEY` in Settings -> Secrets (or `.env` locally) and restart the server.
- **"Free-tier AI quota exhausted (429)"**: Wait a minute before retrying, or explore curated starter lessons, Visual Labs, and the JS Coding Sandbox which work without AI calls.
- **Browser shows old UI after editing**: Restart the dev server (`npm run dev`).
