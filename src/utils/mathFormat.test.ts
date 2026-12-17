import test from 'node:test';
import assert from 'node:assert/strict';
import katex from 'katex';
import {
  normalizeMathProse,
  stripMathDelimiters,
  tokenizeInlineRichText,
  tokenizeMarkdownBlocks,
} from './mathFormat';

test('stripMathDelimiters unwraps $, $$, \\(...\\), and \\[...\\] cleanly and collapses double-escaped commands', () => {
  assert.equal(stripMathDelimiters('$$x^2 + 1$$'), 'x^2 + 1');
  assert.equal(stripMathDelimiters('$\\frac{a}{b}$'), '\\frac{a}{b}');
  assert.equal(stripMathDelimiters('\\[\\int_0^1 x\\,dx\\]'), '\\int_0^1 x\\,dx');
  assert.equal(stripMathDelimiters('\\(\\alpha + \\beta\\)'), '\\alpha + \\beta');
  assert.equal(stripMathDelimiters('$90^\\\\circ$'), '90^\\circ');
  assert.equal(stripMathDelimiters('$y = \\\\beta_0 + \\\\beta_1 x + \\\\epsilon$'), 'y = \\beta_0 + \\beta_1 x + \\epsilon');
});

test('tokenizeMarkdownBlocks parses multi-line matrices, display equations, and preserves latex code blocks', () => {
  const input = [
    '## Linear Algebra',
    '',
    '$$',
    'A = \\begin{bmatrix} 1 & 2 \\\\ 3 & 4 \\end{bmatrix}',
    '$$',
    '',
    '```latex',
    '\\frac{1}{2} \\sum_{i=1}^n x_i',
    '```',
  ].join('\n');

  const blocks = tokenizeMarkdownBlocks(input);
  assert.equal(blocks[0].kind, 'heading');
  assert.equal(blocks[1].kind, 'math');
  if (blocks[1].kind === 'math') {
    assert.match(blocks[1].latex, /\\begin\{bmatrix\}/);
    assert.match(blocks[1].latex, /1 & 2 \\\\ 3 & 4/);
    const html = katex.renderToString(blocks[1].latex, { displayMode: true, throwOnError: true });
    assert.ok(html.includes('katex-display'));
  }
  assert.equal(blocks[2].kind, 'code');
  if (blocks[2].kind === 'code') {
    assert.equal(blocks[2].lang, 'latex');
    assert.match(blocks[2].text, /\\frac\{1\}\{2\}/);
  }
});

test('tokenizeMarkdownBlocks parses markdown tables without breaking on conditional probability pipes', () => {
  const tableMd = [
    '| Concept | Formula | Notes |',
    '| :--- | :---: | ---: |',
    '| Bayes Rule | $P(A|B) = \\frac{P(B|A)P(A)}{P(B)}$ | Probability |',
    '| Normal PDF | $f(x) = \\frac{1}{\\sigma\\sqrt{2\\pi}} e^{-\\frac{(x-\\mu)^2}{2\\sigma^2}}$ | Statistics |',
  ].join('\n');

  const blocks = tokenizeMarkdownBlocks(tableMd);
  assert.equal(blocks.length, 1);
  assert.equal(blocks[0].kind, 'table');
  if (blocks[0].kind === 'table') {
    assert.deepEqual(blocks[0].headers, ['Concept', 'Formula', 'Notes']);
    assert.deepEqual(blocks[0].alignments, ['left', 'center', 'right']);
    assert.equal(blocks[0].rows.length, 2);
    assert.equal(blocks[0].rows[0].length, 3);
    assert.equal(blocks[0].rows[0][1], '$P(A|B) = \\frac{P(B|A)P(A)}{P(B)}$');
  }
});

test('tokenizeInlineRichText renders inline math across algebra, calculus, probability, statistics, linear algebra and nested bold', () => {
  const mixed =
    '**Quadratic:** $x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$, integral \\(\\int_a^b f(x)\\,dx\\), and bare \\sum_{i=1}^n (x_i - \\mu)^2.';
  const tokens = tokenizeInlineRichText(mixed);

  assert.equal(tokens[0].kind, 'bold');
  const hasMath = tokens.some((t) => t.kind === 'math');
  assert.equal(hasMath, true);

  for (const tok of tokens) {
    if (tok.kind === 'math') {
      const rendered = katex.renderToString(tok.latex, { throwOnError: true });
      assert.ok(rendered.includes('katex'));
    }
  }
});

test('tokenizeInlineRichText protects currency literals and inline code backticks from KaTeX conversion', () => {
  const currency = 'Tickets cost $5 and $10, or \\$20 total, while `\\frac{1}{2}` and `my_variable` stay literal.';
  const tokens = tokenizeInlineRichText(currency);
  assert.equal(tokens.some((t) => t.kind === 'math'), false);
  const codeTok = tokens.find((t) => t.kind === 'code');
  assert.ok(codeTok && codeTok.kind === 'code' && codeTok.text === '\\frac{1}{2}');
});

test('tokenizeInlineRichText renders bare degree symbols, regression equations, control-char accidents, and double-escaped math cleanly', () => {
  const samples = [
    'A right angle is 90^\\circ and half turn is $180^\\\\circ$.',
    'Linear regression model: y = \\beta_0 + \\beta_1 x + \\epsilon.',
    'Repaired JSON escapes: \u0008eta_0 + \u000crac{1}{2} + \theta and \\\\epsilon.',
    'Trig identity: \\sin(90^\\circ - \\theta) = \\cos(\\theta) and x^2 + y^2 = r^2.',
  ];

  for (const sample of samples) {
    const tokens = tokenizeInlineRichText(sample);
    const mathTokens = tokens.filter((t) => t.kind === 'math');
    assert.ok(mathTokens.length > 0, `Expected math tokens for: ${sample}`);
    for (const tok of mathTokens) {
      if (tok.kind === 'math') {
        const html = katex.renderToString(tok.latex, { throwOnError: true });
        assert.ok(html.includes('katex'));
      }
    }
  }
});

test('normalizeMathProse never alters fenced Python/JS code blocks or snake_case identifiers', () => {
  const src = [
    'In math: \\\\beta_0 and 90^\\\\circ.',
    '```python',
    'regex = "\\\\beta_0\\\\frac"',
    'def compute(my_variable, x_val):',
    '    return f"\\\\t{my_variable}"',
    '```',
  ].join('\n');

  const normalized = normalizeMathProse(src);
  assert.match(normalized, /In math: \\beta_0 and 90\^\\circ\./);
  assert.match(normalized, /regex = "\\\\beta_0\\\\frac"/);
  assert.match(normalized, /return f"\\\\t\{my_variable\}"/);

  const snakeTokens = tokenizeInlineRichText('Use snake_case and a_word safely without breaking.');
  assert.equal(snakeTokens.some((t) => t.kind === 'math'), false);
});
