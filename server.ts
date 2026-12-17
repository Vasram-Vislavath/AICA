import 'dotenv/config';
import express from 'express';
import { createServer as createHttpServer } from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  aiRateLimiter,
  getRateLimitPerMinute,
  mapGeminiError,
  sanitizeUserString,
} from './server/middleware';
import {
  evaluateUserResponse,
  fetchEducationalArticles,
  generateCompetitiveExamSet,
  generateFlashcardsAI,
  generateInterviewQuestions,
  generateLearningPathAI,
  generatePracticeSet,
  generateStructuredLesson,
  generateUniversalVisual,
  getModelHealthSummary,
  processFileStudy,
  regenerateLessonSection,
  runCodingAssistant,
  streamBommaChat,
} from './server/aiService';
import { resolveYouTubeUrlInfo, searchStudyMusic } from './server/musicService';
import { STUDY_LANGUAGES, STUDY_MOODS } from './src/utils/musicHelpers';
import type { StudyMusicLanguage, StudyMusicMood } from './src/types/aica';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const httpServer = createHttpServer(app);
  const PORT = 3000;

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '6mb' }));

  app.get('/api/health', (_req, res) => {
    const modelHealth = getModelHealthSummary();
    res.json({
      ok: true,
      aiConfigured: Boolean(process.env.GEMINI_API_KEY),
      model: modelHealth.activeModel,
      configuredModel: modelHealth.configuredModel,
      fallbackModels: modelHealth.fallbackModels,
      coolingDownModels: modelHealth.coolingDownModels,
      rateLimitPerMinute: getRateLimitPerMinute(),
      supabaseConfigured: Boolean(
        process.env.VITE_SUPABASE_URL && process.env.VITE_SUPABASE_ANON_KEY
      ),
      youtubeConfigured: Boolean(process.env.YOUTUBE_API_KEY),
    });
  });

  app.post('/api/ai/lesson', aiRateLimiter, async (req, res) => {
    try {
      const topic = sanitizeUserString(req.body?.topic, 200);
      if (!topic) {
        res.status(400).json({ errorCode: 'INVALID_INPUT', message: 'Please enter a concept or topic.' });
        return;
      }
      const level = sanitizeUserString(req.body?.level, 60) || 'Beginner';
      const purpose = sanitizeUserString(req.body?.purpose, 80) || 'General understanding';
      const language = sanitizeUserString(req.body?.language, 80) || 'Simple English';
      const depth = sanitizeUserString(req.body?.depth, 80) || 'Standard explanation';
      const isMath = Boolean(req.body?.isMath);
      const useGrounding = req.body?.useGrounding !== false;

      const lesson = await generateStructuredLesson({
        topic,
        level,
        purpose,
        language,
        depth,
        isMath,
        useGrounding,
      });
      res.json({ lesson });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json(mapped);
    }
  });

  app.post('/api/ai/lesson-section', aiRateLimiter, async (req, res) => {
    try {
      const topic = sanitizeUserString(req.body?.topic, 200);
      const sectionKey = sanitizeUserString(req.body?.sectionKey, 60);
      if (!topic || !sectionKey) {
        res.status(400).json({ errorCode: 'INVALID_INPUT', message: 'Topic and sectionKey are required.' });
        return;
      }
      const level = sanitizeUserString(req.body?.level, 60) || 'Beginner';
      const language = sanitizeUserString(req.body?.language, 80) || 'Simple English';
      const isMath = Boolean(req.body?.isMath);

      const sectionData = await regenerateLessonSection({ topic, sectionKey, level, language, isMath });
      res.json({ sectionData });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json(mapped);
    }
  });

  app.post('/api/ai/visualize', aiRateLimiter, async (req, res) => {
    try {
      const topic = sanitizeUserString(req.body?.topic, 200);
      if (!topic) {
        res.status(400).json({ errorCode: 'INVALID_INPUT', message: 'Please enter a concept to visualize.' });
        return;
      }
      const useGrounding = req.body?.useGrounding !== false;
      const result = await generateUniversalVisual({ topic, useGrounding });
      res.json({ result });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json(mapped);
    }
  });

  app.post('/api/ai/coding-assistant', aiRateLimiter, async (req, res) => {
    try {
      const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];
      const messages = rawMessages
        .slice(-10)
        .map((m: { role?: string; content?: string }) => ({
          role: (m.role === 'assistant' ? 'assistant' : 'user') as 'user' | 'assistant',
          content: sanitizeUserString(m.content, 4000),
        }))
        .filter((m: { content: string }) => m.content.length > 0);

      if (messages.length === 0) {
        res.status(400).json({ errorCode: 'INVALID_INPUT', message: 'Please enter a coding prompt or paste code.' });
        return;
      }

      const intent = sanitizeUserString(req.body?.intent, 40) || 'explain';
      const language = sanitizeUserString(req.body?.language, 40);
      const codeContext = typeof req.body?.codeContext === 'string'
        ? req.body.codeContext.slice(0, 6000)
        : undefined;

      const assistant = await runCodingAssistant({ messages, intent, language, codeContext });
      res.json({ assistant });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json(mapped);
    }
  });

  app.post('/api/ai/exam-questions', aiRateLimiter, async (req, res) => {
    try {
      const examName = sanitizeUserString(req.body?.examName, 100) || 'GATE CS';
      const topic = sanitizeUserString(req.body?.topic, 200);
      if (!topic) {
        res.status(400).json({ errorCode: 'INVALID_INPUT', message: 'Please specify a topic for exam questions.' });
        return;
      }
      const count = Math.min(8, Math.max(2, Number(req.body?.count) || 5));
      const useGrounding = req.body?.useGrounding !== false;
      const data = await generateCompetitiveExamSet({ examName, topic, count, useGrounding });
      res.json(data);
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json(mapped);
    }
  });

  app.post('/api/ai/bomma', aiRateLimiter, async (req, res) => {
    try {
      const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];
      const messages = rawMessages
        .slice(-12)
        .map((m: { role?: string; content?: string }) => ({
          role: (m.role === 'assistant' ? 'assistant' : 'user') as 'user' | 'assistant',
          content: sanitizeUserString(m.content, 3000),
        }))
        .filter((m: { content: string }) => m.content.length > 0);

      if (messages.length === 0) {
        res.status(400).json({ errorCode: 'INVALID_INPUT', message: 'Message cannot be empty.' });
        return;
      }

      const quickAction = sanitizeUserString(req.body?.quickAction, 120);
      const language = sanitizeUserString(req.body?.language, 80);
      const level = sanitizeUserString(req.body?.level, 60);
      const useGrounding = Boolean(req.body?.useGrounding);

      let sseStarted = false;
      const ensureSseHeaders = () => {
        if (sseStarted || res.headersSent) return;
        sseStarted = true;
        res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
      };

      const full = await streamBommaChat({
        messages,
        quickAction,
        language,
        level,
        useGrounding,
        onDelta: (delta) => {
          ensureSseHeaders();
          res.write(`data: ${JSON.stringify({ type: 'delta', text: delta })}\n\n`);
        },
      });

      ensureSseHeaders();
      res.write(`data: ${JSON.stringify({ type: 'done', text: full.text, sources: full.sources })}\n\n`);
      res.end();
    } catch (err) {
      const mapped = mapGeminiError(err);
      if (!res.headersSent) {
        res.status(mapped.status).json(mapped);
      } else {
        res.write(`data: ${JSON.stringify({ type: 'error', ...mapped })}\n\n`);
        res.end();
      }
    }
  });

  app.post('/api/ai/practice', aiRateLimiter, async (req, res) => {
    try {
      const subject = sanitizeUserString(req.body?.subject, 100) || 'General';
      const topic = sanitizeUserString(req.body?.topic, 160);
      if (!topic) {
        res.status(400).json({ errorCode: 'INVALID_INPUT', message: 'Please specify a practice topic.' });
        return;
      }
      const difficulty = sanitizeUserString(req.body?.difficulty, 40) || 'Beginner';
      const questionType = sanitizeUserString(req.body?.questionType, 40) || 'Mixed';
      const count = Math.min(10, Math.max(1, Number(req.body?.count) || 5));

      const data = await generatePracticeSet({ subject, topic, difficulty, questionType, count });
      res.json(data);
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json(mapped);
    }
  });

  app.post('/api/ai/evaluate', aiRateLimiter, async (req, res) => {
    try {
      const mode = req.body?.mode;
      if (mode !== 'active_recall' && mode !== 'interview' && mode !== 'code_review') {
        res.status(400).json({ errorCode: 'INVALID_INPUT', message: 'Unsupported evaluation mode.' });
        return;
      }
      const prompt = sanitizeUserString(req.body?.prompt, 1500);
      const userAnswer = sanitizeUserString(req.body?.userAnswer, 5000);
      const context = sanitizeUserString(req.body?.context, 1000);
      if (!prompt || !userAnswer) {
        res.status(400).json({ errorCode: 'INVALID_INPUT', message: 'Prompt and answer are required.' });
        return;
      }
      const feedback = await evaluateUserResponse({ mode, prompt, userAnswer, context });
      res.json({ feedback });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json(mapped);
    }
  });

  app.post('/api/ai/interview', aiRateLimiter, async (req, res) => {
    try {
      const role = sanitizeUserString(req.body?.role, 100) || 'AI Engineer';
      const topic = sanitizeUserString(req.body?.topic, 150) || 'Core Concepts';
      const difficulty = sanitizeUserString(req.body?.difficulty, 40) || 'Beginner';
      const data = await generateInterviewQuestions({ role, topic, difficulty });
      res.json(data);
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json(mapped);
    }
  });

  app.post('/api/ai/flashcards', aiRateLimiter, async (req, res) => {
    try {
      const topic = sanitizeUserString(req.body?.topic, 180);
      const sourceText = sanitizeUserString(req.body?.sourceText, 6000);
      if (!topic && !sourceText) {
        res.status(400).json({ errorCode: 'INVALID_INPUT', message: 'Provide a topic or study text.' });
        return;
      }
      const count = Math.min(12, Math.max(2, Number(req.body?.count) || 6));
      const data = await generateFlashcardsAI({ topic: topic || 'Study Notes', sourceText, count });
      res.json(data);
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json(mapped);
    }
  });

  app.post('/api/ai/learning-path', aiRateLimiter, async (req, res) => {
    try {
      const goal = sanitizeUserString(req.body?.goal, 200);
      const targetRole = sanitizeUserString(req.body?.targetRole, 120) || 'AI Engineer';
      const level = sanitizeUserString(req.body?.level, 60) || 'Beginner';
      const weeklyHours = Math.min(60, Math.max(1, Number(req.body?.weeklyHours) || 8));
      const subjects = Array.isArray(req.body?.subjects)
        ? req.body.subjects.slice(0, 6).map((s: unknown) => sanitizeUserString(s, 60)).filter(Boolean)
        : ['Computer Science', 'Artificial Intelligence'];

      if (!goal) {
        res.status(400).json({ errorCode: 'INVALID_INPUT', message: 'Please specify a learning goal.' });
        return;
      }
      const data = await generateLearningPathAI({ goal, targetRole, level, weeklyHours, subjects });
      res.json(data);
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json(mapped);
    }
  });

  app.post('/api/ai/file-study', aiRateLimiter, async (req, res) => {
    try {
      const allowedMimes = new Set(['application/pdf', 'text/plain', 'image/png', 'image/jpeg', 'image/webp']);
      const mimeType = sanitizeUserString(req.body?.mimeType, 60);
      if (!allowedMimes.has(mimeType)) {
        res.status(400).json({
          errorCode: 'UNSUPPORTED_FILE',
          message: 'Supported file types are PDF, TXT, PNG, JPEG, and WEBP (max 4 MB).',
        });
        return;
      }

      const task = req.body?.task;
      const validTasks = new Set(['summarize', 'simplify', 'formulas', 'questions', 'flashcards', 'ask']);
      if (!validTasks.has(task)) {
        res.status(400).json({ errorCode: 'INVALID_INPUT', message: 'Invalid study task.' });
        return;
      }

      const textContent = typeof req.body?.textContent === 'string'
        ? sanitizeUserString(req.body.textContent, 14000)
        : undefined;
      const base64Data = typeof req.body?.base64Data === 'string' ? req.body.base64Data : undefined;

      if (base64Data && base64Data.length > 5_600_000) {
        res.status(413).json({
          errorCode: 'FILE_TOO_LARGE',
          message: 'Uploaded file exceeds the 4 MB safety limit.',
        });
        return;
      }

      if (!textContent && !base64Data) {
        res.status(400).json({ errorCode: 'INVALID_INPUT', message: 'No readable file content received.' });
        return;
      }

      const question = sanitizeUserString(req.body?.question, 500);
      const data = await processFileStudy({ mimeType, base64Data, textContent, task, question });
      res.json(data);
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json(mapped);
    }
  });

  app.post('/api/ai/articles', aiRateLimiter, async (req, res) => {
    try {
      const topic = sanitizeUserString(req.body?.topic, 180);
      if (!topic) {
        res.status(400).json({ errorCode: 'INVALID_INPUT', message: 'Please provide a topic for article search.' });
        return;
      }
      const context = sanitizeUserString(req.body?.context, 260);
      const domainHint = sanitizeUserString(req.body?.domainHint, 100);
      const result = await fetchEducationalArticles({ topic, context, domainHint });
      res.json(result);
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json(mapped);
    }
  });

  app.get('/api/music/search', async (req, res) => {
    try {
      const rawMood = sanitizeUserString(req.query?.mood, 40) as StudyMusicMood;
      const rawLang = sanitizeUserString(req.query?.language, 40) as StudyMusicLanguage;
      const query = sanitizeUserString(req.query?.q, 120);

      const mood: StudyMusicMood = STUDY_MOODS.includes(rawMood) ? rawMood : 'Deep Focus';
      const language: StudyMusicLanguage = STUDY_LANGUAGES.includes(rawLang)
        ? rawLang
        : 'Any Language';

      const result = await searchStudyMusic({ mood, language, query });
      res.json(result);
    } catch {
      res.status(500).json({ errorCode: 'MUSIC_SEARCH_ERROR', message: 'Unable to search study music right now.' });
    }
  });

  app.post('/api/music/resolve-url', async (req, res) => {
    try {
      const rawUrl = sanitizeUserString(req.body?.url, 500);
      if (!rawUrl) {
        res.status(400).json({ errorCode: 'INVALID_INPUT', message: 'Please paste a YouTube video or playlist URL.' });
        return;
      }
      const rawMood = sanitizeUserString(req.body?.mood, 40) as StudyMusicMood;
      const rawLang = sanitizeUserString(req.body?.language, 40) as StudyMusicLanguage;
      const mood: StudyMusicMood = STUDY_MOODS.includes(rawMood) ? rawMood : 'Deep Focus';
      const language: StudyMusicLanguage = STUDY_LANGUAGES.includes(rawLang)
        ? rawLang
        : 'Any Language';

      const track = await resolveYouTubeUrlInfo(rawUrl, mood, language);
      if (!track) {
        res.status(400).json({
          errorCode: 'INVALID_YOUTUBE_URL',
          message: 'Enter a valid YouTube video or playlist link (youtube.com or youtu.be).',
        });
        return;
      }
      res.json({ track });
    } catch {
      res.status(500).json({ errorCode: 'RESOLVE_URL_ERROR', message: 'Could not load that YouTube link.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        port: PORT,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`AICA server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start AICA server:', err);
  process.exit(1);
});
