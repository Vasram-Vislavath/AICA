import React, { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  BookOpen,
  Bookmark,
  Clock,
  Flame,
  MessageSquare,
  RotateCcw,
  Target,
  TrendingUp,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { AicaStore, NavRoute } from '../types/aica';
import { computeStreakDays, getLocalTimeGreeting } from '../utils/safety';
import { addDaysIso, getTodayIsoLocal } from '../utils/spacedRepetition';

interface DashboardViewProps {
  store: AicaStore;
  onUpdateDailyGoal: (minutes: number) => void;
  onLearnConcept: (topic: string) => void;
  onNavigate: (route: NavRoute) => void;
}

const RECOMMENDED_TOPICS = [
  'What is artificial intelligence?',
  'Explain probability',
  "How does electricity work?",
  'SQL Joins',
  'Python Functions',
  'Gradient Descent',
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  store,
  onUpdateDailyGoal,
  onLearnConcept,
  onNavigate,
}) => {
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalInput, setGoalInput] = useState(String(store.settings.dailyGoalMinutes));

  const todayIso = getTodayIsoLocal();
  const greeting = getLocalTimeGreeting();

  const stats = useMemo(() => {
    const completedCount = store.history.filter((h) => h.completed).length;
    const totalMinutes = store.activityLogs.reduce((acc, l) => acc + l.minutesStudied, 0);
    const todayLog = store.activityLogs.find((l) => l.date === todayIso);
    const todayMinutes = todayLog?.minutesStudied ?? 0;

    const totalQuestions = store.practiceAttempts.reduce((acc, a) => acc + a.totalQuestions, 0);
    const totalCorrect = store.practiceAttempts.reduce((acc, a) => acc + a.correctCount, 0);
    const accuracy = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : null;

    const revisionsDue = store.revisions.filter((r) => r.dueDate <= todayIso).length;
    const streak = computeStreakDays(
      store.activityLogs.filter((l) => l.minutesStudied > 0 || l.conceptsStudied > 0).map((l) => l.date),
      todayIso
    );

    const weakTopicsSet = new Set<string>();
    store.practiceAttempts.forEach((a) => a.weakTopics.forEach((t) => weakTopicsSet.add(t)));
    store.revisions.filter((r) => r.confidence === 'weak').forEach((r) => weakTopicsSet.add(r.topic));

    // Subject-wise breakdown from actual history
    const subjectMap = new Map<string, number>();
    store.history.forEach((h) => {
      subjectMap.set(h.subject, (subjectMap.get(h.subject) ?? 0) + 1);
    });

    // Weekly 7-day chart from real logs
    const weeklyData = Array.from({ length: 7 }, (_, i) => {
      const dateIso = addDaysIso(todayIso, i - 6);
      const found = store.activityLogs.find((l) => l.date === dateIso);
      return {
        day: dateIso.slice(5),
        minutes: found?.minutesStudied ?? 0,
        concepts: found?.conceptsStudied ?? 0,
      };
    });

    return {
      completedCount,
      totalMinutes,
      todayMinutes,
      accuracy,
      revisionsDue,
      streak,
      weakTopics: Array.from(weakTopicsSet),
      subjectEntries: Array.from(subjectMap.entries()),
      weeklyData,
    };
  }, [store, todayIso]);

  const recentHistory = store.history.slice(0, 4);
  const latestLesson = recentHistory[0];
  const goalPct = Math.min(
    100,
    Math.round((stats.todayMinutes / Math.max(5, store.settings.dailyGoalMinutes)) * 100)
  );

  const saveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Math.min(240, Math.max(5, Number(goalInput) || 30));
    onUpdateDailyGoal(val);
    setGoalInput(String(val));
    setEditingGoal(false);
  };

  return (
    <div className="space-y-6">
      {/* Greeting & Quick Actions */}
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div>
          <div className="text-xs font-medium text-blue-600 dark:text-sky-400">
            Personal Learning Workspace
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white mt-1">
            {greeting}, {store.settings.profileName}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Target Path: {store.settings.targetCareer} · Preferred Language: {store.settings.preferredLanguage}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('learn')}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
            <span>Learn a Concept</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('bomma')}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <MessageSquare className="w-4 h-4" />
            <span>Ask Bomma</span>
          </button>
        </div>
      </div>

      {/* Real Activity KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Daily Goal</span>
            <Target className="w-4 h-4 text-blue-500" />
          </div>
          <div className="mt-2 text-xl font-bold font-mono tabular-nums text-slate-950 dark:text-white">
            {stats.todayMinutes}/{store.settings.dailyGoalMinutes}m
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div className="h-full bg-blue-600 transition-all" style={{ width: `${goalPct}%` }} />
          </div>
          {editingGoal ? (
            <form onSubmit={saveGoal} className="mt-2 flex gap-1">
              <input
                type="number"
                min={5}
                max={240}
                value={goalInput}
                onChange={(e) => setGoalInput(e.target.value)}
                aria-label="Daily goal minutes"
                className="w-16 px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-transparent"
              />
              <button type="submit" className="px-2 py-1 text-xs rounded bg-blue-600 text-white cursor-pointer">
                Save
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setEditingGoal(true)}
              className="mt-1.5 text-xs text-blue-600 dark:text-sky-400 hover:underline cursor-pointer"
            >
              Customize goal
            </button>
          )}
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Topics Studied</span>
            <BookOpen className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-950 dark:text-white">
            {store.history.length}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {stats.completedCount} completed
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Study Time</span>
            <Clock className="w-4 h-4 text-cyan-500" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-950 dark:text-white">
            {stats.totalMinutes}m
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Recorded activity
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Accuracy</span>
            <TrendingUp className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-950 dark:text-white">
            {stats.accuracy !== null ? `${stats.accuracy}%` : '—'}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {store.practiceAttempts.length} sessions
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Revision Due</span>
            <RotateCcw className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-950 dark:text-white">
            {stats.revisionsDue}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('revision')}
            className="mt-1 text-xs text-blue-600 dark:text-sky-400 hover:underline cursor-pointer"
          >
            Open Revision
          </button>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Learning Streak</span>
            <Flame className="w-4 h-4 text-orange-500" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-950 dark:text-white">
            {stats.streak}d
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {store.bookmarks.length} bookmarks
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Continue Learning + Weekly Activity Chart */}
        <div className="lg:col-span-7 space-y-6">
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <h2 className="font-display text-lg font-semibold text-slate-950 dark:text-white mb-3">
              Continue Learning
            </h2>
            {latestLesson ? (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-blue-600 dark:text-sky-400">
                    {latestLesson.subject} · {latestLesson.level}
                  </div>
                  <div className="font-display text-lg font-semibold text-slate-950 dark:text-white mt-0.5">
                    {latestLesson.topicTitle}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onLearnConcept(latestLesson.topicTitle)}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium inline-flex items-center gap-2 shrink-0 cursor-pointer"
                >
                  <span>Resume Lesson</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-3">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  No lessons studied yet. Pick a starter concept below or enter any topic in the Universal Concept Engine.
                </p>
                <button
                  type="button"
                  onClick={() => onLearnConcept('What is artificial intelligence?')}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium cursor-pointer"
                >
                  Start with &ldquo;What is Artificial Intelligence?&rdquo;
                </button>
              </div>
            )}
          </div>

          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-semibold text-slate-950 dark:text-white">
                Weekly Learning Activity (Minutes)
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">Last 7 days</span>
            </div>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.weeklyData}>
                  <XAxis dataKey="day" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#1e293b',
                      borderRadius: '0.75rem',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="minutes" fill="#2563eb" radius={[6, 6, 0, 0]} name="Minutes studied" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Recommended, Weak Topics, Subject Progress, Bookmarks */}
        <div className="lg:col-span-5 space-y-6">
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <h2 className="font-display text-lg font-semibold text-slate-950 dark:text-white mb-3">
              Recommended Next Concepts
            </h2>
            <div className="flex flex-wrap gap-2">
              {RECOMMENDED_TOPICS.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => onLearnConcept(topic)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-blue-600 hover:text-white transition-colors cursor-pointer"
                >
                  {topic}
                </button>
              ))}
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <h2 className="font-display text-lg font-semibold text-slate-950 dark:text-white">
              Weak Topics &amp; Subject Progress
            </h2>

            {stats.weakTopics.length > 0 ? (
              <div className="space-y-2">
                <div className="text-xs font-medium text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>Needs Revision</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {stats.weakTopics.map((wt) => (
                    <button
                      key={wt}
                      type="button"
                      onClick={() => onLearnConcept(wt)}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 cursor-pointer"
                    >
                      {wt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No weak topics flagged yet. Complete a quiz in Practice Arena to identify concepts that need review.
              </p>
            )}

            {stats.subjectEntries.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                {stats.subjectEntries.map(([sub, count]) => (
                  <div key={sub} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-700 dark:text-slate-300">{sub}</span>
                      <span className="font-mono tabular-nums text-slate-500">{count} lessons</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-indigo-500"
                        style={{ width: `${Math.min(100, count * 20)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                <Bookmark className="w-3.5 h-3.5" />
                <span>Saved Bookmarks: {store.bookmarks.length}</span>
              </span>
              <button
                type="button"
                onClick={() => onNavigate('bookmarks')}
                className="text-blue-600 dark:text-sky-400 font-medium hover:underline cursor-pointer"
              >
                View all
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
