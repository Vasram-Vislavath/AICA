export type TextAlignment = 'left' | 'center' | 'right';

export type RichBlock =
  | { kind: 'code'; lang: string; text: string }
  | { kind: 'math'; latex: string }
  | { kind: 'table'; headers: string[]; alignments: TextAlignment[]; rows: string[][] }
  | { kind: 'heading'; level: 1 | 2 | 3 | 4; text: string }
  | { kind: 'blockquote'; text: string }
  | { kind: 'list'; ordered: boolean; items: string[] }
  | { kind: 'hr' }
  | { kind: 'paragraph'; text: string };

export type InlineToken =
  | { kind: 'text'; text: string }
  | { kind: 'math'; latex: string; display?: boolean }
  | { kind: 'code'; text: string }
  | { kind: 'bold'; children: InlineToken[] }
  | { kind: 'italic'; children: InlineToken[] };

const LATEX_ENV_NAMES =
  'equation\\*?|align\\*?|aligned|gather\\*?|gathered|bmatrix|pmatrix|vmatrix|Bmatrix|Vmatrix|matrix|cases|array|split';

const LATEX_ENV_REGEX = new RegExp(
  `\\\\begin\\{(${LATEX_ENV_NAMES})\\}[\\s\\S]*?\\\\end\\{\\1\\}`,
  'g'
);

const KNOWN_LATEX_COMMANDS = [
  'frac', 'dfrac', 'tfrac', 'cfrac', 'sqrt', 'nthroot',
  'sum', 'prod', 'coprod', 'int', 'iint', 'iiint', 'oint', 'lim', 'limsup', 'liminf',
  'sup', 'inf', 'max', 'min', 'arg', 'argmax', 'argmin', 'det', 'dim', 'ker', 'rank', 'tr', 'Pr',
  'sin', 'cos', 'tan', 'csc', 'sec', 'cot', 'arcsin', 'arccos', 'arctan', 'sinh', 'cosh', 'tanh',
  'log', 'ln', 'exp', 'deg',
  'alpha', 'beta', 'gamma', 'delta', 'epsilon', 'varepsilon', 'zeta', 'eta', 'theta', 'vartheta',
  'iota', 'kappa', 'lambda', 'mu', 'nu', 'xi', 'pi', 'varpi', 'rho', 'varrho', 'sigma', 'varsigma',
  'tau', 'upsilon', 'phi', 'varphi', 'chi', 'psi', 'omega',
  'Gamma', 'Delta', 'Theta', 'Lambda', 'Xi', 'Pi', 'Sigma', 'Upsilon', 'Phi', 'Psi', 'Omega',
  'nabla', 'partial', 'infty', 'forall', 'exists', 'nexists', 'emptyset', 'varnothing', 'ell', 'hbar',
  'in', 'notin', 'subset', 'subseteq', 'supset', 'supseteq', 'cup', 'cap', 'setminus',
  'land', 'lor', 'lnot', 'neg', 'implies', 'iff', 'to', 'mapsto', 'rightarrow', 'leftarrow',
  'leftrightarrow', 'Rightarrow', 'Leftarrow', 'Leftrightarrow', 'therefore', 'because',
  'approx', 'equiv', 'cong', 'sim', 'simeq', 'propto', 'doteq', 'neq', 'ne', 'le', 'leq', 'ge', 'geq', 'll', 'gg',
  'pm', 'mp', 'times', 'cdot', 'div', 'ast', 'star', 'circ', 'degree', 'bullet', 'oplus', 'otimes',
  'perp', 'parallel', 'angle', 'triangle', 'square',
  'bar', 'overline', 'underline', 'hat', 'widehat', 'tilde', 'widetilde', 'vec', 'dot', 'ddot',
  'left', 'right', 'langle', 'rangle', 'lfloor', 'rfloor', 'lceil', 'rceil',
  'binom', 'choose', 'text', 'textbf', 'textit', 'textrm', 'mathrm', 'mathbf', 'mathbb', 'mathcal', 'boldsymbol', 'operatorname',
  'quad', 'qquad', 'dots', 'cdots', 'ldots', 'vdots', 'ddots',
];

const KNOWN_CMD_SET = new Set(KNOWN_LATEX_COMMANDS);

const SHORT_MATH_WORDS = new Set([
  'sin', 'cos', 'tan', 'csc', 'sec', 'cot', 'arcsin', 'arccos', 'arctan',
  'sinh', 'cosh', 'tanh', 'log', 'ln', 'exp', 'lim', 'max', 'min', 'sup', 'inf',
  'arg', 'det', 'dim', 'ker', 'rank', 'tr', 'Pr', 'Var', 'Cov', 'Std', 'MSE', 'RMSE', 'MAE',
  'dx', 'dy', 'dz', 'dt', 'du', 'dv', 'dr',
]);

/**
 * Normalizes malformed/escaped mathematical prose WITHOUT altering fenced ```...```
 * code blocks or inline `...` code spans.
 * - Repairs JSON control-char collisions (\b -> \u0008 in \beta/\binom/\begin, \f in \frac, \r in \rho/\rightarrow, \t in \theta/\times/\tau/\text, \n in \nabla/\neq)
 * - Collapses accidental double/multiple-escaped LaTeX commands outside matrix/align row breaks
 * - Preserves matrix/align \\ row separators
 */
export function normalizeMathProse(raw: string): string {
  if (!raw) return '';

  const protectedSpans: string[] = [];
  const protect = (segment: string) => {
    const token = `\uE002AICACODE${protectedSpans.length}\uE003`;
    protectedSpans.push(segment);
    return token;
  };

  // Step 1: Protect fenced code blocks and inline code ticks first
  let working = raw.replace(/```[\s\S]*?```/g, (m) => protect(m));
  working = working.replace(/`[^`\n]+`/g, (m) => protect(m));

  // Step 2: Repair accidental JSON escape collisions in non-code math/prose
  // Note: \u0008 (\b), \u000c (\f), \u000d (\r) have no valid place in educational prose.
  working = working
    .replace(/\u0008(?=[a-zA-Z]{2,})/g, '\\b')
    .replace(/\u000c(?=[a-zA-Z]{2,})/g, '\\f')
    .replace(/\u000d(?=[a-zA-Z]{2,})/g, '\\r')
    .replace(/\t(?=(?:heta|ext(?:bf|it|rm)?\{|imes|au\b|ilde|riangle|herefore|frac|op\b))/g, '\\t')
    .replace(/\n(?=(?:abla\b|abla_|eq\b|otin\b|exists\b|throot\b))/g, '\\n');

  // Step 3: Preserve LaTeX matrix/cases/align environments while collapsing double-escaped commands elsewhere
  const envSpans: string[] = [];
  working = working.replace(LATEX_ENV_REGEX, (envBlock) => {
    // Inside environments, preserve matrix row breaks `\\` followed by whitespace/digits,
    // only repairing quad-escaped commands `\\\\cmd` -> `\cmd` or `\\knownCmd` when unambiguous
    const repairedEnv = envBlock.replace(/\\\\{2,}([a-zA-Z]+)/g, (_, cmd) =>
      KNOWN_CMD_SET.has(cmd) ? `\\${cmd}` : `\\\\${cmd}`
    );
    const token = `\uE004AICAENV${envSpans.length}\uE005`;
    envSpans.push(repairedEnv);
    return token;
  });

  // Collapse double/triple/quadruple escaped delimiters and known commands outside environments
  working = working
    .replace(/\\{2,}(\(|\)|\[|\])/g, '\\$1')
    .replace(/\\{2,}(begin|end)(?=\{)/g, '\\$1')
    .replace(/\\{2,}([a-zA-Z]+)/g, (full, cmd: string) =>
      KNOWN_CMD_SET.has(cmd) ? `\\${cmd}` : full
    );

  // Restore environments and protected code spans
  working = working.replace(/\uE004AICAENV(\d+)\uE005/g, (_, idx) => envSpans[Number(idx)] ?? '');
  working = working.replace(/\uE002AICACODE(\d+)\uE003/g, (_, idx) => protectedSpans[Number(idx)] ?? '');

  return working;
}

/**
 * Cleans outer $...$, $$...$$, \[...\], \(...\) delimiters from a standalone formula string
 * and normalizes accidentally escaped LaTeX commands.
 */
export function stripMathDelimiters(raw: string): string {
  let s = normalizeMathProse((raw ?? '').trim());
  if (!s) return '';

  // Unwrap repeated outer pairs safely
  for (let pass = 0; pass < 2; pass++) {
    if (s.startsWith('$$') && s.endsWith('$$') && s.length > 4) {
      s = s.slice(2, -2).trim();
    } else if (s.startsWith('\\[') && s.endsWith('\\]') && s.length > 4) {
      s = s.slice(2, -2).trim();
    } else if (s.startsWith('\\(') && s.endsWith('\\)') && s.length > 4) {
      s = s.slice(2, -2).trim();
    } else if (s.startsWith('$') && s.endsWith('$') && s.length > 2 && !s.slice(1, -1).includes('$')) {
      s = s.slice(1, -1).trim();
    }
  }
  return s;
}

function isTableSeparatorLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|') || !trimmed.includes('-')) return false;
  const cells = splitTableRow(trimmed);
  return cells.length > 0 && cells.every((c) => /^:?-{2,}:?$/.test(c));
}

function splitTableRow(line: string): string[] {
  let trimmed = line.trim();
  if (trimmed.startsWith('|')) trimmed = trimmed.slice(1);
  if (trimmed.endsWith('|')) trimmed = trimmed.slice(0, -1);

  const cells: string[] = [];
  let cur = '';
  let inSingleMath = false;
  let inDoubleMath = false;
  let inParenMath = false;
  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i];
    if (ch === '\\' && i + 1 < trimmed.length) {
      const next = trimmed[i + 1];
      if (next === '(') inParenMath = true;
      else if (next === ')') inParenMath = false;
      cur += ch + next;
      i++;
      continue;
    }
    if (ch === '$') {
      if (trimmed[i + 1] === '$') {
        inDoubleMath = !inDoubleMath;
        cur += '$$';
        i++;
        continue;
      }
      if (!inDoubleMath) inSingleMath = !inSingleMath;
      cur += ch;
      continue;
    }
    if (ch === '|' && !inSingleMath && !inDoubleMath && !inParenMath) {
      cells.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  cells.push(cur.trim());
  return cells;
}

function parseAlignments(sepLine: string): TextAlignment[] {
  return splitTableRow(sepLine).map((cell) => {
    const left = cell.startsWith(':');
    const right = cell.endsWith(':');
    if (left && right) return 'center';
    if (right) return 'right';
    return 'left';
  });
}

function splitTopLevelFencedAndDisplay(input: string): Array<
  | { kind: 'code'; lang: string; text: string }
  | { kind: 'math'; latex: string }
  | { kind: 'text'; text: string }
> {
  const out: Array<
    | { kind: 'code'; lang: string; text: string }
    | { kind: 'math'; latex: string }
    | { kind: 'text'; text: string }
  > = [];

  // Step 1: extract fenced code blocks first so LaTeX/Python source code inside ```...``` stays untouched
  const codeRegex = /```([a-zA-Z0-9_-]*)\r?\n([\s\S]*?)```/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  const textChunks: Array<{ kind: 'code'; lang: string; text: string } | { kind: 'raw'; text: string }> = [];
  while ((match = codeRegex.exec(input)) !== null) {
    if (match.index > lastIdx) {
      textChunks.push({ kind: 'raw', text: input.slice(lastIdx, match.index) });
    }
    textChunks.push({ kind: 'code', lang: match[1] || 'text', text: match[2].trimEnd() });
    lastIdx = codeRegex.lastIndex;
  }
  if (lastIdx < input.length) {
    textChunks.push({ kind: 'raw', text: input.slice(lastIdx) });
  }

  // Step 2: inside non-code chunks, normalize math prose, then extract display math blocks:
  // $$...$$, \[...\], or bare \begin{env}...\end{env}
  const displayMathRegex = new RegExp(
    `\\$\\$([\\s\\S]+?)\\$\\$|\\\\\\[([\\s\\S]+?)\\\\\\]|(\\\\begin\\{(${LATEX_ENV_NAMES})\\}[\\s\\S]*?\\\\end\\{\\4\\})`,
    'g'
  );

  for (const chunk of textChunks) {
    if (chunk.kind === 'code') {
      out.push(chunk);
      continue;
    }

    const raw = normalizeMathProse(chunk.text);
    let pos = 0;
    let m: RegExpExecArray | null;
    displayMathRegex.lastIndex = 0;

    while ((m = displayMathRegex.exec(raw)) !== null) {
      const fullMatch = m[0];
      const inner = (m[1] ?? m[2] ?? m[3] ?? '').trim();
      const before = raw.slice(pos, m.index);
      const after = raw.slice(displayMathRegex.lastIndex);

      // Only treat $$...$$ or \[...\] as a block if it spans multiple lines or stands on its own line
      const isSingleLine = !fullMatch.includes('\n');
      const beforeLineHasText = /[^\n\s][^\n]*$/.test(before);
      const afterLineHasText = /^[^\n]*[^\n\s]/.test(after);
      const isInlineDisplay = isSingleLine && (beforeLineHasText || afterLineHasText);

      if (isInlineDisplay && !m[3]) {
        // Leave single-line inline $$...$$ in text stream so paragraph flow stays intact
        continue;
      }

      if (before.trim()) {
        out.push({ kind: 'text', text: before });
      }
      out.push({ kind: 'math', latex: inner });
      pos = displayMathRegex.lastIndex;
    }

    if (pos < raw.length) {
      out.push({ kind: 'text', text: raw.slice(pos) });
    }
  }

  return out;
}

export function tokenizeMarkdownBlocks(input: string): RichBlock[] {
  const normalized = (input ?? '').replace(/\r\n/g, '\n');
  if (!normalized.trim()) return [];

  const segments = splitTopLevelFencedAndDisplay(normalized);
  const blocks: RichBlock[] = [];

  for (const seg of segments) {
    if (seg.kind === 'code') {
      blocks.push(seg);
      continue;
    }
    if (seg.kind === 'math') {
      blocks.push(seg);
      continue;
    }

    const lines = seg.text.split('\n');
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      if (!trimmed) {
        i++;
        continue;
      }

      // Horizontal rule
      if (/^(?:-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
        blocks.push({ kind: 'hr' });
        i++;
        continue;
      }

      // Markdown table: header line with | followed by separator line | --- |
      if (trimmed.includes('|') && i + 1 < lines.length && isTableSeparatorLine(lines[i + 1])) {
        const headers = splitTableRow(trimmed);
        const alignments = parseAlignments(lines[i + 1]);
        const rows: string[][] = [];
        i += 2;
        while (i < lines.length) {
          const rowLine = lines[i].trim();
          if (!rowLine || !rowLine.includes('|')) break;
          rows.push(splitTableRow(rowLine));
          i++;
        }
        blocks.push({ kind: 'table', headers, alignments, rows });
        continue;
      }

      // Headings
      const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
      if (headingMatch) {
        blocks.push({
          kind: 'heading',
          level: headingMatch[1].length as 1 | 2 | 3 | 4,
          text: headingMatch[2],
        });
        i++;
        continue;
      }

      // Blockquote
      if (trimmed.startsWith('> ')) {
        const quoteLines: string[] = [];
        while (i < lines.length && lines[i].trim().startsWith('> ')) {
          quoteLines.push(lines[i].trim().slice(2));
          i++;
        }
        blocks.push({ kind: 'blockquote', text: quoteLines.join(' ') });
        continue;
      }

      // Unordered list
      if (/^[-*]\s+/.test(trimmed)) {
        const items: string[] = [];
        while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
          i++;
        }
        blocks.push({ kind: 'list', ordered: false, items });
        continue;
      }

      // Ordered list
      if (/^\d+\.\s+/.test(trimmed)) {
        const items: string[] = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
          i++;
        }
        blocks.push({ kind: 'list', ordered: true, items });
        continue;
      }

      // Normal paragraph (keep line breaks distinct for single-line math & prose)
      blocks.push({ kind: 'paragraph', text: line });
      i++;
    }
  }

  return blocks;
}

/**
 * Checks if a substring looks like an authentic inline math expression rather than currency ($5 ... $10).
 */
function isValidDollarMathContent(inner: string): boolean {
  if (!inner) return false;
  if (/^\s|\s$/.test(inner)) return false;
  // Guard currency pairs such as "$5 and $10" or "$12.50 to $20"
  if (/^\d[\d,.\s]*(?:and|or|to|per|for|more|less|usd|inr)\b/i.test(inner)) {
    return false;
  }
  return true;
}

/**
 * Extracts balanced {...} groups starting at index `start` (which should point to '{').
 */
function consumeBracedGroup(text: string, start: number): number {
  if (text[start] !== '{') return start;
  let depth = 0;
  for (let i = start; i < text.length; i++) {
    if (text[i] === '\\' && i + 1 < text.length) {
      i++;
      continue;
    }
    if (text[i] === '{') depth++;
    else if (text[i] === '}') {
      depth--;
      if (depth === 0) return i + 1;
    }
  }
  return text.length;
}

/**
 * Finds the span of a bare LaTeX expression starting at a known `\command` so adjacent
 * subscripts (`_{...}`), superscripts (`^{...}`), braces (`{...}`), and RHS equation tokens render together.
 */
function scanBareLatexCommandEnd(text: string, cmdStart: number): number {
  let idx = cmdStart + 1; // skip '\'
  while (idx < text.length && /[a-zA-Z]/.test(text[idx])) idx++;

  // Special case: \left ... \right
  const cmdName = text.slice(cmdStart + 1, idx);
  if (cmdName === 'left') {
    const rightIdx = text.indexOf('\\right', idx);
    if (rightIdx !== -1) {
      let endRight = rightIdx + 6;
      if (endRight < text.length && text[endRight] === '\\') endRight++;
      if (endRight < text.length) endRight++;
      return endRight;
    }
  }

  // Consume contiguous arguments: {..}, [..], _.., ^.. and immediate math continuations
  while (idx < text.length) {
    if (text[idx] === '{') {
      idx = consumeBracedGroup(text, idx);
      continue;
    }
    if (text[idx] === '[' && cmdName === 'sqrt') {
      const closeBracket = text.indexOf(']', idx);
      if (closeBracket !== -1) {
        idx = closeBracket + 1;
        continue;
      }
    }
    if (text[idx] === '_' || text[idx] === '^') {
      idx++;
      if (idx < text.length && text[idx] === '{') {
        idx = consumeBracedGroup(text, idx);
      } else if (idx < text.length && text[idx] === '\\') {
        idx = scanBareLatexCommandEnd(text, idx);
      } else if (idx < text.length && /[a-zA-Z0-9+-]/.test(text[idx])) {
        idx++;
      }
      continue;
    }
    // Function call or parenthesized argument right after command (e.g. \sin(x), \det(A), \log_2(n))
    if (text[idx] === '(') {
      let depth = 0;
      let j = idx;
      while (j < text.length) {
        if (text[j] === '(') depth++;
        else if (text[j] === ')') {
          depth--;
          if (depth === 0) {
            idx = j + 1;
            break;
          }
        }
        j++;
      }
      if (depth === 0) continue;
    }
    break;
  }

  return idx;
}

/**
 * Checks whether a left-hand token string is a valid algebraic LHS/coefficient rather than English prose.
 */
function isMathLeftToken(tok: string): boolean {
  if (!tok) return false;
  if (/^\d+(?:\.\d+)?$/.test(tok)) return true;
  if (/^[a-zA-Z]$/.test(tok)) return true;
  if (/^[a-zA-Z][_^](?:\{[^}]+\}|[a-zA-Z0-9+-])$/.test(tok)) return true;
  if (SHORT_MATH_WORDS.has(tok)) return true;
  // Function-like math LHS: f(x), P(A|B), Var(X), E(Y), y(t)
  const fnMatch = tok.match(/^([a-zA-Z]+)\([^()\n]+\)$/);
  if (fnMatch) {
    const fnName = fnMatch[1];
    return fnName.length === 1 || SHORT_MATH_WORDS.has(fnName);
  }
  return false;
}

/**
 * Expands backwards from a detected bare `\command` to include attached bases (`90^\circ`, `2\pi`)
 * and immediate algebraic LHS assignments (`y = \beta_0 + \beta_1 x + \epsilon`).
 */
function expandBareMathStart(segment: string, plainStart: number, cmdStart: number): number {
  let start = cmdStart;

  // 1. Numeric coefficient immediately attached to command: e.g. `2\pi`, `3\sigma`
  if (start > plainStart && /[0-9]/.test(segment[start - 1])) {
    let k = start - 1;
    while (k >= plainStart && /[0-9.]/.test(segment[k])) k--;
    if (k < plainStart || /[\s(=+\-*/[,{]/.test(segment[k])) {
      start = k + 1;
    }
  }

  // 2. Immediately preceding superscript/subscript operator (`90^\circ`, `e^{-\lambda}`, `x^\circ`)
  const prefixBeforeCmd = segment.slice(plainStart, start);
  const supMatch = prefixBeforeCmd.match(/((?:\([^()\n]+\)|[a-zA-Z0-9.]+)\s*[_^]\s*)$/);
  if (supMatch) {
    const candidateStart = start - supMatch[1].length;
    const beforeCandidate = segment.slice(plainStart, candidateStart);
    if (
      !beforeCandidate ||
      /[\s(=+\-*/[,:{<>]/.test(beforeCandidate[beforeCandidate.length - 1])
    ) {
      start = candidateStart;
    }
  }

  // 3. Chain backwards over algebraic LHS tokens separated by `=`, `≈`, `~`, `+`, `-`, `*`, `/`
  while (start > plainStart) {
    const before = segment.slice(plainStart, start);
    const lhsMatch = before.match(
      /((?:[a-zA-Z]+\([^()\n]{1,24}\)|[a-zA-Z][_^](?:\{[^}]+\}|[a-zA-Z0-9+-])|[a-zA-Z0-9.]+)\s*(?:=|≈|~=|[+\-*/<>])\s*)$/
    );
    if (!lhsMatch) break;
    const fullPrefix = lhsMatch[1];
    const tokenPart = fullPrefix.replace(/\s*(?:=|≈|~=|[+\-*/<>])\s*$/, '');
    const candidateStart = start - fullPrefix.length;
    const charBefore = candidateStart > plainStart ? segment[candidateStart - 1] : '';
    if (charBefore && /[a-zA-Z0-9]/.test(charBefore)) break;
    if (!isMathLeftToken(tokenPart)) break;
    start = candidateStart;
  }

  return start;
}

/**
 * Splits plain segments containing bare superscripts/subscripts (without `\`), such as
 * `x^2 + y^2 = r^2`, `e^{-x}`, `a_1`, `R^2`, while leaving prose and snake_case untouched.
 */
function splitBareExponentsAndSubscripts(text: string): InlineToken[] {
  if (!text || (!text.includes('^') && !text.includes('_'))) {
    return text ? [{ kind: 'text', text }] : [];
  }

  // Match unambiguous math tokens like `x^2`, `e^{-x}`, `R^2`, `x_i`, `y_{hat}` chained by math operators
  const bareScriptRegex =
    /(?<![a-zA-Z0-9_/])(?:[a-zA-Z](?:[_^](?:\{[^}\n]+\}|[a-zA-Z0-9+-]))|[0-9]+(?:\.[0-9]+)?\^(?:\{[^}\n]+\}|[a-zA-Z0-9+-]+))(?:\s*[=+\-*/<>]\s*(?:[a-zA-Z0-9.]+(?:[_^](?:\{[^}\n]+\}|[a-zA-Z0-9+-]))?|[a-zA-Z]\([^()\n]{1,20}\)))*/g;

  const out: InlineToken[] = [];
  let cursor = 0;
  let m: RegExpExecArray | null;

  while ((m = bareScriptRegex.exec(text)) !== null) {
    const matchStr = m[0].trim();
    const afterChar = text[bareScriptRegex.lastIndex] ?? '';
    // Avoid breaking snake_case like a_word or footnotes [^1]
    if (afterChar && /[a-zA-Z]/.test(afterChar)) continue;
    if (m.index > cursor) {
      out.push({ kind: 'text', text: text.slice(cursor, m.index) });
    }
    out.push({ kind: 'math', latex: matchStr, display: false });
    cursor = bareScriptRegex.lastIndex;
  }

  if (cursor < text.length) {
    out.push({ kind: 'text', text: text.slice(cursor) });
  }
  return out.length > 0 ? out : [{ kind: 'text', text }];
}

/**
 * Splits plain text that contains bare LaTeX commands (like \frac{a}{b}, \theta, \sum_{i=1}^n, 90^\circ, y = \beta_0 + \beta_1 x)
 * without surrounding $ delimiters into text + math inline tokens.
 */
function splitBareLatexSegments(text: string): InlineToken[] {
  if (!text) return [];
  if (!text.includes('\\')) {
    return splitBareExponentsAndSubscripts(text);
  }

  const tokens: InlineToken[] = [];
  let cursor = 0;
  LATEX_ENV_REGEX.lastIndex = 0;
  let envMatch: RegExpExecArray | null;

  const pushPlainChunk = (chunk: string) => {
    if (!chunk) return;
    tokens.push(...splitBareExponentsAndSubscripts(chunk));
  };

  const pushCommandScan = (segment: string) => {
    let i = 0;
    let plainStart = 0;

    while (i < segment.length) {
      if (segment[i] === '\\' && i + 1 < segment.length && /[a-zA-Z]/.test(segment[i + 1])) {
        let j = i + 1;
        while (j < segment.length && /[a-zA-Z]/.test(segment[j])) j++;
        const cmd = segment.slice(i + 1, j);

        if (KNOWN_CMD_SET.has(cmd)) {
          const mathStart = expandBareMathStart(segment, plainStart, i);
          let end = scanBareLatexCommandEnd(segment, i);

          // Extend forward across chained math operators + math tokens (e.g. "y = \beta_0 + \beta_1 x + \epsilon")
          while (end < segment.length) {
            const rest = segment.slice(end);
            const operatorChain = rest.match(
              /^\s*(?:[=+\-*/<>]|\\(?:cdot|times|pm|mp|approx|equiv|neq|le|leq|ge|geq|in|subset|cup|cap|to|rightarrow|implies|iff|quad|qquad|,|;))\s*(?:\\[a-zA-Z]+|[a-zA-Z0-9_()[\]{}|^.,]+)/
            );
            const mathFollower = rest.match(
              /^\s+(?:\\[a-zA-Z]+|[a-zA-Z](?:[_^](?:\{[^}]*\}|[a-zA-Z0-9+-])|\([^)\n]+\))*|\([^)\n]+\))/
            );
            const differentialMatch = rest.match(/^\s+(?:d[a-zA-Z])\b/);
            const matched = operatorChain ?? differentialMatch ?? mathFollower;
            if (!matched) break;
            if (!operatorChain && /^\s+(?:is|are|was|were|and|or|to|of|for|in|by|the|that|which|with|from|where|if|then|when|as|at|on)\b/i.test(rest)) {
              break;
            }
            const mStr = matched[0];
            const tailMatch = mStr.match(/(\\[a-zA-Z]+|[a-zA-Z0-9_()[\]{}|^.,]+)$/);
            const nextTokenStart = tailMatch ? end + mStr.length - tailMatch[0].length : end + mStr.length;
            if (segment[nextTokenStart] === '\\') {
              end = scanBareLatexCommandEnd(segment, nextTokenStart);
            } else {
              let k = end + mStr.length;
              while (k < segment.length && (segment[k] === '^' || segment[k] === '_' || segment[k] === '(')) {
                if (segment[k] === '^' || segment[k] === '_') {
                  k++;
                  if (segment[k] === '{') k = consumeBracedGroup(segment, k);
                  else if (segment[k] === '\\') k = scanBareLatexCommandEnd(segment, k);
                  else if (k < segment.length && /[a-zA-Z0-9+-]/.test(segment[k])) k++;
                } else if (segment[k] === '(') {
                  let d = 0;
                  let m = k;
                  while (m < segment.length) {
                    if (segment[m] === '(') d++;
                    else if (segment[m] === ')') {
                      d--;
                      if (d === 0) {
                        k = m + 1;
                        break;
                      }
                    }
                    m++;
                  }
                  if (d !== 0) break;
                }
              }
              end = k;
            }
          }

          // Do not swallow trailing sentence punctuation (period/comma followed by space or end)
          while (end > mathStart && (segment[end - 1] === '.' || segment[end - 1] === ',') && (end === segment.length || /\s/.test(segment[end]))) {
            end--;
          }

          if (mathStart > plainStart) {
            pushPlainChunk(segment.slice(plainStart, mathStart));
          }
          tokens.push({ kind: 'math', latex: segment.slice(mathStart, end).trim() });
          i = end;
          plainStart = end;
          continue;
        }
      }
      i++;
    }

    if (plainStart < segment.length) {
      pushPlainChunk(segment.slice(plainStart));
    }
  };

  while ((envMatch = LATEX_ENV_REGEX.exec(text)) !== null) {
    if (envMatch.index > cursor) {
      pushCommandScan(text.slice(cursor, envMatch.index));
    }
    tokens.push({ kind: 'math', latex: envMatch[0], display: true });
    cursor = LATEX_ENV_REGEX.lastIndex;
  }

  if (cursor < text.length) {
    pushCommandScan(text.slice(cursor));
  }

  return tokens;
}

export function tokenizeInlineRichText(text: string, allowStyles = true): InlineToken[] {
  if (!text) return [];

  const normalizedInput = allowStyles ? normalizeMathProse(text) : text;

  // Temporarily protect escaped \$ so currency literals stay literal $
  const ESCAPED_DOLLAR_TOKEN = '\uE000AICA_DOLLAR\uE001';
  const prepared = normalizedInput.replace(/\\\$/g, ESCAPED_DOLLAR_TOKEN);
  const restoreDollars = (s: string) => s.replaceAll(ESCAPED_DOLLAR_TOKEN, '$');

  const tokens: InlineToken[] = [];
  let i = 0;
  let plainStart = 0;

  const flushPlain = (endIdx: number) => {
    if (endIdx <= plainStart) return;
    const rawPlain = restoreDollars(prepared.slice(plainStart, endIdx));
    tokens.push(...splitBareLatexSegments(rawPlain));
  };

  while (i < prepared.length) {
    // 1. Inline code: `...`
    if (prepared[i] === '`') {
      const close = prepared.indexOf('`', i + 1);
      if (close !== -1 && !prepared.slice(i + 1, close).includes('\n')) {
        flushPlain(i);
        tokens.push({ kind: 'code', text: restoreDollars(prepared.slice(i + 1, close)) });
        i = close + 1;
        plainStart = i;
        continue;
      }
    }

    // 2. Display-delimiter inside line: $$...$$
    if (prepared[i] === '$' && prepared[i + 1] === '$') {
      const close = prepared.indexOf('$$', i + 2);
      if (close !== -1) {
        const inner = restoreDollars(prepared.slice(i + 2, close)).trim();
        if (inner) {
          flushPlain(i);
          tokens.push({ kind: 'math', latex: inner, display: false });
          i = close + 2;
          plainStart = i;
          continue;
        }
      }
    }

    // 3. Inline LaTeX parens: \(...\) or \[...\]
    if (prepared[i] === '\\' && (prepared[i + 1] === '(' || prepared[i + 1] === '[')) {
      const closeSeq = prepared[i + 1] === '(' ? '\\)' : '\\]';
      const close = prepared.indexOf(closeSeq, i + 2);
      if (close !== -1) {
        const inner = restoreDollars(prepared.slice(i + 2, close)).trim();
        if (inner) {
          flushPlain(i);
          tokens.push({ kind: 'math', latex: inner, display: prepared[i + 1] === '[' });
          i = close + 2;
          plainStart = i;
          continue;
        }
      }
    }

    // 4. Inline single-dollar math: $...$
    if (prepared[i] === '$' && prepared[i + 1] !== '$') {
      let close = i + 1;
      let foundClose = -1;
      while (close < prepared.length) {
        if (prepared[close] === '\n') break;
        if (prepared[close] === '\\' && close + 1 < prepared.length) {
          close += 2;
          continue;
        }
        if (prepared[close] === '$') {
          foundClose = close;
          break;
        }
        close++;
      }
      if (foundClose !== -1) {
        const inner = restoreDollars(prepared.slice(i + 1, foundClose));
        if (isValidDollarMathContent(inner)) {
          flushPlain(i);
          tokens.push({ kind: 'math', latex: inner.trim(), display: false });
          i = foundClose + 1;
          plainStart = i;
          continue;
        }
      }
    }

    // 5. Bold **...** (with recursive math parsing inside)
    if (allowStyles && prepared[i] === '*' && prepared[i + 1] === '*') {
      const close = prepared.indexOf('**', i + 2);
      if (close !== -1 && close > i + 2 && !prepared.slice(i + 2, close).includes('\n')) {
        flushPlain(i);
        const inner = restoreDollars(prepared.slice(i + 2, close));
        tokens.push({ kind: 'bold', children: tokenizeInlineRichText(inner, false) });
        i = close + 2;
        plainStart = i;
        continue;
      }
    }

    // 6. Italic *...* (avoid breaking multiplication 3 * 4)
    if (
      allowStyles &&
      prepared[i] === '*' &&
      prepared[i + 1] !== '*' &&
      prepared[i + 1] &&
      !/\s/.test(prepared[i + 1])
    ) {
      const close = prepared.indexOf('*', i + 1);
      if (
        close !== -1 &&
        close > i + 1 &&
        !/\s/.test(prepared[close - 1]) &&
        !prepared.slice(i + 1, close).includes('\n')
      ) {
        flushPlain(i);
        const inner = restoreDollars(prepared.slice(i + 1, close));
        tokens.push({ kind: 'italic', children: tokenizeInlineRichText(inner, false) });
        i = close + 1;
        plainStart = i;
        continue;
      }
    }

    i++;
  }

  flushPlain(prepared.length);
  return tokens;
}

/**
 * Formats a formula field cleanly as KaTeX LaTeX, cleaning outer delimiters and broken escapes.
 */
export function normalizeDedicatedFormula(raw: string): string {
  return stripMathDelimiters(raw);
}
