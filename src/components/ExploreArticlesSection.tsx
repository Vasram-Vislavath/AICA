import React, { useCallback, useEffect, useState } from 'react';
import { BookOpenCheck, ExternalLink, Globe, RefreshCw, ShieldCheck } from 'lucide-react';
import { EducationalArticle, SourceCitation } from '../types/aica';
import {
  extractDomainName,
  getPublisherFaviconUrl,
  normalizeArticlesList,
} from '../utils/articleHelpers';

interface ExploreArticlesSectionProps {
  topic: string;
  context?: string;
  domainHint?: string;
  enabled?: boolean;
  fallbackSources?: SourceCitation[];
  compact?: boolean;
}

interface CachedArticleResult {
  verified: boolean;
  articles: EducationalArticle[];
  unavailableReason?: string;
}

const sessionArticlesCache = new Map<string, CachedArticleResult>();

const DIFFICULTY_ACCENT: Record<EducationalArticle['difficulty'], string> = {
  Beginner: 'text-emerald-700 dark:text-emerald-400',
  Intermediate: 'text-blue-700 dark:text-sky-400',
  Advanced: 'text-purple-700 dark:text-purple-400',
};

const ArticleFavicon: React.FC<{ url: string; publisher: string }> = ({ url, publisher }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const faviconUrl = getPublisherFaviconUrl(url);
  const initial = (publisher || extractDomainName(url) || 'W').charAt(0).toUpperCase();

  if (!faviconUrl || imgFailed) {
    return (
      <span
        aria-hidden="true"
        className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-sky-300 font-display font-bold text-xs flex items-center justify-center shrink-0"
      >
        {initial}
      </span>
    );
  }

  return (
    <span className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0 overflow-hidden">
      <img
        src={faviconUrl}
        alt=""
        width={18}
        height={18}
        onError={() => setImgFailed(true)}
        className="w-4.5 h-4.5 object-contain"
      />
    </span>
  );
};

export const ExploreArticlesSection: React.FC<ExploreArticlesSectionProps> = ({
  topic,
  context,
  domainHint,
  enabled = true,
  fallbackSources,
  compact = false,
}) => {
  const [articles, setArticles] = useState<EducationalArticle[]>([]);
  const [verified, setVerified] = useState(false);
  const [unavailableReason, setUnavailableReason] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const cleanTopic = topic.trim();

  const loadArticles = useCallback(
    async (forceRefresh = false) => {
      if (!enabled || !cleanTopic) return;
      const cacheKey = `${cleanTopic.toLowerCase()}|${(domainHint || '').toLowerCase()}`;
      if (!forceRefresh) {
        const hit = sessionArticlesCache.get(cacheKey);
        if (hit) {
          setArticles(hit.articles);
          setVerified(hit.verified);
          setUnavailableReason(hit.unavailableReason || null);
          return;
        }
      }

      setLoading(true);
      setUnavailableReason(null);
      try {
        const res = await fetch('/api/ai/articles', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topic: cleanTopic,
            context,
            domainHint,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          const fallback = normalizeArticlesList(
            (fallbackSources || []).map((s, idx) => ({
              id: `fb-${idx + 1}`,
              title: s.title,
              publisher: s.domain || extractDomainName(s.url),
              url: s.url,
              description: s.snippet || `Verified reference related to ${cleanTopic}.`,
              whatYouWillLearn: `Additional perspective and reference material on ${cleanTopic}.`,
              difficulty: idx === 0 ? 'Beginner' : idx < 3 ? 'Intermediate' : 'Advanced',
              verified: true,
            }))
          );
          if (fallback.length > 0) {
            setArticles(fallback);
            setVerified(true);
            setUnavailableReason(null);
          } else {
            setArticles([]);
            setVerified(false);
            setUnavailableReason(
              data.message || 'Live web resource lookup is unavailable right now.'
            );
          }
          return;
        }

        const normalized = normalizeArticlesList(data.articles);
        if (normalized.length > 0) {
          const payload: CachedArticleResult = {
            verified: Boolean(data.verified),
            articles: normalized,
          };
          sessionArticlesCache.set(cacheKey, payload);
          setArticles(normalized);
          setVerified(payload.verified);
          setUnavailableReason(null);
        } else {
          const fallback = normalizeArticlesList(
            (fallbackSources || []).map((s, idx) => ({
              id: `fb-${idx + 1}`,
              title: s.title,
              publisher: s.domain || extractDomainName(s.url),
              url: s.url,
              description: s.snippet || `Verified reference related to ${cleanTopic}.`,
              whatYouWillLearn: `Additional reference documentation on ${cleanTopic}.`,
              difficulty: idx === 0 ? 'Beginner' : idx < 3 ? 'Intermediate' : 'Advanced',
              verified: true,
            }))
          );
          if (fallback.length > 0) {
            setArticles(fallback);
            setVerified(true);
            setUnavailableReason(null);
          } else {
            setArticles([]);
            setVerified(false);
            setUnavailableReason(
              data.unavailableReason ||
                'No verified public article citations could be confirmed for this topic right now.'
            );
          }
        }
      } catch {
        setArticles([]);
        setVerified(false);
        setUnavailableReason('Network error while checking verified educational articles.');
      } finally {
        setLoading(false);
      }
    },
    [cleanTopic, context, domainHint, enabled, fallbackSources]
  );

  useEffect(() => {
    void loadArticles(false);
  }, [loadArticles]);

  if (!enabled || !cleanTopic) return null;

  return (
    <section
      aria-label="Explore This Concept Further"
      className={`${
        compact ? 'p-4' : 'p-5 sm:p-6'
      } rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <BookOpenCheck className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
          <div>
            <h3 className="font-display text-base sm:text-lg font-bold text-slate-950 dark:text-white">
              Explore This Concept Further
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Verified public reading resources for <span className="font-semibold">{cleanTopic}</span>, ordered beginner to advanced.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {verified && articles.length > 0 && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Verified Web Sources</span>
            </span>
          )}
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadArticles(true)}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-xs font-medium inline-flex items-center gap-1 text-slate-700 dark:text-slate-300 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'Searching...' : 'Refresh Links'}</span>
          </button>
        </div>
      </div>

      {loading && articles.length === 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3" aria-busy="true">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 animate-pulse"
            >
              <div className="h-4 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-3 w-full rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-3 w-4/5 rounded bg-slate-200 dark:bg-slate-800" />
            </div>
          ))}
        </div>
      )}

      {!loading && articles.length === 0 && unavailableReason && (
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex items-start gap-2">
            <Globe className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <span>
              {unavailableReason} (AICA never invents or fabricates unverified URLs.)
            </span>
          </div>
          <button
            type="button"
            onClick={() => void loadArticles(true)}
            className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium shrink-0 cursor-pointer"
          >
            Try Lookup Again
          </button>
        </div>
      )}

      {articles.length > 0 && (
        <div className={`grid grid-cols-1 ${compact ? '' : 'md:grid-cols-2'} gap-3`}>
          {articles.map((art) => (
            <a
              key={art.url}
              href={art.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-blue-500 transition-colors flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <ArticleFavicon url={art.url} publisher={art.publisher} />
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-slate-950 dark:text-white group-hover:text-blue-600 dark:group-hover:text-sky-400 line-clamp-2">
                        {art.title}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-1.5">
                        <span className="font-medium">{art.publisher}</span>
                        <span>·</span>
                        <span className={`font-semibold ${DIFFICULTY_ACCENT[art.difficulty]}`}>
                          {art.difficulty}
                        </span>
                      </div>
                    </div>
                  </div>
                  <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-sky-400 shrink-0 mt-0.5" />
                </div>

                {art.description && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {art.description}
                  </p>
                )}
              </div>

              {art.whatYouWillLearn && (
                <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">You&apos;ll learn: </span>
                  {art.whatYouWillLearn}
                </div>
              )}
            </a>
          ))}
        </div>
      )}
    </section>
  );
};
