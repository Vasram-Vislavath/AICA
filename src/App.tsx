import React, { useEffect, useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Bookmark,
  Briefcase,
  Code2,
  Compass,
  History,
  Home,
  Info,
  Layers,
  LayoutDashboard,
  Map as MapIcon,
  Menu,
  MessageSquare,
  Moon,
  NotebookPen,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Search,
  Settings,
  Sliders,
  Sun,
  Target,
  UserCheck,
  X,
} from 'lucide-react';
import type { User } from '@supabase/supabase-js';
import {
  getCurrentUser,
  isSupabaseConfigured,
  loadCloudStore,
  migrateGuestStoreToCloud,
  onSupabaseAuthChange,
} from './utils/supabaseClient';
import { OtpAuthPanel } from './components/OtpAuthPanel';
import {
  AicaStore,
  ChatConversation,
  ChatMessage,
  ConceptLesson,
  Flashcard,
  LearningPath,
  NavRoute,
  PracticeAttempt,
  RevisionItem,
  UserNote,
  UserSettings,
} from './types/aica';
import {
  clearStore,
  createInitialConversation,
  loadStore,
  recordStudyActivity,
  saveStore,
} from './utils/storage';
import { getTodayIsoLocal } from './utils/spacedRepetition';
import { BommaMascot } from './components/BommaMascot';
import { CommandPalette } from './components/CommandPalette';
import { LandingPage } from './views/LandingPage';
import { DashboardView } from './views/DashboardView';
import { LearnConceptView } from './views/LearnConceptView';
import { ExploreSubjectsView } from './views/ExploreSubjectsView';
import { BommaChatView } from './views/BommaChatView';
import { VisualLearningLabView } from './views/VisualLearningLabView';
import { PracticeArenaView } from './views/PracticeArenaView';
import { InterviewPrepView } from './views/InterviewPrepView';
import { CompetitiveExamsView } from './views/CompetitiveExamsView';
import { CodingLabView } from './views/CodingLabView';
import { FlashcardsView } from './views/FlashcardsView';
import { RevisionCentreView } from './views/RevisionCentreView';
import {
  BookmarksView,
  LearningHistoryView,
  MyNotesView,
} from './views/NotesBookmarksHistoryView';
import {
  LearningPathsView,
  MyProgressView,
} from './views/ProgressAndPathsView';
import {
  AboutAicaView,
  PrivacyPolicyView,
  SettingsView,
  TermsView,
} from './views/SettingsAndInfoView';

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-8 max-w-xl mx-auto my-12 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-4">
          <h2 className="font-display text-xl font-bold">Something went wrong</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {this.state.message || 'An unexpected UI error occurred.'}
          </p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: '' })}
            className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium cursor-pointer"
          >
            Recover View
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const NAV_ITEMS: Array<{ id: NavRoute; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'learn', label: 'Learn a Concept', icon: BookOpen },
  { id: 'subjects', label: 'Explore Subjects', icon: Compass },
  { id: 'bomma', label: 'Bomma AI', icon: MessageSquare },
  { id: 'practice', label: 'Practice Arena', icon: Target },
  { id: 'interview', label: 'Interview Preparation', icon: Briefcase },
  { id: 'exams', label: 'Competitive Exams', icon: Award },
  { id: 'visual-lab', label: 'Visual Learning Lab', icon: Sliders },
  { id: 'coding-lab', label: 'Coding Lab', icon: Code2 },
  { id: 'flashcards', label: 'Flashcards', icon: Layers },
  { id: 'revision', label: 'Revision Centre', icon: RotateCcw },
  { id: 'learning-paths', label: 'Learning Paths', icon: MapIcon },
  { id: 'notes', label: 'My Notes', icon: NotebookPen },
  { id: 'bookmarks', label: 'Bookmarks', icon: Bookmark },
  { id: 'history', label: 'Learning History', icon: History },
  { id: 'progress', label: 'My Progress', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'about', label: 'About AICA', icon: Info },
];

function getInitialRoute(): NavRoute {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return 'dashboard';
  }
  return 'home';
}

export default function App() {
  const [store, setStore] = useState<AicaStore>(() => loadStore());
  const [route, setRoute] = useState<NavRoute>(() => getInitialRoute());
  const [activeTopic, setActiveTopic] = useState('');
  const [activeConversationId, setActiveConversationId] = useState<string>(
    () => loadStore().conversations[0]?.id || 'bomma-welcome'
  );

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [bommaDrawerOpen, setBommaDrawerOpen] = useState(false);
  const [otpModalOpen, setOtpModalOpen] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((prev) => (prev === msg ? null : prev)), 2600);
  };

  // Persist store changes locally and sync to Supabase cloud if signed in
  useEffect(() => {
    saveStore(store);
    if (!authUser || !isSupabaseConfigured) return;
    const timer = window.setTimeout(() => {
      migrateGuestStoreToCloud(authUser.id, store).catch(() => null);
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [store, authUser]);

  // Track Supabase passwordless OTP auth session
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    getCurrentUser().then(setAuthUser).catch(() => null);
    return onSupabaseAuthChange((nextUser) => {
      setAuthUser(nextUser);
    });
  }, []);

  const handleOtpAuthenticated = async (user: User) => {
    setAuthUser(user);
    const cloud = await loadCloudStore(user.id);
    if (cloud) {
      setStore(cloud);
      showToast('Signed in! Loaded your cloud learning workspace.');
    } else {
      await migrateGuestStoreToCloud(user.id, store);
      showToast('Signed in! Synced your learning progress to cloud.');
    }
    setOtpModalOpen(false);
    setRoute('dashboard');
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  // Sync theme, reduced-motion, and text scale
  useEffect(() => {
    const root = document.documentElement;
    const applyTheme = () => {
      const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const isDark =
        store.settings.theme === 'dark' ||
        (store.settings.theme === 'system' && systemDark);
      root.classList.toggle('dark', isDark);
    };
    applyTheme();
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', applyTheme);

    root.classList.toggle('reduce-motion', store.settings.reducedMotion);
    root.style.fontSize = store.settings.textScale === 'large' ? '17px' : '16px';

    return () => mq.removeEventListener('change', applyTheme);
  }, [store.settings.theme, store.settings.reducedMotion, store.settings.textScale]);

  // Ctrl+K / Cmd+K global command palette shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const navigateTo = (next: NavRoute) => {
    setRoute(next);
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleLearnConcept = (topic: string) => {
    setActiveTopic(topic);
    navigateTo('learn');
  };

  const handleLessonLoaded = (lesson: ConceptLesson) => {
    const cacheKey = `${lesson.topicTitle.toLowerCase()}__${lesson.purpose}__${lesson.language}__${lesson.depth}`;
    setStore((prev) => {
      const alreadyRecent = prev.history[0]?.topicTitle === lesson.topicTitle;
      const updatedHistory = alreadyRecent
        ? prev.history
        : [
            {
              id: `h-${Date.now()}`,
              topicTitle: lesson.topicTitle,
              subject: lesson.subject,
              level: lesson.level,
              language: lesson.language,
              completed: false,
              studiedMinutes: 10,
              timestamp: new Date().toISOString(),
            },
            ...prev.history,
          ].slice(0, 80);

      const withLog = alreadyRecent
        ? prev
        : recordStudyActivity(prev, { minutes: 10, concepts: 1 });

      return {
        ...withLog,
        history: updatedHistory,
        lessonsCache: {
          ...prev.lessonsCache,
          [cacheKey]: lesson,
        },
      };
    });
  };

  const handleMarkCompleted = (topicTitle: string) => {
    setStore((prev) => ({
      ...prev,
      history: prev.history.map((h) =>
        h.topicTitle === topicTitle ? { ...h, completed: true } : h
      ),
    }));
    showToast(`Marked "${topicTitle}" as completed.`);
  };

  const handleBookmarkLesson = (lesson: ConceptLesson) => {
    setStore((prev) => {
      if (prev.bookmarks.some((b) => b.title === lesson.topicTitle && b.kind === 'concept')) {
        return prev;
      }
      return {
        ...prev,
        bookmarks: [
          {
            id: `bm-${Date.now()}`,
            kind: 'concept',
            title: lesson.topicTitle,
            subject: lesson.subject,
            snippet: lesson.simpleConcept.slice(0, 180),
            createdAt: new Date().toISOString(),
          },
          ...prev.bookmarks,
        ],
      };
    });
    showToast(`Bookmarked "${lesson.topicTitle}".`);
  };

  const handleSaveToNotes = (lesson: ConceptLesson) => {
    const now = new Date().toISOString();
    const note: UserNote = {
      id: `note-lesson-${Date.now()}`,
      title: `${lesson.topicTitle} — Summary`,
      subject: lesson.subject,
      topic: lesson.topicTitle,
      content: `${lesson.simpleConcept}\n\nQuick Revision:\n${lesson.quickRevisionSummary.map((s) => `- ${s}`).join('\n')}`,
      tags: [lesson.subject, lesson.level],
      createdAt: now,
      updatedAt: now,
    };
    setStore((prev) => ({ ...prev, notes: [note, ...prev.notes] }));
    showToast(`Saved "${lesson.topicTitle}" to My Notes.`);
  };

  const handleGenerateFlashcardsFromLesson = (lesson: ConceptLesson) => {
    const today = getTodayIsoLocal();
    const created: Flashcard[] = [
      {
        id: `fc-l1-${Date.now()}`,
        topic: lesson.topicTitle,
        category: 'Definition',
        front: `What is ${lesson.topicTitle} in simple terms?`,
        back: lesson.simpleConcept.slice(0, 260),
        intervalDays: 0,
        easeFactor: 2.5,
        repetitions: 0,
        nextReviewDate: today,
      },
      {
        id: `fc-l2-${Date.now() + 1}`,
        topic: lesson.topicTitle,
        category: 'Example',
        front: `Give a real-world example of ${lesson.topicTitle}.`,
        back: lesson.realWorldExamples[0]
          ? `${lesson.realWorldExamples[0].domain}: ${lesson.realWorldExamples[0].scenario}`
          : lesson.realLifePurpose,
        intervalDays: 0,
        easeFactor: 2.5,
        repetitions: 0,
        nextReviewDate: today,
      },
    ];
    setStore((prev) => ({ ...prev, flashcards: [...created, ...prev.flashcards] }));
    showToast(`Added ${created.length} flashcards for "${lesson.topicTitle}".`);
  };

  const handleScheduleRevision = (topic: string, subject: string) => {
    const today = getTodayIsoLocal();
    setStore((prev) => {
      if (prev.revisions.some((r) => r.topic === topic)) return prev;
      const item: RevisionItem = {
        id: `rev-${Date.now()}`,
        topic,
        subject,
        stageDays: 0,
        dueDate: today,
        confidence: 'reviewing',
      };
      return { ...prev, revisions: [item, ...prev.revisions] };
    });
    showToast(`Added "${topic}" to Revision Centre.`);
  };

  const handleAskBommaAbout = (topic: string) => {
    const convId = createConversation(`About: ${topic}`);
    const now = new Date().toISOString();
    setStore((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) =>
        c.id === convId
          ? {
              ...c,
              messages: [
                {
                  id: `m-ctx-${Date.now()}`,
                  role: 'assistant',
                  timestamp: now,
                  content: `Let's explore **${topic}** together! Ask me any doubt, request a Telugu explanation, or ask for a simpler analogy.`,
                  suggestions: [
                    `Explain ${topic} in Telugu`,
                    `Give a simpler analogy for ${topic}`,
                    `Give me a quick practice question on ${topic}`,
                  ],
                },
              ],
            }
          : c
      ),
    }));
    setActiveConversationId(convId);
    setBommaDrawerOpen(true);
  };

  const createConversation = (title = 'New Conversation'): string => {
    const now = new Date().toISOString();
    const id = `conv-${Date.now()}`;
    const conv: ChatConversation = {
      id,
      title,
      createdAt: now,
      updatedAt: now,
      messages: [
        {
          id: `m-init-${Date.now()}`,
          role: 'assistant',
          timestamp: now,
          content: "Hi! I'm **Bomma**. What concept, math problem, or coding doubt can I help you understand today?",
        },
      ],
    };
    setStore((prev) => ({ ...prev, conversations: [conv, ...prev.conversations] }));
    return id;
  };

  const updateSettings = (partial: Partial<UserSettings>) => {
    setStore((prev) => ({ ...prev, settings: { ...prev.settings, ...partial } }));
  };

  const toggleThemeQuick = () => {
    const next = store.settings.theme === 'dark' ? 'light' : 'dark';
    updateSettings({ theme: next });
  };

  const isLanding = route === 'home';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#070B16] text-slate-900 dark:text-slate-100">
      {/* Top Bar (Strict 3-zone contract on Landing; clean workspace header inside app) */}
      <header className="sticky top-0 z-30 h-16 px-3 sm:px-6 bg-white/90 dark:bg-[#070B16]/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 sm:gap-8">
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {!isLanding && (
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="font-display text-xl font-bold tracking-tight text-slate-950 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            AICA
          </button>
        </div>

        {/* Zone 2: Concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
          <button type="button" onClick={() => navigateTo('learn')} className="hover:text-blue-600 dark:hover:text-sky-400 whitespace-nowrap shrink-0 cursor-pointer">
            Learn
          </button>
          <button type="button" onClick={() => navigateTo('subjects')} className="hover:text-blue-600 dark:hover:text-sky-400 whitespace-nowrap shrink-0 cursor-pointer">
            Subjects
          </button>
          <button type="button" onClick={() => navigateTo('visual-lab')} className="hover:text-blue-600 dark:hover:text-sky-400 whitespace-nowrap shrink-0 cursor-pointer">
            Visual Lab
          </button>
          <button type="button" onClick={() => navigateTo('practice')} className="hover:text-blue-600 dark:hover:text-sky-400 whitespace-nowrap shrink-0 cursor-pointer">
            Practice
          </button>
          <button type="button" onClick={() => navigateTo('bomma')} className="hover:text-blue-600 dark:hover:text-sky-400 whitespace-nowrap shrink-0 cursor-pointer">
            Bomma AI
          </button>
        </nav>

        {/* Zone 3: Primary action + utility */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {!isLanding && (
            <>
              <button
                type="button"
                onClick={() => setCmdOpen(true)}
                aria-label="Global search (Ctrl+K)"
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-blue-500 cursor-pointer"
              >
                <Search className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={toggleThemeQuick}
                aria-label="Toggle dark or light theme"
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-blue-500 cursor-pointer"
              >
                {store.settings.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </>
          )}
          {authUser ? (
            <button
              type="button"
              onClick={() => navigateTo('settings')}
              title={`Signed in as ${authUser.email || 'user'}`}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span className="max-w-[120px] truncate">{authUser.email || 'Signed In'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setOtpModalOpen(true)}
              className="px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-500 text-slate-700 dark:text-slate-200 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign In
            </button>
          )}
          <button
            type="button"
            onClick={() => navigateTo(isLanding ? 'dashboard' : 'learn')}
            className="px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <span className="sm:hidden">{isLanding ? 'Dashboard' : 'Learn'}</span>
            <span className="hidden sm:inline">{isLanding ? 'Open Dashboard' : 'New Concept'}</span>
          </button>
        </div>
      </header>

      {/* Main Layout */}
      {isLanding ? (
        <main className="flex-1">
          <ErrorBoundary>
            <LandingPage
              reducedMotion={store.settings.reducedMotion}
              onStartLearning={(q) => handleLearnConcept(q || 'What is artificial intelligence?')}
              onNavigate={navigateTo}
              onOpenBomma={() => navigateTo('bomma')}
            />
          </ErrorBoundary>
        </main>
      ) : (
        <div className="flex-1 flex">
          {/* Collapsible Desktop Sidebar */}
          <aside
            className={`hidden lg:flex flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 shrink-0 transition-all ${
              sidebarCollapsed ? 'w-[72px]' : 'w-64'
            }`}
          >
            <div className="p-3 flex items-center justify-end border-b border-slate-100 dark:border-slate-800/80">
              <button
                type="button"
                onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                {sidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
              </button>
            </div>
            <nav aria-label="Primary Academy Navigation" className="flex-1 overflow-y-auto p-2.5 space-y-1">
              {NAV_ITEMS.map((item) => {
                const active = route === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    title={sidebarCollapsed ? item.label : undefined}
                    aria-label={item.label}
                    className={`w-full px-3 py-2.5 rounded-xl text-left text-xs sm:text-sm font-medium flex items-center gap-3 transition-colors cursor-pointer ${
                      active
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <item.icon className="w-4 h-4 shrink-0" />
                    {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Mobile Drawer Nav */}
          {mobileNavOpen && (
            <div className="fixed inset-0 z-50 lg:hidden flex">
              <div
                className="fixed inset-0 bg-slate-950/60"
                onClick={() => setMobileNavOpen(false)}
              />
              <div className="relative w-72 max-w-[85vw] bg-white dark:bg-slate-900 h-full flex flex-col border-r border-slate-200 dark:border-slate-800">
                <div className="p-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
                  <span className="font-display font-bold text-lg">AICA Menu</span>
                  <button
                    type="button"
                    onClick={() => setMobileNavOpen(false)}
                    aria-label="Close navigation menu"
                    className="p-2 rounded-lg text-slate-500 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <nav className="flex-1 overflow-y-auto p-3 space-y-1">
                  {NAV_ITEMS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateTo(item.id)}
                      className={`w-full px-3 py-2.5 rounded-xl text-left text-sm font-medium flex items-center gap-3 cursor-pointer ${
                        route === item.id
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <item.icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  ))}
                </nav>
              </div>
            </div>
          )}

          {/* Workspace Viewport */}
          <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 pb-24 max-w-7xl mx-auto w-full">
            <ErrorBoundary>
              {route === 'dashboard' && (
                <DashboardView
                  store={store}
                  onUpdateDailyGoal={(minutes) => updateSettings({ dailyGoalMinutes: minutes })}
                  onLearnConcept={handleLearnConcept}
                  onNavigate={navigateTo}
                />
              )}

              {route === 'learn' && (
                <LearnConceptView
                  store={store}
                  initialTopic={activeTopic}
                  onLessonLoaded={handleLessonLoaded}
                  onMarkCompleted={handleMarkCompleted}
                  onBookmarkLesson={handleBookmarkLesson}
                  onSaveToNotes={handleSaveToNotes}
                  onGenerateFlashcardsFromLesson={handleGenerateFlashcardsFromLesson}
                  onScheduleRevision={handleScheduleRevision}
                  onLearnTopic={handleLearnConcept}
                  onAskBommaAbout={handleAskBommaAbout}
                />
              )}

              {route === 'subjects' && (
                <ExploreSubjectsView onLearnTopic={handleLearnConcept} />
              )}

              {route === 'bomma' && (
                <BommaChatView
                  conversations={store.conversations}
                  activeConversationId={activeConversationId}
                  onSelectConversation={setActiveConversationId}
                  onCreateConversation={() => createConversation()}
                  onRenameConversation={(id, title) =>
                    setStore((prev) => ({
                      ...prev,
                      conversations: prev.conversations.map((c) =>
                        c.id === id ? { ...c, title } : c
                      ),
                    }))
                  }
                  onDeleteConversation={(id) => {
                    setStore((prev) => {
                      const remaining = prev.conversations.filter((c) => c.id !== id);
                      if (remaining.length === 0) {
                        const fresh = createInitialConversation();
                        setActiveConversationId(fresh.id);
                        return { ...prev, conversations: [fresh] };
                      }
                      if (activeConversationId === id) {
                        setActiveConversationId(remaining[0].id);
                      }
                      return { ...prev, conversations: remaining };
                    });
                  }}
                  onUpdateMessages={(id, messages: ChatMessage[]) =>
                    setStore((prev) => ({
                      ...prev,
                      conversations: prev.conversations.map((c) =>
                        c.id === id
                          ? { ...c, messages, updatedAt: new Date().toISOString() }
                          : c
                      ),
                    }))
                  }
                  preferredLanguage={store.settings.preferredLanguage}
                  preferredLevel={store.settings.preferredLevel}
                  reducedMotion={store.settings.reducedMotion}
                  onOpenFullLesson={handleLearnConcept}
                />
              )}

              {route === 'practice' && (
                <PracticeArenaView
                  onRecordAttempt={(attempt: PracticeAttempt) => {
                    setStore((prev) => {
                      const withLog = recordStudyActivity(prev, {
                        minutes: Math.max(2, Math.round(attempt.durationSeconds / 60)),
                        questions: attempt.totalQuestions,
                      });
                      return {
                        ...withLog,
                        practiceAttempts: [...prev.practiceAttempts, attempt],
                      };
                    });
                  }}
                  onLearnTopic={handleLearnConcept}
                />
              )}

              {route === 'interview' && <InterviewPrepView />}

              {route === 'exams' && (
                <CompetitiveExamsView onLearnTopic={handleLearnConcept} />
              )}

              {route === 'visual-lab' && <VisualLearningLabView />}

              {route === 'coding-lab' && <CodingLabView />}

              {route === 'flashcards' && (
                <FlashcardsView
                  flashcards={store.flashcards}
                  onAddCards={(cards) =>
                    setStore((prev) => ({ ...prev, flashcards: [...cards, ...prev.flashcards] }))
                  }
                  onUpdateCard={(updated) =>
                    setStore((prev) => ({
                      ...prev,
                      flashcards: prev.flashcards.map((c) => (c.id === updated.id ? updated : c)),
                    }))
                  }
                  onDeleteCard={(id) =>
                    setStore((prev) => ({
                      ...prev,
                      flashcards: prev.flashcards.filter((c) => c.id !== id),
                    }))
                  }
                />
              )}

              {route === 'revision' && (
                <RevisionCentreView
                  store={store}
                  onUpdateRevision={(updated) =>
                    setStore((prev) => ({
                      ...prev,
                      revisions: prev.revisions.map((r) => (r.id === updated.id ? updated : r)),
                    }))
                  }
                  onLearnTopic={handleLearnConcept}
                />
              )}

              {route === 'notes' && (
                <MyNotesView
                  notes={store.notes}
                  onSaveNote={(saved) =>
                    setStore((prev) => {
                      const exists = prev.notes.some((n) => n.id === saved.id);
                      return {
                        ...prev,
                        notes: exists
                          ? prev.notes.map((n) => (n.id === saved.id ? saved : n))
                          : [saved, ...prev.notes],
                      };
                    })
                  }
                  onDeleteNote={(id) =>
                    setStore((prev) => ({
                      ...prev,
                      notes: prev.notes.filter((n) => n.id !== id),
                    }))
                  }
                />
              )}

              {route === 'bookmarks' && (
                <BookmarksView
                  bookmarks={store.bookmarks}
                  onRemoveBookmark={(id) =>
                    setStore((prev) => ({
                      ...prev,
                      bookmarks: prev.bookmarks.filter((b) => b.id !== id),
                    }))
                  }
                  onLearnTopic={handleLearnConcept}
                />
              )}

              {route === 'history' && (
                <LearningHistoryView
                  history={store.history}
                  onLearnTopic={handleLearnConcept}
                />
              )}

              {route === 'progress' && (
                <MyProgressView
                  store={store}
                  onResetProgress={() => {
                    setStore((prev) => ({
                      ...prev,
                      history: [],
                      practiceAttempts: [],
                      revisions: [],
                      activityLogs: [],
                    }));
                    showToast('Learning progress reset.');
                  }}
                />
              )}

              {route === 'learning-paths' && (
                <LearningPathsView
                  paths={store.learningPaths}
                  onSavePath={(lp: LearningPath) => {
                    setStore((prev) => ({ ...prev, learningPaths: [lp, ...prev.learningPaths] }));
                    showToast('Learning roadmap saved.');
                  }}
                  onToggleStep={(pathId, stepId) =>
                    setStore((prev) => ({
                      ...prev,
                      learningPaths: prev.learningPaths.map((p) =>
                        p.id === pathId
                          ? {
                              ...p,
                              steps: p.steps.map((s) =>
                                s.id === stepId ? { ...s, completed: !s.completed } : s
                              ),
                            }
                          : p
                      ),
                    }))
                  }
                  onLearnTopic={handleLearnConcept}
                />
              )}

              {route === 'settings' && (
                <SettingsView
                  store={store}
                  authUser={authUser}
                  onUpdateSettings={updateSettings}
                  onClearChatHistory={() => {
                    const fresh = createInitialConversation();
                    setStore((prev) => ({ ...prev, conversations: [fresh] }));
                    setActiveConversationId(fresh.id);
                    showToast('Bomma chat history cleared.');
                  }}
                  onClearAllData={() => {
                    const fresh = clearStore();
                    setStore(fresh);
                    setActiveConversationId(fresh.conversations[0].id);
                    showToast('All guest data erased.');
                  }}
                  onCloudStoreLoaded={(nextStore) => setStore(nextStore)}
                  onAuthSuccess={handleOtpAuthenticated}
                  onSignedOut={() => {
                    setAuthUser(null);
                    showToast('Signed out. Guest Mode continues locally.');
                  }}
                />
              )}

              {route === 'about' && (
                <AboutAicaView
                  onNavigatePrivacy={() => navigateTo('privacy')}
                  onNavigateTerms={() => navigateTo('terms')}
                />
              )}

              {route === 'privacy' && <PrivacyPolicyView />}

              {route === 'terms' && <TermsView />}
            </ErrorBoundary>
          </main>
        </div>
      )}

      {/* Floating Bomma Companion Button (when not on full Bomma page) */}
      {route !== 'bomma' && (
        <button
          type="button"
          onClick={() => setBommaDrawerOpen(true)}
          aria-label="Open Bomma AI Companion"
          className="fixed bottom-4 right-4 z-40 p-1.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl hover:scale-105 transition-transform cursor-pointer no-print"
        >
          <BommaMascot mood="idle" size={44} reducedMotion={store.settings.reducedMotion} />
        </button>
      )}

      {/* Floating Bomma Drawer */}
      {bommaDrawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Bomma AI Companion Drawer"
        >
          <div className="w-full max-w-lg h-full bg-slate-50 dark:bg-[#070B16] border-l border-slate-200 dark:border-slate-800 p-3 sm:p-4 flex flex-col">
            <div className="flex items-center justify-between pb-3">
              <button
                type="button"
                onClick={() => {
                  setBommaDrawerOpen(false);
                  navigateTo('bomma');
                }}
                className="text-xs font-medium text-blue-600 dark:text-sky-400 hover:underline cursor-pointer"
              >
                Expand to Full Bomma Workspace
              </button>
              <button
                type="button"
                onClick={() => setBommaDrawerOpen(false)}
                aria-label="Close Bomma Drawer"
                className="p-2 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0">
              <BommaChatView
                compact
                conversations={store.conversations}
                activeConversationId={activeConversationId}
                onSelectConversation={setActiveConversationId}
                onCreateConversation={() => createConversation()}
                onRenameConversation={(id, title) =>
                  setStore((prev) => ({
                    ...prev,
                    conversations: prev.conversations.map((c) =>
                      c.id === id ? { ...c, title } : c
                    ),
                  }))
                }
                onDeleteConversation={(id) =>
                  setStore((prev) => ({
                    ...prev,
                    conversations: prev.conversations.filter((c) => c.id !== id),
                  }))
                }
                onUpdateMessages={(id, messages) =>
                  setStore((prev) => ({
                    ...prev,
                    conversations: prev.conversations.map((c) =>
                      c.id === id ? { ...c, messages, updatedAt: new Date().toISOString() } : c
                    ),
                  }))
                }
                preferredLanguage={store.settings.preferredLanguage}
                preferredLevel={store.settings.preferredLevel}
                reducedMotion={store.settings.reducedMotion}
                onOpenFullLesson={(topic) => {
                  setBommaDrawerOpen(false);
                  handleLearnConcept(topic);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Ctrl+K Command Palette */}
      <CommandPalette
        isOpen={cmdOpen}
        onClose={() => setCmdOpen(false)}
        store={store}
        onNavigate={navigateTo}
        onLearnConcept={handleLearnConcept}
        onToggleTheme={toggleThemeQuick}
        onSelectConversation={setActiveConversationId}
      />

      {/* Passwordless Email OTP Sign-In Modal */}
      {otpModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Sign in with Email OTP"
        >
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
                  Sign in to AICA
                </h2>
                <p className="text-xs text-slate-500">
                  Sync notes, progress, and flashcards across devices.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOtpModalOpen(false)}
                aria-label="Close sign in dialog"
                className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <OtpAuthPanel compact onAuthSuccess={handleOtpAuthenticated} />
          </div>
        </div>
      )}

      {/* Action Confirmation Toast */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-5 left-5 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-medium shadow-lg border border-slate-700"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
