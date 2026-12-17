export function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizePlainText(input: string, maxLen = 4000): string {
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

export function getLocalTimeGreeting(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function detectMathConcept(topic: string): boolean {
  const lower = topic.toLowerCase();
  const keywords = [
    'math', 'algebra', 'calculus', 'derivative', 'integral', 'integration',
    'probability', 'bayes', 'distribution', 'normal distribution', 'matrix',
    'matrices', 'eigenvalue', 'eigenvector', 'linear equation', 'quadratic',
    'gradient descent', 'activation function', 'sigmoid', 'statistics',
    'variance', 'standard deviation', 'permutation', 'combination',
    'trigonometry', 'logarithm', 'theorem', 'formula', 'equation', 'vector',
    'numerical method', 'optimization', 'optimisation', 'ohm',
  ];
  return keywords.some((k) => lower.includes(k));
}

export function computeStreakDays(dates: string[], todayIso: string): number {
  const set = new Set(dates);
  if (set.size === 0) return 0;

  let streak = 0;
  const cursor = new Date(`${todayIso}T00:00:00Z`);

  // Allow streak if today or yesterday was active
  if (!set.has(todayIso)) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
    const yesterday = cursor.toISOString().slice(0, 10);
    if (!set.has(yesterday)) return 0;
  }

  while (true) {
    const iso = cursor.toISOString().slice(0, 10);
    if (!set.has(iso)) break;
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}
