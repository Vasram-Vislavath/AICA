import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Brain,
  Code2,
  Compass,
  FileText,
  GraduationCap,
  Layers,
  MessageSquare,
  Search,
  Sliders,
  Target,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { BommaMascot } from '../components/BommaMascot';
import { NeuralUniverseCanvas } from '../components/NeuralUniverseCanvas';
import { HERO_SUGGESTED_CONCEPTS, SUBJECT_CATEGORIES } from '../data/curriculum';
import { BommaMood, NavRoute } from '../types/aica';

interface LandingPageProps {
  reducedMotion: boolean;
  onStartLearning: (query?: string) => void;
  onNavigate: (route: NavRoute) => void;
  onOpenBomma: () => void;
}

const DEMO_TABS = [
  {
    id: 'intuition',
    label: '1. Simple Intuition',
    title: "Bayes' Theorem Without Jargon",
    body: 'Instead of memorizing a fraction, think of shrinking your world to only the moments where a clue actually appeared—and measuring how often the real cause produced that clue.',
    example: 'Example: Seeing dark clouds updates your morning rain estimate from 20% to 75%.',
  },
  {
    id: 'visual',
    label: '2. Visual Flow',
    title: 'Prior × Likelihood ÷ Evidence',
    body: 'Start with what you believed before the clue (Prior), scale it by how well the clue matches (Likelihood), then normalize across all ways the clue could happen (Evidence).',
    example: 'Interactive sliders in Visual Lab let you test false-positive rates live.',
  },
  {
    id: 'practice',
    label: '3. Active Recall',
    title: 'Verify Before Moving On',
    body: 'Every AICA lesson hides practice answers by default, gives targeted hints, explains why wrong choices fail, and schedules 1-day, 3-day, and 7-day revision automatically.',
    example: 'Supports MCQ, Multiple-Select, Numerical tolerance, and Teach-Back evaluation.',
  },
];

const FAQS = [
  {
    q: 'Do I need an account or database setup to try AICA?',
    a: 'No. AICA runs immediately in Guest Mode using your browser storage for notes, flashcards, history, and progress. Optional Supabase cloud sync can be enabled anytime via environment variables.',
  },
  {
    q: 'Can I learn in Telugu or English with Telugu explanations?',
    a: 'Yes. Both the Universal Concept Learning Engine and Bomma AI support Simple English, Telugu, and English with occasional Telugu explanations.',
  },
  {
    q: 'Are competitive exam questions official previous-year papers?',
    a: 'No AI-generated question is ever labeled as an official PYQ. AICA clearly marks generated practice as AI-generated and lets you upload your own question papers for study.',
  },
  {
    q: 'How does AICA protect my privacy and API keys?',
    a: 'All Gemini AI requests happen strictly on the backend server. No API keys are stored in browser localStorage or sent to frontend code.',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  reducedMotion,
  onStartLearning,
  onNavigate,
  onOpenBomma,
}) => {
  const [searchText, setSearchText] = useState('');
  const [activeDemo, setActiveDemo] = useState(DEMO_TABS[0].id);
  const [bommaPreviewMood, setBommaPreviewMood] = useState<BommaMood>('greeting');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [labImgFailed, setLabImgFailed] = useState(false);

  const currentDemo = DEMO_TABS.find((t) => t.id === activeDemo) ?? DEMO_TABS[0];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStartLearning(searchText.trim() || HERO_SUGGESTED_CONCEPTS[0]);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#070B16] text-slate-900 dark:text-slate-100">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 dark:border-slate-800/80 aica-grid-bg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
              <div className="text-xs font-medium tracking-wide text-blue-600 dark:text-sky-400">
                AICA — Artificial Intelligence Concept Academy · Understand Everything. Memorize Less.
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-tight leading-[1.08] text-balance text-slate-950 dark:text-white">
                Don&apos;t Just Learn. Understand.
              </h1>

              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
                Learn any concept from scratch with simple explanations, real-world examples, interactive visuals, practical exercises, and Bomma—your personal AI learning companion.
              </p>

              {/* Large Concept Search Field */}
              <form onSubmit={handleSearchSubmit} className="w-full max-w-2xl">
                <div className="flex flex-col sm:flex-row gap-2.5 p-2 rounded-2xl bg-white dark:bg-slate-900/95 border border-slate-200 dark:border-slate-800 shadow-lg">
                  <div className="flex items-center gap-3 flex-1 px-3">
                    <Search className="w-5 h-5 text-blue-600 dark:text-sky-400 shrink-0" />
                    <input
                      type="text"
                      value={searchText}
                      onChange={(e) => setSearchText(e.target.value)}
                      placeholder="Enter any topic, formula, or question (e.g., Probability, SQL Joins, Neural Networks)..."
                      aria-label="Search any concept to learn"
                      className="w-full py-2.5 bg-transparent text-sm sm:text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Start Learning</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>

              {/* Suggested Examples */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mr-1">
                  Try asking:
                </span>
                {HERO_SUGGESTED_CONCEPTS.map((example) => (
                  <button
                    key={example}
                    type="button"
                    onClick={() => onStartLearning(example)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-blue-500 hover:text-blue-600 dark:hover:text-sky-400 transition-colors cursor-pointer"
                  >
                    {example}
                  </button>
                ))}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onOpenBomma}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Meet Bomma</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('subjects')}
                  className="px-5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:border-blue-500 text-slate-800 dark:text-slate-100 text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Compass className="w-4 h-4" />
                  <span>Explore Subjects</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard')}
                  className="px-4 py-2.5 text-sm font-medium text-blue-600 dark:text-sky-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Open Student Dashboard
                </button>
              </div>
            </div>

            {/* 3D Educational Illustration & Floating Concept Cards */}
            <div className="lg:col-span-5 flex flex-col">
              <div className="relative flex-1 min-h-[360px] rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-950 overflow-hidden shadow-xl">
                {!heroImgFailed && (
                  <img
                    src="/src/assets/images/hero_learning_universe_1797425886660.jpg"
                    alt="AICA futuristic educational observatory with geometric polyhedra"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="absolute inset-0 w-full h-full object-cover opacity-45"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/55 to-slate-950/30" />

                {/* Interactive Procedural 3D Neural Polyhedron */}
                <div className="relative z-10 h-64 sm:h-72 w-full">
                  <NeuralUniverseCanvas reducedMotion={reducedMotion} />
                </div>

                {/* Floating Concept Preview Cards */}
                <div className="relative z-10 p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => onStartLearning('Explain probability')}
                    className="text-left p-3.5 rounded-xl bg-slate-900/90 border border-slate-700/80 hover:border-sky-400 transition-colors cursor-pointer"
                  >
                    <div className="text-xs text-sky-400 font-medium">Mathematics · Interactive</div>
                    <div className="text-sm font-semibold text-white mt-0.5">Bayes&apos; Theorem &amp; Odds</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartLearning('What is artificial intelligence?')}
                    className="text-left p-3.5 rounded-xl bg-slate-900/90 border border-slate-700/80 hover:border-indigo-400 transition-colors cursor-pointer"
                  >
                    <div className="text-xs text-indigo-300 font-medium">AI Foundations · 15 Steps</div>
                    <div className="text-sm font-semibold text-white mt-0.5">How Machines Learn Patterns</div>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How AICA Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-b border-slate-200 dark:border-slate-800/80">
        <div className="max-w-2xl mb-10">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white">
            How AICA Works
          </h2>
          <p className="mt-2 text-slate-600 dark:text-slate-400">
            Every concept moves from everyday intuition to practical mastery in four connected stages.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              step: '01. Ask Anything',
              title: 'Choose Topic & Preferences',
              desc: 'Pick your level, goal, depth, and language (Simple English, Telugu, or mixed).',
              icon: Search,
            },
            {
              step: '02. Build Intuition',
              title: '15-Section Structured Lesson',
              desc: 'Start with prerequisites, analogies, and the What/Why/Where/When/How breakdown.',
              icon: BookOpen,
            },
            {
              step: '03. See & Experiment',
              title: 'Visual Labs & Coding Sandbox',
              desc: 'Adjust live sliders for math equations, algorithms, circuits, and Python/JS code.',
              icon: Sliders,
            },
            {
              step: '04. Retain Long-Term',
              title: 'Practice, Recall & Revision',
              desc: 'Test yourself with hidden-answer quizzes, flashcards, and spaced revision schedules.',
              icon: Target,
            },
          ].map((item) => (
            <div
              key={item.step}
              className="aica-card-3d p-6 rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800"
            >
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-mono font-medium text-blue-600 dark:text-sky-400">
                  {item.step}
                </span>
                <item.icon className="w-5 h-5 text-indigo-500" />
              </div>
              <h3 className="font-display text-lg font-semibold text-slate-950 dark:text-white">
                {item.title}
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive Learning Demonstration */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-b border-slate-200 dark:border-slate-800/80">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-4">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white">
              Interactive Learning Demonstration
            </h2>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              See how AICA transforms dense technical terms into clear, visual, testable knowledge. Click a stage below to inspect the structure.
            </p>
            <div className="flex flex-col gap-2 pt-2">
              {DEMO_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveDemo(tab.id)}
                  className={`p-3.5 rounded-xl text-left text-sm font-medium border transition-colors cursor-pointer ${
                    activeDemo === tab.id
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-blue-500'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
            <div className="text-xs font-medium text-blue-600 dark:text-sky-400">
              Live Methodology Preview · {currentDemo.label}
            </div>
            <h3 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
              {currentDemo.title}
            </h3>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
              {currentDemo.body}
            </p>
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-300">
              {currentDemo.example}
            </div>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => onStartLearning('Explain probability')}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors cursor-pointer"
              >
                Open Full Probability Lesson
              </button>
              <button
                type="button"
                onClick={() => onNavigate('visual-lab')}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:border-blue-500 text-sm font-medium transition-colors cursor-pointer"
              >
                Try Visual Learning Lab
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Main Platform Features & Popular Subject Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-b border-slate-200 dark:border-slate-800/80">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white">
              Complete Learning Workspace
            </h2>
            <p className="mt-2 text-slate-600 dark:text-slate-400">
              Every tool an engineering student or self-learner needs in one unified academy.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('subjects')}
            className="text-sm font-medium text-blue-600 dark:text-sky-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Browse All 6 Subject Domains
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mb-14">
          {[
            { title: 'Universal Concept Engine', desc: '15-section structured lessons plus a 16-section Mathematical Engine with KaTeX formulas.', route: 'learn' as NavRoute, icon: Brain },
            { title: 'Visual Learning Lab', desc: '12 interactive mathematical, algorithmic, and digital logic simulations backed by real calculations.', route: 'visual-lab' as NavRoute, icon: Sliders },
            { title: 'Practice & GATE Prep', desc: 'MCQ, MSQ, Numerical, and Mock Tests clearly separating AI-generated practice from uploaded papers.', route: 'practice' as NavRoute, icon: Target },
            { title: 'Interview Preparation', desc: 'Role-based practice for AI, ML, Data Science, Python, Software, and ECE roles.', route: 'interview' as NavRoute, icon: GraduationCap },
            { title: 'Beginner Coding Lab', desc: 'Safe in-browser JavaScript execution with test cases plus AI line-by-line review for Python & JS.', route: 'coding-lab' as NavRoute, icon: Code2 },
            { title: 'Notes, Flashcards & Revision', desc: 'Spaced repetition flashcards, 1/3/7/14/30-day revision plans, and exportable Markdown notes.', route: 'flashcards' as NavRoute, icon: Layers },
          ].map((feat) => (
            <button
              key={feat.title}
              type="button"
              onClick={() => onNavigate(feat.route)}
              className="aica-card-3d text-left p-6 rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 hover:border-blue-500 transition-colors cursor-pointer"
            >
              <feat.icon className="w-5 h-5 text-blue-600 dark:text-sky-400 mb-3" />
              <h3 className="font-display text-lg font-semibold text-slate-950 dark:text-white">
                {feat.title}
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {feat.desc}
              </p>
            </button>
          ))}
        </div>

        {/* Popular Subject Categories */}
        <h3 className="font-display text-xl font-bold text-slate-950 dark:text-white mb-5">
          Popular Subject Categories
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {SUBJECT_CATEGORIES.map((cat) => (
            <div
              key={cat.id}
              className="p-5 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <h4 className="font-display font-semibold text-slate-950 dark:text-white">
                  {cat.name}
                </h4>
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                  {cat.topics.length} topics
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mb-3">
                {cat.description}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {cat.topics.slice(0, 4).map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => onStartLearning(topic)}
                    className="text-xs px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-blue-600 hover:text-white transition-colors cursor-pointer"
                  >
                    {topic}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Meet Bomma + Visual Learning Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-b border-slate-200 dark:border-slate-800/80">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          {/* Meet Bomma */}
          <div className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-6">
            <div className="flex items-center gap-5">
              <BommaMascot mood={bommaPreviewMood} size={96} reducedMotion={reducedMotion} />
              <div>
                <div className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                  Your Personal AI Companion
                </div>
                <h2 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
                  Meet Bomma
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Patient, curious, and always non-judgmental—ready for small doubts, math steps, code explanations, or Telugu clarifications.
                </p>
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                Preview Bomma&apos;s expressions:
              </div>
              <div className="flex flex-wrap gap-2">
                {(['greeting', 'listening', 'thinking', 'explaining', 'celebrating', 'encouraging'] as BommaMood[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setBommaPreviewMood(m)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize border transition-colors cursor-pointer ${
                      bommaPreviewMood === m
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenBomma}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Chat with Bomma Now</span>
            </button>
          </div>

          {/* Visual Learning Example */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col">
            <div className="relative h-56 bg-slate-900">
              {!labImgFailed ? (
                <img
                  src="/src/assets/images/concept_visual_lab_1797425887304.jpg"
                  alt="Isometric scientific visual learning lenses and wave diagrams"
                  referrerPolicy="no-referrer"
                  onError={() => setLabImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-400">
                  <Sliders className="w-10 h-10" />
                </div>
              )}
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
              <div>
                <div className="text-xs font-medium text-blue-600 dark:text-sky-400">
                  Real Mathematical &amp; Algorithmic Logic
                </div>
                <h3 className="font-display text-xl font-bold text-slate-950 dark:text-white mt-1">
                  Visual Learning Lab
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5">
                  Drag sliders to watch quadratic roots shift, normal curves widen, gradient descent step toward a minimum, or bubble sort swap elements step by step.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('visual-lab')}
                className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:border-blue-500 text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer self-start"
              >
                <span>Explore 12 Visual Labs</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white text-center mb-8">
          Frequently Asked Questions
        </h2>
        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={item.q}
                className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-medium text-slate-950 dark:text-white cursor-pointer"
                >
                  <span>{item.q}</span>
                  {isOpen ? <ChevronUp className="w-4 h-4 shrink-0" /> : <ChevronDown className="w-4 h-4 shrink-0" />}
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Final Call to Action */}
        <div className="mt-14 p-8 rounded-2xl bg-slate-900 dark:bg-slate-900/90 border border-slate-800 text-center space-y-4">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Ready to Understand Concepts From First Principles?
          </h2>
          <p className="text-slate-300 max-w-xl mx-auto text-sm sm:text-base">
            Start in Guest Mode right away—no sign-up barrier. Search any topic or build a personalized learning path.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onStartLearning('What is artificial intelligence?')}
              className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors cursor-pointer"
            >
              Start Your First Lesson
            </button>
            <button
              type="button"
              onClick={() => onNavigate('learning-paths')}
              className="px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-sm font-medium transition-colors cursor-pointer"
            >
              Create Learning Path
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div>
            AICA — Artificial Intelligence Concept Academy · Open Engineering Portfolio Project
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button type="button" onClick={() => onNavigate('about')} className="hover:text-blue-600 dark:hover:text-sky-400 cursor-pointer">
              About AICA
            </button>
            <button type="button" onClick={() => onNavigate('privacy')} className="hover:text-blue-600 dark:hover:text-sky-400 cursor-pointer">
              Privacy Policy
            </button>
            <button type="button" onClick={() => onNavigate('terms')} className="hover:text-blue-600 dark:hover:text-sky-400 cursor-pointer">
              Terms of Use
            </button>
            <button type="button" onClick={() => onNavigate('settings')} className="hover:text-blue-600 dark:hover:text-sky-400 flex items-center gap-1 cursor-pointer">
              <FileText className="w-3.5 h-3.5" />
              <span>Settings &amp; Data</span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
