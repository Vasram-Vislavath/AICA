import type {
  CompetitiveExamQuestion,
  ConceptLesson,
  SourceCitation,
  VisualDiagramSpec,
  VisualDiagramType,
} from '../types/aica';

const VALID_DIAGRAM_TYPES = new Set<VisualDiagramType>([
  'flow',
  'architecture',
  'comparison',
  'mindmap',
  'circuit',
  'timeline',
  'graph',
  'table',
  'mermaid',
  'infographic',
]);

export function isSafeHttpUrl(raw: unknown): raw is string {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeSources(raw: unknown): SourceCitation[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: SourceCitation[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    if (!isSafeHttpUrl(rec.url)) continue;
    const url = rec.url.trim();
    if (seen.has(url)) continue;
    seen.add(url);
    let domain = typeof rec.domain === 'string' ? rec.domain.trim() : '';
    if (!domain) {
      try {
        domain = new URL(url).hostname.replace(/^www\./, '');
      } catch {
        domain = '';
      }
    }
    out.push({
      title:
        typeof rec.title === 'string' && rec.title.trim()
          ? rec.title.trim().slice(0, 160)
          : domain || 'Educational Source',
      url,
      domain,
      snippet: typeof rec.snippet === 'string' ? rec.snippet.trim().slice(0, 300) : undefined,
    });
  }

  return out;
}

export function cleanMermaidCode(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  let cleaned = raw.trim();
  if (!cleaned) return undefined;
  // Strip accidental ```mermaid fences
  cleaned = cleaned.replace(/^```(?:mermaid)?\s*/i, '').replace(/```$/i, '').trim();
  // Reject script-like strings
  if (/<script|javascript:|onerror=|onload=/i.test(cleaned)) {
    return undefined;
  }
  const firstLine = cleaned.split('\n')[0]?.trim().toLowerCase() || '';
  const validPrefix =
    firstLine.startsWith('flowchart') ||
    firstLine.startsWith('graph') ||
    firstLine.startsWith('mindmap') ||
    firstLine.startsWith('sequencediagram') ||
    firstLine.startsWith('sequence') ||
    firstLine.startsWith('statediagram') ||
    firstLine.startsWith('classdiagram') ||
    firstLine.startsWith('erdiagram');
  if (!validPrefix) return undefined;
  return cleaned;
}

export function sanitizeSvgMarkup(svg: string): string {
  if (!svg || typeof svg !== 'string') return '';
  return svg
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|xlink:href)\s*=\s*(?:"javascript:[^"]*"|'javascript:[^']*')/gi, '$1="#"');
}

export function sanitizeVisualSpec(
  raw: unknown,
  fallbackTitle = 'Visual Concept Diagram'
): VisualDiagramSpec {
  const rec = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const typeCandidate = typeof rec.type === 'string' ? rec.type.toLowerCase() : 'flow';
  const type: VisualDiagramType = VALID_DIAGRAM_TYPES.has(typeCandidate as VisualDiagramType)
    ? (typeCandidate as VisualDiagramType)
    : 'flow';

  const title =
    typeof rec.title === 'string' && rec.title.trim() ? rec.title.trim() : fallbackTitle;
  const altText =
    typeof rec.altText === 'string' && rec.altText.trim()
      ? rec.altText.trim()
      : `${title} visual explanation`;
  const caption = typeof rec.caption === 'string' ? rec.caption.trim() : undefined;

  const validLayouts = new Set(['vertical', 'horizontal', 'branching', 'circular']);
  const layoutDirection =
    typeof rec.layoutDirection === 'string' && validLayouts.has(rec.layoutDirection.toLowerCase())
      ? (rec.layoutDirection.toLowerCase() as VisualDiagramSpec['layoutDirection'])
      : undefined;
  const colorTheme = typeof rec.colorTheme === 'string' ? rec.colorTheme.trim().toLowerCase() : undefined;

  const steps = Array.isArray(rec.steps)
    ? rec.steps
        .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
        .map((s, idx) => ({
          label: String(s.label ?? '').trim(),
          detail: String(s.detail ?? '').trim(),
          example: typeof s.example === 'string' && s.example.trim() ? s.example.trim() : undefined,
          icon: typeof s.icon === 'string' ? s.icon.trim() : undefined,
          colorToken: typeof s.colorToken === 'string' ? s.colorToken.trim().toLowerCase() : undefined,
          branchLabel: typeof s.branchLabel === 'string' && s.branchLabel.trim() ? s.branchLabel.trim() : undefined,
          stepNumber: typeof s.stepNumber === 'number' && Number.isFinite(s.stepNumber) ? s.stepNumber : idx + 1,
        }))
        .filter((s) => s.label || s.detail)
    : undefined;

  const nodes = Array.isArray(rec.nodes)
    ? rec.nodes
        .filter((n): n is Record<string, unknown> => Boolean(n && typeof n === 'object'))
        .map((n, idx) => ({
          id: String(n.id ?? `n-${idx + 1}`).trim(),
          label: String(n.label ?? `Node ${idx + 1}`).trim(),
          role: typeof n.role === 'string' ? n.role.trim() : undefined,
          icon: typeof n.icon === 'string' ? (n.icon.trim() as NonNullable<VisualDiagramSpec['nodes']>[number]['icon']) : undefined,
          group: typeof n.group === 'string' ? n.group.trim() : undefined,
          colorToken: typeof n.colorToken === 'string' ? n.colorToken.trim().toLowerCase() : undefined,
        }))
        .filter((n) => n.id && n.label)
    : undefined;

  const edges = Array.isArray(rec.edges)
    ? rec.edges
        .filter((e): e is Record<string, unknown> => Boolean(e && typeof e === 'object'))
        .map((e) => ({
          from: String(e.from ?? '').trim(),
          to: String(e.to ?? '').trim(),
          label: typeof e.label === 'string' ? e.label.trim() : undefined,
        }))
        .filter((e) => e.from && e.to)
    : undefined;

  let graphSpec: VisualDiagramSpec['graphSpec'] | undefined;
  if (rec.graphSpec && typeof rec.graphSpec === 'object') {
    const g = rec.graphSpec as Record<string, unknown>;
    const rawPoints = Array.isArray(g.points) ? g.points : [];
    const points = rawPoints
      .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
      .map((p) => {
        const yNum = Number(p.y);
        if (!Number.isFinite(yNum)) return null;
        const xVal = typeof p.x === 'number' && Number.isFinite(p.x) ? p.x : String(p.x ?? '');
        const y2Num = p.y2 !== undefined ? Number(p.y2) : undefined;
        return {
          x: xVal,
          y: Number(yNum.toFixed(4)),
          ...(y2Num !== undefined && Number.isFinite(y2Num) ? { y2: Number(y2Num.toFixed(4)) } : {}),
        };
      })
      .filter((p): p is NonNullable<typeof p> => p !== null);

    const variableColors = Array.isArray(g.variableColors)
      ? g.variableColors
          .filter((vc): vc is Record<string, unknown> => Boolean(vc && typeof vc === 'object'))
          .map((vc) => ({
            symbol: String(vc.symbol ?? '').trim(),
            meaning: String(vc.meaning ?? '').trim(),
            colorToken: String(vc.colorToken ?? 'blue').trim().toLowerCase(),
          }))
          .filter((vc) => vc.symbol && vc.meaning)
      : undefined;

    if (points.length >= 2) {
      const chartType =
        g.chartType === 'area' || g.chartType === 'bar' || g.chartType === 'line'
          ? g.chartType
          : 'line';
      graphSpec = {
        chartType,
        xLabel: typeof g.xLabel === 'string' && g.xLabel.trim() ? g.xLabel.trim() : 'x',
        yLabel: typeof g.yLabel === 'string' && g.yLabel.trim() ? g.yLabel.trim() : 'y',
        seriesName:
          typeof g.seriesName === 'string' && g.seriesName.trim() ? g.seriesName.trim() : 'Value',
        secondarySeriesName:
          typeof g.secondarySeriesName === 'string' ? g.secondarySeriesName.trim() : undefined,
        formulaLatex: typeof g.formulaLatex === 'string' ? g.formulaLatex.trim() : undefined,
        ...(variableColors && variableColors.length > 0 ? { variableColors } : {}),
        points,
      };
    }
  }

  let comparison: VisualDiagramSpec['comparison'] | undefined;
  if (rec.comparison && typeof rec.comparison === 'object') {
    const c = rec.comparison as Record<string, unknown>;
    const rows = Array.isArray(c.rows)
      ? c.rows
          .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
          .map((r) => ({
            aspect: String(r.aspect ?? '').trim(),
            left: String(r.left ?? '').trim(),
            right: String(r.right ?? '').trim(),
          }))
          .filter((r) => r.aspect || r.left || r.right)
      : [];

    const columns = Array.isArray(c.columns)
      ? c.columns
          .filter((col): col is Record<string, unknown> => Boolean(col && typeof col === 'object'))
          .map((col) => ({
            title: String(col.title ?? '').trim(),
            subtitle: typeof col.subtitle === 'string' ? col.subtitle.trim() : undefined,
            colorToken: typeof col.colorToken === 'string' ? col.colorToken.trim().toLowerCase() : undefined,
            highlights: Array.isArray(col.highlights)
              ? col.highlights
                  .filter((h): h is Record<string, unknown> => Boolean(h && typeof h === 'object'))
                  .map((h) => ({
                    label: String(h.label ?? '').trim(),
                    value: String(h.value ?? '').trim(),
                  }))
                  .filter((h) => h.label || h.value)
              : [],
            example: typeof col.example === 'string' ? col.example.trim() : undefined,
          }))
          .filter((col) => col.title && col.highlights.length > 0)
      : undefined;

    if (rows.length > 0 || (columns && columns.length >= 2)) {
      comparison = {
        leftTitle: typeof c.leftTitle === 'string' ? c.leftTitle.trim() : 'Option A',
        rightTitle: typeof c.rightTitle === 'string' ? c.rightTitle.trim() : 'Option B',
        rows,
        ...(columns && columns.length >= 2 ? { columns } : {}),
      };
    }
  }

  const mermaidCode = cleanMermaidCode(rec.mermaidCode);

  const validMathTypes = new Set([
    'linear',
    'quadratic',
    'normal',
    'bayes',
    'sigmoid',
    'gradient',
    'regression',
    'integral',
    'binary_search',
    'ohm',
  ]);
  const interactiveMathType =
    typeof rec.interactiveMathType === 'string' && validMathTypes.has(rec.interactiveMathType)
      ? (rec.interactiveMathType as VisualDiagramSpec['interactiveMathType'])
      : undefined;

  return {
    type,
    title,
    altText,
    caption,
    layoutDirection,
    colorTheme,
    steps,
    nodes,
    edges,
    comparison,
    graphSpec,
    mermaidCode,
    columns: Array.isArray(rec.columns) ? rec.columns.map(String) : undefined,
    rows: Array.isArray(rec.rows)
      ? rec.rows.map((r) => (Array.isArray(r) ? r.map(String) : []))
      : undefined,
    interactiveMathType,
  };
}

export function sanitizeExamQuestions(raw: unknown): CompetitiveExamQuestion[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((q, idx) => {
      const verified = Boolean(q.isVerifiedPyq) && isSafeHttpUrl(q.officialSourceUrl);
      return {
        id: typeof q.id === 'string' && q.id.trim() ? q.id.trim() : `exam-q-${idx + 1}`,
        examName:
          typeof q.examName === 'string' && q.examName.trim()
            ? q.examName.trim()
            : 'Competitive Examination',
        isVerifiedPyq: verified,
        sourceLabel: verified
          ? ('Verified Previous-Year Question' as const)
          : ('Exam-style Practice Question — AI Generated' as const),
        year: verified && typeof q.year === 'string' ? q.year.trim() : undefined,
        questionNumber:
          verified && typeof q.questionNumber === 'string' ? q.questionNumber.trim() : undefined,
        marks: verified && typeof q.marks === 'string' ? q.marks.trim() : undefined,
        questionType:
          typeof q.questionType === 'string' && q.questionType.trim()
            ? q.questionType.trim()
            : 'MCQ',
        question: typeof q.question === 'string' ? q.question.trim() : '',
        options: Array.isArray(q.options) ? q.options.map(String).filter(Boolean) : undefined,
        correctAnswer: typeof q.correctAnswer === 'string' ? q.correctAnswer.trim() : String(q.correctAnswer ?? ''),
        conceptRequired:
          typeof q.conceptRequired === 'string' && q.conceptRequired.trim()
            ? q.conceptRequired.trim()
            : 'Core conceptual principle',
        formulaRequired:
          typeof q.formulaRequired === 'string' && q.formulaRequired.trim()
            ? q.formulaRequired.trim()
            : undefined,
        solutionSteps: Array.isArray(q.solutionSteps)
          ? q.solutionSteps.map(String).filter(Boolean)
          : [],
        shortcut: typeof q.shortcut === 'string' && q.shortcut.trim() ? q.shortcut.trim() : undefined,
        officialSourceUrl: verified && isSafeHttpUrl(q.officialSourceUrl) ? q.officialSourceUrl : undefined,
      };
    })
    .filter((q) => q.question.length > 0);
}

/**
 * Normalizes any ConceptLesson (legacy cached, curated seed, or upgraded AI output)
 * so all 5 AICA phases and visual components render cleanly without crashes or missing sections.
 */
export function normalizeLesson(raw: ConceptLesson): ConceptLesson {
  const safeVisual = sanitizeVisualSpec(raw.visualExplanation, `${raw.topicTitle} Visual`);
  const secondaryVisuals = Array.isArray(raw.secondaryVisuals)
    ? raw.secondaryVisuals.map((v, i) => sanitizeVisualSpec(v, `${raw.topicTitle} Diagram ${i + 2}`))
    : undefined;

  const prerequisites = Array.isArray(raw.prerequisites)
    ? raw.prerequisites.map((p) => ({
        title: p.title,
        summary: p.summary,
        example: p.example || 'Applied whenever breaking this concept into smaller parts.',
        whyRequired: p.whyRequired || `Helps you grasp the foundation behind ${raw.topicTitle}.`,
        topicQuery: p.topicQuery || p.title,
      }))
    : [];

  const realWorldExamples = Array.isArray(raw.realWorldExamples)
    ? raw.realWorldExamples.map((ex) => ({
        domain: ex.domain,
        situation: ex.situation || ex.domain,
        scenario: ex.scenario,
        problem: ex.problem || 'Solving a practical challenge without manual guesswork.',
        connection: ex.connection,
        result: ex.result || ex.connection,
        visualSteps: ex.visualSteps,
      }))
    : [];

  const logicSteps =
    Array.isArray(raw.logicSteps) && raw.logicSteps.length > 0
      ? raw.logicSteps
      : (safeVisual.steps || []).map((st, idx) => ({
          stepTitle: st.label || `Logical Step ${idx + 1}`,
          explanation: st.detail,
        }));

  const normalizedExamQuestions = sanitizeExamQuestions(raw.examPreparation?.questions);

  const sources = sanitizeSources(raw.sources);

  return {
    ...raw,
    prerequisites,
    realWorldExamples,
    logicSteps,
    visualExplanation: safeVisual,
    secondaryVisuals,
    commonMistakes: Array.isArray(raw.commonMistakes) ? raw.commonMistakes : [],
    interviewQuestions: Array.isArray(raw.interviewQuestions) ? raw.interviewQuestions : [],
    practiceQuestions: Array.isArray(raw.practiceQuestions) ? raw.practiceQuestions : [],
    examPreparation: {
      relevant: Boolean(raw.examPreparation?.relevant),
      exams: Array.isArray(raw.examPreparation?.exams) ? raw.examPreparation.exams : [],
      howTested: raw.examPreparation?.howTested,
      solvingMethodGuide: raw.examPreparation?.solvingMethodGuide,
      patterns: Array.isArray(raw.examPreparation?.patterns) ? raw.examPreparation.patterns : [],
      traps: Array.isArray(raw.examPreparation?.traps) ? raw.examPreparation.traps : [],
      timeSavers: Array.isArray(raw.examPreparation?.timeSavers) ? raw.examPreparation.timeSavers : [],
      questions: normalizedExamQuestions,
    },
    activeRecall: {
      questions: Array.isArray(raw.activeRecall?.questions) ? raw.activeRecall.questions : [],
      teachBackPrompt:
        raw.activeRecall?.teachBackPrompt ||
        `Explain ${raw.topicTitle} in simple everyday words as if teaching a classmate.`,
    },
    memoryTechniques: {
      mnemonics: raw.memoryTechniques?.mnemonics || [],
      visualTricks: raw.memoryTechniques?.visualTricks || [],
      analogies: raw.memoryTechniques?.analogies || [],
      formulaTricks: raw.memoryTechniques?.formulaTricks || [],
      keywordAssociations: raw.memoryTechniques?.keywordAssociations || [],
      patternRecognition: raw.memoryTechniques?.patternRecognition || [],
      confusionTricks: raw.memoryTechniques?.confusionTricks || [],
      mentalModels: raw.memoryTechniques?.mentalModels || [],
      logicalShortcuts: raw.memoryTechniques?.logicalShortcuts || [],
    },
    quickRevisionSummary: Array.isArray(raw.quickRevisionSummary) ? raw.quickRevisionSummary : [],
    sources,
  };
}
