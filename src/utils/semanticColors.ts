export type SemanticColorToken =
  | 'slate'
  | 'green'
  | 'blue'
  | 'purple'
  | 'orange'
  | 'cyan'
  | 'teal'
  | 'red'
  | 'amber';

export interface SemanticColorStyle {
  token: SemanticColorToken;
  label: string;
  hex: string;
  darkHex: string;
  cardCls: string;
  subtleCardCls: string;
  headerBgCls: string;
  badgeCls: string;
  stepCircleCls: string;
  textCls: string;
  dotCls: string;
  connectorStroke: string;
}

export const SEMANTIC_COLORS: Record<SemanticColorToken, SemanticColorStyle> = {
  slate: {
    token: 'slate',
    label: 'Foundation',
    hex: '#64748B',
    darkHex: '#94A3B8',
    cardCls:
      'border border-slate-200 dark:border-slate-700/80 bg-slate-50/90 dark:bg-slate-900/75',
    subtleCardCls:
      'border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-950/60',
    headerBgCls: 'bg-slate-100/90 dark:bg-slate-800/80',
    badgeCls:
      'border border-slate-300/80 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200',
    stepCircleCls: 'bg-slate-600 dark:bg-slate-500 text-white shadow-xs',
    textCls: 'text-slate-700 dark:text-slate-200',
    dotCls: 'bg-slate-500',
    connectorStroke: '#64748B',
  },
  green: {
    token: 'green',
    label: 'Core Intuition',
    hex: '#16A34A',
    darkHex: '#4ADE80',
    cardCls:
      'border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/75 dark:bg-emerald-950/25',
    subtleCardCls:
      'border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/15',
    headerBgCls: 'bg-emerald-100/80 dark:bg-emerald-950/55',
    badgeCls:
      'border border-emerald-300/80 dark:border-emerald-700/70 bg-emerald-100/90 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200',
    stepCircleCls: 'bg-emerald-600 dark:bg-emerald-500 text-white shadow-xs',
    textCls: 'text-emerald-800 dark:text-emerald-300',
    dotCls: 'bg-emerald-600 dark:bg-emerald-400',
    connectorStroke: '#16A34A',
  },
  blue: {
    token: 'blue',
    label: 'Core Concept',
    hex: '#2563EB',
    darkHex: '#60A5FA',
    cardCls:
      'border border-blue-200 dark:border-blue-800/70 bg-blue-50/75 dark:bg-blue-950/25',
    subtleCardCls:
      'border border-blue-200/80 dark:border-blue-900/60 bg-blue-50/40 dark:bg-blue-950/15',
    headerBgCls: 'bg-blue-100/80 dark:bg-blue-950/55',
    badgeCls:
      'border border-blue-300/80 dark:border-blue-700/70 bg-blue-100/90 dark:bg-blue-950/60 text-blue-800 dark:text-sky-200',
    stepCircleCls: 'bg-blue-600 dark:bg-blue-500 text-white shadow-xs',
    textCls: 'text-blue-800 dark:text-sky-300',
    dotCls: 'bg-blue-600 dark:bg-sky-400',
    connectorStroke: '#2563EB',
  },
  purple: {
    token: 'purple',
    label: 'Deep Logic',
    hex: '#7C3AED',
    darkHex: '#A78BFA',
    cardCls:
      'border border-violet-200 dark:border-violet-800/70 bg-violet-50/75 dark:bg-violet-950/25',
    subtleCardCls:
      'border border-violet-200/80 dark:border-violet-900/60 bg-violet-50/40 dark:bg-violet-950/15',
    headerBgCls: 'bg-violet-100/80 dark:bg-violet-950/55',
    badgeCls:
      'border border-violet-300/80 dark:border-violet-700/70 bg-violet-100/90 dark:bg-violet-950/60 text-violet-800 dark:text-violet-200',
    stepCircleCls: 'bg-violet-600 dark:bg-violet-500 text-white shadow-xs',
    textCls: 'text-violet-800 dark:text-violet-300',
    dotCls: 'bg-violet-600 dark:bg-violet-400',
    connectorStroke: '#7C3AED',
  },
  orange: {
    token: 'orange',
    label: 'Advanced / Edge Case',
    hex: '#EA580C',
    darkHex: '#FB923C',
    cardCls:
      'border border-orange-200 dark:border-orange-800/70 bg-orange-50/75 dark:bg-orange-950/25',
    subtleCardCls:
      'border border-orange-200/80 dark:border-orange-900/60 bg-orange-50/40 dark:bg-orange-950/15',
    headerBgCls: 'bg-orange-100/80 dark:bg-orange-950/55',
    badgeCls:
      'border border-orange-300/80 dark:border-orange-700/70 bg-orange-100/90 dark:bg-orange-950/60 text-orange-800 dark:text-orange-200',
    stepCircleCls: 'bg-orange-600 dark:bg-orange-500 text-white shadow-xs',
    textCls: 'text-orange-800 dark:text-orange-300',
    dotCls: 'bg-orange-600 dark:bg-orange-400',
    connectorStroke: '#EA580C',
  },
  cyan: {
    token: 'cyan',
    label: 'Practice & Check',
    hex: '#0891B2',
    darkHex: '#22D3EE',
    cardCls:
      'border border-cyan-200 dark:border-cyan-800/70 bg-cyan-50/75 dark:bg-cyan-950/25',
    subtleCardCls:
      'border border-cyan-200/80 dark:border-cyan-900/60 bg-cyan-50/40 dark:bg-cyan-950/15',
    headerBgCls: 'bg-cyan-100/80 dark:bg-cyan-950/55',
    badgeCls:
      'border border-cyan-300/80 dark:border-cyan-700/70 bg-cyan-100/90 dark:bg-cyan-950/60 text-cyan-800 dark:text-cyan-200',
    stepCircleCls: 'bg-cyan-600 dark:bg-cyan-500 text-white shadow-xs',
    textCls: 'text-cyan-800 dark:text-cyan-300',
    dotCls: 'bg-cyan-600 dark:bg-cyan-400',
    connectorStroke: '#0891B2',
  },
  teal: {
    token: 'teal',
    label: 'Memory & Recall',
    hex: '#0D9488',
    darkHex: '#2DD4BF',
    cardCls:
      'border border-teal-200 dark:border-teal-800/70 bg-teal-50/75 dark:bg-teal-950/25',
    subtleCardCls:
      'border border-teal-200/80 dark:border-teal-900/60 bg-teal-50/40 dark:bg-teal-950/15',
    headerBgCls: 'bg-teal-100/80 dark:bg-teal-950/55',
    badgeCls:
      'border border-teal-300/80 dark:border-teal-700/70 bg-teal-100/90 dark:bg-teal-950/60 text-teal-800 dark:text-teal-200',
    stepCircleCls: 'bg-teal-600 dark:bg-teal-500 text-white shadow-xs',
    textCls: 'text-teal-800 dark:text-teal-300',
    dotCls: 'bg-teal-600 dark:bg-teal-400',
    connectorStroke: '#0D9488',
  },
  red: {
    token: 'red',
    label: 'Mistake / Error',
    hex: '#DC2626',
    darkHex: '#F87171',
    cardCls:
      'border border-rose-200 dark:border-rose-800/70 bg-rose-50/75 dark:bg-rose-950/25',
    subtleCardCls:
      'border border-rose-200/80 dark:border-rose-900/60 bg-rose-50/40 dark:bg-rose-950/15',
    headerBgCls: 'bg-rose-100/80 dark:bg-rose-950/55',
    badgeCls:
      'border border-rose-300/80 dark:border-rose-700/70 bg-rose-100/90 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200',
    stepCircleCls: 'bg-rose-600 dark:bg-rose-500 text-white shadow-xs',
    textCls: 'text-rose-800 dark:text-rose-300',
    dotCls: 'bg-rose-600 dark:bg-rose-400',
    connectorStroke: '#DC2626',
  },
  amber: {
    token: 'amber',
    label: 'Formula & Shortcut',
    hex: '#D97706',
    darkHex: '#FBBF24',
    cardCls:
      'border border-amber-200 dark:border-amber-800/70 bg-amber-50/75 dark:bg-amber-950/25',
    subtleCardCls:
      'border border-amber-200/80 dark:border-amber-900/60 bg-amber-50/40 dark:bg-amber-950/15',
    headerBgCls: 'bg-amber-100/80 dark:bg-amber-950/55',
    badgeCls:
      'border border-amber-300/80 dark:border-amber-700/70 bg-amber-100/90 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200',
    stepCircleCls: 'bg-amber-600 dark:bg-amber-500 text-white shadow-xs',
    textCls: 'text-amber-800 dark:text-amber-300',
    dotCls: 'bg-amber-600 dark:bg-amber-400',
    connectorStroke: '#D97706',
  },
};

export const VALID_SEMANTIC_TOKENS = new Set<SemanticColorToken>(
  Object.keys(SEMANTIC_COLORS) as SemanticColorToken[]
);

export const PROGRESSIVE_STEP_CYCLE: SemanticColorToken[] = [
  'blue',
  'purple',
  'teal',
  'green',
  'orange',
  'cyan',
];

export function normalizeColorToken(
  token?: string | null,
  fallback: SemanticColorToken = 'blue'
): SemanticColorToken {
  if (!token) return fallback;
  const lower = token.trim().toLowerCase();
  if (lower === 'emerald') return 'green';
  if (lower === 'violet' || lower === 'indigo') return 'purple';
  if (lower === 'rose') return 'red';
  if (lower === 'sky') return 'blue';
  if (VALID_SEMANTIC_TOKENS.has(lower as SemanticColorToken)) {
    return lower as SemanticColorToken;
  }
  return fallback;
}

export function resolveSemanticColor(
  token?: string | null,
  fallback: SemanticColorToken = 'blue'
): SemanticColorStyle {
  return SEMANTIC_COLORS[normalizeColorToken(token, fallback)];
}

export function inferStepSemanticColor(
  label: string,
  index: number,
  explicitToken?: string | null
): SemanticColorStyle {
  if (explicitToken && VALID_SEMANTIC_TOKENS.has(normalizeColorToken(explicitToken))) {
    return resolveSemanticColor(explicitToken);
  }
  const lower = (label || '').toLowerCase();
  if (/(error|mistake|fail|trap|loss|residual|invalid|avoid|reject)/.test(lower)) {
    return SEMANTIC_COLORS.red;
  }
  if (/(output|result|success|predict|answer|accept|complete|done|ready)/.test(lower)) {
    return SEMANTIC_COLORS.green;
  }
  if (/(formula|key|shortcut|tip|warning|checkpoint|verify|evaluate)/.test(lower)) {
    return SEMANTIC_COLORS.amber;
  }
  if (/(memory|recall|repeat|loop|revision|cache)/.test(lower)) {
    return SEMANTIC_COLORS.teal;
  }
  if (/(edge|advanced|scale|limit|optimize|tradeoff|deploy)/.test(lower)) {
    return SEMANTIC_COLORS.orange;
  }
  if (/(start|init|input|setup|prereq|intro|data|fetch)/.test(lower)) {
    return index === 0 ? SEMANTIC_COLORS.slate : SEMANTIC_COLORS.blue;
  }
  return SEMANTIC_COLORS[PROGRESSIVE_STEP_CYCLE[index % PROGRESSIVE_STEP_CYCLE.length]];
}
