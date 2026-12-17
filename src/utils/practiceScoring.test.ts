import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluatePracticeAnswer, summarizePracticeResults } from './practiceScoring';
import { PracticeQuestion } from '../types/aica';

const sampleQuestions: PracticeQuestion[] = [
  {
    id: 'q1',
    type: 'mcq',
    difficulty: 'Beginner',
    topic: 'Probability',
    question: 'What is P(A) + P(not A)?',
    options: ['0', '0.5', '1', '2'],
    correctAnswer: '1',
    hint: 'Probabilities of all outcomes sum to 1.',
    explanation: 'Complement rule states P(A) + P(A\') = 1.',
  },
  {
    id: 'q2',
    type: 'msq',
    difficulty: 'Intermediate',
    topic: 'Machine Learning',
    question: 'Select supervised learning tasks:',
    options: ['Linear Regression', 'K-Means Clustering', 'Logistic Regression', 'PCA'],
    correctAnswer: ['Linear Regression', 'Logistic Regression'],
    hint: 'Look for algorithms that learn from labeled targets.',
    explanation: 'Linear & Logistic regression require labeled targets; K-Means and PCA are unsupervised.',
  },
  {
    id: 'q3',
    type: 'numerical',
    difficulty: 'Intermediate',
    topic: 'Ohm Law',
    question: 'Current through 4 ohm resistor at 12V (in A)?',
    correctAnswer: 3,
    tolerance: 0.05,
    hint: 'I = V / R',
    explanation: '12 / 4 = 3 A.',
  },
  {
    id: 'q4',
    type: 'true_false',
    difficulty: 'Beginner',
    topic: 'Databases',
    question: 'INNER JOIN returns only matching rows from both tables.',
    correctAnswer: true,
    hint: 'Think of set intersection.',
    explanation: 'True. INNER JOIN keeps rows with matching join keys.',
  },
];

test('evaluates MCQ, MSQ exact set, Numerical with tolerance, and True/False correctly', () => {
  assert.equal(evaluatePracticeAnswer(sampleQuestions[0], '1').isCorrect, true);
  assert.equal(evaluatePracticeAnswer(sampleQuestions[0], '0.5').isCorrect, false);

  // MSQ must fail if partial or extra option selected
  assert.equal(evaluatePracticeAnswer(sampleQuestions[1], ['Linear Regression']).isCorrect, false);
  assert.equal(
    evaluatePracticeAnswer(sampleQuestions[1], ['Logistic Regression', 'Linear Regression']).isCorrect,
    true
  );
  // Also handle pipe-delimited MSQ strings emitted by structured AI JSON
  assert.equal(
    evaluatePracticeAnswer(
      { ...sampleQuestions[1], correctAnswer: 'Linear Regression | Logistic Regression' },
      ['Logistic Regression', 'Linear Regression']
    ).isCorrect,
    true
  );

  // Numerical tolerance
  assert.equal(evaluatePracticeAnswer(sampleQuestions[2], '3.04').isCorrect, true);
  assert.equal(evaluatePracticeAnswer(sampleQuestions[2], '3.2').isCorrect, false);

  // True/False
  assert.equal(evaluatePracticeAnswer(sampleQuestions[3], true).isCorrect, true);
  assert.equal(evaluatePracticeAnswer(sampleQuestions[3], false).isCorrect, false);
});

test('summarizes practice accuracy and identifies weak topics', () => {
  const evals = [
    evaluatePracticeAnswer(sampleQuestions[0], '1'),
    evaluatePracticeAnswer(sampleQuestions[1], ['Linear Regression']),
    evaluatePracticeAnswer(sampleQuestions[2], 3),
    evaluatePracticeAnswer(sampleQuestions[3], true),
  ];
  const summary = summarizePracticeResults(sampleQuestions, evals);
  assert.equal(summary.total, 4);
  assert.equal(summary.correct, 3);
  assert.equal(summary.accuracyPercent, 75);
  assert.deepEqual(summary.weakTopics, ['Machine Learning']);
  assert.deepEqual(summary.incorrectIds, ['q2']);
});
