import test from 'node:test';
import assert from 'node:assert/strict';
import {
  solveLinear,
  solveQuadratic,
  normalPdf,
  normalCdf,
  calculateBayesPosterior,
  activationValue,
  gradientDescentStep,
  generateBubbleSortSteps,
  generateBinarySearchSteps,
  evaluateLogicGate,
  transformMatrix2D,
} from './mathEngine';

test('linear equation solver computes y and x-intercept accurately', () => {
  const res = solveLinear(2, -6, 5);
  assert.equal(res.y, 4);
  assert.equal(res.xIntercept, 3);
  assert.equal(solveLinear(0, 5, 10).xIntercept, null);
});

test('quadratic solver computes discriminant, vertex, and real roots', () => {
  // x^2 - 5x + 6 = 0 => roots 2, 3; vertex (2.5, -0.25)
  const res = solveQuadratic(1, -5, 6);
  assert.equal(res.rootType, 'two_real');
  assert.equal(res.discriminant, 1);
  assert.deepEqual(res.roots, [2, 3]);
  assert.equal(res.vertexX, 2.5);
  assert.equal(res.vertexY, -0.25);

  const complexRes = solveQuadratic(1, 0, 4);
  assert.equal(complexRes.rootType, 'complex');
  assert.deepEqual(complexRes.roots, []);
});

test('normal PDF and CDF return accurate standard normal values', () => {
  const peak = normalPdf(0, 0, 1);
  assert.ok(Math.abs(peak - 0.398942) < 1e-4);
  const cdfZero = normalCdf(0, 0, 1);
  assert.ok(Math.abs(cdfZero - 0.5) < 1e-5);
  const cdfOneSigma = normalCdf(1, 0, 1) - normalCdf(-1, 0, 1);
  assert.ok(Math.abs(cdfOneSigma - 0.6827) < 1e-3);
});

test('Bayes posterior theorem calculates exact conditional probability', () => {
  // Disease prevalence 1%, sensitivity 99%, false positive 5%
  const { posteriorAGivenB, evidenceB } = calculateBayesPosterior(0.01, 0.99, 0.05);
  assert.ok(Math.abs(evidenceB - 0.0594) < 1e-4);
  assert.ok(Math.abs(posteriorAGivenB - 0.166667) < 1e-4);
});

test('activation functions and gradient descent step behave deterministically', () => {
  assert.equal(activationValue('relu', -3), 0);
  assert.equal(activationValue('relu', 4), 4);
  assert.ok(Math.abs(activationValue('sigmoid', 0) - 0.5) < 1e-6);

  const step = gradientDescentStep(6, 0.1, 'quadratic');
  // f(x) = (x-2)^2 + 1 => f'(6) = 8 => nextX = 6 - 0.8 = 5.2
  assert.equal(step.grad, 8);
  assert.equal(step.nextX, 5.2);
});

test('bubble sort and binary search generators produce correct final states', () => {
  const sortSteps = generateBubbleSortSteps([5, 1, 4, 2]);
  const last = sortSteps[sortSteps.length - 1];
  assert.deepEqual(last.array, [1, 2, 4, 5]);

  const searchSteps = generateBinarySearchSteps([2, 5, 8, 12, 16, 23], 16);
  const foundStep = searchSteps[searchSteps.length - 1];
  assert.equal(foundStep.found, true);
  assert.equal(foundStep.mid, 4);
});

test('logic gates and 2D matrix transformations match expected truth values', () => {
  assert.equal(evaluateLogicGate('XOR', true, true), false);
  assert.equal(evaluateLogicGate('XOR', true, false), true);
  assert.equal(evaluateLogicGate('NAND', true, true), false);
  assert.equal(evaluateLogicGate('NOT', false), true);

  const rotated = transformMatrix2D([[0, -1], [1, 0]], [3, 2]);
  assert.deepEqual(rotated, [-2, 3]);
});
