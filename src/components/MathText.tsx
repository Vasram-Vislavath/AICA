import React from 'react';
import katex from 'katex';
import {
  InlineToken,
  stripMathDelimiters,
  tokenizeInlineRichText,
  tokenizeMarkdownBlocks,
} from '../utils/mathFormat';
import { CodeBlock } from './CodeBlock';

interface MathFormulaProps {
  latex: string;
  block?: boolean;
  highlighted?: boolean;
  label?: string;
  className?: string;
}

export const MathFormula: React.FC<MathFormulaProps> = ({
  latex,
  block = false,
  highlighted = block,
  label,
  className = '',
}) => {
  const cleanLatex = stripMathDelimiters(latex);
  if (!cleanLatex) return null;

  let rendered = '';
  try {
    rendered = katex.renderToString(cleanLatex, {
      displayMode: block,
      throwOnError: false,
      strict: false,
    });
  } catch {
    return <code className="font-mono text-sm">{cleanLatex}</code>;
  }

  if (block && highlighted) {
    return (
      <div
        className={`my-3 rounded-2xl border border-amber-200/90 dark:border-amber-800/70 bg-gradient-to-br from-amber-50/85 via-white to-blue-50/60 dark:from-slate-900/95 dark:via-slate-900/90 dark:to-amber-950/30 px-5 py-4 text-slate-950 dark:text-slate-100 shadow-xs overflow-x-auto ${className}`}
      >
        {label && (
          <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300 mb-2 text-center">
            {label}
          </div>
        )}
        <div
          className="text-center min-w-0"
          dangerouslySetInnerHTML={{ __html: rendered }}
        />
      </div>
    );
  }

  if (block) {
    return (
      <span
        className={`my-2.5 block max-w-full overflow-x-auto py-1 text-center ${className}`}
        dangerouslySetInnerHTML={{ __html: rendered }}
      />
    );
  }

  return (
    <span
      className={`inline align-baseline ${className}`}
      dangerouslySetInnerHTML={{ __html: rendered }}
    />
  );
};

const getTokenEdgeChar = (tok: InlineToken | undefined, edge: 'start' | 'end'): string => {
  if (!tok) return '';
  if (tok.kind === 'text' || tok.kind === 'code') {
    const s = tok.text;
    return s ? (edge === 'start' ? s[0] : s[s.length - 1]) : '';
  }
  if ((tok.kind === 'bold' || tok.kind === 'italic') && tok.children.length > 0) {
    const child = edge === 'start' ? tok.children[0] : tok.children[tok.children.length - 1];
    return getTokenEdgeChar(child, edge);
  }
  return '';
};

const renderInlineTokens = (tokens: InlineToken[], keyPrefix = 't'): React.ReactNode =>
  tokens.map((tok, i) => {
    const key = `${keyPrefix}-${i}`;
    switch (tok.kind) {
      case 'math': {
        const prevChar = getTokenEdgeChar(tokens[i - 1], 'end');
        const nextChar = getTokenEdgeChar(tokens[i + 1], 'start');
        const spaceBefore = /\s/.test(prevChar) ? 'ml-[0.12em]' : '';
        const spaceAfter = /\s/.test(nextChar) ? 'mr-[0.12em]' : '';
        return (
          <MathFormula
            key={key}
            latex={tok.latex}
            block={false}
            highlighted={false}
            className={`${spaceBefore} ${spaceAfter}`.trim()}
          />
        );
      }
      case 'code':
        return (
          <code
            key={key}
            className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 text-blue-700 dark:text-sky-300 font-mono text-[0.86em]"
          >
            {tok.text}
          </code>
        );
      case 'bold':
        return (
          <strong key={key} className="font-semibold text-slate-950 dark:text-white">
            {renderInlineTokens(tok.children, key)}
          </strong>
        );
      case 'italic':
        return (
          <em key={key} className="italic">
            {renderInlineTokens(tok.children, key)}
          </em>
        );
      case 'text':
      default:
        return <React.Fragment key={key}>{tok.text}</React.Fragment>;
    }
  });

/**
 * Lightweight inline math + formatting renderer safe for use inside buttons, options,
 * table cells, variable names, headings, and short UI labels.
 */
export const InlineMathText: React.FC<{ text: string; className?: string }> = ({
  text,
  className = '',
}) => {
  if (!text) return null;
  const tokens = tokenizeInlineRichText(text);
  return <span className={className}>{renderInlineTokens(tokens)}</span>;
};

/**
 * Renders dedicated formula fields that might be pure LaTeX (with or without $ delimiters)
 * or mixed prose containing inline $...$ formulas.
 */
export const SmartFormula: React.FC<{
  value: string;
  block?: boolean;
  highlighted?: boolean;
  label?: string;
  className?: string;
}> = ({ value, block = true, highlighted = false, label, className = '' }) => {
  const trimmed = (value ?? '').trim();
  if (!trimmed) return null;

  const isExplicitWrapped =
    (trimmed.startsWith('$$') && trimmed.endsWith('$$')) ||
    (trimmed.startsWith('\\[') && trimmed.endsWith('\\]')) ||
    (trimmed.startsWith('\\(') && trimmed.endsWith('\\)')) ||
    (trimmed.startsWith('$') && trimmed.endsWith('$') && !trimmed.slice(1, -1).includes('$'));

  if (isExplicitWrapped) {
    return (
      <MathFormula
        latex={trimmed}
        block={block}
        highlighted={highlighted}
        label={label}
        className={className}
      />
    );
  }

  // If string contains embedded $...$ or multiple plain English words outside \text{}, render inline prose + math
  const hasEmbeddedDelimiters = /\$[^$\n]+\$|\\\([^)]+\\\)/.test(trimmed);
  const withoutLatexCmds = trimmed.replace(/\\text\{[^}]*\}|\\[a-zA-Z]+/g, ' ');
  const englishWords = withoutLatexCmds.match(/\b[a-z]{3,}\b/gi) || [];
  if (hasEmbeddedDelimiters || englishWords.length >= 2) {
    return (
      <div
        className={
          highlighted
            ? 'rounded-2xl border border-amber-200/90 dark:border-amber-800/70 bg-gradient-to-br from-amber-50/85 via-white to-blue-50/60 dark:from-slate-900/95 dark:via-slate-900/90 dark:to-amber-950/30 px-5 py-4 text-slate-950 dark:text-slate-100'
            : ''
        }
      >
        {label && (
          <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300 mb-1.5">
            {label}
          </div>
        )}
        <InlineMathText text={trimmed} className={className} />
      </div>
    );
  }

  return (
    <MathFormula
      latex={trimmed}
      block={block}
      highlighted={highlighted}
      label={label}
      className={className}
    />
  );
};

/**
 * Renders safe structured markdown (headings, lists, blockquotes, tables, syntax-highlighted code blocks)
 * + inline and block KaTeX math with spacious, legible educational hierarchy.
 */
export const SafeRichText: React.FC<{ content: string; className?: string }> = ({
  content,
  className = '',
}) => {
  const blocks = tokenizeMarkdownBlocks(content);

  return (
    <div className={`space-y-4 leading-7 min-w-0 ${className}`}>
      {blocks.map((block, idx) => {
        switch (block.kind) {
          case 'code':
            return (
              <CodeBlock
                key={idx}
                code={block.text}
                language={block.lang || 'python'}
                className="my-2"
              />
            );

          case 'math':
            return <MathFormula key={idx} latex={block.latex} block highlighted />;

          case 'table':
            return (
              <div
                key={idx}
                className="my-2 w-full overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/70 shadow-xs"
              >
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead className="bg-slate-100/95 dark:bg-slate-800/85 text-slate-950 dark:text-slate-100">
                    <tr>
                      {block.headers.map((header, hi) => {
                        const align = block.alignments[hi] || 'left';
                        return (
                          <th
                            key={hi}
                            className={`px-4 py-3 font-semibold border-b border-slate-200 dark:border-slate-700 ${
                              align === 'center' ? 'text-center' : align === 'right' ? 'text-right' : 'text-left'
                            }`}
                          >
                            <InlineMathText text={header} />
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-700 dark:text-slate-200">
                    {block.rows.map((row, ri) => (
                      <tr key={ri} className="hover:bg-slate-50/80 dark:hover:bg-slate-900/50">
                        {block.headers.map((_, ci) => {
                          const align = block.alignments[ci] || 'left';
                          return (
                            <td
                              key={ci}
                              className={`px-4 py-3 align-middle leading-relaxed ${
                                align === 'center' ? 'text-center' : align === 'right' ? 'text-right' : 'text-left'
                              }`}
                            >
                              <InlineMathText text={row[ci] ?? ''} />
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );

          case 'heading': {
            const Tag = block.level <= 2 ? 'h3' : 'h4';
            const sizeCls =
              block.level === 1
                ? 'text-lg sm:text-xl pt-3 pb-0.5'
                : block.level === 2
                  ? 'text-base sm:text-lg pt-2.5 pb-0.5'
                  : 'text-sm sm:text-base pt-1.5';
            return (
              <Tag key={idx} className={`font-display font-bold text-slate-950 dark:text-white tracking-tight ${sizeCls}`}>
                <InlineMathText text={block.text} />
              </Tag>
            );
          }

          case 'blockquote':
            return (
              <blockquote
                key={idx}
                className="px-4 py-3 rounded-xl border border-blue-200/80 dark:border-blue-800/70 bg-blue-50/60 dark:bg-blue-950/25 text-slate-800 dark:text-slate-200 leading-relaxed"
              >
                <InlineMathText text={block.text} />
              </blockquote>
            );

          case 'list':
            return block.ordered ? (
              <ol key={idx} className="space-y-2.5 pl-6 list-decimal marker:font-semibold marker:text-blue-600 dark:marker:text-sky-400">
                {block.items.map((item, li) => (
                  <li key={li} className="pl-1 leading-7">
                    <InlineMathText text={item} />
                  </li>
                ))}
              </ol>
            ) : (
              <ul key={idx} className="space-y-2.5 pl-1">
                {block.items.map((item, li) => (
                  <li key={li} className="flex gap-2.5 pl-1 leading-7">
                    <span className="text-blue-500 dark:text-sky-400 select-none mt-0.5" aria-hidden="true">•</span>
                    <span className="flex-1 min-w-0">
                      <InlineMathText text={item} />
                    </span>
                  </li>
                ))}
              </ul>
            );

          case 'hr':
            return <hr key={idx} className="border-slate-200 dark:border-slate-800 my-3" />;

          case 'paragraph':
          default:
            return (
              <p key={idx} className="min-w-0 leading-7">
                <InlineMathText text={block.text} />
              </p>
            );
        }
      })}
    </div>
  );
};
