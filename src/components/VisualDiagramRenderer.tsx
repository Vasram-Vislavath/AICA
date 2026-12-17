import React, { useEffect, useId, useMemo, useState } from 'react';
import mermaid from 'mermaid';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  BookOpen,
  Cloud,
  Code2,
  Cpu,
  Database,
  Globe,
  Heart,
  Laptop,
  Lock,
  Maximize2,
  Minimize2,
  Network,
  Server,
  Sparkles,
  Users,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { VisualDiagramNode, VisualDiagramSpec } from '../types/aica';
import { cleanMermaidCode, sanitizeSvgMarkup, sanitizeVisualSpec } from '../utils/visualSchema';
import { resolveSemanticColor } from '../utils/semanticColors';
import { ComparisonCards, EducationalFlowchart } from './EducationalFlowchart';
import { InlineMathText, MathFormula } from './MathText';

interface VisualDiagramRendererProps {
  spec: VisualDiagramSpec;
  onLearnTopic?: (topic: string) => void;
  className?: string;
}

const TYPE_LABELS: Record<VisualDiagramSpec['type'], string> = {
  architecture: 'Architecture Diagram',
  flow: 'Concept Flow Diagram',
  comparison: 'Side-by-Side Comparison',
  mindmap: 'Interactive Concept Mind Map',
  circuit: 'Circuit Schematic',
  timeline: 'Step-by-Step Timeline',
  graph: 'Quantitative Graph',
  table: 'Structured Data Table',
  mermaid: 'Structured System Diagram',
  infographic: 'Visual Breakdown',
};

function renderNodeIcon(icon?: VisualDiagramNode['icon'], className = 'w-5 h-5') {
  switch (icon) {
    case 'laptop':
      return <Laptop className={className} />;
    case 'cloud':
      return <Cloud className={className} />;
    case 'server':
      return <Server className={className} />;
    case 'database':
      return <Database className={className} />;
    case 'users':
      return <Users className={className} />;
    case 'cpu':
    case 'chip':
      return <Cpu className={className} />;
    case 'network':
      return <Network className={className} />;
    case 'lock':
      return <Lock className={className} />;
    case 'globe':
      return <Globe className={className} />;
    case 'heart':
      return <Heart className={className} />;
    case 'book':
      return <BookOpen className={className} />;
    case 'code':
      return <Code2 className={className} />;
    case 'spark':
    default:
      return <Sparkles className={className} />;
  }
}

export const VisualDiagramRenderer: React.FC<VisualDiagramRendererProps> = ({
  spec: rawSpec,
  onLearnTopic,
  className = '',
}) => {
  const spec = useMemo(() => sanitizeVisualSpec(rawSpec), [rawSpec]);
  const reactId = useId().replace(/:/g, '');
  const [zoomPct, setZoomPct] = useState(100);
  const [expanded, setExpanded] = useState(false);
  const [activeNodeId, setActiveNodeId] = useState<string | null>(null);
  const [activeStepIdx, setActiveStepIdx] = useState(0);

  // Mermaid rendering state (never exposes raw code if parsing fails)
  const [mermaidSvg, setMermaidSvg] = useState<string | null>(null);
  const [mermaidFailed, setMermaidFailed] = useState(false);

  // Interactive math sandbox controls inside graph diagrams
  const [regSlope, setRegSlope] = useState(8);
  const [regIntercept, setRegIntercept] = useState(37);
  const [intUpperB, setIntUpperB] = useState(3.5);
  const [ohmV, setOhmV] = useState(12);
  const [ohmR, setOhmR] = useState(6);

  useEffect(() => {
    const cleanCode = spec.type === 'mermaid' ? cleanMermaidCode(spec.mermaidCode) : undefined;
    if (!cleanCode) {
      setMermaidSvg(null);
      setMermaidFailed(spec.type === 'mermaid');
      return;
    }
    let cancelled = false;
    setMermaidFailed(false);

    const renderMermaid = async () => {
      try {
        const isDark = document.documentElement.classList.contains('dark');
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'strict',
          theme: isDark ? 'dark' : 'default',
          fontFamily: 'inherit',
        });
        const { svg } = await mermaid.render(`aica-m-${reactId}-${Date.now()}`, cleanCode);
        if (!cancelled) {
          setMermaidSvg(sanitizeSvgMarkup(svg));
        }
      } catch {
        if (!cancelled) {
          setMermaidSvg(null);
          setMermaidFailed(true);
        }
      }
    };

    void renderMermaid();
    return () => {
      cancelled = true;
    };
  }, [spec.type, spec.mermaidCode, reactId]);

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [expanded]);

  // Compute interactive graph points when interactiveMathType is set
  const interactiveGraphData = useMemo(() => {
    if (spec.interactiveMathType === 'regression') {
      const observed = [
        { x: 1, y2: 42 },
        { x: 2, y2: 56 },
        { x: 3, y2: 59 },
        { x: 4, y2: 72 },
        { x: 5, y2: 75 },
        { x: 6, y2: 88 },
      ];
      return observed.map((p) => ({
        x: p.x,
        y: Number((regSlope * p.x + regIntercept).toFixed(2)),
        y2: p.y2,
      }));
    }
    if (spec.interactiveMathType === 'integral') {
      const pts = [];
      for (let x = 0; x <= 4; x += 0.5) {
        const val = Number((0.4 * x * x + 0.5).toFixed(2));
        pts.push({
          x,
          y: x <= intUpperB ? val : 0,
          y2: val,
        });
      }
      return pts;
    }
    if (spec.interactiveMathType === 'ohm') {
      const pts = [];
      for (let v = 0; v <= 24; v += 3) {
        pts.push({
          x: v,
          y: Number((v / Math.max(1, ohmR)).toFixed(2)),
        });
      }
      return pts;
    }
    return spec.graphSpec?.points || [];
  }, [spec.interactiveMathType, spec.graphSpec, regSlope, regIntercept, intUpperB, ohmR]);

  const regressionMse = useMemo(() => {
    if (spec.interactiveMathType !== 'regression') return null;
    const sumSq = interactiveGraphData.reduce((acc, p) => {
      const err = (p.y2 ?? p.y) - p.y;
      return acc + err * err;
    }, 0);
    return (sumSq / Math.max(1, interactiveGraphData.length)).toFixed(1);
  }, [spec.interactiveMathType, interactiveGraphData]);

  const integralArea = useMemo(() => {
    if (spec.interactiveMathType !== 'integral') return null;
    // Exact integral of 0.4 x^2 + 0.5 from 0 to b = (0.4/3)b^3 + 0.5 b
    const area = (0.4 / 3) * Math.pow(intUpperB, 3) + 0.5 * intUpperB;
    return area.toFixed(2);
  }, [spec.interactiveMathType, intUpperB]);

  const renderArchitectureDiagram = () => {
    const nodes = spec.nodes || [];
    const edges = spec.edges || [];
    if (nodes.length === 0) return renderStepsFlow();

    // Group nodes into topological columns via BFS from roots
    const inDegree = new Map<string, number>();
    const outgoing = new Map<string, string[]>();
    nodes.forEach((n) => {
      inDegree.set(n.id, 0);
      outgoing.set(n.id, []);
    });
    edges.forEach((e) => {
      if (inDegree.has(e.to)) {
        inDegree.set(e.to, (inDegree.get(e.to) ?? 0) + 1);
      }
      outgoing.get(e.from)?.push(e.to);
    });

    const layerOf = new Map<string, number>();
    const queue = nodes.filter((n) => (inDegree.get(n.id) ?? 0) === 0).map((n) => n.id);
    if (queue.length === 0 && nodes[0]) queue.push(nodes[0].id);
    queue.forEach((id) => layerOf.set(id, 0));

    let head = 0;
    while (head < queue.length) {
      const curr = queue[head++];
      const currLayer = layerOf.get(curr) ?? 0;
      for (const next of outgoing.get(curr) || []) {
        const candidate = Math.min(4, currLayer + 1);
        if (!layerOf.has(next) || (layerOf.get(next) ?? 0) < candidate) {
          layerOf.set(next, candidate);
          queue.push(next);
        }
      }
    }
    nodes.forEach((n, idx) => {
      if (!layerOf.has(n.id)) layerOf.set(n.id, Math.min(3, idx));
    });

    const columnsMap = new Map<number, VisualDiagramNode[]>();
    nodes.forEach((n) => {
      const col = layerOf.get(n.id) ?? 0;
      const arr = columnsMap.get(col) || [];
      arr.push(n);
      columnsMap.set(col, arr);
    });
    const sortedCols = Array.from(columnsMap.entries()).sort((a, b) => a[0] - b[0]);

    const svgW = Math.max(840, sortedCols.length * 340);
    const maxRows = Math.max(...sortedCols.map(([, arr]) => arr.length), 1);
    const svgH = Math.max(270, maxRows * 125 + 48);

    const coords = new Map<string, { x: number; y: number }>();
    sortedCols.forEach(([, colNodes], colIdx) => {
      const x = ((colIdx + 0.5) / sortedCols.length) * (svgW - 40) + 20;
      colNodes.forEach((node, rowIdx) => {
        const y = ((rowIdx + 0.5) / colNodes.length) * (svgH - 36) + 18;
        coords.set(node.id, { x, y });
      });
    });

    const activeNode = nodes.find((n) => n.id === activeNodeId) || nodes[0];

    return (
      <div className="space-y-4">
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/80 p-3">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            role="img"
            aria-label={spec.altText}
            className="w-full min-w-[680px] h-auto select-none"
          >
            <defs>
              <marker
                id={`arrow-${reactId}`}
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" className="fill-blue-500 dark:fill-sky-400" />
              </marker>
            </defs>

            {/* Edges with directional arrowheads */}
            {edges.map((edge, idx) => {
              const p1 = coords.get(edge.from);
              const p2 = coords.get(edge.to);
              if (!p1 || !p2) return null;
              const startX = p1.x + 86;
              const endX = p2.x - 86;
              const midX = (startX + endX) / 2;
              const pathD =
                Math.abs(p1.y - p2.y) < 5
                  ? `M ${startX} ${p1.y} L ${endX} ${p2.y}`
                  : `M ${startX} ${p1.y} C ${midX} ${p1.y}, ${midX} ${p2.y}, ${endX} ${p2.y}`;
              return (
                <path
                  key={`edge-${edge.from}-${edge.to}-${idx}`}
                  d={pathD}
                  fill="none"
                  strokeWidth={2.2}
                  markerEnd={`url(#arrow-${reactId})`}
                  className="stroke-blue-500/80 dark:stroke-sky-400/80"
                />
              );
            })}

            {/* Clickable Icon Nodes */}
            {nodes.map((node) => {
              const pos = coords.get(node.id);
              if (!pos) return null;
              const isSelected = activeNode?.id === node.id;
              return (
                <g
                  key={node.id}
                  transform={`translate(${pos.x - 86}, ${pos.y - 40})`}
                  onClick={() => setActiveNodeId(node.id)}
                  className="cursor-pointer"
                >
                  <rect
                    width={172}
                    height={80}
                    rx={14}
                    strokeWidth={isSelected ? 2 : 1.2}
                    className={
                      isSelected
                        ? 'fill-blue-50 dark:fill-sky-950/60 stroke-blue-600 dark:stroke-sky-400'
                        : 'fill-white dark:fill-slate-900 stroke-slate-200 dark:stroke-slate-700'
                    }
                  />
                  <foreignObject x={10} y={10} width={152} height={60}>
                    <div className="flex items-start gap-2.5 h-full">
                      <div className="p-2 rounded-lg bg-blue-100 dark:bg-sky-900/50 text-blue-700 dark:text-sky-300 shrink-0 mt-0.5">
                        {renderNodeIcon(node.icon, 'w-4 h-4')}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-950 dark:text-white leading-tight line-clamp-2">
                          {node.label}
                        </div>
                        {node.role && (
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-tight line-clamp-2">
                            {node.role}
                          </div>
                        )}
                      </div>
                    </div>
                  </foreignObject>
                </g>
              );
            })}

            {/* Edge labels rendered cleanly on top within the widened gap */}
            {edges.map((edge, idx) => {
              if (!edge.label) return null;
              const p1 = coords.get(edge.from);
              const p2 = coords.get(edge.to);
              if (!p1 || !p2) return null;
              const startX = p1.x + 86;
              const endX = p2.x - 86;
              const midX = (startX + endX) / 2;
              const midY = (p1.y + p2.y) / 2;
              const labelOffset = Math.abs(p1.y - p2.y) < 5 ? -16 : 0;
              return (
                <g key={`label-${edge.from}-${edge.to}-${idx}`} transform={`translate(${midX}, ${midY + labelOffset})`}>
                  <rect
                    x={-60}
                    y={-11}
                    width={120}
                    height={22}
                    rx={6}
                    className="fill-white dark:fill-slate-900 stroke-slate-200 dark:stroke-slate-700"
                  />
                  <text
                    textAnchor="middle"
                    dominantBaseline="middle"
                    className="text-[10px] font-medium fill-slate-600 dark:fill-slate-300"
                  >
                    {edge.label.slice(0, 20)}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {activeNode && (
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-start gap-3 text-xs sm:text-sm">
            <div className="p-2 rounded-lg bg-blue-100 dark:bg-sky-900/50 text-blue-700 dark:text-sky-300 shrink-0">
              {renderNodeIcon(activeNode.icon, 'w-4 h-4')}
            </div>
            <div>
              <div className="font-semibold text-slate-950 dark:text-white">
                <InlineMathText text={activeNode.label} />
              </div>
              {activeNode.role && (
                <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                  <InlineMathText text={activeNode.role} />
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderMindMap = () => {
    const nodes = spec.nodes || [];
    const edges = spec.edges || [];
    if (nodes.length === 0) return renderStepsFlow();

    const centerNode = nodes[0];
    const outerNodes = nodes.slice(1);
    const svgW = 760;
    const svgH = Math.max(300, Math.ceil(outerNodes.length / 2) * 85 + 80);
    const cx = svgW / 2;
    const cy = svgH / 2;

    const leftNodes = outerNodes.filter((_, i) => i % 2 === 0);
    const rightNodes = outerNodes.filter((_, i) => i % 2 === 1);

    const posMap = new Map<string, { x: number; y: number }>();
    posMap.set(centerNode.id, { x: cx, y: cy });
    leftNodes.forEach((n, idx) => {
      const y = ((idx + 0.5) / Math.max(1, leftNodes.length)) * (svgH - 40) + 20;
      posMap.set(n.id, { x: 115, y });
    });
    rightNodes.forEach((n, idx) => {
      const y = ((idx + 0.5) / Math.max(1, rightNodes.length)) * (svgH - 40) + 20;
      posMap.set(n.id, { x: svgW - 115, y });
    });

    return (
      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/80 p-3">
        <svg viewBox={`0 0 ${svgW} ${svgH}`} role="img" aria-label={spec.altText} className="w-full min-w-[580px] h-auto">
          {(edges.length > 0 ? edges : outerNodes.map((n) => ({ from: centerNode.id, to: n.id, label: n.group }))).map(
            (e, i) => {
              const p1 = posMap.get(e.from) || posMap.get(centerNode.id);
              const p2 = posMap.get(e.to);
              if (!p1 || !p2) return null;
              const midX = (p1.x + p2.x) / 2;
              return (
                <path
                  key={`${e.from}-${e.to}-${i}`}
                  d={`M ${p1.x} ${p1.y} C ${midX} ${p1.y}, ${midX} ${p2.y}, ${p2.x} ${p2.y}`}
                  fill="none"
                  strokeWidth={2}
                  className="stroke-indigo-400/70 dark:stroke-indigo-500/60"
                />
              );
            }
          )}

          {nodes.map((node, idx) => {
            const pos = posMap.get(node.id);
            if (!pos) return null;
            const isCenter = idx === 0;
            const w = isCenter ? 190 : 170;
            const h = isCenter ? 62 : 54;
            return (
              <g
                key={node.id}
                transform={`translate(${pos.x - w / 2}, ${pos.y - h / 2})`}
                onClick={() => {
                  if (!isCenter && onLearnTopic) onLearnTopic(node.label);
                  else setActiveNodeId(node.id);
                }}
                className={!isCenter && onLearnTopic ? 'cursor-pointer' : ''}
              >
                <rect
                  width={w}
                  height={h}
                  rx={12}
                  strokeWidth={isCenter ? 2 : 1.2}
                  className={
                    isCenter
                      ? 'fill-blue-600 stroke-blue-700'
                      : 'fill-white dark:fill-slate-900 stroke-slate-200 dark:stroke-slate-700 hover:stroke-blue-500'
                  }
                />
                <foreignObject x={8} y={6} width={w - 16} height={h - 12}>
                  <div className="flex flex-col justify-center items-center text-center h-full">
                    <span
                      className={`text-xs font-semibold leading-tight line-clamp-2 ${
                        isCenter ? 'text-white' : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {node.label}
                    </span>
                    {node.role && (
                      <span
                        className={`text-[10px] leading-tight line-clamp-1 ${
                          isCenter ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {node.role}
                      </span>
                    )}
                  </div>
                </foreignObject>
              </g>
            );
          })}
        </svg>
        {onLearnTopic && (
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">
            Click any connected concept node to open its full AICA lesson.
          </p>
        )}
      </div>
    );
  };

  const renderCircuitSchematic = () => {
    const stages = spec.steps && spec.steps.length > 0 ? spec.steps : (spec.nodes || []).map((n) => ({ label: n.label, detail: n.role || '' }));
    return (
      <div className="space-y-4">
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4">
          <svg viewBox="0 0 720 220" role="img" aria-label={spec.altText} className="w-full min-w-[540px] h-auto">
            {/* Closed rectangular circuit loop */}
            <rect
              x={80}
              y={45}
              width={560}
              height={130}
              rx={16}
              fill="none"
              strokeWidth={2.5}
              className="stroke-slate-400 dark:stroke-slate-600"
            />
            {/* Battery symbol on left */}
            <rect x={54} y={85} width={52} height={50} rx={8} className="fill-white dark:fill-slate-900 stroke-blue-500" />
            <text x={80} y={107} textAnchor="middle" className="text-[11px] font-bold fill-blue-600 dark:fill-sky-400">
              Source
            </text>
            <text x={80} y={122} textAnchor="middle" className="text-[10px] fill-slate-500">
              + / -
            </text>

            {/* Current flow directional arrows on top wire */}
            <path d="M 210 45 L 235 45" strokeWidth={3} className="stroke-emerald-500" />
            <polygon points="235,39 247,45 235,51" className="fill-emerald-500" />
            <text x={228} y={32} textAnchor="middle" className="text-[10px] font-medium fill-emerald-600 dark:fill-emerald-400">
              Current Flow (I)
            </text>

            {/* Load / Component blocks along circuit */}
            {stages.slice(0, 3).map((st, idx) => {
              const x = 195 + idx * 170;
              const y = idx === 1 ? 150 : 20;
              return (
                <g key={idx} onClick={() => setActiveStepIdx(idx)} className="cursor-pointer">
                  <rect
                    x={x}
                    y={y}
                    width={145}
                    height={52}
                    rx={10}
                    strokeWidth={activeStepIdx === idx ? 2 : 1.2}
                    className={
                      activeStepIdx === idx
                        ? 'fill-indigo-50 dark:fill-indigo-950 stroke-indigo-500'
                        : 'fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700'
                    }
                  />
                  <foreignObject x={x + 8} y={y + 6} width={129} height={40}>
                    <div className="flex flex-col justify-center items-center text-center h-full">
                      <span className="text-[11px] font-semibold text-slate-900 dark:text-slate-100 line-clamp-2">
                        {st.label}
                      </span>
                    </div>
                  </foreignObject>
                </g>
              );
            })}
          </svg>
        </div>

        {stages.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {stages.map((st, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setActiveStepIdx(i)}
                className={`p-3.5 rounded-xl text-left border transition-colors cursor-pointer ${
                  activeStepIdx === i
                    ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-400 dark:border-indigo-700'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="text-xs font-semibold text-blue-600 dark:text-sky-400">
                  <InlineMathText text={st.label} />
                </div>
                {st.detail && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                    <InlineMathText text={st.detail} />
                  </p>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderGraph = () => {
    const g = spec.graphSpec;
    if (!g && interactiveGraphData.length === 0) return renderStepsFlow();

    const chartPoints = interactiveGraphData;
    const xLabel = g?.xLabel || (spec.interactiveMathType === 'ohm' ? 'Voltage V (Volts)' : 'x');
    const yLabel = g?.yLabel || (spec.interactiveMathType === 'ohm' ? 'Current I (Amps)' : 'y');
    const seriesName = g?.seriesName || 'f(x)';
    const variableColors =
      g?.variableColors && g.variableColors.length > 0
        ? g.variableColors
        : spec.interactiveMathType === 'regression'
          ? [
              { symbol: '$x$', meaning: 'Input feature', colorToken: 'blue' },
              { symbol: '$\\hat{y}$', meaning: 'Predicted output line', colorToken: 'green' },
              { symbol: '$w$ / $\\beta_1$', meaning: 'Slope / weight', colorToken: 'purple' },
              { symbol: '$b$ / $\\beta_0$', meaning: 'Intercept / bias', colorToken: 'orange' },
              { symbol: '$\\epsilon$ / MSE', meaning: 'Residual prediction error', colorToken: 'red' },
            ]
          : undefined;

    return (
      <div className="space-y-4">
        {g?.formulaLatex && (
          <MathFormula latex={g.formulaLatex} block highlighted label="Plotted Mathematical Relationship" />
        )}

        {variableColors && variableColors.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {variableColors.map((vc, vi) => {
              const style = resolveSemanticColor(vc.colorToken, 'blue');
              return (
                <div
                  key={vi}
                  className={`rounded-xl px-3 py-2 flex items-center gap-2.5 text-xs ${style.cardCls}`}
                >
                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${style.dotCls}`} aria-hidden="true" />
                  <span className={`font-semibold shrink-0 ${style.textCls}`}>
                    <InlineMathText text={vc.symbol} />
                  </span>
                  <span className="text-slate-700 dark:text-slate-200 truncate">
                    <InlineMathText text={vc.meaning} />
                  </span>
                </div>
              );
            })}
          </div>
        )}

        <div className="h-72 w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4">
          <ResponsiveContainer width="100%" height="100%">
            {g?.chartType === 'area' ? (
              <AreaChart data={chartPoints}>
                <CartesianGrid strokeDasharray="3 3" stroke="#64748b33" />
                <XAxis dataKey="x" tick={{ fontSize: 11 }} label={{ value: xLabel, position: 'insideBottom', offset: -2, fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} label={{ value: yLabel, angle: -90, position: 'insideLeft', fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Area type="monotone" dataKey="y" name={seriesName} stroke="#2563eb" fill="#3b82f644" strokeWidth={2.5} />
                {chartPoints.some((p) => p.y2 !== undefined) && (
                  <Area
                    type="monotone"
                    dataKey="y2"
                    name={g?.secondarySeriesName || 'Full Curve'}
                    stroke="#7C3AED"
                    fill="transparent"
                    strokeDasharray="4 4"
                    strokeWidth={1.8}
                  />
                )}
              </AreaChart>
            ) : g?.chartType === 'bar' ? (
              <BarChart data={chartPoints}>
                <CartesianGrid strokeDasharray="3 3" stroke="#64748b33" />
                <XAxis dataKey="x" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="y" name={seriesName} fill="#2563eb" radius={[6, 6, 0, 0]} />
              </BarChart>
            ) : (
              <LineChart data={chartPoints}>
                <CartesianGrid strokeDasharray="3 3" stroke="#64748b33" />
                <XAxis dataKey="x" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line
                  type="monotone"
                  dataKey="y"
                  name={seriesName}
                  stroke={spec.interactiveMathType === 'regression' ? '#7C3AED' : '#2563eb'}
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
                {chartPoints.some((p) => p.y2 !== undefined) && (
                  <Line
                    type="monotone"
                    dataKey="y2"
                    name={g?.secondarySeriesName || 'Observed'}
                    stroke="#16A34A"
                    strokeWidth={0}
                    dot={{ r: 5, fill: '#16A34A' }}
                  />
                )}
              </LineChart>
            )}
          </ResponsiveContainer>
        </div>

        {/* Interactive parameter controls when applicable */}
        {spec.interactiveMathType === 'regression' && (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
            <div className="font-semibold text-slate-900 dark:text-white">
              Interactive Least-Squares Line Fitter (Minimize Mean Squared Error)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block rounded-xl border border-violet-200 dark:border-violet-800/70 bg-violet-50/60 dark:bg-violet-950/25 p-3">
                <span className="font-semibold text-violet-800 dark:text-violet-300">
                  <InlineMathText text={`Slope ($w$): ${regSlope}`} />
                </span>
                <input
                  type="range"
                  min={2}
                  max={14}
                  step={0.5}
                  value={regSlope}
                  onChange={(e) => setRegSlope(Number(e.target.value))}
                  className="w-full mt-2"
                />
              </label>
              <label className="block rounded-xl border border-orange-200 dark:border-orange-800/70 bg-orange-50/60 dark:bg-orange-950/25 p-3">
                <span className="font-semibold text-orange-800 dark:text-orange-300">
                  <InlineMathText text={`Intercept ($b$): ${regIntercept}`} />
                </span>
                <input
                  type="range"
                  min={20}
                  max={55}
                  step={1}
                  value={regIntercept}
                  onChange={(e) => setRegIntercept(Number(e.target.value))}
                  className="w-full mt-2"
                />
              </label>
            </div>
            <div className="rounded-xl border border-rose-200 dark:border-rose-800/70 bg-rose-50/60 dark:bg-rose-950/25 px-3 py-2 font-mono text-rose-700 dark:text-rose-300">
              <InlineMathText text={`Current MSE Error = ${regressionMse} (try $w = 8.5, b = 37$ to minimize residual squared error)`} />
            </div>
          </div>
        )}

        {spec.interactiveMathType === 'integral' && (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
            <div className="font-semibold text-slate-900 dark:text-white">
              <InlineMathText text={'Interactive Integration Limit Explorer ($\\int_0^b f(x)\\,dx$)'} />
            </div>
            <label className="block">
              <span><InlineMathText text={`Upper Limit $b$ = ${intUpperB}`} /></span>
              <input
                type="range"
                min={0.5}
                max={4}
                step={0.5}
                value={intUpperB}
                onChange={(e) => setIntUpperB(Number(e.target.value))}
                className="w-full mt-1"
              />
            </label>
            <div className="font-mono text-blue-600 dark:text-sky-400">
              Accumulated Shaded Area = {integralArea} square units
            </div>
          </div>
        )}

        {spec.interactiveMathType === 'ohm' && (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
            <div className="font-semibold text-slate-900 dark:text-white">
              <InlineMathText text={"Interactive Ohm's Law Explorer ($I = V/R$)"} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <span><InlineMathText text={`Voltage $V$: ${ohmV} V`} /></span>
                <input type="range" min={1} max={24} value={ohmV} onChange={(e) => setOhmV(Number(e.target.value))} className="w-full mt-1" />
              </label>
              <label className="block">
                <span><InlineMathText text={`Resistance $R$: ${ohmR} $\\Omega$`} /></span>
                <input type="range" min={1} max={20} value={ohmR} onChange={(e) => setOhmR(Number(e.target.value))} className="w-full mt-1" />
              </label>
            </div>
            <div className="font-mono text-blue-600 dark:text-sky-400">
              <InlineMathText text={`Current $I$ = ${(ohmV / ohmR).toFixed(2)} A · Power $P = V \\cdot I$ = ${((ohmV * ohmV) / ohmR).toFixed(2)} W`} />
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderComparison = () => {
    const comp = spec.comparison;
    if (!comp || (comp.rows.length === 0 && (!comp.columns || comp.columns.length < 2))) {
      return renderStepsFlow();
    }
    return (
      <ComparisonCards
        leftTitle={comp.leftTitle}
        rightTitle={comp.rightTitle}
        rows={comp.rows}
        columns={comp.columns}
      />
    );
  };

  const renderTable = () => {
    const cols = spec.columns || [];
    const rows = spec.rows || [];
    if (cols.length === 0 || rows.length === 0) return renderStepsFlow();
    return (
      <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/70">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-slate-100 dark:bg-slate-800/80">
            <tr>
              {cols.map((c, idx) => (
                <th key={idx} className="px-4 py-3 font-semibold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-700">
                  <InlineMathText text={c} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900/60">
            {rows.map((row, rIdx) => (
              <tr key={rIdx} className="hover:bg-slate-50/70 dark:hover:bg-slate-900/40">
                {row.map((cell, cIdx) => (
                  <td key={cIdx} className="px-4 py-3 text-slate-700 dark:text-slate-200 leading-relaxed">
                    <InlineMathText text={cell} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const renderStepsFlow = () => {
    const steps =
      spec.steps && spec.steps.length > 0
        ? spec.steps
        : (spec.nodes || []).map((n, idx) => ({
            label: n.label,
            detail: n.role || '',
            colorToken: n.colorToken,
            stepNumber: idx + 1,
          }));

    if (steps.length === 0) {
      return (
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-300">
          <InlineMathText text={spec.altText} />
        </div>
      );
    }

    const defaultLayout = spec.type === 'timeline' ? 'horizontal' : 'vertical';
    return (
      <EducationalFlowchart
        steps={steps}
        layoutDirection={spec.layoutDirection || defaultLayout}
        title={spec.title}
      />
    );
  };

  const renderDiagramBody = () => {
    if (spec.type === 'mermaid') {
      if (mermaidSvg && !mermaidFailed) {
        return (
          <div
            className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 flex justify-center"
            dangerouslySetInnerHTML={{ __html: mermaidSvg }}
          />
        );
      }
      // Graceful fallback when Mermaid fails or isn't loaded—never show raw Mermaid text!
      return spec.nodes && spec.nodes.length > 0 ? renderArchitectureDiagram() : renderStepsFlow();
    }

    switch (spec.type) {
      case 'architecture':
        return renderArchitectureDiagram();
      case 'mindmap':
        return renderMindMap();
      case 'circuit':
        return renderCircuitSchematic();
      case 'graph':
        return renderGraph();
      case 'comparison':
        return renderComparison();
      case 'table':
        return renderTable();
      case 'flow':
      case 'timeline':
      case 'infographic':
      default:
        return renderStepsFlow();
    }
  };

  const diagramContent = (
    <div
      className="origin-top-left transition-transform"
      style={zoomPct !== 100 ? { transform: `scale(${zoomPct / 100})`, width: `${(100 / zoomPct) * 100}%` } : undefined}
    >
      {renderDiagramBody()}
    </div>
  );

  return (
    <>
      <div className={`space-y-3 ${className}`}>
        {/* Visual Header & Zoom/Fullscreen Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-medium text-blue-600 dark:text-sky-400">
              {TYPE_LABELS[spec.type] || 'Visual Diagram'}
            </div>
            <h4 className="text-sm sm:text-base font-semibold text-slate-950 dark:text-white">
              <InlineMathText text={spec.title} />
            </h4>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setZoomPct((z) => Math.max(75, z - 15))}
              aria-label="Zoom out diagram"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-xs font-mono tabular-nums px-1.5 text-slate-500">
              {zoomPct}%
            </span>
            <button
              type="button"
              onClick={() => setZoomPct((z) => Math.min(145, z + 15))}
              aria-label="Zoom in diagram"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setExpanded(true)}
              aria-label="Expand visual diagram fullscreen"
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-xs font-medium inline-flex items-center gap-1 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Expand</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto" role="region" aria-label={spec.altText}>
          {diagramContent}
        </div>

        {spec.caption && (
          <p className="text-xs text-slate-600 dark:text-slate-400">
            <InlineMathText text={spec.caption} />
          </p>
        )}
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          Diagram summary: <InlineMathText text={spec.altText} />
        </p>
      </div>

      {/* Fullscreen Visual Inspector Modal */}
      {expanded && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={spec.title}
        >
          <div className="w-full max-w-6xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-blue-600 dark:text-sky-400">
                  {TYPE_LABELS[spec.type]} · Fullscreen View
                </div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-slate-950 dark:text-white">
                  <InlineMathText text={spec.title} />
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setZoomPct(100)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs cursor-pointer"
                >
                  Reset Zoom
                </button>
                <button
                  type="button"
                  onClick={() => setExpanded(false)}
                  aria-label="Close fullscreen diagram"
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {renderDiagramBody()}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setExpanded(false)}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Minimize2 className="w-3.5 h-3.5" />
                <span>Close Fullscreen</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
