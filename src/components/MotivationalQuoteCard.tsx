import React, { useEffect, useState } from 'react';
import { Bookmark, Check, Copy, RefreshCw, Sparkles } from 'lucide-react';
import {
  MOTIVATIONAL_QUOTES,
  QUOTE_ROTATION_INTERVAL_MS,
  formatCountdownMmSs,
} from '../data/motivationalQuotes';

interface MotivationalQuoteCardProps {
  quoteIndex: number;
  lastRotatedAt: number;
  favoriteQuoteIds: string[];
  onNextQuote: () => void;
  onToggleFavorite: (quoteId: string) => void;
}

export const MotivationalQuoteCard: React.FC<MotivationalQuoteCardProps> = ({
  quoteIndex,
  lastRotatedAt,
  favoriteQuoteIds,
  onNextQuote,
  onToggleFavorite,
}) => {
  const [copied, setCopied] = useState(false);
  const [remainingMs, setRemainingMs] = useState(() =>
    Math.max(0, QUOTE_ROTATION_INTERVAL_MS - (Date.now() - lastRotatedAt))
  );
  const [fading, setFading] = useState(false);

  const quote = MOTIVATIONAL_QUOTES[quoteIndex % MOTIVATIONAL_QUOTES.length] ?? MOTIVATIONAL_QUOTES[0];
  const isSaved = favoriteQuoteIds.includes(quote.id);

  useEffect(() => {
    const update = () => {
      setRemainingMs(Math.max(0, QUOTE_ROTATION_INTERVAL_MS - (Date.now() - lastRotatedAt)));
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [lastRotatedAt]);

  useEffect(() => {
    setFading(true);
    const t = window.setTimeout(() => setFading(false), 180);
    return () => window.clearTimeout(t);
  }, [quote.id]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(quote.text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore clipboard denial
    }
  };

  return (
    <section
      aria-label="Study Motivation"
      className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-medium text-blue-600 dark:text-sky-400">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>Study Reflection · {quote.theme}</span>
        </div>
        <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
          Next in {formatCountdownMmSs(remainingMs)}
        </span>
      </div>

      <blockquote
        className={`font-display text-base sm:text-lg font-medium text-slate-900 dark:text-slate-100 leading-relaxed transition-opacity duration-300 ${
          fading ? 'opacity-40' : 'opacity-100'
        }`}
      >
        &ldquo;{quote.text}&rdquo;
      </blockquote>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
        <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
          Quote {(quoteIndex % MOTIVATIONAL_QUOTES.length) + 1} of {MOTIVATIONAL_QUOTES.length}
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onNextQuote}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-xs font-medium inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Next Quote</span>
          </button>
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-xs font-medium inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
          <button
            type="button"
            onClick={() => onToggleFavorite(quote.id)}
            aria-pressed={isSaved}
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
              isSaved
                ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300'
                : 'border-slate-200 dark:border-slate-700 hover:border-blue-500 text-slate-700 dark:text-slate-300'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
            <span>{isSaved ? 'Saved' : 'Favorite'}</span>
          </button>
        </div>
      </div>
    </section>
  );
};
