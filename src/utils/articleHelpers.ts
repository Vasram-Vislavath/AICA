import { ArticleDifficulty, EducationalArticle } from '../types/aica';

const DIFFICULTY_RANK: Record<ArticleDifficulty, number> = {
  Beginner: 0,
  Intermediate: 1,
  Advanced: 2,
};

export function isValidArticleUrl(raw: unknown): raw is string {
  if (typeof raw !== 'string') return false;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function extractDomainName(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function getPublisherFaviconUrl(url: string): string | null {
  const domain = extractDomainName(url);
  if (!domain) return null;
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=32`;
}

export function sortArticlesByDifficulty(articles: EducationalArticle[]): EducationalArticle[] {
  return [...articles].sort(
    (a, b) => (DIFFICULTY_RANK[a.difficulty] ?? 1) - (DIFFICULTY_RANK[b.difficulty] ?? 1)
  );
}

export function normalizeArticlesList(rawList: unknown): EducationalArticle[] {
  if (!Array.isArray(rawList)) return [];
  const seen = new Set<string>();
  const valid: EducationalArticle[] = [];

  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    if (!isValidArticleUrl(obj.url)) continue;
    const cleanUrl = String(obj.url).trim();
    if (seen.has(cleanUrl)) continue;
    seen.add(cleanUrl);

    const diffRaw = String(obj.difficulty || 'Beginner').toLowerCase();
    const difficulty: ArticleDifficulty = diffRaw.includes('adv')
      ? 'Advanced'
      : diffRaw.includes('inter')
        ? 'Intermediate'
        : 'Beginner';

    const domain = extractDomainName(cleanUrl);
    valid.push({
      id: String(obj.id || `art-${valid.length + 1}`),
      title: String(obj.title || domain || 'Educational Resource').trim(),
      publisher: String(obj.publisher || domain || 'Web Resource').trim(),
      domain,
      description: String(obj.description || '').trim(),
      whatYouWillLearn: String(obj.whatYouWillLearn || '').trim(),
      difficulty,
      url: cleanUrl,
      verified: Boolean(obj.verified),
    });
  }

  return sortArticlesByDifficulty(valid).slice(0, 5);
}

const CASUAL_OR_GREETING_RE =
  /^(hi|hii+|hello|hey|hai|namaste|good morning|good afternoon|good evening|thanks|thank you|ok|okay|cool|bye|goodbye|how are you|who are you|what is your name|nice|great)[!.,?\s]*$/i;

/**
 * Determines whether an educational article lookup should trigger for a user prompt.
 * Skips casual greetings, one-word acknowledgments, and explicit code-only requests.
 */
export function shouldFetchArticlesForPrompt(
  prompt: string,
  options?: { intent?: string; assistantContent?: string }
): boolean {
  const clean = prompt.trim();
  if (!clean || clean.length < 4) return false;
  if (options?.intent === 'code_only') return false;
  if (CASUAL_OR_GREETING_RE.test(clean)) return false;

  // Avoid fetching external reading links on tiny conversational replies like "yes" or "continue"
  const wordCount = clean.split(/\s+/).filter(Boolean).length;
  if (wordCount === 1 && clean.length < 6) {
    const allowedShortTopics = new Set(['sql', 'oop', 'bfs', 'dfs', 'rag', 'cnn', 'rnn', 'llm', 'api', 'ram', 'cpu', 'git', 'dna', 'rna', 'gdp']);
    if (!allowedShortTopics.has(clean.toLowerCase())) return false;
  }

  return true;
}
