import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Eye,
  EyeOff,
  FileUp,
  Globe,
  HelpCircle,
  Layers,
  Loader2,
  NotebookPen,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import {
  AicaStore,
  ConceptLesson,
  ExplanationDepth,
  ExplanationLanguage,
  LearningLevel,
  LearningPurpose,
  VisualDiagramSpec,
} from '../types/aica';
import { findSeedLesson } from '../data/seedLessons';
import { detectMathConcept } from '../utils/safety';
import { normalizeLesson } from '../utils/visualSchema';
import { PROGRESSIVE_STEP_CYCLE, resolveSemanticColor, SemanticColorToken } from '../utils/semanticColors';
import { CodeBlock } from '../components/CodeBlock';
import { InlineMathText, MathFormula, SafeRichText, SmartFormula } from '../components/MathText';
import { VisualDiagramRenderer } from '../components/VisualDiagramRenderer';
import { evaluatePracticeAnswer } from '../utils/practiceScoring';
import { calculateBayesPosterior } from '../utils/mathEngine';

interface LearnConceptViewProps {
  store: AicaStore;
  initialTopic: string;
  onLessonLoaded: (lesson: ConceptLesson) => void;
  onMarkCompleted: (topicTitle: string) => void;
  onBookmarkLesson: (lesson: ConceptLesson) => void;
  onSaveToNotes: (lesson: ConceptLesson) => void;
  onGenerateFlashcardsFromLesson: (lesson: ConceptLesson) => void;
  onScheduleRevision: (topic: string, subject: string) => void;
  onLearnTopic: (topic: string) => void;
  onAskBommaAbout: (topic: string) => void;
}

const PURPOSES: LearningPurpose[] = [
  'General understanding',
  'Academic studies',
  'Competitive examination',
  'Interview preparation',
  'Practical implementation',
  'Quick revision',
];
const LANGUAGES: ExplanationLanguage[] = [
  'Simple English',
  'Telugu',
  'English with occasional Telugu explanations',
];
const DEPTHS: ExplanationDepth[] = [
  'Quick explanation',
  'Standard explanation',
  'Deep conceptual explanation',
];

const STARTER_CHIPS = [
  'Trigonometry',
  'Linear regression',
  'Deployment',
  'Explain probability',
  'Binary search',
  'Python Functions',
  'SQL Joins',
];

const W_H_CARDS: Array<{
  key: 'what' | 'why' | 'where' | 'when' | 'how';
  exKey: 'whatExample' | 'whyExample' | 'whereExample' | 'whenExample' | 'howExample';
  label: string;
}> = [
  { key: 'what', exKey: 'whatExample', label: 'What is it?' },
  { key: 'why', exKey: 'whyExample', label: 'Why does it exist?' },
  { key: 'where', exKey: 'whereExample', label: 'Where is it used?' },
  { key: 'when', exKey: 'whenExample', label: 'When should it be used?' },
  { key: 'how', exKey: 'howExample', label: 'How does it work internally?' },
];

export const LearnConceptView: React.FC<LearnConceptViewProps> = ({
  store,
  initialTopic,
  onLessonLoaded,
  onMarkCompleted,
  onBookmarkLesson,
  onSaveToNotes,
  onGenerateFlashcardsFromLesson,
  onScheduleRevision,
  onAskBommaAbout,
}) => {
  const [topicInput, setTopicInput] = useState(initialTopic || '');
  const level: LearningLevel = store.settings.preferredLevel || 'Beginner';
  const [purpose, setPurpose] = useState<LearningPurpose>('General understanding');
  const [language, setLanguage] = useState<ExplanationLanguage>(store.settings.preferredLanguage || 'Simple English');
  const [depth, setDepth] = useState<ExplanationDepth>(store.settings.preferredDepth || 'Standard explanation');
  const [useGrounding, setUseGrounding] = useState(true);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [lesson, setLesson] = useState<ConceptLesson | null>(null);
  const [lessonStack, setLessonStack] = useState<ConceptLesson[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [regenLoading, setRegenLoading] = useState<Record<string, boolean>>({});

  // Practice inside lesson (supports string or string[] for MSQ)
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [showHint, setShowHint] = useState<Record<string, boolean>>({});

  // Reveal toggles for Interview Qs, Exam Qs & Active Recall
  const [interviewRevealed, setInterviewRevealed] = useState<Record<number, boolean>>({});
  const [examSolutionRevealed, setExamSolutionRevealed] = useState<Record<string, boolean>>({});
  const [recallRevealed, setRecallRevealed] = useState<Record<number, boolean>>({});

  // Active recall teach-back
  const [teachBack, setTeachBack] = useState('');
  const [teachBackLoading, setTeachBackLoading] = useState(false);
  const [teachBackFeedback, setTeachBackFeedback] = useState<{
    clarityRating: string;
    strengths: string[];
    improvements: string[];
    modelGuidance: string;
    encouragement: string;
  } | null>(null);

  // Inline Bayes interactive widget for probability math lessons
  const [priorPct, setPriorPct] = useState(10);
  const [sensPct, setSensPct] = useState(90);
  const [fpPct, setFpPct] = useState(5);

  // File-based learning
  const [showFileStudy, setShowFileStudy] = useState(false);
  const [fileTask, setFileTask] = useState<'summarize' | 'simplify' | 'formulas' | 'questions' | 'flashcards' | 'ask'>('summarize');
  const [fileQuestion, setFileQuestion] = useState('');
  const [filePayload, setFilePayload] = useState<{
    name: string;
    mimeType: string;
    base64Data?: string;
    textContent?: string;
  } | null>(null);
  const [fileResult, setFileResult] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [fileLoading, setFileLoading] = useState(false);

  const toggleSection = (key: string) => {
    setCollapsed((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const resetLessonUiState = () => {
    setAnswers({});
    setRevealed({});
    setShowHint({});
    setInterviewRevealed({});
    setExamSolutionRevealed({});
    setRecallRevealed({});
    setTeachBack('');
    setTeachBackFeedback(null);
  };

  const requestSeqRef = React.useRef(0);

  const loadConcept = async (query: string, forceAi = false, pushCurrentToStack = false) => {
    const clean = query.trim();
    if (!clean) return;
    const mySeq = ++requestSeqRef.current;
    setErrorMsg(null);

    if (pushCurrentToStack && lesson) {
      setLessonStack((prev) => [...prev.slice(-6), lesson]);
    }
    setTopicInput(clean);
    resetLessonUiState();

    const cacheKey = `${clean.toLowerCase()}__${purpose}__${language}__${depth}`;
    if (!forceAi && store.lessonsCache[cacheKey]) {
      const cached = normalizeLesson(store.lessonsCache[cacheKey]);
      setLoading(false);
      setLesson(cached);
      onLessonLoaded(cached);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (!forceAi && language === 'Simple English' && depth === 'Standard explanation') {
      const seed = findSeedLesson(clean);
      if (seed) {
        const normalized = normalizeLesson(seed);
        setLoading(false);
        setLesson(normalized);
        onLessonLoaded(normalized);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
    }

    setLoading(true);
    try {
      const isMath = detectMathConcept(clean);
      const res = await fetch('/api/ai/lesson', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: clean, level, purpose, language, depth, isMath, useGrounding }),
      });
      if (requestSeqRef.current !== mySeq) return;
      const data = await res.json();
      if (requestSeqRef.current !== mySeq) return;
      if (!res.ok) {
        const seed = findSeedLesson(clean);
        if (seed) {
          const normalized = normalizeLesson(seed);
          setLesson(normalized);
          onLessonLoaded(normalized);
          setErrorMsg(`${data.message} Showing curated AICA starter lesson instead.`);
        } else {
          setErrorMsg(data.message || 'Could not generate lesson.');
        }
        return;
      }

      const generated = normalizeLesson({
        ...data.lesson,
        id: `lesson-${Date.now()}`,
        level,
        purpose,
        language,
        depth,
        sourceKind: 'AI-Generated Lesson',
        createdAt: new Date().toISOString(),
      });
      setLesson(generated);
      onLessonLoaded(generated);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      if (requestSeqRef.current === mySeq) {
        setErrorMsg('Network error reaching the AI service. Please check your connection and retry.');
      }
    } finally {
      if (requestSeqRef.current === mySeq) {
        setLoading(false);
      }
    }
  };

  const handleBackToPreviousLesson = () => {
    if (lessonStack.length === 0) return;
    requestSeqRef.current += 1;
    setLoading(false);
    setErrorMsg(null);
    const prev = lessonStack[lessonStack.length - 1];
    setLessonStack((s) => s.slice(0, -1));
    setLesson(prev);
    setTopicInput(prev.topicTitle);
    resetLessonUiState();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRegenerateSection = async (sectionKey: string) => {
    if (!lesson) return;
    setRegenLoading((p) => ({ ...p, [sectionKey]: true }));
    setErrorMsg(null);
    try {
      const res = await fetch('/api/ai/lesson-section', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: lesson.topicTitle,
          sectionKey,
          level: lesson.level,
          language: lesson.language,
          isMath: lesson.isMath,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.message || 'Could not regenerate that section.');
        return;
      }
      if (data.sectionData && typeof data.sectionData === 'object') {
        const updated = normalizeLesson({
          ...lesson,
          ...(data.sectionData as Partial<ConceptLesson>),
        });
        setLesson(updated);
      }
    } catch {
      setErrorMsg('Network error while regenerating section.');
    } finally {
      setRegenLoading((p) => ({ ...p, [sectionKey]: false }));
    }
  };

  useEffect(() => {
    if (initialTopic) {
      setTopicInput(initialTopic);
      void loadConcept(initialTopic, false, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTopic]);

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    void loadConcept(topicInput, false, false);
  };

  const handleTeachBackEval = async () => {
    if (!lesson || !teachBack.trim()) return;
    setTeachBackLoading(true);
    try {
      const res = await fetch('/api/ai/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'active_recall',
          prompt: lesson.activeRecall.teachBackPrompt,
          userAnswer: teachBack.trim(),
          context: lesson.topicTitle,
        }),
      });
      const data = await res.json();
      if (res.ok && data.feedback) {
        setTeachBackFeedback(data.feedback);
      } else {
        setTeachBackFeedback({
          clarityRating: 'Self-Check',
          strengths: ['You practiced active recall in your own words.'],
          improvements: [data.message || 'Compare your explanation against the Simple Concept and Quick Revision sections above.'],
          modelGuidance: lesson.simpleConcept,
          encouragement: 'Review the key points and try summarizing again!',
        });
      }
    } catch {
      setTeachBackFeedback({
        clarityRating: 'Offline Self-Check',
        strengths: ['Active recall recorded locally.'],
        improvements: ['Compare your answer with the Quick Revision Summary below.'],
        modelGuidance: lesson.simpleConcept,
        encouragement: 'Great habit! Explaining out loud locks in understanding.',
      });
    } finally {
      setTeachBackLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError(null);
    setFileResult(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = ['application/pdf', 'text/plain', 'image/png', 'image/jpeg', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setFileError('Unsupported file type. Please upload PDF, TXT, PNG, JPEG, or WEBP.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setFileError('File exceeds the 4 MB safety limit.');
      return;
    }
    if (file.type === 'text/plain') {
      const reader = new FileReader();
      reader.onload = () => {
        setFilePayload({ name: file.name, mimeType: file.type, textContent: String(reader.result || '') });
      };
      reader.readAsText(file);
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        const resultStr = String(reader.result || '');
        const base64Data = resultStr.includes(',') ? resultStr.split(',')[1] : resultStr;
        setFilePayload({ name: file.name, mimeType: file.type, base64Data });
      };
      reader.readAsDataURL(file);
    }
  };

  const runFileStudy = async () => {
    if (!filePayload) return;
    setFileLoading(true);
    setFileError(null);
    try {
      const res = await fetch('/api/ai/file-study', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mimeType: filePayload.mimeType,
          base64Data: filePayload.base64Data,
          textContent: filePayload.textContent,
          task: fileTask,
          question: fileQuestion,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFileError(data.message || 'Could not process uploaded file.');
      } else {
        setFileResult(data.result);
      }
    } catch {
      setFileError('Network error while analyzing uploaded document.');
    } finally {
      setFileLoading(false);
    }
  };

  const mindMapSpec = useMemo<VisualDiagramSpec | null>(() => {
    if (!lesson) return null;
    const prereqNodes = lesson.conceptConnections.prerequisites.slice(0, 3).map((name, i) => ({
      id: `pre-${i}`,
      label: name,
      role: 'Prerequisite',
    }));
    const relatedNodes = lesson.conceptConnections.related.slice(0, 3).map((name, i) => ({
      id: `rel-${i}`,
      label: name,
      role: 'Related Concept',
    }));
    const nextNodes = lesson.conceptConnections.nextTopics.slice(0, 3).map((name, i) => ({
      id: `next-${i}`,
      label: name,
      role: 'Next Step',
    }));

    const nodes = [
      { id: 'center', label: lesson.topicTitle, role: lesson.subject },
      ...prereqNodes,
      ...relatedNodes,
      ...nextNodes,
    ];
    return {
      type: 'mindmap',
      title: `Concept Connection Map: ${lesson.topicTitle}`,
      altText: `Interactive mind map linking ${lesson.topicTitle} to prerequisites, related concepts, and next topics.`,
      nodes,
      edges: nodes.slice(1).map((n) => ({ from: 'center', to: n.id })),
    };
  }, [lesson]);

  const bayesOut = calculateBayesPosterior(priorPct / 100, sensPct / 100, fpPct / 100);

  const toggleMsqOption = (qId: string, opt: string) => {
    setAnswers((prev) => {
      const curr = Array.isArray(prev[qId]) ? prev[qId] : [];
      const exists = curr.includes(opt);
      return {
        ...prev,
        [qId]: exists ? curr.filter((x) => x !== opt) : [...curr, opt],
      };
    });
  };

  return (
    <div className="space-y-6">
      {/* Universal Concept Search & Preference Configurator */}
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
              Universal Concept Learning Engine
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Visual-first, 5-phase conceptual academy adapted to your level, goal, depth, and language.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowFileStudy(!showFileStudy)}
            className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:border-blue-500 text-xs font-medium inline-flex items-center gap-2 shrink-0 cursor-pointer"
          >
            <FileUp className="w-4 h-4 text-blue-600 dark:text-sky-400" />
            <span>{showFileStudy ? 'Hide File Study' : 'Study From PDF / Image / TXT'}</span>
          </button>
        </div>

        <form onSubmit={handleSubmitForm} className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={topicInput}
                onChange={(e) => setTopicInput(e.target.value)}
                placeholder="Enter any topic (e.g., Trigonometry, Linear regression, Bayes' theorem, Binary search)..."
                aria-label="Concept topic input"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !topicInput.trim()}
              className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{loading ? 'Generating 5-Phase Lesson...' : 'Teach Me'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              aria-expanded={showAdvanced}
              className="px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer text-slate-700 dark:text-slate-200"
            >
              <SlidersHorizontal className="w-4 h-4 text-blue-600 dark:text-sky-400" />
              <span>Advanced Settings</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>
              Progressive learning path: automatically builds from <strong className="text-slate-700 dark:text-slate-200">Level 1 (Absolute Beginner)</strong> to <strong className="text-slate-700 dark:text-slate-200">Level 4 (Advanced Mastery)</strong>.
            </span>
            <span className="font-medium text-slate-600 dark:text-slate-300">
              {language} · {depth}
            </span>
          </div>

          {showAdvanced && (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <label className="block">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Learning Purpose</span>
                <select
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value as LearningPurpose)}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm"
                >
                  {PURPOSES.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Language</span>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as ExplanationLanguage)}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm"
                >
                  {LANGUAGES.map((lang) => <option key={lang} value={lang}>{lang}</option>)}
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Explanation Depth</span>
                <select
                  value={depth}
                  onChange={(e) => setDepth(e.target.value as ExplanationDepth)}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm"
                >
                  {DEPTHS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </label>

              <label className="flex items-center gap-2 sm:mt-5 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={useGrounding}
                  onChange={(e) => setUseGrounding(e.target.checked)}
                />
                <Globe className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400 shrink-0" />
                <span className="font-medium">Ground with Web Sources</span>
              </label>
            </div>
          )}
        </form>

        {/* File-based Learning Panel */}
        {showFileStudy && (
          <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-display font-semibold text-base text-slate-950 dark:text-white">
                  File-Based Learning (PDF, Plain Text, Images)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Max 4 MB. Uploaded content is treated strictly as untrusted study material.
                </p>
              </div>
              {filePayload && (
                <span className="text-xs font-mono text-blue-600 dark:text-sky-400">
                  Loaded: {filePayload.name}
                </span>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
              <input
                type="file"
                accept=".pdf,.txt,.png,.jpg,.jpeg,.webp"
                onChange={handleFileChange}
                aria-label="Upload educational PDF, text, or image file"
                className="text-xs file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-blue-600 file:text-white file:font-medium hover:file:bg-blue-700 cursor-pointer"
              />
              <select
                value={fileTask}
                onChange={(e) => setFileTask(e.target.value as typeof fileTask)}
                aria-label="File study action"
                className="px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
              >
                <option value="summarize">Generate Summary</option>
                <option value="simplify">Simplify Difficult Ideas</option>
                <option value="formulas">Extract Formulas</option>
                <option value="questions">Generate Practice Questions</option>
                <option value="flashcards">Generate Flashcards</option>
                <option value="ask">Ask Custom Question</option>
              </select>
              <button
                type="button"
                disabled={!filePayload || fileLoading}
                onClick={runFileStudy}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-medium cursor-pointer"
              >
                {fileLoading ? 'Analyzing...' : 'Analyze Material'}
              </button>
            </div>

            {fileTask === 'ask' && (
              <input
                type="text"
                value={fileQuestion}
                onChange={(e) => setFileQuestion(e.target.value)}
                placeholder="Ask a specific question about your uploaded material..."
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
              />
            )}

            {fileError && (
              <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                {fileError}
              </div>
            )}

            {fileResult && (
              <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm">
                <SafeRichText content={fileResult} />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Error / Retry State */}
      {errorMsg && (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3 text-sm text-amber-900 dark:text-amber-200">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => void loadConcept(topicInput, true, false)}
            className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-medium inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry AI Generation</span>
          </button>
        </div>
      )}

      {/* Prerequisite Return Breadcrumb Stack (visible even while a prerequisite is loading) */}
      {lessonStack.length > 0 && (
        <div className="p-3.5 rounded-xl bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-indigo-900 dark:text-indigo-200">
            Studying related concept · Previous lesson preserved:{' '}
            <span className="font-semibold">{lessonStack[lessonStack.length - 1].topicTitle}</span>
          </div>
          <button
            type="button"
            onClick={handleBackToPreviousLesson}
            className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to {lessonStack[lessonStack.length - 1].topicTitle}</span>
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse space-y-3"
            >
              <div className="h-5 w-48 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-4 w-full bg-slate-100 dark:bg-slate-800/60 rounded" />
              <div className="h-4 w-5/6 bg-slate-100 dark:bg-slate-800/60 rounded" />
            </div>
          ))}
        </div>
      )}

      {/* Empty Initial State */}
      {!loading && !lesson && (
        <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-4">
          <h2 className="font-display text-xl font-semibold text-slate-950 dark:text-white">
            Pick a Starter Concept or Enter Your Own
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
            Every lesson follows all 5 AICA teaching phases—prerequisites, intuitive diagrams, real-world examples, deep math/logic, interactive practice, interview/exam mastery, and memory techniques.
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            {STARTER_CHIPS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => void loadConcept(t, false, false)}
                className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-blue-600 hover:text-white text-xs font-medium transition-colors cursor-pointer"
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Full 5-Phase Structured Lesson */}
      {!loading && lesson && (
        <div className="space-y-5">

          {/* Lesson Header & Action Bar */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
                  <span>{lesson.subject}</span>
                  <span aria-hidden="true">·</span>
                  <span>Progressive L1 → L4 Mastery</span>
                  <span aria-hidden="true">·</span>
                  <span>{lesson.language}</span>
                  <span aria-hidden="true">·</span>
                  <span>{lesson.sourceKind}</span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white mt-1.5">
                  {lesson.topicTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => void loadConcept(lesson.topicTitle, true, false)}
                className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:border-blue-500 text-xs font-medium inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Regenerate Full Lesson</span>
              </button>
            </div>

            {/* Progressive 4-Level Learning Ladder Overview */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
              {[
                { lv: 'Level 1 · Absolute Beginner', desc: 'Intuition & Everyday Analogy', href: '#phase-1', token: 'green' as SemanticColorToken },
                { lv: 'Level 2 · Beginner', desc: 'Visual Diagrams & Step-by-Step Logic', href: '#phase-2', token: 'blue' as SemanticColorToken },
                { lv: 'Level 3 · Intermediate', desc: 'Math Formulas & Practical Code', href: '#phase-3', token: 'purple' as SemanticColorToken },
                { lv: 'Level 4 · Advanced Mastery', desc: 'Edge Cases, Exams & Interviews', href: '#phase-4', token: 'orange' as SemanticColorToken },
              ].map((step) => {
                const st = resolveSemanticColor(step.token);
                return (
                  <a
                    key={step.lv}
                    href={step.href}
                    className={`rounded-xl px-3 py-2.5 transition-opacity hover:opacity-90 ${st.cardCls}`}
                  >
                    <div className={`font-semibold flex items-center gap-1.5 ${st.textCls}`}>
                      <span className={`w-2 h-2 rounded-full shrink-0 ${st.dotCls}`} aria-hidden="true" />
                      <span>{step.lv}</span>
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 truncate">
                      {step.desc}
                    </div>
                  </a>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onMarkCompleted(lesson.topicTitle)}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Mark Completed</span>
              </button>
              <button
                type="button"
                onClick={() => onBookmarkLesson(lesson)}
                className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:border-blue-500 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>Bookmark</span>
              </button>
              <button
                type="button"
                onClick={() => onSaveToNotes(lesson)}
                className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:border-blue-500 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <NotebookPen className="w-3.5 h-3.5" />
                <span>Save to Notes</span>
              </button>
              <button
                type="button"
                onClick={() => onGenerateFlashcardsFromLesson(lesson)}
                className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:border-blue-500 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Add Flashcards</span>
              </button>
              <button
                type="button"
                onClick={() => onScheduleRevision(lesson.topicTitle, lesson.subject)}
                className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:border-blue-500 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Schedule Revision</span>
              </button>
              <button
                type="button"
                onClick={() => onAskBommaAbout(lesson.topicTitle)}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium cursor-pointer"
              >
                Ask Bomma About This
              </button>
            </div>

            {/* Sticky / Quick Phase Navigation Bar */}
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'phase-1', label: 'Phase 1: Conceptual' },
                  { id: 'phase-2', label: 'Phase 2: Deep Dive & Visuals' },
                  { id: 'phase-3', label: 'Phase 3: Practical' },
                  { id: 'phase-4', label: 'Phase 4: Exams & Interviews' },
                  { id: 'phase-5', label: 'Phase 5: Retention' },
                ].map((ph) => (
                  <a
                    key={ph.id}
                    href={`#${ph.id}`}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-blue-600 hover:text-white font-medium transition-colors"
                  >
                    {ph.label}
                  </a>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setCollapsed({})}
                className="text-xs text-blue-600 dark:text-sky-400 hover:underline cursor-pointer"
              >
                Expand All Sections
              </button>
            </div>
          </div>

          {/* ================= PHASE 1: CONCEPTUAL UNDERSTANDING ================= */}
          <div id="phase-1" className="space-y-5 scroll-mt-20">
            <PhaseHeader
              phaseNumber="Phase 1"
              levelBadge="Level 1 · Absolute Beginner"
              colorToken="green"
              title="Conceptual Understanding"
              subtitle="Prerequisites, everyday intuition, 5Ws + How, real-life purpose, and real-world examples"
            />

            {/* 1A. Prerequisites */}
            <LessonSection title="A. Prerequisite Concepts" sectionKey="p1a" collapsed={collapsed} onToggle={toggleSection}>
              {lesson.prerequisites.length === 0 ? (
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  No prerequisites required. You can jump straight into this concept!
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {lesson.prerequisites.map((pre) => (
                    <div
                      key={pre.title}
                      className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="font-semibold text-sm text-slate-950 dark:text-white">
                            <InlineMathText text={pre.title} />
                          </div>
                          <button
                            type="button"
                            onClick={() => void loadConcept(pre.topicQuery, false, true)}
                            className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium shrink-0 cursor-pointer"
                          >
                            Learn First
                          </button>
                        </div>
                        <p className="text-xs text-slate-700 dark:text-slate-300">
                          <InlineMathText text={pre.summary} />
                        </p>
                        {pre.example && (
                          <p className="text-xs text-slate-600 dark:text-slate-400">
                            <span className="font-semibold">Example:</span> <InlineMathText text={pre.example} />
                          </p>
                        )}
                        {pre.whyRequired && (
                          <p className="text-xs text-indigo-700 dark:text-indigo-300">
                            <span className="font-semibold">Why required:</span> <InlineMathText text={pre.whyRequired} />
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </LessonSection>

            {/* 1B. Simple Concept Explanation */}
            <LessonSection title="B. Simple Concept Explanation" sectionKey="p1b" collapsed={collapsed} onToggle={toggleSection}>
              <div className="space-y-4">
                {lesson.simpleDefinition && (
                  <div className="p-4 rounded-xl bg-blue-50/70 dark:bg-sky-950/30 border border-blue-200 dark:border-sky-900">
                    <div className="text-xs font-semibold text-blue-700 dark:text-sky-400">Simple Definition</div>
                    <SafeRichText content={lesson.simpleDefinition} className="text-sm sm:text-base text-slate-900 dark:text-slate-100 mt-1" />
                  </div>
                )}

                <SafeRichText content={lesson.simpleConcept} className="text-sm sm:text-base text-slate-800 dark:text-slate-200 leading-relaxed" />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {lesson.simpleExample && (
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                      <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">Easy Example</div>
                      <SafeRichText content={lesson.simpleExample} className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 mt-1" />
                    </div>
                  )}
                  {lesson.analogy && (
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                      <div className="text-xs font-semibold text-indigo-700 dark:text-indigo-400">Everyday Analogy</div>
                      <SafeRichText content={lesson.analogy} className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 mt-1" />
                    </div>
                  )}
                </div>
              </div>
            </LessonSection>

            {/* 1C. What, Why, Where, When, How & Real-Life Purpose */}
            <LessonSection title="C. What, Why, Where, When, How & Real-Life Purpose" sectionKey="p1c" collapsed={collapsed} onToggle={toggleSection}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {W_H_CARDS.map((card) => (
                  <div key={card.key} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
                    <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">{card.label}</div>
                    <p className="text-sm text-slate-800 dark:text-slate-200">
                      <InlineMathText text={lesson.fiveWsAndHow[card.key]} />
                    </p>
                    {lesson.fiveWsAndHow[card.exKey] && (
                      <p className="text-xs text-slate-600 dark:text-slate-400 pt-1 border-t border-slate-200 dark:border-slate-800">
                        <span className="font-semibold">Example:</span>{' '}
                        <InlineMathText text={lesson.fiveWsAndHow[card.exKey] || ''} />
                      </p>
                    )}
                  </div>
                ))}

                <div className="p-4 rounded-xl bg-blue-50/50 dark:bg-slate-950 border border-blue-200 dark:border-slate-800 space-y-1.5">
                  <div className="text-xs font-semibold text-blue-700 dark:text-sky-400">Real-Life Purpose (Problem It Solves)</div>
                  <p className="text-sm text-slate-800 dark:text-slate-200">
                    <InlineMathText text={lesson.realLifePurpose} />
                  </p>
                  {lesson.realLifePurposeExample && (
                    <p className="text-xs text-slate-600 dark:text-slate-400 pt-1 border-t border-blue-200/70 dark:border-slate-800">
                      <span className="font-semibold">Example:</span>{' '}
                      <InlineMathText text={lesson.realLifePurposeExample} />
                    </p>
                  )}
                </div>
              </div>
            </LessonSection>

            {/* 1D. Real-World Examples */}
            <LessonSection
              title="D. Real-World Examples"
              sectionKey="p1d"
              collapsed={collapsed}
              onToggle={toggleSection}
              onRegenerate={() => void handleRegenerateSection('realWorldExamples')}
              regenerating={regenLoading.realWorldExamples}
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {lesson.realWorldExamples.map((ex, i) => (
                  <div key={i} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-xs sm:text-sm">
                    <div className="text-xs font-semibold text-blue-600 dark:text-sky-400">{ex.domain}</div>
                    {ex.situation && (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-semibold">Situation:</span> <InlineMathText text={ex.situation} />
                      </p>
                    )}
                    <p className="text-slate-800 dark:text-slate-200">
                      <InlineMathText text={ex.scenario} />
                    </p>
                    {ex.problem && (
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        <span className="font-semibold">Problem:</span> <InlineMathText text={ex.problem} />
                      </p>
                    )}
                    <p className="text-xs text-slate-700 dark:text-slate-300 pt-1.5 border-t border-slate-200 dark:border-slate-800">
                      <span className="font-semibold">How Concept Applies:</span> <InlineMathText text={ex.connection} />
                    </p>
                    {ex.result && (
                      <p className="text-xs text-emerald-700 dark:text-emerald-400">
                        <span className="font-semibold">Result:</span> <InlineMathText text={ex.result} />
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </LessonSection>
          </div>

          {/* ================= PHASE 2: DEEP UNDERSTANDING ================= */}
          <div id="phase-2" className="space-y-5 scroll-mt-20">
            <PhaseHeader
              phaseNumber="Phase 2"
              levelBadge="Level 2 · Beginner → Intermediate"
              colorToken="blue"
              title="Deep Understanding"
              subtitle="Step-by-step internal logic, formulas & graphs, interactive mind map, and common mistakes"
            />

            {/* 2A. Visual Concept Diagram (First-class SVG / Graph / Circuit / Mermaid) */}
            <LessonSection
              title="A. Visual Concept Explanation"
              sectionKey="p2a"
              collapsed={collapsed}
              onToggle={toggleSection}
              onRegenerate={() => void handleRegenerateSection('visualExplanation')}
              regenerating={regenLoading.visualExplanation}
            >
              <div className="space-y-6">
                <VisualDiagramRenderer
                  spec={lesson.visualExplanation}
                  onLearnTopic={(t) => void loadConcept(t, false, true)}
                />
                {lesson.secondaryVisuals?.map((sv, idx) => (
                  <VisualDiagramRenderer
                    key={idx}
                    spec={sv}
                    onLearnTopic={(t) => void loadConcept(t, false, true)}
                  />
                ))}
              </div>
            </LessonSection>

            {/* 2B. Logic Behind the Concept */}
            <LessonSection title="B. Step-by-Step Logic Behind the Concept" sectionKey="p2b" collapsed={collapsed} onToggle={toggleSection}>
              {lesson.logicSteps && lesson.logicSteps.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {lesson.logicSteps.map((st, idx) => (
                    <div key={idx} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
                      <div className="text-xs font-semibold text-blue-600 dark:text-sky-400">
                        <InlineMathText text={st.stepTitle} />
                      </div>
                      <p className="text-sm text-slate-800 dark:text-slate-200">
                        <InlineMathText text={st.explanation} />
                      </p>
                      {st.example && (
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          <span className="font-semibold">Example:</span> <InlineMathText text={st.example} />
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-600 dark:text-slate-400">See Visual Concept Explanation above.</p>
              )}
            </LessonSection>

            {/* 2C. Mathematical Concepts & Formulas */}
            <LessonSection
              title="C. Mathematical Concepts, Formulas & Worked Examples"
              sectionKey="p2c"
              collapsed={collapsed}
              onToggle={toggleSection}
              onRegenerate={lesson.isMath ? () => void handleRegenerateSection('mathDetails') : undefined}
              regenerating={regenLoading.mathDetails}
            >
              {lesson.isMath && lesson.mathDetails ? (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                      <div className="text-xs font-medium text-blue-600 dark:text-sky-400">Intuitive Meaning</div>
                      <SafeRichText content={lesson.mathDetails.intuitiveMeaning} className="text-sm mt-1 text-slate-700 dark:text-slate-300" />
                    </div>
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                      <div className="text-xs font-medium text-blue-600 dark:text-sky-400">Simple Definition</div>
                      <SafeRichText content={lesson.mathDetails.simpleDefinition} className="text-sm mt-1 text-slate-700 dark:text-slate-300" />
                    </div>
                  </div>

                  <MathFormula
                    latex={lesson.mathDetails.formulaLatex}
                    block
                    highlighted
                    label="Core Formula"
                    className="text-base sm:text-lg"
                  />

                  {lesson.mathDetails.whyFormulaWorks && (
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm">
                      <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 mb-1">Why This Formula Works</div>
                      <SafeRichText content={lesson.mathDetails.whyFormulaWorks} />
                    </div>
                  )}

                  <div>
                    <h4 className="font-semibold text-sm mb-2.5">Meaning of Every Variable</h4>
                    <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                      {lesson.mathDetails.variables.map((v, vi) => {
                        const colorStyle = resolveSemanticColor(
                          PROGRESSIVE_STEP_CYCLE[vi % PROGRESSIVE_STEP_CYCLE.length]
                        );
                        return (
                          <div
                            key={`${v.symbol}-${vi}`}
                            className="px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-sm bg-white dark:bg-slate-900"
                          >
                            <div className="flex items-center gap-2 min-w-[110px] shrink-0">
                              <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${colorStyle.dotCls}`} aria-hidden="true" />
                              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md font-semibold ${colorStyle.badgeCls}`}>
                                <SmartFormula value={v.symbol} block={false} highlighted={false} />
                              </span>
                            </div>
                            <span className="text-slate-700 dark:text-slate-300 leading-relaxed min-w-0">
                              <InlineMathText text={v.meaning} />
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                      <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        When &amp; Conditions to Use
                      </div>
                      <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-400 list-disc pl-4">
                        {lesson.mathDetails.conditionsForFormula.map((c) => (
                          <li key={c}><InlineMathText text={c} /></li>
                        ))}
                      </ul>
                    </div>
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                      <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        How to Identify Which Formula Applies
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        <InlineMathText text={lesson.mathDetails.howToIdentifyFormula} />
                      </p>
                    </div>
                  </div>

                  {lesson.mathDetails.graphicalExplanation && (
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm">
                      <span className="font-semibold text-blue-600 dark:text-sky-400">Graphical Intuition: </span>
                      <InlineMathText text={lesson.mathDetails.graphicalExplanation} />
                    </div>
                  )}

                  {/* Worked Examples */}
                  <div className="space-y-4">
                    <h4 className="font-semibold text-sm">Step-by-Step Worked Examples</h4>
                    {lesson.mathDetails.workedExamples.map((ex, i) => (
                      <div key={i} className="p-5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                        <div className="font-semibold text-sm text-slate-950 dark:text-white">
                          <InlineMathText text={ex.title} />
                        </div>
                        <SafeRichText content={ex.problem} className="text-sm text-slate-700 dark:text-slate-300" />
                        <div className="p-3.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900">
                          <div className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">Formula to Use</div>
                          <div className="text-sm mt-1 text-slate-900 dark:text-white">
                            <SmartFormula value={ex.formulaToUse} block highlighted={false} className="text-left" />
                          </div>
                          <div className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                            Why it applies: <InlineMathText text={ex.whyFormulaFits} />
                          </div>
                        </div>
                        <ol className="list-decimal pl-5 space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                          {ex.steps.map((s, si) => (
                            <li key={si}><InlineMathText text={s} /></li>
                          ))}
                        </ol>
                        <div className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                          Final Answer: <InlineMathText text={ex.finalAnswer} />
                        </div>
                      </div>
                    ))}
                  </div>

                  {lesson.mathDetails.shortcuts && lesson.mathDetails.shortcuts.length > 0 && (
                    <div className="p-4 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900 text-xs space-y-1">
                      <div className="font-semibold text-emerald-700 dark:text-emerald-400">Valid Calculation Shortcuts</div>
                      {lesson.mathDetails.shortcuts.map((sc, i) => (
                        <div key={i}><InlineMathText text={sc} /></div>
                      ))}
                    </div>
                  )}

                  {lesson.visualExplanation.interactiveMathType === 'bayes' && (
                    <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                      <div className="font-semibold text-sm">Interactive Bayes&apos; Posterior Calculator</div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                        <label className="block">
                          <span>Prior P(A): {priorPct}%</span>
                          <input type="range" min={1} max={90} value={priorPct} onChange={(e) => setPriorPct(Number(e.target.value))} className="w-full mt-1" />
                        </label>
                        <label className="block">
                          <span>Sensitivity P(B|A): {sensPct}%</span>
                          <input type="range" min={10} max={99} value={sensPct} onChange={(e) => setSensPct(Number(e.target.value))} className="w-full mt-1" />
                        </label>
                        <label className="block">
                          <span>False Positive P(B|¬A): {fpPct}%</span>
                          <input type="range" min={1} max={50} value={fpPct} onChange={(e) => setFpPct(Number(e.target.value))} className="w-full mt-1" />
                        </label>
                      </div>
                      <div className="text-sm font-mono tabular-nums text-blue-600 dark:text-sky-400">
                        Posterior P(A|B) = {(bayesOut.posteriorAGivenB * 100).toFixed(2)}% (Evidence P(B) = {(bayesOut.evidenceB * 100).toFixed(2)}%)
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  N/A — This topic is primarily conceptual rather than formula-driven.
                </p>
              )}
            </LessonSection>

            {/* 2D. Concept Connections (Interactive Clickable Mind Map) */}
            <LessonSection title="D. Concept Connections (Interactive Mind Map)" sectionKey="p2d" collapsed={collapsed} onToggle={toggleSection}>
              <div className="space-y-4">
                {mindMapSpec && (
                  <VisualDiagramRenderer
                    spec={mindMapSpec}
                    onLearnTopic={(t) => void loadConcept(t, false, true)}
                  />
                )}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[
                    { label: 'Prerequisites', items: lesson.conceptConnections.prerequisites },
                    { label: 'Related Concepts', items: lesson.conceptConnections.related },
                    { label: 'Recommended Next', items: lesson.conceptConnections.nextTopics },
                  ].map((group) => (
                    <div key={group.label} className="space-y-2">
                      <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">{group.label}</div>
                      <div className="flex flex-wrap gap-1.5">
                        {group.items.map((item) => (
                          <button
                            key={item}
                            type="button"
                            onClick={() => void loadConcept(item, false, true)}
                            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-blue-600 hover:text-white transition-colors cursor-pointer"
                          >
                            {item}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </LessonSection>

            {/* 2E. Common Mistakes (Side-by-Side Red Incorrect vs Green Correct Cards) */}
            <LessonSection
              title="E. Common Mistakes & Misunderstandings"
              sectionKey="p2e"
              collapsed={collapsed}
              onToggle={toggleSection}
              onRegenerate={() => void handleRegenerateSection('commonMistakes')}
              regenerating={regenLoading.commonMistakes}
            >
              <div className="space-y-4">
                {lesson.commonMistakes.map((m, idx) => {
                  const redStyle = resolveSemanticColor('red');
                  const greenStyle = resolveSemanticColor('green');
                  return (
                    <div key={idx} className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      <div className={`p-5 rounded-xl space-y-2 leading-relaxed ${redStyle.cardCls}`}>
                        <div className={`flex items-center gap-1.5 text-xs font-semibold ${redStyle.textCls}`}>
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          <span>Mistake #{idx + 1} · Incorrect Understanding</span>
                        </div>
                        <p className="text-sm text-slate-900 dark:text-slate-100 font-medium">
                          <InlineMathText text={m.incorrect} />
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          <span className="font-semibold">Why students make this mistake:</span> <InlineMathText text={m.reason} />
                        </p>
                        {m.example && (
                          <p className="text-xs text-rose-700 dark:text-rose-300">
                            <span className="font-semibold">Example:</span> <InlineMathText text={m.example} />
                          </p>
                        )}
                      </div>

                      <div className={`p-5 rounded-xl space-y-2 leading-relaxed ${greenStyle.cardCls}`}>
                        <div className={`flex items-center gap-1.5 text-xs font-semibold ${greenStyle.textCls}`}>
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>Correct Understanding</span>
                        </div>
                        <p className="text-sm text-slate-900 dark:text-slate-100 font-medium">
                          <InlineMathText text={m.correct} />
                        </p>
                        <p className="text-xs text-emerald-800 dark:text-emerald-300 pt-1">
                          <span className="font-semibold">How to avoid:</span> <InlineMathText text={m.howToAvoid} />
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </LessonSection>
          </div>

          {/* ================= PHASE 3: PRACTICAL APPLICATION ================= */}
          <div id="phase-3" className="space-y-5 scroll-mt-20">
            <PhaseHeader
              phaseNumber="Phase 3"
              levelBadge="Level 3 · Intermediate Applied"
              colorToken="purple"
              title="Practical Application"
              subtitle="Industry use cases, step-by-step working process, worked experiment, and annotated code"
            />

            <LessonSection title="Practical Use Cases, Implementation & Code" sectionKey="p3" collapsed={collapsed} onToggle={toggleSection}>
              {lesson.practicalImplementation.applicable ? (
                <div className="space-y-4">
                  <div className="font-semibold text-base text-slate-950 dark:text-white">
                    {lesson.practicalImplementation.title}
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-300">
                    <InlineMathText text={lesson.practicalImplementation.description} />
                  </p>

                  {lesson.practicalImplementation.useCases && lesson.practicalImplementation.useCases.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
                        <div className="text-xs font-semibold text-blue-600 dark:text-sky-400">Practical Use Cases</div>
                        <ul className="list-disc pl-4 space-y-1 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                          {lesson.practicalImplementation.useCases.map((uc, i) => (
                            <li key={i}><InlineMathText text={uc} /></li>
                          ))}
                        </ul>
                      </div>

                      {lesson.practicalImplementation.workingProcess && lesson.practicalImplementation.workingProcess.length > 0 && (
                        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
                          <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">Step-by-Step Working Process</div>
                          <ol className="list-decimal pl-4 space-y-1 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                            {lesson.practicalImplementation.workingProcess.map((wp, i) => (
                              <li key={i}><InlineMathText text={wp} /></li>
                            ))}
                          </ol>
                        </div>
                      )}
                    </div>
                  )}

                  {lesson.practicalImplementation.code && (
                    <CodeBlock
                      code={lesson.practicalImplementation.code}
                      language={lesson.practicalImplementation.codeLanguage || 'python'}
                      title="Practical Implementation"
                      showLineNumbers
                    />
                  )}

                  {lesson.practicalImplementation.lineByLine && lesson.practicalImplementation.lineByLine.length > 0 && (
                    <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-400 list-disc pl-5">
                      {lesson.practicalImplementation.lineByLine.map((line, i) => (
                        <li key={i}><InlineMathText text={line} /></li>
                      ))}
                    </ul>
                  )}

                  {(lesson.practicalImplementation.workedProblem || lesson.practicalImplementation.experimentOrUseCase) && (
                    <div className="p-4 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900 text-xs sm:text-sm space-y-1">
                      <div className="font-semibold text-indigo-700 dark:text-indigo-300">Worked Check / Try This Experiment</div>
                      {lesson.practicalImplementation.workedProblem && (
                        <p><InlineMathText text={lesson.practicalImplementation.workedProblem} /></p>
                      )}
                      {lesson.practicalImplementation.experimentOrUseCase && (
                        <p className="text-slate-600 dark:text-slate-400">
                          <InlineMathText text={lesson.practicalImplementation.experimentOrUseCase} />
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  N/A — This topic focuses on conceptual foundations rather than code implementation.
                </p>
              )}
            </LessonSection>
          </div>

          {/* ================= PHASE 4: INTERVIEW & COMPETITIVE EXAM PREP ================= */}
          <div id="phase-4" className="space-y-5 scroll-mt-20">
            <PhaseHeader
              phaseNumber="Phase 4"
              levelBadge="Level 4 · Advanced Mastery"
              colorToken="orange"
              title="Interview & Competitive Exam Preparation"
              subtitle="Reveal-on-click interview questions, exam-solving guide, and multi-format interactive practice"
            />

            {/* 4A. Interview Questions with Reveal Answer */}
            <LessonSection
              title="A. Technical Interview Questions"
              sectionKey="p4a"
              collapsed={collapsed}
              onToggle={toggleSection}
              onRegenerate={() => void handleRegenerateSection('interviewQuestions')}
              regenerating={regenLoading.interviewQuestions}
            >
              <div className="space-y-3">
                {lesson.interviewQuestions.map((iq, i) => {
                  const isOpen = Boolean(interviewRevealed[i]);
                  return (
                    <div key={i} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                          {iq.level} · Question {i + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => setInterviewRevealed((p) => ({ ...p, [i]: !isOpen }))}
                          className="px-3 py-1 rounded-lg border border-slate-300 dark:border-slate-700 hover:border-blue-500 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                        >
                          {isOpen ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          <span>{isOpen ? 'Hide Answer' : 'Reveal Answer'}</span>
                        </button>
                      </div>

                      <div className="font-semibold text-sm text-slate-950 dark:text-white">
                        <InlineMathText text={iq.question} />
                      </div>

                      {isOpen && (
                        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2 text-xs sm:text-sm">
                          <SafeRichText content={iq.answer} className="text-slate-800 dark:text-slate-200" />
                          <p className="text-xs text-slate-600 dark:text-slate-400">
                            <span className="font-semibold">Simple Reasoning:</span> <InlineMathText text={iq.reasoning} />
                          </p>
                          {iq.realWorldExample && (
                            <p className="text-xs text-slate-600 dark:text-slate-400">
                              <span className="font-semibold">Real-World Example:</span> <InlineMathText text={iq.realWorldExample} />
                            </p>
                          )}
                          {iq.keywords && iq.keywords.length > 0 && (
                            <div className="text-xs text-slate-500">
                              <span className="font-semibold">Keywords to remember:</span> {iq.keywords.join(' · ')}
                            </div>
                          )}
                          <p className="text-xs text-blue-600 dark:text-sky-400">
                            <span className="font-semibold">Possible Follow-up:</span> <InlineMathText text={iq.followUp} />
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </LessonSection>

            {/* 4B. Competitive Exams */}
            <LessonSection
              title="B. Competitive & University Exam Preparation"
              sectionKey="p4b"
              collapsed={collapsed}
              onToggle={toggleSection}
              onRegenerate={() => void handleRegenerateSection('examPreparation')}
              regenerating={regenLoading.examPreparation}
            >
              {lesson.examPreparation.relevant ? (
                <div className="space-y-4 text-xs sm:text-sm">
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                    <div className="font-semibold text-slate-950 dark:text-white">
                      Target Exams: {lesson.examPreparation.exams.join(', ')}
                    </div>
                    {lesson.examPreparation.howTested && (
                      <p className="text-slate-700 dark:text-slate-300">
                        <span className="font-semibold">How it is tested:</span> <InlineMathText text={lesson.examPreparation.howTested} />
                      </p>
                    )}
                    {lesson.examPreparation.solvingMethodGuide && (
                      <p className="text-slate-700 dark:text-slate-300">
                        <span className="font-semibold">How to solve in the exam:</span> <InlineMathText text={lesson.examPreparation.solvingMethodGuide} />
                      </p>
                    )}
                    <p><span className="font-semibold">Patterns:</span> <InlineMathText text={lesson.examPreparation.patterns.join(' · ')} /></p>
                    <p><span className="font-semibold">Common Traps:</span> <InlineMathText text={lesson.examPreparation.traps.join(' · ')} /></p>
                    <p><span className="font-semibold">Time-Savers:</span> <InlineMathText text={lesson.examPreparation.timeSavers.join(' · ')} /></p>
                  </div>

                  {lesson.examPreparation.questions && lesson.examPreparation.questions.length > 0 && (
                    <div className="space-y-3">
                      {lesson.examPreparation.questions.map((eq, idx) => {
                        const open = Boolean(examSolutionRevealed[eq.id]);
                        return (
                          <div key={eq.id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                              <span>
                                Exam Q{idx + 1} · {eq.examName} · {eq.questionType} ·{' '}
                                <span className={eq.isVerifiedPyq ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-indigo-600 dark:text-indigo-400 font-medium'}>
                                  {eq.sourceLabel}
                                </span>
                              </span>
                              <button
                                type="button"
                                onClick={() => setExamSolutionRevealed((p) => ({ ...p, [eq.id]: !open }))}
                                className="px-3 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
                              >
                                {open ? 'Hide Solution' : 'Reveal Step-by-Step Solution'}
                              </button>
                            </div>
                            <SafeRichText content={eq.question} className="font-medium text-sm text-slate-950 dark:text-white" />
                            {eq.options && eq.options.length > 0 && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                                {eq.options.map((opt, oi) => (
                                  <div key={oi} className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                                    <InlineMathText text={opt} />
                                  </div>
                                ))}
                              </div>
                            )}
                            {open && (
                              <div className="p-3.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
                                <div className="font-semibold text-emerald-700 dark:text-emerald-400">
                                  Answer: <InlineMathText text={eq.correctAnswer} />
                                </div>
                                <div>
                                  <span className="font-semibold">Concept Required:</span> <InlineMathText text={eq.conceptRequired} />
                                </div>
                                {eq.formulaRequired && (
                                  <MathFormula latex={eq.formulaRequired} block highlighted={false} label="Formula Used" />
                                )}
                                <ol className="list-decimal pl-4 space-y-1 text-slate-700 dark:text-slate-300">
                                  {eq.solutionSteps.map((st, si) => (
                                    <li key={si}><InlineMathText text={st} /></li>
                                  ))}
                                </ol>
                                {eq.shortcut && (
                                  <div className="text-blue-600 dark:text-sky-400">
                                    <span className="font-semibold">Shortcut:</span> <InlineMathText text={eq.shortcut} />
                                  </div>
                                )}
                                {eq.isVerifiedPyq && eq.officialSourceUrl && (
                                  <a
                                    href={eq.officialSourceUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-blue-600 dark:text-sky-400 hover:underline"
                                  >
                                    <span>Official Archive Link</span>
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-slate-600 dark:text-slate-400">N/A for standard competitive exam tracks.</p>
              )}
            </LessonSection>

            {/* 4C. Interactive Practice Questions */}
            <LessonSection
              title="C. Interactive Practice Questions (Hidden Answers Until Submit)"
              sectionKey="p4c"
              collapsed={collapsed}
              onToggle={toggleSection}
              onRegenerate={() => void handleRegenerateSection('practiceQuestions')}
              regenerating={regenLoading.practiceQuestions}
            >
              <div className="space-y-4">
                {lesson.practiceQuestions.map((q, idx) => {
                  const isRevealed = Boolean(revealed[q.id]);
                  const userAnswer = answers[q.id];
                  const evalRes = isRevealed ? evaluatePracticeAnswer(q, userAnswer) : null;

                  return (
                    <div key={q.id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span>
                          Q{idx + 1} · {q.type.toUpperCase()} · {q.difficulty} · {q.sourceLabel || 'AI-Generated Practice'}
                        </span>
                      </div>
                      <SafeRichText content={q.question} className="font-medium text-sm text-slate-950 dark:text-white" />

                      {q.type === 'msq' && q.options && q.options.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {q.options.map((opt) => {
                            const selected = Array.isArray(userAnswer) && userAnswer.includes(opt);
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => toggleMsqOption(q.id, opt)}
                                className={`p-3 rounded-lg text-left text-xs sm:text-sm border flex items-center gap-2 transition-colors cursor-pointer ${
                                  selected
                                    ? 'bg-blue-600 text-white border-blue-600'
                                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-blue-500'
                                }`}
                              >
                                <input type="checkbox" readOnly checked={selected} className="pointer-events-none" />
                                <InlineMathText text={opt} />
                              </button>
                            );
                          })}
                        </div>
                      ) : q.options && q.options.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {q.options.map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                              className={`p-3 rounded-lg text-left text-xs sm:text-sm border transition-colors cursor-pointer ${
                                userAnswer === opt
                                  ? 'bg-blue-600 text-white border-blue-600'
                                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-blue-500'
                              }`}
                            >
                              <InlineMathText text={opt} />
                            </button>
                          ))}
                        </div>
                      ) : q.type === 'true_false' ? (
                        <div className="flex gap-2">
                          {['true', 'false'].map((val) => (
                            <button
                              key={val}
                              type="button"
                              onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: val }))}
                              className={`px-4 py-2 rounded-lg text-xs font-medium capitalize border cursor-pointer ${
                                userAnswer === val
                                  ? 'bg-blue-600 text-white border-blue-600'
                                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                              }`}
                            >
                              {val}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <input
                          type="text"
                          value={typeof userAnswer === 'string' ? userAnswer : ''}
                          onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                          placeholder={q.type === 'numerical' ? 'Enter numeric value...' : 'Enter your answer...'}
                          className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm"
                        />
                      )}

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setRevealed((prev) => ({ ...prev, [q.id]: true }))}
                          className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
                        >
                          Check Answer
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowHint((prev) => ({ ...prev, [q.id]: !prev[q.id] }))}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                        >
                          <HelpCircle className="w-3.5 h-3.5" />
                          <span>{showHint[q.id] ? 'Hide Hint' : 'Show Hint'}</span>
                        </button>
                      </div>

                      {showHint[q.id] && (
                        <div className="text-xs text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/40 p-3 rounded-lg">
                          Hint: <InlineMathText text={q.hint} />
                        </div>
                      )}

                      {isRevealed && evalRes && (
                        <div
                          className={`p-3 rounded-lg text-xs space-y-1.5 border ${
                            evalRes.isCorrect
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                              : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                          }`}
                        >
                          <div className="font-semibold">
                            {evalRes.isCorrect ? 'Correct' : 'Review Needed'} · <InlineMathText text={evalRes.feedback} />
                          </div>
                          <SafeRichText content={q.explanation} />
                          {q.incorrectReasons && q.incorrectReasons.length > 0 && (
                            <ul className="list-disc pl-4 space-y-0.5 text-[11px] opacity-90 pt-1">
                              {q.incorrectReasons.map((r, ri) => (
                                <li key={ri}><InlineMathText text={r} /></li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </LessonSection>
          </div>

          {/* ================= PHASE 5: KNOWLEDGE RETENTION ================= */}
          <div id="phase-5" className="space-y-5 scroll-mt-20">
            <PhaseHeader
              phaseNumber="Phase 5"
              levelBadge="Mastery · Long-Term Retention"
              colorToken="teal"
              title="Knowledge Retention"
              subtitle="Expandable active recall prompts, teach-back feedback, rich memory tricks, and quick revision summary"
            />

            {/* 5A. Active Recall & Teach-Back */}
            <LessonSection title="A. Active Recall & Teach-Back" sectionKey="p5a" collapsed={collapsed} onToggle={toggleSection}>
              <div className="space-y-4">
                <div className="space-y-2.5">
                  {lesson.activeRecall.questions.map((ar, i) => {
                    const isOpen = Boolean(recallRevealed[i]);
                    return (
                      <div key={i} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <div className="font-medium text-sm text-slate-950 dark:text-white">
                            {i + 1}. <InlineMathText text={ar.prompt} />
                          </div>
                          <button
                            type="button"
                            onClick={() => setRecallRevealed((p) => ({ ...p, [i]: !isOpen }))}
                            className="px-3 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium shrink-0 cursor-pointer"
                          >
                            {isOpen ? 'Hide Answer' : 'Show Answer'}
                          </button>
                        </div>

                        {isOpen && (
                          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5 text-xs">
                            {ar.answer && (
                              <p className="text-slate-800 dark:text-slate-200 text-xs sm:text-sm">
                                <InlineMathText text={ar.answer} />
                              </p>
                            )}
                            {ar.example && (
                              <p className="text-slate-600 dark:text-slate-400">
                                <span className="font-semibold">Example:</span> <InlineMathText text={ar.example} />
                              </p>
                            )}
                            <p className="text-slate-500">
                              <span className="font-semibold">Key points:</span> <InlineMathText text={ar.idealKeyPoints.join(' · ')} />
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="space-y-2 pt-2">
                  <div className="text-sm font-semibold">
                    Teach-Back Challenge: <InlineMathText text={lesson.activeRecall.teachBackPrompt} />
                  </div>
                  <textarea
                    rows={3}
                    value={teachBack}
                    onChange={(e) => setTeachBack(e.target.value)}
                    placeholder="Write your explanation in your own simple words..."
                    className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm"
                  />
                  <button
                    type="button"
                    disabled={!teachBack.trim() || teachBackLoading}
                    onClick={handleTeachBackEval}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{teachBackLoading ? 'Evaluating...' : 'Get Supportive Feedback'}</span>
                  </button>
                </div>

                {teachBackFeedback && (
                  <div className="p-4 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900 space-y-2 text-xs sm:text-sm">
                    <div className="font-semibold text-indigo-800 dark:text-indigo-300">
                      Clarity: {teachBackFeedback.clarityRating}
                    </div>
                    <div>
                      <span className="font-semibold">Strengths:</span>{' '}
                      <InlineMathText text={teachBackFeedback.strengths.join(' ')} />
                    </div>
                    <div>
                      <span className="font-semibold">Next polish:</span>{' '}
                      <InlineMathText text={teachBackFeedback.improvements.join(' ')} />
                    </div>
                    <SafeRichText content={teachBackFeedback.modelGuidance} />
                    <p className="text-slate-600 dark:text-slate-400">
                      <InlineMathText text={teachBackFeedback.encouragement} />
                    </p>
                  </div>
                )}
              </div>
            </LessonSection>

            {/* 5B. Memory Techniques */}
            <LessonSection
              title="B. Memory Techniques & Confusion Prevention"
              sectionKey="p5b"
              collapsed={collapsed}
              onToggle={toggleSection}
              onRegenerate={() => void handleRegenerateSection('memoryTechniques')}
              regenerating={regenLoading.memoryTechniques}
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs sm:text-sm">
                {[
                  { label: 'Mnemonics', items: lesson.memoryTechniques.mnemonics },
                  { label: 'Visual Memory Tricks', items: lesson.memoryTechniques.visualTricks || [] },
                  { label: 'Analogies', items: lesson.memoryTechniques.analogies || [] },
                  { label: 'Formula Tricks', items: lesson.memoryTechniques.formulaTricks || [] },
                  { label: 'Keyword Associations', items: lesson.memoryTechniques.keywordAssociations || [] },
                  { label: 'Confusion Prevention', items: lesson.memoryTechniques.confusionTricks || [] },
                ]
                  .filter((g) => g.items.length > 0)
                  .map((group) => (
                    <div key={group.label} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
                      <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">{group.label}</div>
                      {group.items.map((item, idx) => (
                        <p key={idx} className="text-xs text-slate-700 dark:text-slate-300">
                          <InlineMathText text={item} />
                        </p>
                      ))}
                    </div>
                  ))}
              </div>
            </LessonSection>

            {/* 5C. Quick Revision Summary */}
            <LessonSection title="C. Quick Revision Summary" sectionKey="p5c" collapsed={collapsed} onToggle={toggleSection}>
              <div className="space-y-4">
                <ul className="space-y-1.5 list-disc pl-5 text-sm text-slate-800 dark:text-slate-200">
                  {lesson.quickRevisionSummary.map((item, i) => (
                    <li key={i}><InlineMathText text={item} /></li>
                  ))}
                </ul>

                {lesson.revisionSummary && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    {lesson.revisionSummary.keyTerms.length > 0 && (
                      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                        <div className="font-semibold text-blue-600 dark:text-sky-400 mb-1">Key Terms</div>
                        <p className="text-slate-700 dark:text-slate-300">
                          {lesson.revisionSummary.keyTerms.join(' · ')}
                        </p>
                      </div>
                    )}
                    {lesson.revisionSummary.importantFormulas.length > 0 && (
                      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                        <div className="font-semibold text-indigo-600 dark:text-indigo-400 mb-1">Important Formulas</div>
                        {lesson.revisionSummary.importantFormulas.map((f, idx) => (
                          <div key={idx}><InlineMathText text={f} /></div>
                        ))}
                      </div>
                    )}
                    {lesson.revisionSummary.importantLogic.length > 0 && (
                      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                        <div className="font-semibold text-slate-700 dark:text-slate-300 mb-1">Core Logic Flow</div>
                        {lesson.revisionSummary.importantLogic.map((l, idx) => (
                          <div key={idx}><InlineMathText text={l} /></div>
                        ))}
                      </div>
                    )}
                    {lesson.revisionSummary.mistakesToRemember.length > 0 && (
                      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                        <div className="font-semibold text-red-600 dark:text-red-400 mb-1">Common Traps to Avoid</div>
                        {lesson.revisionSummary.mistakesToRemember.map((m, idx) => (
                          <div key={idx}><InlineMathText text={m} /></div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </LessonSection>
          </div>

          {/* Grounded Web Sources & Attribution Footer */}
          {(lesson.groundingNote || (lesson.sources && lesson.sources.length > 0)) && (
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                <Globe className="w-4 h-4 text-blue-600 dark:text-sky-400" />
                <span>Reference &amp; Grounding Information</span>
              </div>
              {lesson.groundingNote && (
                <p className="text-xs text-slate-600 dark:text-slate-400">{lesson.groundingNote}</p>
              )}
              {lesson.sources && lesson.sources.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {lesson.sources.map((src) => (
                    <a
                      key={src.url}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-blue-500 flex items-center justify-between gap-2 text-xs transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-slate-900 dark:text-white truncate">{src.title}</div>
                        <div className="text-[11px] text-slate-500 truncate">{src.domain || src.url}</div>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400 shrink-0" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const PhaseHeader: React.FC<{
  phaseNumber: string;
  title: string;
  subtitle: string;
  levelBadge?: string;
  colorToken?: SemanticColorToken;
}> = ({ phaseNumber, title, subtitle, levelBadge, colorToken = 'blue' }) => {
  const style = resolveSemanticColor(colorToken);
  return (
    <div className="px-4 pt-4 pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="text-xs font-mono font-semibold uppercase tracking-wider text-blue-600 dark:text-sky-400">
          {phaseNumber}
        </span>
        <h3 className="font-display text-lg font-bold text-slate-950 dark:text-white">{title}</h3>
        {levelBadge && (
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${style.badgeCls}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${style.dotCls}`} aria-hidden="true" />
            <span>{levelBadge}</span>
          </span>
        )}
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
    </div>
  );
};

interface LessonSectionProps {
  title: string;
  sectionKey: string;
  collapsed: Record<string, boolean>;
  onToggle: (key: string) => void;
  onRegenerate?: () => void;
  regenerating?: boolean;
  children: React.ReactNode;
}

const LessonSection: React.FC<LessonSectionProps> = ({
  title,
  sectionKey,
  collapsed,
  onToggle,
  onRegenerate,
  regenerating,
  children,
}) => {
  const isCollapsed = Boolean(collapsed[sectionKey]);
  return (
    <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
      <div className="px-6 py-4 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onToggle(sectionKey)}
          aria-expanded={!isCollapsed}
          className="flex-1 flex items-center justify-between text-left hover:opacity-80 transition-opacity cursor-pointer"
        >
          <span className="font-display font-semibold text-base text-slate-950 dark:text-white">{title}</span>
          {isCollapsed ? (
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
          ) : (
            <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
          )}
        </button>
        {onRegenerate && (
          <button
            type="button"
            disabled={regenerating}
            onClick={onRegenerate}
            title="Regenerate only this section"
            className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-xs text-slate-600 dark:text-slate-300 inline-flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3 h-3 ${regenerating ? 'animate-spin' : ''}`} />
            <span>{regenerating ? 'Updating...' : 'Regenerate'}</span>
          </button>
        )}
      </div>
      {!isCollapsed && <div className="px-6 pb-6 pt-1">{children}</div>}
    </section>
  );
};
