import React from 'react';
import { Calendar, CheckCircle2, RotateCcw, AlertCircle } from 'lucide-react';
import { AicaStore, RevisionItem } from '../types/aica';
import { advanceRevisionStage, getTodayIsoLocal } from '../utils/spacedRepetition';

interface RevisionCentreViewProps {
  store: AicaStore;
  onUpdateRevision: (item: RevisionItem) => void;
  onLearnTopic: (topic: string) => void;
}

export const RevisionCentreView: React.FC<RevisionCentreViewProps> = ({
  store,
  onUpdateRevision,
  onLearnTopic,
}) => {
  const todayIso = getTodayIsoLocal();
  const dueItems = store.revisions.filter((r) => r.dueDate <= todayIso);
  const upcomingItems = store.revisions.filter((r) => r.dueDate > todayIso);

  const weakTopics = Array.from(
    new Set([
      ...store.practiceAttempts.flatMap((a) => a.weakTopics),
      ...store.revisions.filter((r) => r.confidence === 'weak').map((r) => r.topic),
    ])
  );

  const handleReviewOutcome = (item: RevisionItem, perf: 'weak' | 'good' | 'strong') => {
    onUpdateRevision(advanceRevisionStage(item, perf, todayIso));
  };

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
          Revision Centre
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Follows AICA&apos;s 0 / 1 / 3 / 7 / 14 / 30-day spacing schedule—automatically adapting based on your recall confidence.
        </p>
      </div>

      {/* Due Today */}
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold flex items-center gap-2">
            <RotateCcw className="w-4 h-4 text-blue-600 dark:text-sky-400" />
            <span>Due for Revision Today ({dueItems.length})</span>
          </h2>
          <span className="text-xs font-mono text-slate-500">{todayIso}</span>
        </div>

        {dueItems.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Nothing due right now. Open any concept lesson and click &ldquo;Schedule Revision&rdquo; to add it to your cycle.
          </p>
        ) : (
          <div className="space-y-3">
            {dueItems.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div>
                  <div className="text-xs text-slate-500">
                    {item.subject} · Stage: {item.stageDays}d · Confidence: {item.confidence}
                  </div>
                  <div className="font-semibold text-base mt-0.5">{item.topic}</div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onLearnTopic(item.topic)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs cursor-pointer"
                  >
                    Open Summary
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReviewOutcome(item, 'weak')}
                    className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs cursor-pointer"
                  >
                    Needs Work (Today)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReviewOutcome(item, 'good')}
                    className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs cursor-pointer"
                  >
                    Recalled Well
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReviewOutcome(item, 'strong')}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs inline-flex items-center gap-1 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Mastered</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weak Topics */}
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <h2 className="font-display text-lg font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-500" />
            <span>Weak Topics From Practice</span>
          </h2>
          {weakTopics.length === 0 ? (
            <p className="text-xs text-slate-500">No weak concepts detected from recent quizzes.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {weakTopics.map((wt) => (
                <button
                  key={wt}
                  type="button"
                  onClick={() => onLearnTopic(wt)}
                  className="px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-xs font-medium text-amber-800 dark:text-amber-300 cursor-pointer"
                >
                  Revise {wt}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Schedule + Manual Date Picker */}
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <h2 className="font-display text-lg font-semibold flex items-center gap-2">
            <Calendar className="w-4 h-4 text-indigo-500" />
            <span>Upcoming Revision Schedule</span>
          </h2>
          {upcomingItems.length === 0 ? (
            <p className="text-xs text-slate-500">No upcoming scheduled revisions yet.</p>
          ) : (
            <div className="space-y-2">
              {upcomingItems.map((item) => (
                <div key={item.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 text-xs">
                  <span className="font-medium truncate">{item.topic}</span>
                  <input
                    type="date"
                    value={item.dueDate}
                    aria-label={`Change revision date for ${item.topic}`}
                    onChange={(e) => onUpdateRevision({ ...item, dueDate: e.target.value })}
                    className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
