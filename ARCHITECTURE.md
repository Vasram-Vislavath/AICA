# AICA System Architecture

## 1. High-Level Layers

1. **Presentation Layer (`/src/views/`, `/src/components/`)**:
   - Modular React functional components styled with Tailwind CSS v4 (`@custom-variant dark`).
   - Deterministic KaTeX formula rendering (`src/components/MathText.tsx`).
   - Lightweight procedural 3D perspective canvas (`NeuralUniverseCanvas.tsx`) and SVG mascot (`BommaMascot.tsx`) that honor `reducedMotion` and auto-simplify on slow devices.
2. **Domain & Pure Logic Layer (`/src/utils/`)**:
   - `mathEngine.ts`: Deterministic quadratic/linear solvers, normal PDF/CDF, Bayes posterior, gradient descent, sorting/search step generators, logic gates, and 2D matrix transforms.
   - `practiceScoring.ts`: Exact set matching for MSQ, tolerance checking for numerical questions, weak-topic extraction.
   - `spacedRepetition.ts`: SM-2 inspired flashcard scheduling + 0/1/3/7/14/30-day revision intervals.
   - `safety.ts`: Input sanitization, URL protocol validation, streak computation.
3. **Persistence Layer (`/src/utils/storage.ts`, `/src/utils/supabaseClient.ts`)**:
   - Guest Mode stores `AicaStore` cleanly in browser `localStorage` with real empty states.
   - Optional Supabase client activates only when `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are configured, with explicit guest-to-cloud migration.
4. **Secure Server-Side API Layer (`/server.ts`, `/server/aiService.ts`, `/server/middleware.ts`)**:
   - All `@google/genai` calls run exclusively on the Node/Express server using `ai.interactions.create`.
   - API keys are never sent to the browser or saved in `localStorage`.
   - Separate system instructions and JSON response schemas enforce consistent lesson, quiz, interview, and flashcard structures.
