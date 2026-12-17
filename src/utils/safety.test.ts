import test from 'node:test';
import assert from 'node:assert/strict';
import { isSafeHttpUrl, sanitizePlainText, detectMathConcept, computeStreakDays } from './safety';

test('URL validator blocks javascript and data schemes', () => {
  assert.equal(isSafeHttpUrl('https://example.com/docs'), true);
  assert.equal(isSafeHttpUrl('http://localhost:3000'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:text/html,<script>alert(1)</script>'), false);
});

test('sanitizePlainText strips control characters and respects max length', () => {
  assert.equal(sanitizePlainText('  hello\x00world  ', 20), 'helloworld');
  assert.equal(sanitizePlainText('abcdef', 3), 'abc');
});

test('detectMathConcept classifies math topics reliably', () => {
  assert.equal(detectMathConcept("Bayes' Theorem and Conditional Probability"), true);
  assert.equal(detectMathConcept('Gradient Descent Optimization'), true);
  assert.equal(detectMathConcept('Operating System Deadlocks'), false);
});

test('computeStreakDays counts consecutive active days', () => {
  assert.equal(computeStreakDays(['2026-12-14', '2026-12-15', '2026-12-16'], '2026-12-16'), 3);
  assert.equal(computeStreakDays(['2026-12-10', '2026-12-16'], '2026-12-16'), 1);
  assert.equal(computeStreakDays(['2026-12-10'], '2026-12-16'), 0);
});
