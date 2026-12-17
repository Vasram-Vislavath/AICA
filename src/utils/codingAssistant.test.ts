import test from 'node:test';
import assert from 'node:assert/strict';
import { addLineNumbers, detectCodingIntent } from './codingAssistant';

test('detectCodingIntent routes explicit and natural coding prompts accurately', () => {
  assert.equal(detectCodingIntent('Write a python function to reverse a string'), 'code_only');
  assert.equal(detectCodingIntent('Explain this code line by line: def f(x): return x*2'), 'explain');
  assert.equal(detectCodingIntent('Debug this TypeError in my loop'), 'debug');
  assert.equal(detectCodingIntent('What is the output of print([1,2][::-1])?'), 'output');
  assert.equal(detectCodingIntent('Optimize this O(n^2) nested loop'), 'optimize');
  assert.equal(detectCodingIntent('Explain the algorithm and pseudocode for binary search'), 'algorithm');
  assert.equal(detectCodingIntent('Teach me how recursion works from scratch'), 'learn_concept');
  assert.equal(detectCodingIntent('Write a function', 'debug'), 'debug');
});

test('addLineNumbers splits code into numbered lines cleanly', () => {
  const numbered = addLineNumbers('const a = 1;\nconsole.log(a);');
  assert.deepEqual(numbered, [
    { line: 1, text: 'const a = 1;' },
    { line: 2, text: 'console.log(a);' },
  ]);
});
