import test from 'node:test';
import assert from 'node:assert/strict';
import { scheduleFlashcardReview, advanceRevisionStage, addDaysIso } from './spacedRepetition';
import { Flashcard, RevisionItem } from '../types/aica';

test('addDaysIso adds calendar days cleanly across month boundaries', () => {
  assert.equal(addDaysIso('2026-01-30', 3), '2026-02-02');
});

test('spaced repetition schedules flashcards according to rating', () => {
  const card: Flashcard = {
    id: 'c1',
    topic: 'Bayes Theorem',
    category: 'Formula',
    front: 'State Bayes formula',
    back: 'P(A|B) = P(B|A)P(A)/P(B)',
    intervalDays: 0,
    easeFactor: 2.5,
    repetitions: 0,
    nextReviewDate: '2026-12-16',
  };

  const r1 = scheduleFlashcardReview(card, 'good', '2026-12-16');
  assert.equal(r1.repetitions, 1);
  assert.equal(r1.intervalDays, 1);
  assert.equal(r1.nextReviewDate, '2026-12-17');

  const r2 = scheduleFlashcardReview(r1, 'good', '2026-12-17');
  assert.equal(r2.repetitions, 2);
  assert.equal(r2.intervalDays, 3);
  assert.equal(r2.nextReviewDate, '2026-12-20');

  const reset = scheduleFlashcardReview(r2, 'again', '2026-12-20');
  assert.equal(reset.repetitions, 0);
  assert.equal(reset.intervalDays, 0);
  assert.equal(reset.nextReviewDate, '2026-12-20');
});

test('revision stage advances 0 -> 1 -> 3 -> 7 -> 14 -> 30 and resets on weak', () => {
  const rev: RevisionItem = {
    id: 'rev1',
    topic: 'SQL Joins',
    subject: 'DBMS',
    stageDays: 1,
    dueDate: '2026-12-16',
    confidence: 'reviewing',
  };

  const next = advanceRevisionStage(rev, 'good', '2026-12-16');
  assert.equal(next.stageDays, 3);
  assert.equal(next.dueDate, '2026-12-19');

  const weak = advanceRevisionStage(next, 'weak', '2026-12-19');
  assert.equal(weak.stageDays, 0);
  assert.equal(weak.confidence, 'weak');
});
