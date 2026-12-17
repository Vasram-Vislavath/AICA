import React, { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { CheckSquare, Loader2, Map as MapIcon, RotateCcw, TrendingUp } from 'lucide-react';
import { AicaStore, LearningLevel, LearningPath } from '../types/aica';
import { LEARNING_PATH_PRESETS, SUBJECT_CATEGORIES } from '../data/curriculum';
import { computeStreakDays } from '../utils/safety';
import { addDaysIso, getTodayIsoLocal } from '../utils/spacedRepetition';

/* ─────────────────────────── MY PROGRESS & ANALYTICS ─────────────────────────── */
export const MyProgressView: React.FC<{
  store: AicaStore;
  onResetProgress: () => void;
}> = ({ store, onResetProgress }) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const todayIso = getTodayIsoLocal();

  const analytics = useMemo(() => {
    const studied = store.history.length;
    const completed = store.history.filter((h) => h.completed).length;
    const attempts = store.practiceAttempts.length;
    const totalQuestions = store.practiceAttempts.reduce((a, b) => a + b.totalQuestions, 0);
    const correctAnswers = store.practiceAttempts.reduce((a, b) => a + b.correctCount, 0);
    const incorrectAnswers = totalQuestions - correctAnswers;
    const accuracy = totalQuestions > 0 ? Math.round((correctAnswers / totalQuestions) * 100) : null;
    const studyMinutes = store.activityLogs.reduce((a, b) => a + b.minutesStudied, 0);
    const streak = computeStreakDays(
      store.activityLogs.filter((l) => l.minutesStudied > 0 || l.conceptsStudied > 0).map((l) => l.date),
      todayIso
    );

    const monthlyData = Array.from({ length: 14 }, (_, i) => {
      const dateIso = addDaysIso(todayIso, i - 13);
      const found = store.activityLogs.find((l) => l.date === dateIso);
      return {
        date: dateIso.slice(5),
        minutes: found?.minutesStudied ?? 0,
      };
    });

    const accuracyTrend = store.practiceAttempts.slice(-10).map((a, idx) => ({
      session: `#${idx + 1}`,
      accuracy: a.accuracy,
    }));

    const weakConcepts = Array.from(new Set(store.practiceAttempts.flatMap((a) => a.weakTopics)));
    const strongConcepts = store.history
      .filter((h) => h.completed && !weakConcepts.includes(h.topicTitle))
      .map((h) => h.topicTitle)
      .slice(0, 8);

    const calendarCells = Array.from({ length: 28 }, (_, i) => {
      const dateIso = addDaysIso(todayIso, i - 27);
      const log = store.activityLogs.find((l) => l.date === dateIso);
      return { dateIso, minutes: log?.minutesStudied ?? 0 };
    });

    return {
      studied,
      completed,
      attempts,
      correctAnswers,
      incorrectAnswers,
      accuracy,
      studyMinutes,
      streak,
      monthlyData,
      accuracyTrend,
      weakConcepts,
      strongConcepts,
      calendarCells,
    };
  }, [store, todayIso]);

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">My Progress &amp; Analytics</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Calculated directly from your real study sessions, practice scores, and revisions.
          </p>
        </div>

        {confirmReset ? (
          <div className="flex items-center gap-2">
            <span className="text-xs text-red-500">Reset all progress?</span>
            <button
              type="button"
              onClick={() => {
                onResetProgress();
                setConfirmReset(false);
              }}
              className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs cursor-pointer"
            >
              Confirm Reset
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs cursor-pointer"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Progress</span>
          </button>
        )}
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 font-mono tabular-nums">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 font-sans">Concepts Studied</div>
          <div className="text-2xl font-bold mt-1">{analytics.studied}</div>
          <div className="text-xs text-slate-500 font-sans">{analytics.completed} completed</div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 font-sans">Practice Accuracy</div>
          <div className="text-2xl font-bold mt-1">{analytics.accuracy !== null ? `${analytics.accuracy}%` : '—'}</div>
          <div className="text-xs text-slate-500 font-sans">{analytics.correctAnswers} correct · {analytics.incorrectAnswers} missed</div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 font-sans">Total Study Time</div>
          <div className="text-2xl font-bold mt-1">{analytics.studyMinutes}m</div>
          <div className="text-xs text-slate-500 font-sans">{analytics.attempts} practice sessions</div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 font-sans">Learning Streak</div>
          <div className="text-2xl font-bold mt-1">{analytics.streak} days</div>
          <div className="text-xs text-slate-500 font-sans">{store.revisions.length} tracked revisions</div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-lg font-semibold mb-4">14-Day Study Activity (Minutes)</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.monthlyData}>
                <XAxis dataKey="date" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip />
                <Bar dataKey="minutes" fill="#2563eb" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-lg font-semibold mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-500" />
            <span>Practice Accuracy Trend</span>
          </h2>
          {analytics.accuracyTrend.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-slate-500">
              Complete a Practice Arena session to chart accuracy over time.
            </div>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analytics.accuracyTrend}>
                  <XAxis dataKey="session" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} domain={[0, 100]} />
                  <Tooltip />
                  <Line type="monotone" dataKey="accuracy" stroke="#10b981" strokeWidth={2.5} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Learning Calendar & Strong/Weak Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <h2 className="font-display text-lg font-semibold">28-Day Learning Calendar</h2>
          <div className="grid grid-cols-7 gap-2">
            {analytics.calendarCells.map((cell) => (
              <div
                key={cell.dateIso}
                title={`${cell.dateIso}: ${cell.minutes}m`}
                className={`h-8 rounded-lg border text-[10px] font-mono flex items-center justify-center ${
                  cell.minutes >= 20
                    ? 'bg-blue-600 text-white border-blue-600'
                    : cell.minutes > 0
                      ? 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-sky-300 border-blue-300 dark:border-blue-800'
                      : 'bg-slate-50 dark:bg-slate-950 text-slate-400 border-slate-200 dark:border-slate-800'
                }`}
              >
                {cell.dateIso.slice(8)}
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <h2 className="font-display text-lg font-semibold">Strong vs. Weak Concepts</h2>
          <div>
            <div className="text-xs font-medium text-emerald-600 dark:text-emerald-400 mb-1.5">Completed Concepts</div>
            <div className="flex flex-wrap gap-1.5">
              {analytics.strongConcepts.length === 0 ? (
                <span className="text-xs text-slate-500">None completed yet.</span>
              ) : (
                analytics.strongConcepts.map((c) => (
                  <span key={c} className="text-xs text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-md">
                    {c}
                  </span>
                ))
              )}
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-amber-600 dark:text-amber-400 mb-1.5">Needs Review</div>
            <div className="flex flex-wrap gap-1.5">
              {analytics.weakConcepts.length === 0 ? (
                <span className="text-xs text-slate-500">No weak concepts flagged.</span>
              ) : (
                analytics.weakConcepts.map((c) => (
                  <span key={c} className="text-xs text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/50 px-2.5 py-1 rounded-md">
                    {c}
                  </span>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ─────────────────────────── PERSONALISED LEARNING PATHS ─────────────────────────── */
export const LearningPathsView: React.FC<{
  paths: LearningPath[];
  onSavePath: (path: LearningPath) => void;
  onToggleStep: (pathId: string, stepId: string) => void;
  onLearnTopic: (topic: string) => void;
}> = ({ paths, onSavePath, onToggleStep, onLearnTopic }) => {
  const [targetRole, setTargetRole] = useState(LEARNING_PATH_PRESETS[0].targetRole);
  const [goal, setGoal] = useState(LEARNING_PATH_PRESETS[0].goal);
  const [level, setLevel] = useState<LearningLevel>('Beginner');
  const [weeklyHours, setWeeklyHours] = useState(8);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(LEARNING_PATH_PRESETS[0].subjects);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handlePresetSelect = (presetId: string) => {
    const p = LEARNING_PATH_PRESETS.find((item) => item.id === presetId);
    if (!p) return;
    setTargetRole(p.targetRole);
    setGoal(p.goal);
    setSelectedSubjects(p.subjects);
  };

  const generatePath = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goal.trim()) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/ai/learning-path', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          goal: goal.trim(),
          targetRole,
          level,
          weeklyHours,
          subjects: selectedSubjects,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.message || 'Unable to generate learning roadmap.');
        return;
      }
      const newPath: LearningPath = {
        id: `lp-${Date.now()}`,
        goal: goal.trim(),
        targetRole,
        level,
        weeklyHours,
        createdAt: new Date().toISOString(),
        steps: (data.steps || []).map((s: { title: string; topicQuery: string; kind: LearningPath['steps'][0]['kind']; approxHours: number }, idx: number) => ({
          id: `step-${Date.now()}-${idx}`,
          title: s.title,
          topicQuery: s.topicQuery,
          kind: s.kind || 'Core Concept',
          approxHours: Number(s.approxHours) || 2,
          completed: false,
        })),
      };
      onSavePath(newPath);
    } catch {
      setErrorMsg('Network error generating roadmap.');
    } finally {
      setLoading(false);
    }
  };

  const createPresetRoadmapLocally = () => {
    const steps = selectedSubjects.map((sub, i) => ({
      id: `local-step-${Date.now()}-${i}`,
      title: `Master ${sub}`,
      topicQuery: sub,
      kind: (i === 0 ? 'Prerequisite' : i === selectedSubjects.length - 1 ? 'Revision Checkpoint' : 'Core Concept') as LearningPath['steps'][0]['kind'],
      approxHours: 3,
      completed: false,
    }));
    onSavePath({
      id: `lp-local-${Date.now()}`,
      goal,
      targetRole,
      level,
      weeklyHours,
      createdAt: new Date().toISOString(),
      steps,
    });
  };

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold">Personalised Learning Paths</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Generate a structured step-by-step roadmap with prerequisites, projects, and checkpoints. Time estimates are approximate.
            </p>
          </div>
          <MapIcon className="w-6 h-6 text-indigo-500 shrink-0" />
        </div>

        <div className="flex flex-wrap gap-2">
          {LEARNING_PATH_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => handlePresetSelect(p.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                targetRole === p.targetRole
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
              }`}
            >
              {p.targetRole}
            </button>
          ))}
        </div>

        <form onSubmit={generatePath} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block text-xs sm:col-span-2">
              <span className="text-slate-500">Learning Goal</span>
              <input
                type="text"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm"
              />
            </label>
            <label className="block text-xs">
              <span className="text-slate-500">Weekly Study Hours</span>
              <input
                type="number"
                min={1}
                max={60}
                value={weeklyHours}
                onChange={(e) => setWeeklyHours(Number(e.target.value) || 6)}
                className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block text-xs">
              <span className="text-slate-500">Current Level</span>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as LearningLevel)}
                className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm"
              >
                <option value="Absolute beginner">Absolute beginner</option>
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </label>
            <label className="block text-xs">
              <span className="text-slate-500">Preferred Subjects (comma-separated)</span>
              <input
                type="text"
                value={selectedSubjects.join(', ')}
                onChange={(e) =>
                  setSelectedSubjects(
                    e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean)
                  )
                }
                placeholder={SUBJECT_CATEGORIES[0].name}
                className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm"
              />
            </label>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200">
              {errorMsg}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Generate AI Roadmap</span>
            </button>
            <button
              type="button"
              onClick={createPresetRoadmapLocally}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
            >
              Create Quick Checklist From Selected Subjects
            </button>
          </div>
        </form>
      </div>

      {/* Saved Roadmaps */}
      {paths.map((lp) => {
        const doneCount = lp.steps.filter((s) => s.completed).length;
        return (
          <div key={lp.id} className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="text-xs text-blue-600 dark:text-sky-400">
                  {lp.targetRole} · {lp.level} · ~{lp.weeklyHours} hrs/week (approximate estimates)
                </div>
                <h2 className="font-display text-lg font-bold">{lp.goal}</h2>
              </div>
              <div className="text-xs font-mono tabular-nums text-slate-500 flex items-center gap-1.5">
                <CheckSquare className="w-4 h-4 text-emerald-500" />
                <span>{doneCount} / {lp.steps.length} completed</span>
              </div>
            </div>

            <div className="space-y-2">
              {lp.steps.map((st, idx) => (
                <div
                  key={st.id}
                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={st.completed}
                      onChange={() => onToggleStep(lp.id, st.id)}
                      className="mt-1"
                    />
                    <div>
                      <div className={`text-sm font-medium ${st.completed ? 'line-through text-slate-400' : ''}`}>
                        {idx + 1}. {st.title}
                      </div>
                      <div className="text-xs text-slate-500">
                        {st.kind} · ~{st.approxHours}h (approx.)
                      </div>
                    </div>
                  </label>
                  <button
                    type="button"
                    onClick={() => onLearnTopic(st.topicQuery)}
                    className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-medium self-start sm:self-auto cursor-pointer"
                  >
                    Learn Topic
                  </button>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
};
