import React, { useEffect, useMemo, useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { ExternalLink, Globe, Loader2, Play, Pause, RotateCcw, Search, Sparkles, StepForward } from 'lucide-react';
import { InlineMathText, MathFormula } from '../components/MathText';
import { VisualDiagramRenderer } from '../components/VisualDiagramRenderer';
import { UniversalVisualResult } from '../types/aica';
import { findCuratedUniversalVisual, matchBuiltinVisualLab } from '../utils/visualSearch';
import { sanitizeSources, sanitizeVisualSpec } from '../utils/visualSchema';
import {
  activationValue,
  evaluateLogicGate,
  generateBinarySearchSteps,
  generateBubbleSortSteps,
  gradientDescentStep,
  LogicGateType,
  normalCdf,
  normalPdf,
  solveQuadratic,
  transformMatrix2D,
} from '../utils/mathEngine';

type LabId =
  | 'quadratic'
  | 'waves'
  | 'normal'
  | 'probability'
  | 'sorting'
  | 'stack-queue'
  | 'binary-search'
  | 'matrix'
  | 'gradient'
  | 'neural'
  | 'logic-gates'
  | 'half-adder';

const LABS: Array<{ id: LabId; title: string; category: string }> = [
  { id: 'quadratic', title: 'Linear & Quadratic Functions', category: 'Mathematics' },
  { id: 'waves', title: 'Sine & Cosine Waves', category: 'Mathematics' },
  { id: 'normal', title: 'Normal Probability Distribution', category: 'Statistics' },
  { id: 'probability', title: 'Probability Coin & Dice Lab', category: 'Probability' },
  { id: 'sorting', title: 'Sorting Algorithms (Bubble Sort)', category: 'Algorithms' },
  { id: 'stack-queue', title: 'Stack (LIFO) & Queue (FIFO)', category: 'Data Structures' },
  { id: 'binary-search', title: 'Binary Search Trace', category: 'Algorithms' },
  { id: 'matrix', title: '2D Matrix Transformations', category: 'Linear Algebra' },
  { id: 'gradient', title: 'Gradient Descent Optimizer', category: 'Machine Learning' },
  { id: 'neural', title: 'Neural Network Perceptron', category: 'Deep Learning' },
  { id: 'logic-gates', title: 'Digital Logic Gates', category: 'Digital Electronics' },
  { id: 'half-adder', title: 'Half-Adder Digital Circuit', category: 'Digital Electronics' },
];

const UNIVERSAL_EXAMPLES = [
  'Trigonometry',
  'Linear regression',
  'Binary search',
  'AI Engineer vs AI Research Scientist',
  'Types of Research',
  'OS scheduling',
  'Python Functions',
  'Transformer architecture',
  'Human heart',
];

export const VisualLearningLabView: React.FC = () => {
  const [activeLab, setActiveLab] = useState<LabId>('quadratic');
  const [visualQuery, setVisualQuery] = useState('');
  const [visualUseGrounding, setVisualUseGrounding] = useState(true);
  const [visualLoading, setVisualLoading] = useState(false);
  const [visualError, setVisualError] = useState<string | null>(null);
  const [universalResult, setUniversalResult] = useState<UniversalVisualResult | null>(null);
  const [varValues, setVarValues] = useState<Record<string, number>>({});
  const [matchedBuiltinNote, setMatchedBuiltinNote] = useState<string | null>(null);

  // 1. Quadratic
  const [qa, setQa] = useState(1);
  const [qb, setQb] = useState(-2);
  const [qc, setQc] = useState(-3);

  // 2. Waves
  const [amp, setAmp] = useState(2);
  const [freq, setFreq] = useState(1);
  const [phase, setPhase] = useState(0);

  // 3. Normal
  const [mean, setMean] = useState(0);
  const [stdDev, setStdDev] = useState(1);
  const [probeX, setProbeX] = useState(1);

  // 4. Probability Experiments
  const [coinFlips, setCoinFlips] = useState({ heads: 0, tails: 0 });

  // 5. Sorting
  const [sortInput] = useState([28, 12, 44, 8, 35, 19]);
  const sortSteps = useMemo(() => generateBubbleSortSteps(sortInput), [sortInput]);
  const [sortIdx, setSortIdx] = useState(0);
  const [sortPlaying, setSortPlaying] = useState(false);

  // 6. Stack & Queue
  const [items, setItems] = useState<number[]>([10, 20, 30]);
  const [nextVal, setNextVal] = useState(40);

  // 7. Binary Search
  const bsArray = [4, 9, 14, 19, 25, 31, 42, 56];
  const [bsTarget, setBsTarget] = useState(31);
  const bsSteps = useMemo(() => generateBinarySearchSteps(bsArray, bsTarget), [bsTarget]);
  const [bsIdx, setBsIdx] = useState(0);

  // 8. Matrix 2D
  const [m00, setM00] = useState(1.2);
  const [m01, setM01] = useState(0.5);
  const [m10, setM10] = useState(-0.3);
  const [m11, setM11] = useState(1);

  // 9. Gradient Descent
  const [gdX, setGdX] = useState(-3.5);
  const [gdLr, setGdLr] = useState(0.15);
  const [gdPlaying, setGdPlaying] = useState(false);

  // 10. Neural Perceptron
  const [x1, setX1] = useState(1.2);
  const [x2, setX2] = useState(-0.5);
  const [w1, setW1] = useState(1.5);
  const [w2, setW2] = useState(-1.0);
  const [bias, setBias] = useState(0.2);
  const [actFn, setActFn] = useState<'sigmoid' | 'relu' | 'tanh' | 'leaky_relu'>('sigmoid');

  // 11. Logic Gates
  const [gate, setGate] = useState<LogicGateType>('XOR');
  const [inA, setInA] = useState(true);
  const [inB, setInB] = useState(false);

  // 12. Half Adder
  const [haA, setHaA] = useState(true);
  const [haB, setHaB] = useState(true);

  useEffect(() => {
    if (!sortPlaying) return;
    const t = setInterval(() => {
      setSortIdx((prev) => {
        if (prev >= sortSteps.length - 1) {
          setSortPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 550);
    return () => clearInterval(t);
  }, [sortPlaying, sortSteps.length]);

  useEffect(() => {
    if (!gdPlaying) return;
    const t = setInterval(() => {
      setGdX((prev) => {
        const res = gradientDescentStep(prev, gdLr, 'quadratic');
        if (Math.abs(res.grad) < 0.02 || Math.abs(res.nextX) > 20) {
          setGdPlaying(false);
        }
        return res.nextX;
      });
    }, 450);
    return () => clearInterval(t);
  }, [gdPlaying, gdLr]);

  const quadSol = solveQuadratic(qa, qb, qc);
  const quadData = useMemo(() => {
    const pts = [];
    for (let x = -6; x <= 6; x += 0.5) {
      pts.push({ x, y: Number((qa * x * x + qb * x + qc).toFixed(2)) });
    }
    return pts;
  }, [qa, qb, qc]);

  const waveData = useMemo(() => {
    const pts = [];
    for (let deg = 0; deg <= 360; deg += 15) {
      const rad = (deg * Math.PI) / 180;
      pts.push({
        deg,
        sin: Number((amp * Math.sin(freq * rad + phase)).toFixed(3)),
        cos: Number((amp * Math.cos(freq * rad + phase)).toFixed(3)),
      });
    }
    return pts;
  }, [amp, freq, phase]);

  const normalData = useMemo(() => {
    const pts = [];
    for (let x = -5; x <= 5; x += 0.25) {
      pts.push({ x, pdf: Number(normalPdf(x, mean, stdDev).toFixed(4)) });
    }
    return pts;
  }, [mean, stdDev]);

  const gdCurve = useMemo(() => {
    const pts = [];
    for (let x = -5; x <= 7; x += 0.4) {
      pts.push({ x: Number(x.toFixed(1)), loss: Number((Math.pow(x - 2, 2) + 1).toFixed(2)) });
    }
    return pts;
  }, []);

  const currentSortStep = sortSteps[sortIdx] ?? sortSteps[0];
  const currentBsStep = bsSteps[bsIdx] ?? bsSteps[0];

  const neuronZ = Number((w1 * x1 + w2 * x2 + bias).toFixed(4));
  const neuronOut = Number(activationValue(actFn, neuronZ).toFixed(4));

  const gdNow = gradientDescentStep(gdX, gdLr, 'quadratic');

  const unitSquare: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const transformedSquare = unitSquare.map((pt) => transformMatrix2D([[m00, m01], [m10, m11]], pt));

  const runUniversalVisualSearch = async (rawQuery: string) => {
    const q = rawQuery.trim();
    if (!q) return;
    setVisualQuery(q);
    setVisualError(null);
    setMatchedBuiltinNote(null);

    const builtinMatch = matchBuiltinVisualLab(q);
    if (builtinMatch) {
      setActiveLab(builtinMatch);
      setMatchedBuiltinNote(`Opened built-in interactive simulation for "${q}".`);
    }

    const curated = findCuratedUniversalVisual(q);
    if (curated) {
      setUniversalResult(curated);
      const initVars: Record<string, number> = {};
      curated.interactiveVariables?.forEach((v) => {
        initVars[v.name] = v.defaultValue;
      });
      setVarValues(initVars);
      return;
    }

    // If it strictly matched a built-in interactive lab without needing an extra diagram, still generate AI explanation when non-matching OR let user explore built-in lab seamlessly
    if (builtinMatch) {
      setUniversalResult(null);
      return;
    }

    setVisualLoading(true);
    try {
      const res = await fetch('/api/ai/visualize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: q, useGrounding: visualUseGrounding }),
      });
      const data = await res.json();
      if (!res.ok) {
        setVisualError(data.message || 'Unable to generate visualization right now.');
        return;
      }
      const r = data.result;
      const sanitized: UniversalVisualResult = {
        topic: String(r.topic || q),
        category: String(r.category || 'Concept Visualization'),
        summary: String(r.summary || ''),
        visualSpec: sanitizeVisualSpec(r.visualSpec, q),
        explanationPoints: Array.isArray(r.explanationPoints) ? r.explanationPoints.map(String) : [],
        interactiveVariables: Array.isArray(r.interactiveVariables) ? r.interactiveVariables : undefined,
        sources: sanitizeSources(r.sources),
        groundingUsed: Boolean(r.groundingUsed),
        groundingNote: typeof r.groundingNote === 'string' ? r.groundingNote : undefined,
      };
      setUniversalResult(sanitized);
      const initVars: Record<string, number> = {};
      sanitized.interactiveVariables?.forEach((v) => {
        initVars[v.name] = v.defaultValue;
      });
      setVarValues(initVars);
    } catch {
      setVisualError('Network error while generating visualization.');
    } finally {
      setVisualLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
            Universal Visual Learning Lab
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Search ANY concept across science, math, engineering, or biology to generate an interactive diagram, or explore our 12 live mathematical &amp; CS simulations.
          </p>
        </div>

        {/* Universal Visual Search Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runUniversalVisualSearch(visualQuery);
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={visualQuery}
              onChange={(e) => setVisualQuery(e.target.value)}
              placeholder="Search any concept to visualize..."
              aria-label="Search any concept to visualize"
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:border-blue-500"
            />
          </div>
          <label className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={visualUseGrounding}
              onChange={(e) => setVisualUseGrounding(e.target.checked)}
            />
            <Globe className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
            <span>Web Grounding</span>
          </label>
          <button
            type="submit"
            disabled={visualLoading || !visualQuery.trim()}
            className="px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {visualLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>{visualLoading ? 'Visualizing...' : 'Visualize Concept'}</span>
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-slate-500 dark:text-slate-400 mr-1">Try:</span>
          {UNIVERSAL_EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => void runUniversalVisualSearch(ex)}
              className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-blue-600 hover:text-white text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
            >
              {ex}
            </button>
          ))}
        </div>

        {matchedBuiltinNote && (
          <div className="p-3 rounded-xl bg-blue-50 dark:bg-sky-950/30 border border-blue-200 dark:border-sky-900 text-xs text-blue-800 dark:text-sky-200">
            {matchedBuiltinNote}
          </div>
        )}

        {visualError && (
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200">
            {visualError}
          </div>
        )}

        {/* Dynamic / Curated Universal Visualization Result */}
        {universalResult && (
          <div className="p-5 rounded-2xl bg-slate-50/70 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                  {universalResult.category}
                </div>
                <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
                  {universalResult.topic}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setUniversalResult(null)}
                className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                Close Visual
              </button>
            </div>

            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
              <InlineMathText text={universalResult.summary} />
            </p>

            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <VisualDiagramRenderer spec={universalResult.visualSpec} />
            </div>

            {universalResult.interactiveVariables && universalResult.interactiveVariables.length > 0 && (
              <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="text-xs font-semibold text-blue-600 dark:text-sky-400">
                  Interactive Parameter Explorer
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {universalResult.interactiveVariables.map((v) => (
                    <div key={v.name} className="space-y-1">
                      <SliderControl
                        label={`${v.label}${v.unit ? ` (${v.unit})` : ''}`}
                        value={varValues[v.name] ?? v.defaultValue}
                        min={v.min}
                        max={v.max}
                        step={v.step}
                        onChange={(val) => setVarValues((p) => ({ ...p, [v.name]: val }))}
                      />
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        <InlineMathText text={v.impactNote} />
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {universalResult.explanationPoints.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">Key Visual Takeaways</div>
                <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                  {universalResult.explanationPoints.map((pt, i) => (
                    <li key={i}><InlineMathText text={pt} /></li>
                  ))}
                </ul>
              </div>
            )}

            {universalResult.sources && universalResult.sources.length > 0 && (
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
                  <span>Grounded Reference Sources</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {universalResult.sources.map((src) => (
                    <a
                      key={src.url}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-500 text-xs inline-flex items-center gap-1.5"
                    >
                      <span>{src.title}</span>
                      <ExternalLink className="w-3 h-3 text-blue-600 dark:text-sky-400" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            12 Built-In Interactive Mathematical, Algorithmic &amp; Circuit Simulations
          </div>
          <div className="flex flex-wrap gap-2">
            {LABS.map((lab) => (
              <button
                key={lab.id}
                type="button"
                onClick={() => setActiveLab(lab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  activeLab === lab.id
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-blue-500'
                }`}
              >
                {lab.title}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive Stage + Controls */}
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        {activeLab === 'quadratic' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={quadData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                  <XAxis dataKey="x" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} />
                  <Tooltip />
                  <ReferenceLine y={0} stroke="#94a3b8" />
                  <Line type="monotone" dataKey="y" stroke="#2563eb" strokeWidth={2.5} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="lg:col-span-4 space-y-4">
              <MathFormula
                latex={`f(x) = ${qa}x^2 ${qb >= 0 ? '+' : '-'} ${Math.abs(qb)}x ${qc >= 0 ? '+' : '-'} ${Math.abs(qc)}`}
                block
                highlighted
              />
              <SliderControl label="Coefficient a" value={qa} min={-3} max={3} step={0.5} onChange={setQa} />
              <SliderControl label="Coefficient b" value={qb} min={-6} max={6} step={0.5} onChange={setQb} />
              <SliderControl label="Constant c" value={qc} min={-6} max={6} step={0.5} onChange={setQc} />
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono space-y-1 tabular-nums">
                <div>Discriminant: {quadSol.discriminant}</div>
                <div>Vertex: ({quadSol.vertexX}, {quadSol.vertexY})</div>
                <div>Real Roots: {quadSol.roots.length > 0 ? quadSol.roots.join(', ') : 'None (Complex)'}</div>
              </div>
            </div>
          </div>
        )}

        {activeLab === 'waves' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={waveData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                  <XAxis dataKey="deg" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} domain={[-4, 4]} />
                  <Tooltip />
                  <Line type="monotone" dataKey="sin" stroke="#2563eb" strokeWidth={2.2} dot={false} name="A sin(ωx + φ)" />
                  <Line type="monotone" dataKey="cos" stroke="#8b5cf6" strokeWidth={2.2} dot={false} name="A cos(ωx + φ)" />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="lg:col-span-4 space-y-4">
              <MathFormula
                latex={`y = ${amp}\\sin(${freq}x ${phase >= 0 ? '+' : '-'} ${Math.abs(phase).toFixed(1)})`}
                block
                highlighted
              />
              <SliderControl label="Amplitude (A)" value={amp} min={0.5} max={3.5} step={0.25} onChange={setAmp} />
              <SliderControl label="Frequency (ω)" value={freq} min={0.5} max={3} step={0.5} onChange={setFreq} />
              <SliderControl label="Phase (φ rad)" value={phase} min={-3.1} max={3.1} step={0.3} onChange={setPhase} />
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                <InlineMathText text={'Notice cosine leads sine by $90^\\circ$ ($\\pi/2$ radians). Used in AC power, audio, and radio signals.'} />
              </p>
            </div>
          </div>
        )}

        {activeLab === 'normal' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={normalData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                  <XAxis dataKey="x" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} />
                  <Tooltip />
                  <ReferenceLine x={probeX} stroke="#06b6d4" strokeDasharray="4 4" />
                  <Line type="monotone" dataKey="pdf" stroke="#0284c7" strokeWidth={2.5} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="lg:col-span-4 space-y-4">
              <MathFormula
                latex={`\\mathcal{N}(\\mu=${mean},\\, \\sigma=${stdDev}), \\quad f(x) = \\frac{1}{\\sigma\\sqrt{2\\pi}} e^{-\\frac{(x-\\mu)^2}{2\\sigma^2}}`}
                block
                highlighted
              />
              <SliderControl label="Mean (μ)" value={mean} min={-2.5} max={2.5} step={0.5} onChange={setMean} />
              <SliderControl label="Std Dev (σ)" value={stdDev} min={0.4} max={2.5} step={0.2} onChange={setStdDev} />
              <SliderControl label="Probe x" value={probeX} min={-4} max={4} step={0.25} onChange={setProbeX} />
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono tabular-nums space-y-1">
                <div>PDF f({probeX}) = {normalPdf(probeX, mean, stdDev).toFixed(4)}</div>
                <div>CDF P(X ≤ {probeX}) = {(normalCdf(probeX, mean, stdDev) * 100).toFixed(2)}%</div>
              </div>
            </div>
          </div>
        )}

        {activeLab === 'probability' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  const isHeads = Math.random() < 0.5;
                  setCoinFlips((p) => ({ heads: p.heads + (isHeads ? 1 : 0), tails: p.tails + (isHeads ? 0 : 1) }));
                }}
                className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-medium cursor-pointer"
              >
                Flip Fair Coin Once
              </button>
              <button
                type="button"
                onClick={() => {
                  let h = 0, t = 0;
                  for (let i = 0; i < 100; i++) {
                    if (Math.random() < 0.5) h += 1; else t += 1;
                  }
                  setCoinFlips((p) => ({ heads: p.heads + h, tails: p.tails + t }));
                }}
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-medium cursor-pointer"
              >
                Simulate 100 Flips
              </button>
              <button
                type="button"
                onClick={() => setCoinFlips({ heads: 0, tails: 0 })}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs cursor-pointer"
              >
                Reset
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono tabular-nums">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <div className="text-xs text-slate-500">Total Trials</div>
                <div className="text-2xl font-bold mt-1">{coinFlips.heads + coinFlips.tails}</div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <div className="text-xs text-slate-500">Heads (%)</div>
                <div className="text-2xl font-bold mt-1 text-blue-600 dark:text-sky-400">
                  {coinFlips.heads + coinFlips.tails > 0
                    ? `${((coinFlips.heads / (coinFlips.heads + coinFlips.tails)) * 100).toFixed(1)}%`
                    : '—'}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <div className="text-xs text-slate-500">Theoretical P(Heads)</div>
                <div className="text-2xl font-bold mt-1">50.0%</div>
              </div>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Law of Large Numbers: As trials increase from 1 to hundreds, empirical probability converges toward 50.0%.
            </p>
          </div>
        )}

        {activeLab === 'sorting' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm font-medium">
                Step {sortIdx + 1} / {sortSteps.length}: <span className="text-blue-600 dark:text-sky-400">{currentSortStep.description}</span>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSortPlaying(!sortPlaying)}
                  className="px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {sortPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{sortPlaying ? 'Pause' : 'Play'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSortPlaying(false);
                    setSortIdx((p) => Math.min(sortSteps.length - 1, p + 1));
                  }}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <StepForward className="w-3.5 h-3.5" />
                  <span>Step</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSortPlaying(false);
                    setSortIdx(0);
                  }}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              </div>
            </div>
            <div className="h-56 flex items-end justify-center gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              {currentSortStep.array.map((val, idx) => {
                const isComp = currentSortStep.comparing?.includes(idx);
                const isSorted = currentSortStep.sortedIndices.includes(idx);
                return (
                  <div key={idx} className="flex flex-col items-center gap-1.5 w-12">
                    <span className="text-xs font-mono tabular-nums">{val}</span>
                    <div
                      className={`w-full rounded-t-lg transition-all ${
                        isComp
                          ? currentSortStep.swapped
                            ? 'bg-amber-500'
                            : 'bg-sky-500'
                          : isSorted
                            ? 'bg-emerald-500'
                            : 'bg-blue-600'
                      }`}
                      style={{ height: `${val * 3.6}px` }}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeLab === 'stack-queue' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setItems((p) => [...p, nextVal]);
                  setNextVal((v) => v + 10);
                }}
                className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-medium cursor-pointer"
              >
                Push / Enqueue ({nextVal})
              </button>
              <button
                type="button"
                onClick={() => setItems((p) => p.slice(0, -1))}
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-medium cursor-pointer"
              >
                Stack Pop (Remove Top/End)
              </button>
              <button
                type="button"
                onClick={() => setItems((p) => p.slice(1))}
                className="px-4 py-2 rounded-xl bg-cyan-600 text-white text-xs font-medium cursor-pointer"
              >
                Queue Dequeue (Remove Front)
              </button>
              <button
                type="button"
                onClick={() => {
                  setItems([10, 20, 30]);
                  setNextVal(40);
                }}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs cursor-pointer"
              >
                Reset
              </button>
            </div>
            <div className="flex flex-wrap gap-2 p-5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 min-h-[84px] items-center">
              {items.length === 0 ? (
                <span className="text-xs text-slate-400">Container is empty.</span>
              ) : (
                items.map((v, i) => (
                  <div
                    key={`${v}-${i}`}
                    className="px-4 py-2.5 rounded-lg bg-blue-600 text-white font-mono text-sm tabular-nums"
                  >
                    {v} {i === 0 ? '(Front)' : i === items.length - 1 ? '(Back/Top)' : ''}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeLab === 'binary-search' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <label className="text-xs font-medium">
                  Target:
                  <select
                    value={bsTarget}
                    onChange={(e) => {
                      setBsTarget(Number(e.target.value));
                      setBsIdx(0);
                    }}
                    className="ml-2 px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                  >
                    {[4, 14, 25, 31, 56, 20].map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setBsIdx((p) => Math.min(bsSteps.length - 1, p + 1))}
                  className="px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-medium cursor-pointer"
                >
                  Next Step ({bsIdx + 1}/{bsSteps.length})
                </button>
                <button
                  type="button"
                  onClick={() => setBsIdx(0)}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs cursor-pointer"
                >
                  Reset
                </button>
              </div>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
              {bsArray.map((val, idx) => {
                const inRange = idx >= currentBsStep.low && idx <= currentBsStep.high;
                const isMid = idx === currentBsStep.mid;
                return (
                  <div
                    key={val}
                    className={`p-3 rounded-xl border text-center font-mono text-sm tabular-nums ${
                      isMid
                        ? currentBsStep.found
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-blue-600 text-white border-blue-600'
                        : inRange
                          ? 'bg-slate-50 dark:bg-slate-950 border-slate-300 dark:border-slate-700'
                          : 'opacity-35 bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div>{val}</div>
                    <div className="text-[10px] opacity-80">idx {idx}</div>
                  </div>
                );
              })}
            </div>
            <div className="text-sm font-medium text-blue-600 dark:text-sky-400">
              {currentBsStep.note}
            </div>
          </div>
        )}

        {activeLab === 'matrix' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 flex justify-center">
              <svg viewBox="-120 -120 240 240" className="w-72 h-72 rounded-xl bg-slate-950 border border-slate-800">
                <line x1="-115" y1="0" x2="115" y2="0" stroke="#334155" strokeWidth="1" />
                <line x1="0" y1="-115" x2="0" y2="115" stroke="#334155" strokeWidth="1" />
                <polygon
                  points={unitSquare.map(([x, y]) => `${x * 45},${-y * 45}`).join(' ')}
                  fill="rgba(148,163,184,0.18)"
                  stroke="#94a3b8"
                  strokeDasharray="3 3"
                />
                <polygon
                  points={transformedSquare.map(([x, y]) => `${x * 45},${-y * 45}`).join(' ')}
                  fill="rgba(37,99,235,0.35)"
                  stroke="#38bdf8"
                  strokeWidth="2"
                />
              </svg>
            </div>
            <div className="lg:col-span-5 space-y-3">
              <MathFormula latex={`M = \\begin{bmatrix} ${m00} & ${m01} \\\\ ${m10} & ${m11} \\end{bmatrix}`} block highlighted />
              <div className="grid grid-cols-2 gap-3">
                <SliderControl label="a (m00)" value={m00} min={-2} max={2} step={0.1} onChange={setM00} />
                <SliderControl label="b (m01)" value={m01} min={-2} max={2} step={0.1} onChange={setM01} />
                <SliderControl label="c (m10)" value={m10} min={-2} max={2} step={0.1} onChange={setM10} />
                <SliderControl label="d (m11)" value={m11} min={-2} max={2} step={0.1} onChange={setM11} />
              </div>
              <div className="text-xs font-mono tabular-nums text-slate-500">
                Determinant (area scale) = {(m00 * m11 - m01 * m10).toFixed(2)}
              </div>
            </div>
          </div>
        )}

        {activeLab === 'gradient' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={gdCurve}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                  <XAxis dataKey="x" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} />
                  <Tooltip />
                  <ReferenceLine x={Number(gdX.toFixed(1))} stroke="#f59e0b" strokeWidth={2} />
                  <Line type="monotone" dataKey="loss" stroke="#6366f1" strokeWidth={2.5} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="lg:col-span-4 space-y-4">
              <MathFormula latex="L(x) = (x - 2)^2 + 1, \quad x_{t+1} = x_t - \eta \nabla L(x_t)" block highlighted />
              <SliderControl label="Learning Rate (η)" value={gdLr} min={0.05} max={1.05} step={0.05} onChange={setGdLr} />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setGdPlaying(!gdPlaying)}
                  className="px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-medium cursor-pointer"
                >
                  {gdPlaying ? 'Pause' : 'Play'}
                </button>
                <button
                  type="button"
                  onClick={() => setGdX(gdNow.nextX)}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs cursor-pointer"
                >
                  Step Once
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGdPlaying(false);
                    setGdX(-3.5);
                  }}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs cursor-pointer"
                >
                  Reset
                </button>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono tabular-nums space-y-1">
                <div>Current x = {gdX.toFixed(3)}</div>
                <div>Slope ∇L = {gdNow.grad}</div>
                <div>Loss = {gdNow.loss}</div>
              </div>
            </div>
          </div>
        )}

        {activeLab === 'neural' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 p-6 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
              <MathFormula latex={`z = (${w1})(${x1}) + (${w2})(${x2}) + (${bias}) = ${neuronZ}`} block highlighted />
              <div className="text-center font-mono text-lg font-bold text-blue-600 dark:text-sky-400 tabular-nums">
                Activation Output ({actFn}) = {neuronOut}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 text-center">
                A single artificial neuron multiplies inputs by weights, adds bias, and passes the sum through a non-linear activation.
              </p>
            </div>
            <div className="lg:col-span-5 space-y-3">
              <label className="block text-xs font-medium">
                Activation Function
                <select
                  value={actFn}
                  onChange={(e) => setActFn(e.target.value as typeof actFn)}
                  className="mt-1 w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                >
                  <option value="sigmoid">Sigmoid</option>
                  <option value="relu">ReLU</option>
                  <option value="tanh">Tanh</option>
                  <option value="leaky_relu">Leaky ReLU</option>
                </select>
              </label>
              <SliderControl label="Input x1" value={x1} min={-3} max={3} step={0.1} onChange={setX1} />
              <SliderControl label="Weight w1" value={w1} min={-3} max={3} step={0.1} onChange={setW1} />
              <SliderControl label="Input x2" value={x2} min={-3} max={3} step={0.1} onChange={setX2} />
              <SliderControl label="Weight w2" value={w2} min={-3} max={3} step={0.1} onChange={setW2} />
              <SliderControl label="Bias b" value={bias} min={-2} max={2} step={0.1} onChange={setBias} />
            </div>
          </div>
        )}

        {activeLab === 'logic-gates' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 space-y-4">
              <div className="flex flex-wrap gap-2">
                {(['AND', 'OR', 'NOT', 'NAND', 'NOR', 'XOR', 'XNOR'] as LogicGateType[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGate(g)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium border cursor-pointer ${
                      gate === g ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => setInA(!inA)}
                  className={`px-4 py-2 rounded-xl text-xs font-mono font-semibold cursor-pointer ${
                    inA ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-800'
                  }`}
                >
                  Input A: {inA ? '1 (HIGH)' : '0 (LOW)'}
                </button>
                {gate !== 'NOT' && (
                  <button
                    type="button"
                    onClick={() => setInB(!inB)}
                    className={`px-4 py-2 rounded-xl text-xs font-mono font-semibold cursor-pointer ${
                      inB ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-800'
                    }`}
                  >
                    Input B: {inB ? '1 (HIGH)' : '0 (LOW)'}
                  </button>
                )}
              </div>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono text-base">
                Output ({gate}):{' '}
                <span className={evaluateLogicGate(gate, inA, inB) ? 'text-emerald-500 font-bold' : 'text-slate-500 font-bold'}>
                  {evaluateLogicGate(gate, inA, inB) ? '1 (TRUE)' : '0 (FALSE)'}
                </span>
              </div>
            </div>
            <div className="lg:col-span-6">
              <div className="text-xs font-semibold mb-2">Truth Table ({gate})</div>
              <table className="w-full text-xs font-mono border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <thead className="bg-slate-100 dark:bg-slate-800">
                  <tr>
                    <th className="p-2 text-left">A</th>
                    {gate !== 'NOT' && <th className="p-2 text-left">B</th>}
                    <th className="p-2 text-left">Output</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {(gate === 'NOT'
                    ? [[false, false], [true, false]]
                    : [[false, false], [false, true], [true, false], [true, true]]
                  ).map(([a, b], idx) => (
                    <tr key={idx}>
                      <td className="p-2">{a ? '1' : '0'}</td>
                      {gate !== 'NOT' && <td className="p-2">{b ? '1' : '0'}</td>}
                      <td className="p-2 font-semibold">{evaluateLogicGate(gate, a, b) ? '1' : '0'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeLab === 'half-adder' && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              A Half-Adder adds two single bits (A + B) using an XOR gate for the Sum bit and an AND gate for the Carry bit.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setHaA(!haA)}
                className={`px-4 py-2 rounded-xl text-xs font-mono font-semibold cursor-pointer ${
                  haA ? 'bg-blue-600 text-white' : 'bg-slate-200 dark:bg-slate-800'
                }`}
              >
                Bit A = {haA ? '1' : '0'}
              </button>
              <button
                type="button"
                onClick={() => setHaB(!haB)}
                className={`px-4 py-2 rounded-xl text-xs font-mono font-semibold cursor-pointer ${
                  haB ? 'bg-blue-600 text-white' : 'bg-slate-200 dark:bg-slate-800'
                }`}
              >
                Bit B = {haB ? '1' : '0'}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-mono">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <div className="text-xs text-slate-500">
                  <InlineMathText text="Sum: $S = A \oplus B$" />
                </div>
                <div className="text-2xl font-bold mt-1">{evaluateLogicGate('XOR', haA, haB) ? '1' : '0'}</div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <div className="text-xs text-slate-500">
                  <InlineMathText text="Carry: $C = A \cdot B$" />
                </div>
                <div className="text-2xl font-bold mt-1">{evaluateLogicGate('AND', haA, haB) ? '1' : '0'}</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const SliderControl: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
}> = ({ label, value, min, max, step, onChange }) => (
  <label className="block text-xs">
    <div className="flex justify-between font-medium text-slate-700 dark:text-slate-300 mb-1">
      <span>{label}</span>
      <span className="font-mono tabular-nums">{value}</span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full"
    />
  </label>
);
