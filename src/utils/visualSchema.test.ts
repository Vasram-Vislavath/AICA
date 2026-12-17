import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cleanMermaidCode,
  isSafeHttpUrl,
  normalizeLesson,
  sanitizeExamQuestions,
  sanitizeSources,
  sanitizeSvgMarkup,
  sanitizeVisualSpec,
} from './visualSchema';
import { SEED_LESSONS } from '../data/seedLessons';

test('isSafeHttpUrl allows https/http and blocks javascript/data URIs', () => {
  assert.equal(isSafeHttpUrl('https://nptel.ac.in/courses'), true);
  assert.equal(isSafeHttpUrl('http://ocw.mit.edu'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeHttpUrl('not-a-url'), false);
});

test('sanitizeSources deduplicates and filters unsafe links', () => {
  const res = sanitizeSources([
    { title: 'NPTEL', url: 'https://nptel.ac.in/course' },
    { title: 'Duplicate', url: 'https://nptel.ac.in/course' },
    { title: 'Evil', url: 'javascript:alert(1)' },
  ]);
  assert.equal(res.length, 1);
  assert.equal(res[0].domain, 'nptel.ac.in');
});

test('cleanMermaidCode strips markdown fences and rejects unsafe injections', () => {
  const valid = cleanMermaidCode('```mermaid\nflowchart TD\nA[Start] --> B[End]\n```');
  assert.equal(valid, 'flowchart TD\nA[Start] --> B[End]');
  assert.equal(cleanMermaidCode('flowchart TD\nA["<script>alert(1)</script>"]'), undefined);
  assert.equal(cleanMermaidCode('just plain prose'), undefined);
});

test('sanitizeSvgMarkup removes script tags and inline event handlers', () => {
  const dirty = '<svg onload="alert(1)"><script>evil()</script><a xlink:href="javascript:alert(1)">link</a></svg>';
  const clean = sanitizeSvgMarkup(dirty);
  assert.equal(clean.includes('<script'), false);
  assert.equal(clean.includes('onload='), false);
  assert.equal(clean.includes('javascript:'), false);
});

test('sanitizeVisualSpec filters invalid graph points and normalizes type', () => {
  const spec = sanitizeVisualSpec({
    type: 'graph',
    title: 'Linear Plot',
    graphSpec: {
      chartType: 'line',
      xLabel: 'x',
      yLabel: 'y',
      seriesName: 'f(x)',
      points: [
        { x: 0, y: 1 },
        { x: 1, y: 'NaN' },
        { x: 2, y: 5 },
      ],
    },
  });
  assert.equal(spec.type, 'graph');
  assert.equal(spec.graphSpec?.points.length, 2);
});

test('sanitizeExamQuestions never marks PYQ verified without safe officialSourceUrl', () => {
  const out = sanitizeExamQuestions([
    {
      examName: 'GATE CS',
      isVerifiedPyq: true,
      question: 'What is worst-case binary search complexity?',
      correctAnswer: 'O(log n)',
      conceptRequired: 'Divide and conquer',
      solutionSteps: ['Halve each iteration'],
      officialSourceUrl: '',
    },
    {
      examName: 'GATE DA',
      isVerifiedPyq: true,
      question: 'Bayes rule question',
      correctAnswer: '0.5',
      conceptRequired: 'Conditional probability',
      solutionSteps: ['Apply Bayes'],
      officialSourceUrl: 'https://gate2025.iitr.ac.in/papers',
    },
  ]);
  assert.equal(out[0].isVerifiedPyq, false);
  assert.equal(out[0].sourceLabel, 'Exam-style Practice Question — AI Generated');
  assert.equal(out[1].isVerifiedPyq, true);
  assert.equal(out[1].sourceLabel, 'Verified Previous-Year Question');
});

test('normalizeLesson enriches legacy seed lessons cleanly with Phase 1-5 structures', () => {
  const norm = normalizeLesson(SEED_LESSONS['explain probability']);
  assert.ok(norm.prerequisites.length > 0);
  assert.ok(norm.prerequisites[0].whyRequired);
  assert.ok(norm.realWorldExamples[0].result);
  assert.ok(Array.isArray(norm.logicSteps) && norm.logicSteps.length > 0);
});

test('sanitizeVisualSpec preserves layoutDirection, step colorTokens, comparison columns, and variableColors', () => {
  const spec = sanitizeVisualSpec({
    type: 'comparison',
    title: 'AI Career Roles',
    layoutDirection: 'horizontal',
    colorTheme: 'blue',
    steps: [
      { label: 'Step 1', detail: 'Data prep', example: 'Clean CSV', colorToken: 'blue', stepNumber: 1 },
      { label: 'Step 2', detail: 'Train', colorToken: 'purple', stepNumber: 2 },
    ],
    comparison: {
      leftTitle: 'Engineer',
      rightTitle: 'Scientist',
      rows: [{ aspect: 'Focus', left: 'Production', right: 'Theory' }],
      columns: [
        {
          title: 'AI Engineer',
          colorToken: 'blue',
          highlights: [{ label: 'Focus', value: 'Production systems' }],
          example: 'Build RAG APIs',
        },
        {
          title: 'AI Research Scientist',
          colorToken: 'purple',
          highlights: [{ label: 'Focus', value: 'Novel architectures' }],
          example: 'Publish papers',
        },
      ],
    },
    graphSpec: {
      chartType: 'line',
      xLabel: 'x',
      yLabel: 'y',
      seriesName: 'Prediction',
      variableColors: [{ symbol: '\\beta_0', meaning: 'Intercept', colorToken: 'orange' }],
      points: [
        { x: 0, y: 1 },
        { x: 1, y: 3 },
      ],
    },
  });

  assert.equal(spec.layoutDirection, 'horizontal');
  assert.equal(spec.colorTheme, 'blue');
  assert.equal(spec.steps?.[0]?.colorToken, 'blue');
  assert.equal(spec.steps?.[0]?.example, 'Clean CSV');
  assert.equal(spec.comparison?.columns?.length, 2);
  assert.equal(spec.comparison?.columns?.[1]?.colorToken, 'purple');
  assert.equal(spec.graphSpec?.variableColors?.[0]?.colorToken, 'orange');
});

test('trigonometry seed lesson includes valid visual, code, and degree formulas', () => {
  const trig = normalizeLesson(SEED_LESSONS['trigonometry']);
  assert.ok(trig.topicTitle.toLowerCase().includes('trigonometry'));
  assert.equal(trig.practicalImplementation.codeLanguage, 'python');
  assert.ok(trig.mathDetails?.formulaLatex.includes('90^\\circ'));
});

