import { AicaStore, ChatConversation, UserSettings } from '../types/aica';
import { getTodayIsoLocal } from './spacedRepetition';

const STORAGE_KEY = 'aica_academy_store_v1';

export const DEFAULT_SETTINGS: UserSettings = {
  profileName: 'Guest Learner',
  targetCareer: 'AI Engineer',
  preferredLanguage: 'Simple English',
  preferredLevel: 'Beginner',
  preferredDepth: 'Standard explanation',
  theme: 'dark',
  reducedMotion: false,
  textScale: 'standard',
  dailyGoalMinutes: 30,
};

export function createInitialConversation(): ChatConversation {
  const now = new Date().toISOString();
  return {
    id: 'bomma-welcome',
    title: 'Welcome Chat with Bomma',
    createdAt: now,
    updatedAt: now,
    messages: [
      {
        id: 'm-welcome',
        role: 'assistant',
        timestamp: now,
        content:
          "Hi! I'm **Bomma**, your learning companion at AICA. Ask me any question—from Python functions and probability to Telugu explanations or career guidance—and we'll break it down clearly step by step.",
        suggestions: [
          'Explain artificial intelligence with a real-life example',
          'Explain Bayes theorem simply',
          'What is an API? Explain in Telugu + English',
        ],
      },
    ],
  };
}

export function createEmptyStore(): AicaStore {
  return {
    settings: { ...DEFAULT_SETTINGS },
    history: [],
    lessonsCache: {},
    notes: [],
    bookmarks: [],
    flashcards: [],
    practiceAttempts: [],
    revisions: [],
    conversations: [createInitialConversation()],
    learningPaths: [],
    activityLogs: [],
  };
}

export function loadStore(): AicaStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyStore();
    const parsed = JSON.parse(raw) as Partial<AicaStore>;
    const base = createEmptyStore();
    return {
      ...base,
      ...parsed,
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
      conversations:
        Array.isArray(parsed.conversations) && parsed.conversations.length > 0
          ? parsed.conversations
          : base.conversations,
    };
  } catch {
    return createEmptyStore();
  }
}

export function saveStore(store: AicaStore): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearStore(): AicaStore {
  const fresh = createEmptyStore();
  saveStore(fresh);
  return fresh;
}

export function recordStudyActivity(
  store: AicaStore,
  delta: { minutes?: number; concepts?: number; questions?: number }
): AicaStore {
  const today = getTodayIsoLocal();
  const existing = store.activityLogs.find((l) => l.date === today);
  const updatedLogs = existing
    ? store.activityLogs.map((l) =>
        l.date === today
          ? {
              ...l,
              minutesStudied: l.minutesStudied + (delta.minutes || 0),
              conceptsStudied: l.conceptsStudied + (delta.concepts || 0),
              questionsAnswered: l.questionsAnswered + (delta.questions || 0),
            }
          : l
      )
    : [
        ...store.activityLogs,
        {
          date: today,
          minutesStudied: delta.minutes || 0,
          conceptsStudied: delta.concepts || 0,
          questionsAnswered: delta.questions || 0,
        },
      ];
  return { ...store, activityLogs: updatedLogs.slice(-90) };
}
