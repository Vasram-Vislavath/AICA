import React, { useMemo, useState } from 'react';
import { Check, Copy, Hash } from 'lucide-react';

interface CodeToken {
  type: 'plain' | 'keyword' | 'string' | 'number' | 'comment' | 'builtin' | 'func' | 'decorator' | 'operator';
  value: string;
}

const PYTHON_KEYWORDS = new Set([
  'False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break', 'class',
  'continue', 'def', 'del', 'elif', 'else', 'except', 'finally', 'for', 'from', 'global',
  'if', 'import', 'in', 'is', 'lambda', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return',
  'try', 'while', 'with', 'yield', 'match', 'case',
]);

const JS_KEYWORDS = new Set([
  'async', 'await', 'break', 'case', 'catch', 'class', 'const', 'continue', 'default', 'delete',
  'do', 'else', 'export', 'extends', 'false', 'finally', 'for', 'from', 'function', 'if',
  'import', 'in', 'instanceof', 'interface', 'let', 'new', 'null', 'of', 'return', 'static',
  'switch', 'this', 'throw', 'true', 'try', 'type', 'typeof', 'undefined', 'var', 'void', 'while',
]);

const SQL_KEYWORDS = new Set([
  'SELECT', 'FROM', 'WHERE', 'JOIN', 'LEFT', 'RIGHT', 'INNER', 'OUTER', 'ON', 'AS', 'GROUP',
  'BY', 'ORDER', 'HAVING', 'LIMIT', 'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE',
  'CREATE', 'TABLE', 'INDEX', 'AND', 'OR', 'NOT', 'NULL', 'IS', 'IN', 'DISTINCT', 'COUNT',
  'SUM', 'AVG', 'MIN', 'MAX', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END', 'ASC', 'DESC',
]);

const BUILTINS = new Set([
  'print', 'len', 'range', 'enumerate', 'zip', 'map', 'filter', 'sum', 'min', 'max', 'abs',
  'round', 'sorted', 'list', 'dict', 'set', 'tuple', 'int', 'float', 'str', 'bool', 'self',
  'np', 'pd', 'math', 'torch', 'tf', 'console', 'Math', 'Array', 'Object', 'String', 'Number',
  'Promise', 'JSON', 'Error',
]);

function normalizeLangLabel(lang?: string): string {
  const l = (lang || 'python').trim().toLowerCase();
  if (l === 'py') return 'python';
  if (l === 'js') return 'javascript';
  if (l === 'ts') return 'typescript';
  if (l === 'sh' || l === 'shell' || l === 'zsh') return 'bash';
  return l || 'code';
}

function tokenizeLine(line: string, lang: string): CodeToken[] {
  const tokens: CodeToken[] = [];
  const lowerLang = normalizeLangLabel(lang);
  const isSql = lowerLang === 'sql';
  const isPyOrBash = lowerLang === 'python' || lowerLang === 'bash' || lowerLang === 'yaml';
  const isJson = lowerLang === 'json';

  let i = 0;
  while (i < line.length) {
    const ch = line[i];

    // Comments
    if ((isPyOrBash && ch === '#') || (!isPyOrBash && !isJson && ch === '/' && line[i + 1] === '/') || (isSql && ch === '-' && line[i + 1] === '-')) {
      tokens.push({ type: 'comment', value: line.slice(i) });
      break;
    }

    // Strings ('...', "...", `...`)
    if (ch === '"' || ch === "'" || ch === '`') {
      const quote = ch;
      let j = i + 1;
      while (j < line.length) {
        if (line[j] === '\\' && j + 1 < line.length) {
          j += 2;
          continue;
        }
        if (line[j] === quote) {
          j++;
          break;
        }
        j++;
      }
      tokens.push({ type: 'string', value: line.slice(i, j) });
      i = j;
      continue;
    }

    // Decorators / annotations (@foo)
    if (ch === '@' && /[a-zA-Z_]/.test(line[i + 1] ?? '')) {
      let j = i + 1;
      while (j < line.length && /[a-zA-Z0-9_.]/.test(line[j])) j++;
      tokens.push({ type: 'decorator', value: line.slice(i, j) });
      i = j;
      continue;
    }

    // Numbers
    if (/[0-9]/.test(ch) && (i === 0 || !/[a-zA-Z_]/.test(line[i - 1]))) {
      const numMatch = line.slice(i).match(/^(?:0[xXbBoO][0-9a-fA-F_]+|\d+(?:_\d+)*(?:\.\d+)?(?:[eE][+-]?\d+)?)/);
      if (numMatch) {
        tokens.push({ type: 'number', value: numMatch[0] });
        i += numMatch[0].length;
        continue;
      }
    }

    // Identifiers / Keywords / Builtins / Function calls
    if (/[a-zA-Z_]/.test(ch)) {
      let j = i + 1;
      while (j < line.length && /[a-zA-Z0-9_]/.test(line[j])) j++;
      const word = line.slice(i, j);
      const nextChar = line[j];

      if (
        (isPyOrBash && PYTHON_KEYWORDS.has(word)) ||
        (!isPyOrBash && !isSql && JS_KEYWORDS.has(word)) ||
        (isSql && SQL_KEYWORDS.has(word.toUpperCase())) ||
        word === 'def' || word === 'return' || word === 'import' || word === 'class' || word === 'if' || word === 'else' || word === 'for' || word === 'while'
      ) {
        tokens.push({ type: 'keyword', value: word });
      } else if (BUILTINS.has(word)) {
        tokens.push({ type: 'builtin', value: word });
      } else if (nextChar === '(') {
        tokens.push({ type: 'func', value: word });
      } else {
        tokens.push({ type: 'plain', value: word });
      }
      i = j;
      continue;
    }

    // Operators
    if (/[=+\-*/<>!&|^%~:]/.test(ch)) {
      let j = i + 1;
      while (j < line.length && /[=<>!&|*/+-]/.test(line[j]) && j - i < 3) j++;
      tokens.push({ type: 'operator', value: line.slice(i, j) });
      i = j;
      continue;
    }

    // Whitespace & punctuation chunk
    let j = i + 1;
    while (j < line.length && !/[a-zA-Z0-9_"'`#@=+\-*/<>!&|^%~:]/.test(line[j])) {
      j++;
    }
    tokens.push({ type: 'plain', value: line.slice(i, j) });
    i = j;
  }

  return tokens;
}

const TOKEN_CLASSES: Record<CodeToken['type'], string> = {
  plain: 'text-slate-800 dark:text-slate-100',
  keyword: 'text-violet-700 dark:text-violet-300 font-semibold',
  string: 'text-emerald-700 dark:text-emerald-300',
  number: 'text-amber-700 dark:text-amber-300',
  comment: 'text-slate-500 dark:text-slate-400 italic',
  builtin: 'text-cyan-700 dark:text-cyan-300',
  func: 'text-blue-700 dark:text-sky-300 font-medium',
  decorator: 'text-orange-700 dark:text-orange-300',
  operator: 'text-rose-700 dark:text-rose-300',
};

export interface CodeBlockProps {
  code: string;
  language?: string;
  title?: string;
  showLineNumbers?: boolean;
  highlightedLines?: number[];
  maxHeightClass?: string;
  className?: string;
}

export const CodeBlock: React.FC<CodeBlockProps> = ({
  code,
  language = 'python',
  title,
  showLineNumbers = false,
  highlightedLines = [],
  maxHeightClass = '',
  className = '',
}) => {
  const [copied, setCopied] = useState(false);
  const [lineNumsOn, setLineNumsOn] = useState(showLineNumbers);

  const normalizedLang = normalizeLangLabel(language);
  const lines = useMemo(() => (code ?? '').replace(/\r\n/g, '\n').split('\n'), [code]);
  const highlightedSet = useMemo(() => new Set(highlightedLines), [highlightedLines]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard blocked in strict frames
    }
  };

  if (!code || !code.trim()) return null;

  return (
    <div
      className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1220] overflow-hidden shadow-xs w-full min-w-0 ${className}`}
    >
      <div className="px-3.5 py-2 border-b border-slate-200 dark:border-slate-800/90 bg-slate-100/90 dark:bg-slate-900/95 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold uppercase tracking-wide bg-blue-100 dark:bg-blue-950/70 text-blue-700 dark:text-sky-300 border border-blue-200/80 dark:border-blue-800/60">
            {normalizedLang}
          </span>
          {title && (
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300 truncate">
              {title}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setLineNumsOn((v) => !v)}
            title="Toggle line numbers"
            aria-label="Toggle line numbers"
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-colors ${
              lineNumsOn
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800'
            }`}
          >
            <Hash className="w-3 h-3" />
            <span className="hidden sm:inline">Lines</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            title="Copy code"
            aria-label="Copy code"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
          >
            {copied ? (
              <>
                <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                <span className="text-emerald-700 dark:text-emerald-300">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className={`overflow-x-auto ${maxHeightClass}`}>
        <pre className="py-3.5 px-3 sm:px-4 text-[13px] sm:text-sm font-mono leading-6 min-w-full w-max">
          <code>
            {lines.map((line, idx) => {
              const lineNumber = idx + 1;
              const isHighlighted = highlightedSet.has(lineNumber);
              const tokens = tokenizeLine(line, normalizedLang);
              return (
                <div
                  key={idx}
                  className={`flex items-start rounded px-1 -mx-1 ${
                    isHighlighted
                      ? 'bg-amber-100/80 dark:bg-amber-500/15 ring-1 ring-amber-300/60 dark:ring-amber-500/30'
                      : 'hover:bg-slate-200/45 dark:hover:bg-slate-800/45'
                  }`}
                >
                  {lineNumsOn && (
                    <span className="select-none w-8 pr-3 text-right text-[11px] leading-6 text-slate-400 dark:text-slate-500 shrink-0 tabular-nums">
                      {lineNumber}
                    </span>
                  )}
                  <span className="flex-1 whitespace-pre">
                    {tokens.length === 0 ? (
                      ' '
                    ) : (
                      tokens.map((tok, ti) => (
                        <span key={ti} className={TOKEN_CLASSES[tok.type]}>
                          {tok.value}
                        </span>
                      ))
                    )}
                  </span>
                </div>
              );
            })}
          </code>
        </pre>
      </div>
    </div>
  );
};
