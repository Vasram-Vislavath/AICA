import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Search, ArrowRight } from 'lucide-react';
import { SUBJECT_CATEGORIES } from '../data/curriculum';

interface ExploreSubjectsViewProps {
  onLearnTopic: (topic: string) => void;
}

export const ExploreSubjectsView: React.FC<ExploreSubjectsViewProps> = ({ onLearnTopic }) => {
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    cs: true,
    'ai-ds': true,
    math: true,
    ece: false,
    aptitude: false,
    general: false,
  });

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return SUBJECT_CATEGORIES;
    return SUBJECT_CATEGORIES.map((cat) => ({
      ...cat,
      topics: cat.topics.filter(
        (t) => t.toLowerCase().includes(q) || cat.name.toLowerCase().includes(q)
      ),
    })).filter((cat) => cat.topics.length > 0);
  }, [search]);

  const toggleCat = (id: string) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
              Explore Subject Library
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Browse 6 structured domains—or search any custom topic outside the list.
            </p>
          </div>
          {search.trim() && (
            <button
              type="button"
              onClick={() => onLearnTopic(search.trim())}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>Learn &ldquo;{search.trim()}&rdquo;</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter subjects or topics (e.g., Operating systems, RAG, Probability, VLSI)..."
            aria-label="Filter subjects and topics"
            className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      <div className="space-y-4">
        {filteredCategories.map((cat) => {
          const isOpen = search.trim() ? true : Boolean(expanded[cat.id]);
          return (
            <div
              key={cat.id}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden"
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggleCat(cat.id)}
                className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer"
              >
                <div>
                  <div className="font-display text-lg font-semibold text-slate-950 dark:text-white">
                    {cat.name}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {cat.description} · {cat.topics.length} topics
                  </div>
                </div>
                {isOpen ? <ChevronDown className="w-4 h-4 shrink-0" /> : <ChevronRight className="w-4 h-4 shrink-0" />}
              </button>

              {isOpen && (
                <div className="px-6 pb-5 pt-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {cat.topics.map((topic) => (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => onLearnTopic(topic)}
                      className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-blue-500 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer"
                    >
                      <span className="text-sm font-medium text-slate-800 dark:text-slate-200">{topic}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
