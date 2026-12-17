import React, { useState } from 'react';
import { Briefcase, ChevronDown, ChevronUp, Loader2, Send } from 'lucide-react';
import { INTERVIEW_ROLES } from '../data/curriculum';
import { InterviewQA } from '../types/aica';
import { InlineMathText, SafeRichText } from '../components/MathText';

const STARTER_INTERVIEW_QA: Record<string, InterviewQA[]> = {
  'AI Engineer': [
    {
      level: 'Beginner',
      question: 'What is Retrieval-Augmented Generation (RAG), and why use it instead of retraining an LLM?',
      answer: 'RAG retrieves relevant facts from external documents at query time and supplies them to the LLM as context, avoiding expensive retraining and reducing stale knowledge.',
      reasoning: 'Interviewers test practical architecture intuition over buzzwords.',
      followUp: 'What happens if the retriever fetches irrelevant chunks?',
    },
    {
      level: 'Intermediate',
      question: 'How would you evaluate whether a prompt change improved an AI feature?',
      answer: 'Run a golden evaluation set of diverse test inputs before and after the change, checking accuracy, format validity, latency, and edge-case failure rates.',
      reasoning: 'Shows engineering rigor beyond eyeballing one or two chat responses.',
      followUp: 'How do you guard against prompt injection in user-supplied documents?',
    },
  ],
  'Python Developer': [
    {
      level: 'Beginner',
      question: 'What is the difference between a list and a tuple in Python, and when do you prefer each?',
      answer: 'Lists are mutable (can change size/items), whereas tuples are immutable. Use tuples for fixed records or dictionary keys, and lists for dynamic collections.',
      reasoning: 'Tests data structure mutability and memory/safety awareness.',
      followUp: 'Why can a tuple be a dictionary key while a list cannot?',
    },
  ],
};

export const InterviewPrepView: React.FC = () => {
  const [role, setRole] = useState<string>(INTERVIEW_ROLES[0]);
  const [topic, setTopic] = useState('Core Fundamentals & System Thinking');
  const [difficulty, setDifficulty] = useState('Beginner');
  const [questions, setQuestions] = useState<InterviewQA[]>(STARTER_INTERVIEW_QA['AI Engineer']);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [openModel, setOpenModel] = useState<Record<number, boolean>>({});

  // Mock Interview Evaluation
  const [activeIdx, setActiveIdx] = useState(0);
  const [userDraft, setUserDraft] = useState('');
  const [evalLoading, setEvalLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    clarityRating: string;
    strengths: string[];
    improvements: string[];
    modelGuidance: string;
    encouragement: string;
  } | null>(null);

  const loadRoleQuestions = async () => {
    setLoading(true);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const res = await fetch('/api/ai/interview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role, topic, difficulty }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.message || 'Unable to generate interview questions.');
        return;
      }
      setQuestions(data.questions || []);
      setActiveIdx(0);
      setOpenModel({});
    } catch {
      setErrorMsg('Network error reaching AI service.');
    } finally {
      setLoading(false);
    }
  };

  const evaluateMockAnswer = async () => {
    const currentQ = questions[activeIdx];
    if (!currentQ || !userDraft.trim()) return;
    setEvalLoading(true);
    try {
      const res = await fetch('/api/ai/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'interview',
          prompt: currentQ.question,
          userAnswer: userDraft.trim(),
          context: `${role} (${difficulty})`,
        }),
      });
      const data = await res.json();
      if (res.ok && data.feedback) {
        setFeedback(data.feedback);
      } else {
        setErrorMsg(data.message || 'Could not evaluate answer.');
      }
    } catch {
      setErrorMsg('Network error evaluating mock answer.');
    } finally {
      setEvalLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
              Interview Preparation
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Role-based conceptual &amp; scenario preparation with mock answer guidance.
            </p>
          </div>
          <Briefcase className="w-6 h-6 text-indigo-500 shrink-0" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="block text-xs">
            <span className="text-slate-500">Target Role</span>
            <select
              value={role}
              onChange={(e) => {
                setRole(e.target.value);
                if (STARTER_INTERVIEW_QA[e.target.value]) {
                  setQuestions(STARTER_INTERVIEW_QA[e.target.value]);
                  setActiveIdx(0);
                }
              }}
              className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm"
            >
              {INTERVIEW_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </label>
          <label className="block text-xs">
            <span className="text-slate-500">Focus Topic</span>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm"
            />
          </label>
          <label className="block text-xs">
            <span className="text-slate-500">Level</span>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm"
            >
              <option value="Beginner">Beginner / Fresher</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </label>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Note: AI interview feedback is educational study guidance, not an official hiring assessment.
          </span>
          <button
            type="button"
            disabled={loading}
            onClick={loadRoleQuestions}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-2 shrink-0 cursor-pointer"
          >
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Generate Role Questions</span>
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200">
            {errorMsg}
          </div>
        )}
      </div>

      {/* Mock Interview Practice Box */}
      {questions[activeIdx] && (
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
            Mock Interview Simulator · Question {activeIdx + 1} of {questions.length}
          </div>
          <h2 className="font-display text-lg font-semibold text-slate-950 dark:text-white">
            <InlineMathText text={questions[activeIdx].question} />
          </h2>
          <textarea
            rows={4}
            value={userDraft}
            onChange={(e) => setUserDraft(e.target.value)}
            placeholder="Explain your answer clearly as if speaking to an interviewer..."
            className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!userDraft.trim() || evalLoading}
              onClick={evaluateMockAnswer}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{evalLoading ? 'Evaluating...' : 'Get AI Guidance'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveIdx((p) => (p + 1) % questions.length);
                setUserDraft('');
                setFeedback(null);
              }}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
            >
              Next Question
            </button>
          </div>

          {feedback && (
            <div className="p-5 rounded-xl bg-blue-50/70 dark:bg-blue-950/25 border border-blue-200 dark:border-blue-800/70 space-y-3 text-xs sm:text-sm leading-relaxed">
              <div className="font-semibold text-blue-700 dark:text-sky-300">
                Guidance Rating: {feedback.clarityRating} (Study Guidance Only)
              </div>
              <div className="p-3 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-800/60">
                <span className="font-semibold text-emerald-800 dark:text-emerald-300">What worked well:</span>{' '}
                <InlineMathText text={feedback.strengths.join(' ')} />
              </div>
              <div className="p-3 rounded-lg bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/60">
                <span className="font-semibold text-amber-800 dark:text-amber-300">Suggested improvements:</span>{' '}
                <InlineMathText text={feedback.improvements.join(' ')} />
              </div>
              <div className="p-3.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div className="font-semibold mb-1.5 text-slate-900 dark:text-white">Model framing:</div>
                <SafeRichText content={feedback.modelGuidance} />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Question Bank List */}
      <div className="space-y-3">
        {questions.map((iq, idx) => {
          const isOpen = Boolean(openModel[idx]);
          return (
            <div
              key={idx}
              className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                <span>{iq.level} · {role}</span>
                <button
                  type="button"
                  onClick={() => {
                    setActiveIdx(idx);
                    setFeedback(null);
                  }}
                  className="text-blue-600 dark:text-sky-400 hover:underline cursor-pointer"
                >
                  Practice This in Mock Mode
                </button>
              </div>
              <div className="font-semibold text-sm sm:text-base text-slate-950 dark:text-white leading-relaxed">
                <InlineMathText text={iq.question} />
              </div>
              <button
                type="button"
                onClick={() => setOpenModel((p) => ({ ...p, [idx]: !p[idx] }))}
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 inline-flex items-center gap-1 cursor-pointer"
              >
                <span>{isOpen ? 'Hide Model Answer' : 'Reveal Model Answer & Reasoning'}</span>
                {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
              {isOpen && (
                <div className="pt-3 space-y-3 text-xs sm:text-sm text-slate-700 dark:text-slate-300 border-t border-slate-100 dark:border-slate-800 leading-relaxed">
                  <div>
                    <div className="font-semibold mb-1 text-slate-900 dark:text-white">Answer:</div>
                    <SafeRichText content={iq.answer} />
                  </div>
                  <p>
                    <span className="font-semibold">Why interviewers ask this:</span>{' '}
                    <InlineMathText text={iq.reasoning} />
                  </p>
                  <p className="text-blue-600 dark:text-sky-400">
                    Follow-up: <InlineMathText text={iq.followUp} />
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
