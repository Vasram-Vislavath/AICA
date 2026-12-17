import React from 'react';
import {
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  GitBranch,
  Layers,
  RefreshCw,
  Scale,
  Sparkles,
} from 'lucide-react';
import { InlineMathText } from './MathText';
import {
  inferStepSemanticColor,
  PROGRESSIVE_STEP_CYCLE,
  resolveSemanticColor,
  SemanticColorToken,
} from '../utils/semanticColors';

export type FlowchartLayoutDirection = 'vertical' | 'horizontal' | 'branching' | 'circular';

export interface EducationalFlowStep {
  label: string;
  detail: string;
  example?: string;
  icon?: string;
  colorToken?: SemanticColorToken | string;
  branchLabel?: string;
  stepNumber?: number;
}

export interface ComparisonColumnData {
  title: string;
  subtitle?: string;
  colorToken?: SemanticColorToken | string;
  highlights: Array<{ label: string; value: string }>;
  example?: string;
}

const StepArrowDown: React.FC<{ color: string }> = ({ color }) => (
  <div className="flex justify-center py-1" aria-hidden="true">
    <div className="flex flex-col items-center">
      <div className="w-0.5 h-3.5 rounded-full" style={{ backgroundColor: color }} />
      <ArrowDown className="w-4 h-4 -mt-1" style={{ color }} />
    </div>
  </div>
);

const StepArrowRight: React.FC<{ color: string }> = ({ color }) => (
  <div className="hidden lg:flex items-center justify-center px-0.5 shrink-0" aria-hidden="true">
    <div className="flex items-center">
      <div className="h-0.5 w-3 rounded-full" style={{ backgroundColor: color }} />
      <ArrowRight className="w-4 h-4 -ml-1" style={{ color }} />
    </div>
  </div>
);

const FlowStepCard: React.FC<{
  step: EducationalFlowStep;
  idx: number;
  compact?: boolean;
}> = ({ step, idx, compact = false }) => {
  const style = inferStepSemanticColor(step.label, idx, step.colorToken);
  const stepNum = step.stepNumber ?? idx + 1;

  return (
    <div
      className={`rounded-2xl ${style.cardCls} ${compact ? 'p-3.5' : 'p-4 sm:p-5'} transition-colors shadow-xs min-w-0`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${style.stepCircleCls}`}
          aria-label={`Step ${stepNum}`}
        >
          {stepNum}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            {step.branchLabel && (
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold ${style.badgeCls}`}
              >
                <GitBranch className="w-3 h-3" />
                <InlineMathText text={step.branchLabel} />
              </span>
            )}
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wide ${style.badgeCls}`}
            >
              {style.label}
            </span>
          </div>
          <h5 className="font-display font-semibold text-sm sm:text-base text-slate-950 dark:text-white leading-snug">
            <InlineMathText text={step.label} />
          </h5>
          {step.detail && (
            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
              <InlineMathText text={step.detail} />
            </p>
          )}
          {step.example && (
            <div className="rounded-xl bg-white/85 dark:bg-slate-950/75 border border-slate-200/80 dark:border-slate-800 px-3 py-2 text-xs text-slate-700 dark:text-slate-300">
              <span className={`font-semibold ${style.textCls} mr-1.5`}>Example:</span>
              <InlineMathText text={step.example} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const EducationalFlowchart: React.FC<{
  steps: EducationalFlowStep[];
  layoutDirection?: FlowchartLayoutDirection;
  title?: string;
}> = ({ steps, layoutDirection = 'vertical', title }) => {
  if (!steps || steps.length === 0) return null;

  // Determine smart layout if horizontal has too many steps
  const mode: FlowchartLayoutDirection =
    layoutDirection === 'horizontal' && steps.length > 4
      ? 'vertical'
      : layoutDirection;

  if (mode === 'circular') {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300">
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Continuous Cycle ({steps.length} Stages)</span>
          </div>
          {title && (
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Loops back from Stage {steps.length} to Stage 1
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 relative">
          {steps.map((step, idx) => {
            const style = inferStepSemanticColor(step.label, idx, step.colorToken);
            const nextIndex = (idx + 1) % steps.length;
            return (
              <div key={idx} className="flex flex-col">
                <FlowStepCard step={step} idx={idx} compact />
                <div className="mt-1.5 flex items-center justify-end gap-1.5 text-[11px] font-medium px-2" style={{ color: style.hex }}>
                  {nextIndex === 0 ? <RefreshCw className="w-3 h-3" /> : <ArrowRight className="w-3 h-3" />}
                  <span>
                    Next: Stage {nextIndex + 1} ({steps[nextIndex].label.slice(0, 28)}
                    {steps[nextIndex].label.length > 28 ? '…' : ''})
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (mode === 'branching' && steps.length >= 3) {
    const rootStep = steps[0];
    const branches = steps.slice(1);
    const rootStyle = inferStepSemanticColor(rootStep.label, 0, rootStep.colorToken);

    return (
      <div className="space-y-2">
        <div className="max-w-2xl mx-auto">
          <FlowStepCard step={rootStep} idx={0} />
        </div>

        {/* Branching SVG Connector */}
        <div className="flex flex-col items-center py-1" aria-hidden="true">
          <div className="w-0.5 h-4 rounded-full" style={{ backgroundColor: rootStyle.hex }} />
          <div className="hidden md:flex items-center justify-center w-3/4 h-4">
            <div className="w-full border-t-2 border-x-2 border-slate-300 dark:border-slate-600 rounded-t-xl h-full" />
          </div>
          <div className="flex md:hidden flex-col items-center">
            <GitBranch className="w-4 h-4 text-slate-400" />
          </div>
        </div>

        <div
          className={`grid grid-cols-1 gap-3.5 ${
            branches.length === 2
              ? 'md:grid-cols-2'
              : branches.length >= 3
                ? 'md:grid-cols-3'
                : 'md:grid-cols-1'
          }`}
        >
          {branches.map((branch, bi) => (
            <FlowStepCard key={bi + 1} step={branch} idx={bi + 1} compact />
          ))}
        </div>
      </div>
    );
  }

  if (mode === 'horizontal') {
    return (
      <div className="flex flex-col lg:flex-row lg:items-stretch gap-2.5">
        {steps.map((step, idx) => {
          const style = inferStepSemanticColor(step.label, idx, step.colorToken);
          return (
            <React.Fragment key={idx}>
              <div className="flex-1 min-w-0">
                <FlowStepCard step={step} idx={idx} compact />
              </div>
              {idx < steps.length - 1 && (
                <>
                  <div className="lg:hidden">
                    <StepArrowDown color={style.connectorStroke} />
                  </div>
                  <StepArrowRight color={style.connectorStroke} />
                </>
              )}
            </React.Fragment>
          );
        })}
      </div>
    );
  }

  // Default: crisp vertical colour-coded progressive flowchart
  return (
    <div className="space-y-1">
      {steps.map((step, idx) => {
        const style = inferStepSemanticColor(step.label, idx, step.colorToken);
        return (
          <React.Fragment key={idx}>
            <FlowStepCard step={step} idx={idx} />
            {idx < steps.length - 1 && <StepArrowDown color={style.connectorStroke} />}
          </React.Fragment>
        );
      })}
    </div>
  );
};

/**
 * Renders 2 or more side-by-side colour-coded comparison cards with explicit category labels,
 * icons, and row-by-row readability (no color-only meaning, no thick border-l-4).
 */
export const ComparisonCards: React.FC<{
  leftTitle?: string;
  rightTitle?: string;
  rows?: Array<{ aspect: string; left: string; right: string }>;
  columns?: ComparisonColumnData[];
}> = ({ leftTitle, rightTitle, rows, columns }) => {
  const normalizedCols: ComparisonColumnData[] = React.useMemo(() => {
    if (columns && columns.length >= 2) return columns;
    if (leftTitle && rightTitle && rows && rows.length > 0) {
      return [
        {
          title: leftTitle,
          colorToken: 'blue',
          highlights: rows.map((r) => ({ label: r.aspect, value: r.left })),
        },
        {
          title: rightTitle,
          colorToken: 'purple',
          highlights: rows.map((r) => ({ label: r.aspect, value: r.right })),
        },
      ];
    }
    return [];
  }, [columns, leftTitle, rightTitle, rows]);

  if (normalizedCols.length === 0) return null;

  const colTokens: SemanticColorToken[] = ['blue', 'purple', 'teal', 'orange'];

  return (
    <div className="space-y-4">
      <div
        className={`grid grid-cols-1 gap-4 ${
          normalizedCols.length === 2
            ? 'md:grid-cols-2'
            : normalizedCols.length >= 3
              ? 'lg:grid-cols-3 md:grid-cols-2'
              : 'grid-cols-1'
        }`}
      >
        {normalizedCols.map((col, ci) => {
          const style = resolveSemanticColor(
            col.colorToken,
            colTokens[ci % colTokens.length]
          );
          return (
            <div
              key={ci}
              className={`rounded-2xl overflow-hidden ${style.cardCls} flex flex-col min-w-0`}
            >
              <div className={`px-4 py-3 border-b border-slate-200/70 dark:border-slate-800/80 ${style.headerBgCls} flex items-center justify-between gap-2`}>
                <div className="flex items-center gap-2 min-w-0">
                  <Scale className={`w-4 h-4 shrink-0 ${style.textCls}`} />
                  <h5 className="font-display font-bold text-sm sm:text-base text-slate-950 dark:text-white truncate">
                    <InlineMathText text={col.title} />
                  </h5>
                </div>
                <span className={`text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-md ${style.badgeCls} shrink-0`}>
                  Option {String.fromCharCode(65 + ci)}
                </span>
              </div>

              {col.subtitle && (
                <div className="px-4 pt-3 text-xs text-slate-600 dark:text-slate-300">
                  <InlineMathText text={col.subtitle} />
                </div>
              )}

              <div className="p-4 space-y-2.5 flex-1">
                {col.highlights.map((h, hi) => (
                  <div
                    key={hi}
                    className="rounded-xl bg-white/85 dark:bg-slate-950/75 border border-slate-200/70 dark:border-slate-800 px-3 py-2.5"
                  >
                    <div className={`text-[11px] font-semibold uppercase tracking-wide ${style.textCls} mb-0.5 flex items-center gap-1`}>
                      <CheckCircle2 className="w-3 h-3 shrink-0" />
                      <InlineMathText text={h.label} />
                    </div>
                    <div className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                      <InlineMathText text={h.value} />
                    </div>
                  </div>
                ))}

                {col.example && (
                  <div className={`rounded-xl px-3 py-2 text-xs ${style.subtleCardCls}`}>
                    <span className={`font-semibold ${style.textCls} inline-flex items-center gap-1 mr-1`}>
                      <Sparkles className="w-3 h-3" /> Example:
                    </span>
                    <span className="text-slate-700 dark:text-slate-200">
                      <InlineMathText text={col.example} />
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Also render crisp side-by-side matrix table when 2-column comparison rows exist */}
      {rows && rows.length > 0 && leftTitle && rightTitle && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-x-auto bg-white dark:bg-slate-950/70">
          <div className="px-4 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <Layers className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
            <span>Quick Side-by-Side Matrix</span>
          </div>
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-100/80 dark:bg-slate-900/90 text-slate-900 dark:text-slate-100">
                <th className="px-3.5 py-2.5 font-semibold border-b border-slate-200 dark:border-slate-800">Dimension</th>
                <th className="px-3.5 py-2.5 font-semibold border-b border-slate-200 dark:border-slate-800 text-blue-700 dark:text-sky-300">
                  <InlineMathText text={leftTitle} />
                </th>
                <th className="px-3.5 py-2.5 font-semibold border-b border-slate-200 dark:border-slate-800 text-violet-700 dark:text-violet-300">
                  <InlineMathText text={rightTitle} />
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
              {rows.map((row, ri) => (
                <tr key={ri} className="hover:bg-slate-50/70 dark:hover:bg-slate-900/40">
                  <td className="px-3.5 py-2.5 font-semibold text-slate-900 dark:text-white align-top">
                    <InlineMathText text={row.aspect} />
                  </td>
                  <td className="px-3.5 py-2.5 align-top leading-relaxed">
                    <InlineMathText text={row.left} />
                  </td>
                  <td className="px-3.5 py-2.5 align-top leading-relaxed">
                    <InlineMathText text={row.right} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export const FLOW_CYCLE_COLOR_COUNT = PROGRESSIVE_STEP_CYCLE.length;
