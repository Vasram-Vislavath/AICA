import React, { useMemo, useState } from 'react';
import { Layers, Plus, Shuffle, Trash2, Loader2 } from 'lucide-react';
import { Flashcard } from '../types/aica';
import { getTodayIsoLocal, ReviewRating, scheduleFlashcardReview } from '../utils/spacedRepetition';
import { InlineMathText, SafeRichText } from '../components/MathText';

interface FlashcardsViewProps {
  flashcards: Flashcard[];
  onAddCards: (cards: Flashcard[]) => void;
  onUpdateCard: (card: Flashcard) => void;
  onDeleteCard: (id: string) => void;
}

export const FlashcardsView: React.FC<FlashcardsViewProps> = ({
  flashcards,
  onAddCards,
  onUpdateCard,
  onDeleteCard,
}) => {
  const [topicFilter, setTopicFilter] = useState('All');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // Create custom card
  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');
  const [newTopic, setNewTopic] = useState('General');
  const [newCategory, setNewCategory] = useState<Flashcard['category']>('Definition');

  // AI generation
  const [aiTopic, setAiTopic] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const topics = useMemo(() => {
    const set = new Set(flashcards.map((c) => c.topic));
    return ['All', ...Array.from(set)];
  }, [flashcards]);

  const filtered = useMemo(() => {
    if (topicFilter === 'All') return flashcards;
    return flashcards.filter((c) => c.topic === topicFilter);
  }, [flashcards, topicFilter]);

  const activeCard = filtered[currentIndex % Math.max(1, filtered.length)];
  const todayIso = getTodayIsoLocal();

  const handleRate = (rating: ReviewRating) => {
    if (!activeCard) return;
    const updated = scheduleFlashcardReview(activeCard, rating, todayIso);
    onUpdateCard(updated);
    setFlipped(false);
    setCurrentIndex((p) => (p + 1) % Math.max(1, filtered.length));
  };

  const handleShuffle = () => {
    if (filtered.length <= 1) return;
    setFlipped(false);
    setCurrentIndex(Math.floor(Math.random() * filtered.length));
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFront.trim() || !newBack.trim()) return;
    const card: Flashcard = {
      id: `fc-${Date.now()}`,
      topic: newTopic.trim() || 'General',
      category: newCategory,
      front: newFront.trim(),
      back: newBack.trim(),
      intervalDays: 0,
      easeFactor: 2.5,
      repetitions: 0,
      nextReviewDate: todayIso,
    };
    onAddCards([card]);
    setNewFront('');
    setNewBack('');
  };

  const handleGenerateAiCards = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiTopic.trim()) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/flashcards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: aiTopic.trim(), count: 5 }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.message || 'Unable to generate flashcards.');
        return;
      }
      const created: Flashcard[] = (data.cards || []).map((c: { topic: string; category: string; front: string; back: string }, idx: number) => ({
        id: `fc-ai-${Date.now()}-${idx}`,
        topic: c.topic || aiTopic.trim(),
        category: (['Definition', 'Formula', 'Example', 'Interview', 'Mistake'].includes(c.category)
          ? c.category
          : 'Definition') as Flashcard['category'],
        front: c.front,
        back: c.back,
        intervalDays: 0,
        easeFactor: 2.5,
        repetitions: 0,
        nextReviewDate: todayIso,
      }));
      onAddCards(created);
      setAiTopic('');
    } catch {
      setAiError('Network error generating flashcards.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
            Flashcards &amp; Active Recall
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Spaced-repetition study deck ({flashcards.length} total · {flashcards.filter((c) => c.nextReviewDate <= todayIso).length} due today).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={topicFilter}
            onChange={(e) => {
              setTopicFilter(e.target.value);
              setCurrentIndex(0);
              setFlipped(false);
            }}
            aria-label="Filter flashcards by topic"
            className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
          >
            {topics.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <button
            type="button"
            onClick={handleShuffle}
            className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>Shuffle</span>
          </button>
        </div>
      </div>

      {/* Review Stage */}
      {activeCard ? (
        <div className="max-w-2xl mx-auto space-y-4">
          <div className="perspective-1000">
            <div
              role="button"
              tabIndex={0}
              onClick={() => setFlipped(!flipped)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setFlipped(!flipped);
                }
              }}
              aria-label="Flip flashcard"
              className="w-full min-h-[240px] p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between text-center cursor-pointer transition-transform focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>{activeCard.topic} · {activeCard.category}</span>
                <span>{flipped ? 'Back (Answer)' : 'Front (Click to Flip)'}</span>
              </div>
              <div className="py-6 text-base sm:text-lg font-display font-semibold text-slate-950 dark:text-white">
                <SafeRichText
                  content={flipped ? activeCard.back : activeCard.front}
                  className="text-center"
                />
              </div>
              <div className="text-xs text-slate-400 font-mono">
                Next review: {activeCard.nextReviewDate} · Interval: {activeCard.intervalDays}d
              </div>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2.5">
            {([
              { id: 'again', label: 'Again', sub: 'Today', style: 'bg-red-600 hover:bg-red-700 text-white' },
              { id: 'hard', label: 'Hard', sub: 'Short', style: 'bg-amber-600 hover:bg-amber-700 text-white' },
              { id: 'good', label: 'Good', sub: 'Normal', style: 'bg-blue-600 hover:bg-blue-700 text-white' },
              { id: 'easy', label: 'Easy', sub: 'Boost', style: 'bg-emerald-600 hover:bg-emerald-700 text-white' },
            ] as const).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => handleRate(btn.id)}
                className={`py-2.5 px-3 rounded-xl text-xs font-medium flex flex-col items-center cursor-pointer ${btn.style}`}
              >
                <span>{btn.label}</span>
                <span className="text-[10px] opacity-85">{btn.sub}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-2">
          <Layers className="w-8 h-8 text-blue-500 mx-auto" />
          <p className="text-sm text-slate-600 dark:text-slate-400">
            No flashcards yet. Add a custom card below, generate cards from any concept lesson, or use the AI generator.
          </p>
        </div>
      )}

      {/* Create & AI Generate */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={handleAddCustom} className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <h2 className="font-display text-lg font-semibold">Create Custom Flashcard</h2>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={newTopic}
              onChange={(e) => setNewTopic(e.target.value)}
              placeholder="Topic"
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as Flashcard['category'])}
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
            >
              <option value="Definition">Definition</option>
              <option value="Formula">Formula</option>
              <option value="Example">Example</option>
              <option value="Interview">Interview</option>
              <option value="Mistake">Mistake</option>
              <option value="Custom">Custom</option>
            </select>
          </div>
          <input
            type="text"
            value={newFront}
            onChange={(e) => setNewFront(e.target.value)}
            placeholder="Front (Question or term)"
            className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm"
          />
          <textarea
            rows={2}
            value={newBack}
            onChange={(e) => setNewBack(e.target.value)}
            placeholder="Back (Clear explanation or formula)"
            className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm"
          />
          <button
            type="submit"
            disabled={!newFront.trim() || !newBack.trim()}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Card</span>
          </button>
        </form>

        <form onSubmit={handleGenerateAiCards} className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <h2 className="font-display text-lg font-semibold">Generate Flashcards With AI</h2>
          <p className="text-xs text-slate-500">
            Enter any concept to create 5 spaced-repetition cards automatically.
          </p>
          <input
            type="text"
            value={aiTopic}
            onChange={(e) => setAiTopic(e.target.value)}
            placeholder="e.g., Operating System Deadlocks, Bayes Theorem, SQL Joins..."
            className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm"
          />
          {aiError && <div className="text-xs text-amber-600">{aiError}</div>}
          <button
            type="submit"
            disabled={!aiTopic.trim() || aiLoading}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            {aiLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Generate 5 Cards</span>
          </button>

          {filtered.length > 0 && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 max-h-40 overflow-y-auto space-y-1.5">
              {filtered.map((card) => (
                <div key={card.id} className="flex items-center justify-between gap-2 text-xs py-1">
                  <span className="truncate text-slate-700 dark:text-slate-300">
                    <InlineMathText text={card.front} />
                  </span>
                  <button
                    type="button"
                    aria-label={`Delete flashcard ${card.front}`}
                    onClick={() => onDeleteCard(card.id)}
                    className="text-slate-400 hover:text-red-500 shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </form>
      </div>
    </div>
  );
};
