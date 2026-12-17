# AICA Server API Reference

All AI endpoints are served by Express on `/api/*` and protected by sliding-window rate limiting (`aiRateLimiter`) and input sanitization.

## `GET /api/health`
Returns server configuration status without exposing any secret values:
```json
{
  "ok": true,
  "aiConfigured": true,
  "model": "gemini-4-hydrogen",
  "rateLimitPerMinute": 30,
  "supabaseConfigured": false
}
```

## `POST /api/ai/lesson`
Generates a structured 15-section (or 16-section mathematical) AICA lesson using JSON Schema `response_format`.
- **Body**: `{ topic, level, purpose, language, depth, isMath }`
- **Caching**: Server-side 30-minute TTL cache for non-private lesson combinations.

## `POST /api/ai/bomma`
Streams Bomma AI Companion replies over Server-Sent Events (`text/event-stream`).
- **Body**: `{ messages, quickAction?, language?, level? }`
- **Events**: `data: {"type":"delta","text":"..."}` followed by `data: {"type":"done","text":"..."}`

## `POST /api/ai/practice`
Generates conceptual practice questions (`mcq`, `msq`, `numerical`, `true_false`, `fill_blank`, `short_conceptual`).
- **Body**: `{ subject, topic, difficulty, questionType, count }`

## `POST /api/ai/evaluate`
Evaluates active recall teach-back explanations (`active_recall`), mock interview answers (`interview`), or code submissions (`code_review`).
- **Body**: `{ mode, prompt, userAnswer, context? }`

## `POST /api/ai/interview`
Generates 5 role-specific technical & scenario interview questions.
- **Body**: `{ role, topic, difficulty }`

## `POST /api/ai/flashcards`
Generates spaced-repetition front/back flashcards from a topic or study text.
- **Body**: `{ topic, sourceText?, count? }`

## `POST /api/ai/learning-path`
Generates an ordered learning roadmap with approximate time estimates.
- **Body**: `{ goal, targetRole, level, weeklyHours, subjects }`

## `POST /api/ai/file-study`
Analyzes uploaded study files (PDF, TXT, PNG, JPEG, WEBP up to 4 MB) for summarization, simplification, formula extraction, or Q&A. Uploaded text/documents are treated strictly as untrusted data.
- **Body**: `{ mimeType, base64Data?, textContent?, task, question? }`
