import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, HelpCircle, Loader2, RefreshCw, Target, XCircle } from 'lucide-react';
import { PracticeAttempt, PracticeQuestion } from '../types/aica';
import { SUBJECT_CATEGORIES } from '../data/curriculum';
import { STARTER_PRACTICE_BANK } from '../data/seedLessons';
import { InlineMathText, SafeRichText } from '../components/MathText';
import {
  evaluatePracticeAnswer,
  QuestionEvaluation,
  SubmittedAnswer,
  summarizePracticeResults,
} from '../utils/practiceScoring';

interface PracticeArenaViewProps {
  onRecordAttempt: (attempt: PracticeAttempt) => void;
  onLearnTopic: (topic: string) => void;
}

export const PracticeArenaView: React.FC<PracticeArenaViewProps> = ({
  onRecordAttempt,
  onLearnTopic,
}) => {
  const [subject, setSubject] = useState(SUBJECT_CATEGORIES[1].name);
  const [topic, setTopic] = useState('Probability & Machine Learning');
  const [difficulty, setDifficulty] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Beginner');
  const [questionType, setQuestionType] = useState('Mixed');
  const [count, setCount] = useState(5);
  const [timedMode, setTimedMode] = useState(false);

  const [questions, setQuestions] = useState<PracticeQuestion[]>(STARTER_PRACTICE_BANK.slice(0, 5));
  const [answers, setAnswers] = useState<Record<string, SubmittedAnswer>>({});
  const [hintsShown, setHintsShown] = useState<Record<string, boolean>>({});
  const [evaluations, setEvaluations] = useState<QuestionEvaluation[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [startTime, setStartTime] = useState<number>(Date.now());
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (evaluations) return;
    const t = setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);
    return () => clearInterval(t);
  }, [startTime, evaluations]);

  const generateNewSet = async () => {
    setLoading(true);
    setErrorMsg(null);
    setEvaluations(null);
    setAnswers({});
    setHintsShown({});

    try {
      const res = await fetch('/api/ai/practice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject, topic, difficulty, questionType, count }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.message || 'Unable to generate custom questions right now.');
        return;
      }
      const normalized: PracticeQuestion[] = (data.questions || []).map((q: PracticeQuestion, i: number) => ({
        ...q,
        id: q.id || `ai-pq-${Date.now()}-${i}`,
        correctAnswer:
          q.type === 'msq' && typeof q.correctAnswer === 'string'
            ? (q.correctAnswer.includes('|')
                ? q.correctAnswer.split(/\s*\|\s*/)
                : q.correctAnswer.split(',')
              ).map((s) => s.trim()).filter(Boolean)
            : q.type === 'true_false' && typeof q.correctAnswer === 'string'
              ? q.correctAnswer.toLowerCase() === 'true'
              : q.correctAnswer,
        sourceLabel: 'AI-Generated Practice',
      }));
      setQuestions(normalized);
      setStartTime(Date.now());
      setElapsedSeconds(0);
    } catch {
      setErrorMsg('Network error generating practice questions. You can still practice with the curated starter set.');
    } finally {
      setLoading(false);
    }
  };

  const loadCuratedStarter = () => {
    setQuestions(STARTER_PRACTICE_BANK);
    setAnswers({});
    setHintsShown({});
    setEvaluations(null);
    setErrorMsg(null);
    setStartTime(Date.now());
    setElapsedSeconds(0);
  };

  const handleMsqToggle = (qId: string, option: string) => {
    const prev = Array.isArray(answers[qId]) ? (answers[qId] as string[]) : [];
    const next = prev.includes(option) ? prev.filter((o) => o !== option) : [...prev, option];
    setAnswers((p) => ({ ...p, [qId]: next }));
  };

  const handleSubmitQuiz = () => {
    const evals = questions.map((q) => evaluatePracticeAnswer(q, answers[q.id]));
    setEvaluations(evals);
    const summary = summarizePracticeResults(questions, evals);

    onRecordAttempt({
      id: `pa-${Date.now()}`,
      topic,
      subject,
      totalQuestions: summary.total,
      correctCount: summary.correct,
      accuracy: summary.accuracyPercent,
      durationSeconds: Math.max(1, elapsedSeconds),
      weakTopics: summary.weakTopics,
      incorrectQuestionIds: summary.incorrectIds,
      timestamp: new Date().toISOString(),
    });
  };

  const handleRetryIncorrect = () => {
    if (!evaluations) return;
    const summary = summarizePracticeResults(questions, evaluations);
    const missed = questions.filter((q) => summary.incorrectIds.includes(q.id));
    if (missed.length === 0) return;
    setQuestions(missed);
    setAnswers({});
    setHintsShown({});
    setEvaluations(null);
    setStartTime(Date.now());
    setElapsedSeconds(0);
  };

  const summary = evaluations ? summarizePracticeResults(questions, evaluations) : null;

  return (
    <div className="space-y-6">
      {/* Configurator */}
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
              Practice Arena
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Test conceptual mastery across MCQ, Multiple-Select, Numerical, True/False, and Short Answers.
            </p>
          </div>
          {timedMode && (
            <div className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 font-mono text-sm tabular-nums flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-600 dark:text-sky-400" />
              <span>{Math.floor(elapsedSeconds / 60)}m {String(elapsedSeconds % 60).padStart(2, '0')}s</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <label className="block text-xs">
            <span className="text-slate-500">Subject</span>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm"
            >
              {SUBJECT_CATEGORIES.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
            </select>
          </label>
          <label className="block text-xs">
            <span className="text-slate-500">Topic</span>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm"
            />
          </label>
          <label className="block text-xs">
            <span className="text-slate-500">Difficulty</span>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as typeof difficulty)}
              className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </label>
          <label className="block text-xs">
            <span className="text-slate-500">Question Type</span>
            <select
              value={questionType}
              onChange={(e) => setQuestionType(e.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm"
            >
              <option value="Mixed">Mixed</option>
              <option value="mcq">Multiple Choice (MCQ)</option>
              <option value="msq">Multiple Select (MSQ)</option>
              <option value="numerical">Numerical</option>
              <option value="true_false">True / False</option>
            </select>
          </label>
          <label className="block text-xs">
            <span className="text-slate-500">Questions</span>
            <select
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm"
            >
              {[3, 5, 8, 10].map((n) => <option key={n} value={n}>{n} Questions</option>)}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
            <input
              type="checkbox"
              checked={timedMode}
              onChange={(e) => setTimedMode(e.target.checked)}
            />
            <span>Enable Timed Mode</span>
          </label>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={loadCuratedStarter}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
            >
              Load Curated Starter Set
            </button>
            <button
              type="button"
              disabled={loading || !topic.trim()}
              onClick={generateNewSet}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-2 cursor-pointer"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Target className="w-3.5 h-3.5" />}
              <span>{loading ? 'Generating...' : 'Generate AI Practice Set'}</span>
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
            {errorMsg}
          </div>
        )}
      </div>

      {/* Results Summary Banner */}
      {summary && (
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-medium text-blue-600 dark:text-sky-400">Practice Results</div>
              <h2 className="font-display text-2xl font-bold tabular-nums">
                Score: {summary.correct} / {summary.total} ({summary.accuracyPercent}%)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                Time taken: {elapsedSeconds}s
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {summary.incorrectIds.length > 0 && (
                <button
                  type="button"
                  onClick={handleRetryIncorrect}
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Retry {summary.incorrectIds.length} Incorrect</span>
                </button>
              )}
            </div>
          </div>

          {summary.weakTopics.length > 0 && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-500">Recommended Revision Topics:</span>
              {summary.weakTopics.map((wt) => (
                <button
                  key={wt}
                  type="button"
                  onClick={() => onLearnTopic(wt)}
                  className="px-3 py-1 rounded-lg text-xs bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 cursor-pointer"
                >
                  Review {wt}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Question Cards */}
      <div className="space-y-4">
        {questions.map((q, idx) => {
          const ev = evaluations?.find((e) => e.questionId === q.id);
          const ans = answers[q.id];

          return (
            <div
              key={q.id}
              className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>
                  Question {idx + 1} · {q.topic} · {q.difficulty} · {q.type.toUpperCase()}
                </span>
                <span>{q.sourceLabel || 'AI-Generated Practice'}</span>
              </div>

              <SafeRichText
                content={q.question}
                className="font-medium text-sm sm:text-base text-slate-950 dark:text-white"
              />

              {q.type === 'msq' && q.options ? (
                <div className="space-y-2">
                  <div className="text-xs text-slate-500">Select all that apply:</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt) => {
                      const selected = Array.isArray(ans) && ans.includes(opt);
                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={Boolean(evaluations)}
                          onClick={() => handleMsqToggle(q.id, opt)}
                          className={`p-3 rounded-xl text-left text-xs sm:text-sm border transition-colors cursor-pointer ${
                            selected
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                          }`}
                        >
                          {selected ? '☑ ' : '☐ '}
                          <InlineMathText text={opt} />
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : q.options && q.options.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      disabled={Boolean(evaluations)}
                      onClick={() => setAnswers((p) => ({ ...p, [q.id]: opt }))}
                      className={`p-3 rounded-xl text-left text-xs sm:text-sm border transition-colors cursor-pointer ${
                        ans === opt
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <InlineMathText text={opt} />
                    </button>
                  ))}
                </div>
              ) : q.type === 'true_false' ? (
                <div className="flex gap-2">
                  {[true, false].map((val) => (
                    <button
                      key={String(val)}
                      type="button"
                      disabled={Boolean(evaluations)}
                      onClick={() => setAnswers((p) => ({ ...p, [q.id]: val }))}
                      className={`px-4 py-2 rounded-xl text-xs font-medium border cursor-pointer ${
                        ans === val
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      {val ? 'True' : 'False'}
                    </button>
                  ))}
                </div>
              ) : (
                <input
                  type={q.type === 'numerical' ? 'number' : 'text'}
                  step="any"
                  disabled={Boolean(evaluations)}
                  value={typeof ans === 'string' || typeof ans === 'number' ? String(ans) : ''}
                  onChange={(e) => setAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                  placeholder={q.type === 'numerical' ? 'Enter numeric answer...' : 'Enter your answer...'}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm"
                />
              )}

              <div>
                <button
                  type="button"
                  onClick={() => setHintsShown((p) => ({ ...p, [q.id]: !p[q.id] }))}
                  className="text-xs text-indigo-600 dark:text-indigo-400 inline-flex items-center gap-1 hover:underline cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>{hintsShown[q.id] ? 'Hide Hint' : 'Need a Hint?'}</span>
                </button>
                {hintsShown[q.id] && (
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-950 p-2.5 rounded-lg">
                    Hint: <InlineMathText text={q.hint} />
                  </p>
                )}
              </div>

              {ev && (
                <div
                  className={`p-4 rounded-xl border text-xs sm:text-sm space-y-2 ${
                    ev.isCorrect
                      ? 'bg-emerald-50/80 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                      : 'bg-rose-50/80 dark:bg-rose-950/35 border-rose-200 dark:border-rose-900 text-rose-900 dark:text-rose-200'
                  }`}
                >
                  <div className="font-semibold flex items-center gap-1.5">
                    {ev.isCorrect ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <XCircle className="w-4 h-4 shrink-0" />}
                    <span>
                      {ev.isCorrect ? 'Correct' : 'Incorrect'} — <InlineMathText text={ev.feedback} />
                    </span>
                  </div>
                  <SafeRichText content={q.explanation} />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!evaluations && questions.length > 0 && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleSubmitQuiz}
            className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium cursor-pointer"
          >
            Submit Practice Answers
          </button>
        </div>
      )}
    </div>
  );
};
