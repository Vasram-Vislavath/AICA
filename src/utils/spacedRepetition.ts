import { Flashcard, RevisionItem } from '../types/aica';

export type ReviewRating = 'again' | 'hard' | 'good' | 'easy';

/**
 * Documented SM-2 inspired spaced repetition scheduler:
 * - "again": resets repetitions to 0, schedules same-day / next-day (1 day) review, lowers ease slightly
 * - "hard": repeats short interval (max 1-2 days) or grows by 1.2x
 * - "good": 1 -> 3 -> round(interval * ease)
 * - "easy": 3 -> 7 -> round(interval * ease * 1.3), boosts ease
 */
export function scheduleFlashcardReview(
  card: Flashcard,
  rating: ReviewRating,
  todayIso: string
): Flashcard {
  let { easeFactor, repetitions, intervalDays } = card;

  if (rating === 'again') {
    repetitions = 0;
    intervalDays = 0;
    easeFactor = Math.max(1.3, Number((easeFactor - 0.2).toFixed(2)));
  } else if (rating === 'hard') {
    repetitions = Math.max(1, repetitions);
    intervalDays = intervalDays <= 1 ? 1 : Math.max(2, Math.round(intervalDays * 1.2));
    easeFactor = Math.max(1.3, Number((easeFactor - 0.1).toFixed(2)));
  } else if (rating === 'good') {
    repetitions += 1;
    if (repetitions === 1) intervalDays = 1;
    else if (repetitions === 2) intervalDays = 3;
    else intervalDays = Math.min(90, Math.round(intervalDays * easeFactor));
  } else {
    repetitions += 1;
    if (repetitions === 1) intervalDays = 3;
    else if (repetitions === 2) intervalDays = 7;
    else intervalDays = Math.min(120, Math.round(intervalDays * easeFactor * 1.3));
    easeFactor = Math.min(2.8, Number((easeFactor + 0.15).toFixed(2)));
  }

  return {
    ...card,
    easeFactor,
    repetitions,
    intervalDays,
    lastReviewedAt: todayIso,
    nextReviewDate: addDaysIso(todayIso, intervalDays),
  };
}

export const REVISION_STAGE_SEQUENCE = [0, 1, 3, 7, 14, 30] as const;

export function advanceRevisionStage(
  item: RevisionItem,
  performance: 'weak' | 'good' | 'strong',
  todayIso: string
): RevisionItem {
  const currentIdx = REVISION_STAGE_SEQUENCE.indexOf(
    item.stageDays as (typeof REVISION_STAGE_SEQUENCE)[number]
  );
  let nextStage = 1;
  let confidence: RevisionItem['confidence'] = item.confidence;

  if (performance === 'weak') {
    nextStage = 0;
    confidence = 'weak';
  } else if (performance === 'good') {
    const idx = currentIdx >= 0 ? Math.min(REVISION_STAGE_SEQUENCE.length - 1, currentIdx + 1) : 1;
    nextStage = REVISION_STAGE_SEQUENCE[idx];
    confidence = nextStage >= 7 ? 'strong' : 'reviewing';
  } else {
    const idx = currentIdx >= 0 ? Math.min(REVISION_STAGE_SEQUENCE.length - 1, currentIdx + 2) : 2;
    nextStage = REVISION_STAGE_SEQUENCE[idx];
    confidence = 'strong';
  }

  return {
    ...item,
    stageDays: nextStage,
    dueDate: addDaysIso(todayIso, nextStage),
    lastReviewed: todayIso,
    confidence,
  };
}

export function addDaysIso(baseDateIso: string, days: number): string {
  const [y, m, d] = baseDateIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export function getTodayIsoLocal(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
