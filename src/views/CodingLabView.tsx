import React, { useState } from 'react';
import {
  Bot,
  Check,
  Code2,
  Copy,
  Download,
  Eye,
  HelpCircle,
  Loader2,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  Terminal,
  Trash2,
} from 'lucide-react';
import { CODING_EXERCISES, CodingExercise } from '../data/curriculum';
import { CodingChatMessage, CodingIntent } from '../types/aica';
import { detectCodingIntent, getIntentLabel } from '../utils/codingAssistant';
import { InlineMathText, SafeRichText } from '../components/MathText';
import { CodeBlock } from '../components/CodeBlock';

const INTENT_OPTIONS: CodingIntent[] = [
  'auto',
  'code_only',
  'explain',
  'debug',
  'algorithm',
  'output',
  'optimize',
  'learn_concept',
];

const ASSISTANT_STARTER_PROMPTS = [
  'Write Python code for binary search and trace an example',
  'Explain recursion step by step for a beginner',
  'Debug why my loop skips the last element in JavaScript',
  'Compare time & space complexity of Merge Sort vs Quick Sort',
];

export const CodingLabView: React.FC = () => {
  const [mode, setMode] = useState<'assistant' | 'sandbox'>('assistant');

  // --- Mode 1: AI Coding Assistant ---
  const [assistantMessages, setAssistantMessages] = useState<CodingChatMessage[]>([
    {
      id: 'ca-welcome',
      role: 'assistant',
      content:
        'Ask any programming question, paste broken code to debug, request clean code snippets, trace expected output, or learn a coding concept deeply.',
      timestamp: new Date().toISOString(),
    },
  ]);
  const [assistantInput, setAssistantInput] = useState('');
  const [assistantIntent, setAssistantIntent] = useState<CodingIntent>('auto');
  const [assistantLang, setAssistantLang] = useState('Auto-detect');
  const [pastedCodeContext, setPastedCodeContext] = useState('');
  const [showCodeContextBox, setShowCodeContextBox] = useState(false);
  const [assistantLoading, setAssistantLoading] = useState(false);

  // --- Mode 2: Isolated Sandbox Exercises ---
  const [selectedEx, setSelectedEx] = useState<CodingExercise>(CODING_EXERCISES[0]);
  const [code, setCode] = useState(CODING_EXERCISES[0].starterCode);
  const [output, setOutput] = useState<string | null>(null);
  const [execError, setExecError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [copied, setCopied] = useState(false);

  const [aiReviewLoading, setAiReviewLoading] = useState(false);
  const [aiReview, setAiReview] = useState<{
    clarityRating: string;
    strengths: string[];
    improvements: string[];
    modelGuidance: string;
    encouragement: string;
  } | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const sendCodingPrompt = async (rawPrompt: string) => {
    const clean = rawPrompt.trim();
    if (!clean || assistantLoading) return;

    const resolvedIntent = detectCodingIntent(clean, assistantIntent);
    const userMsg: CodingChatMessage = {
      id: `cu-${Date.now()}`,
      role: 'user',
      intent: resolvedIntent,
      content: clean,
      timestamp: new Date().toISOString(),
    };

    const nextHistory = [...assistantMessages, userMsg];
    setAssistantMessages(nextHistory);
    setAssistantInput('');
    setAssistantLoading(true);

    try {
      const res = await fetch('/api/ai/coding-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextHistory.map((m) => ({ role: m.role, content: m.content })),
          intent: resolvedIntent,
          language: assistantLang === 'Auto-detect' ? undefined : assistantLang,
          codeContext: pastedCodeContext.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.assistant) {
        setAssistantMessages((prev) => [
          ...prev,
          {
            id: `ca-err-${Date.now()}`,
            role: 'assistant',
            content: data.message || 'Unable to generate coding assistance right now.',
            timestamp: new Date().toISOString(),
            error: true,
          },
        ]);
        return;
      }

      setAssistantMessages((prev) => [
        ...prev,
        {
          id: `ca-${Date.now()}`,
          role: 'assistant',
          intent: resolvedIntent,
          content: String(data.assistant.summary || ''),
          structured: data.assistant,
          timestamp: new Date().toISOString(),
        },
      ]);
    } catch {
      setAssistantMessages((prev) => [
        ...prev,
        {
          id: `ca-net-${Date.now()}`,
          role: 'assistant',
          content: 'Network error reaching the AI Coding Assistant.',
          timestamp: new Date().toISOString(),
          error: true,
        },
      ]);
    } finally {
      setAssistantLoading(false);
    }
  };

  const openJsInSandbox = (jsCode: string) => {
    const jsEx = CODING_EXERCISES.find((e) => e.language === 'javascript') || CODING_EXERCISES[0];
    setSelectedEx(jsEx);
    setCode(jsCode);
    setOutput(null);
    setExecError(null);
    setMode('sandbox');
  };

  const selectExercise = (ex: CodingExercise) => {
    setSelectedEx(ex);
    setCode(ex.starterCode);
    setOutput(null);
    setExecError(null);
    setShowSolution(false);
    setShowHint(false);
    setAiReview(null);
    setAiError(null);
  };

  // Safe isolated browser-only Web Worker sandbox for JavaScript
  const runJavaScriptInWorker = () => {
    if (selectedEx.language !== 'javascript') return;
    setRunning(true);
    setOutput(null);
    setExecError(null);

    const workerScript = `
      self.onmessage = function(e) {
        const logs = [];
        const customConsole = {
          log: (...args) => logs.push(args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' '))
        };
        try {
          const fn = new Function('console', e.data.code);
          fn(customConsole);
          self.postMessage({ ok: true, output: logs.join('\\n') || '(Executed with no console output)' });
        } catch (err) {
          self.postMessage({ ok: false, error: err && err.message ? err.message : String(err) });
        }
      };
    `;

    const blob = new Blob([workerScript], { type: 'application/javascript' });
    const url = URL.createObjectURL(blob);
    const worker = new Worker(url);

    const timer = setTimeout(() => {
      worker.terminate();
      URL.revokeObjectURL(url);
      setExecError('Execution timed out after 2 seconds (check for infinite loops).');
      setRunning(false);
    }, 2000);

    worker.onmessage = (ev) => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      if (ev.data.ok) setOutput(ev.data.output);
      else setExecError(ev.data.error);
      setRunning(false);
    };

    worker.onerror = (err) => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      setExecError(err.message || 'Runtime error in sandbox.');
      setRunning(false);
    };

    worker.postMessage({ code });
  };

  const requestAiReview = async () => {
    setAiReviewLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'code_review',
          prompt: `${selectedEx.title} (${selectedEx.language}): ${selectedEx.description}`,
          userAnswer: code,
          context: `Expected output: ${selectedEx.expectedOutput}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.message || 'Unable to review code right now.');
      } else {
        setAiReview(data.feedback);
      }
    } catch {
      setAiError('Network error reaching AI code reviewer.');
    } finally {
      setAiReviewLoading(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  };

  const handleDownload = () => {
    const ext = selectedEx.language === 'python' ? 'py' : 'js';
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedEx.id}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header & Mode Switcher */}
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
              Coding Lab &amp; AI Coding Assistant
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Switch between our intent-aware AI Coding Assistant and the isolated browser JavaScript &amp; Python Practice Sandbox.
            </p>
          </div>
          <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shrink-0">
            <button
              type="button"
              onClick={() => setMode('assistant')}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                mode === 'assistant'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              <Bot className="w-3.5 h-3.5" />
              <span>AI Coding Assistant</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('sandbox')}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                mode === 'sandbox'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>Practice Sandbox</span>
            </button>
          </div>
        </div>
      </div>

      {/* ================= MODE 1: AI CODING ASSISTANT ================= */}
      {mode === 'assistant' && (
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <label className="inline-flex items-center gap-1.5">
                <span className="text-slate-500">Intent:</span>
                <select
                  value={assistantIntent}
                  onChange={(e) => setAssistantIntent(e.target.value as CodingIntent)}
                  aria-label="Coding assistant intent"
                  className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                >
                  {INTENT_OPTIONS.map((it) => (
                    <option key={it} value={it}>{getIntentLabel(it)}</option>
                  ))}
                </select>
              </label>

              <label className="inline-flex items-center gap-1.5">
                <span className="text-slate-500">Language:</span>
                <select
                  value={assistantLang}
                  onChange={(e) => setAssistantLang(e.target.value)}
                  aria-label="Preferred coding language"
                  className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                >
                  {['Auto-detect', 'Python', 'JavaScript', 'TypeScript', 'C++', 'Java', 'SQL'].map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                onClick={() => setShowCodeContextBox((p) => !p)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-500 cursor-pointer"
              >
                {showCodeContextBox ? 'Hide Code Paste' : 'Attach / Paste Code'}
              </button>
            </div>

            <button
              type="button"
              onClick={() => setAssistantMessages([assistantMessages[0]])}
              className="text-xs text-slate-500 hover:text-red-500 inline-flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Thread</span>
            </button>
          </div>

          {showCodeContextBox && (
            <textarea
              rows={5}
              value={pastedCodeContext}
              onChange={(e) => setPastedCodeContext(e.target.value)}
              spellCheck={false}
              placeholder="Optional: paste code here so the AI assistant can debug, explain, trace, or optimize it..."
              className="w-full p-3.5 rounded-xl bg-slate-950 text-sky-100 font-mono text-xs border border-slate-800"
            />
          )}

          {/* Starter Prompt Chips */}
          <div className="flex flex-wrap gap-1.5">
            {ASSISTANT_STARTER_PROMPTS.map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => void sendCodingPrompt(sp)}
                className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-blue-600 hover:text-white text-xs transition-colors cursor-pointer"
              >
                {sp}
              </button>
            ))}
          </div>

          {/* Conversation Stream */}
          <div className="space-y-4 max-h-[600px] overflow-y-auto pr-1">
            {assistantMessages.map((msg) => (
              <div
                key={msg.id}
                className={`p-4 rounded-xl border space-y-3 ${
                  msg.role === 'user'
                    ? 'bg-blue-600 text-white border-blue-600 ml-auto max-w-2xl'
                    : msg.error
                      ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                }`}
              >
                {msg.role === 'user' ? (
                  <div className="text-sm whitespace-pre-wrap">{msg.content}</div>
                ) : (
                  <div className="space-y-3">
                    {msg.structured?.intentDetected && (
                      <div className="text-xs font-medium text-blue-600 dark:text-sky-400">
                        Mode: {getIntentLabel(msg.structured.intentDetected)}
                      </div>
                    )}

                    <SafeRichText content={msg.content} className="text-sm text-slate-800 dark:text-slate-200" />

                    {/* Syntax-Highlighted Code Blocks with Line Numbers, Copy, Language & JS Sandbox Launch */}
                    {msg.structured?.codeBlocks?.map((cb, bIdx) => {
                      const isJs = cb.language.toLowerCase().includes('javascript') || cb.language.toLowerCase() === 'js';
                      return (
                        <div key={bIdx} className="space-y-1.5">
                          <CodeBlock
                            code={cb.code}
                            language={cb.language}
                            title={cb.filename}
                            showLineNumbers
                          />
                          {isJs && (
                            <div className="flex justify-end">
                              <button
                                type="button"
                                onClick={() => openJsInSandbox(cb.code)}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Play className="w-3 h-3" />
                                <span>Run in JS Sandbox</span>
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {/* Explanation Steps */}
                    {msg.structured?.explanationSteps && msg.structured.explanationSteps.length > 0 && (
                      <div className="space-y-1">
                        <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">Step-by-Step Breakdown</div>
                        <ol className="list-decimal pl-5 space-y-1 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                          {msg.structured.explanationSteps.map((s, si) => (
                            <li key={si}><InlineMathText text={s} /></li>
                          ))}
                        </ol>
                      </div>
                    )}

                    {/* Debugging Notes */}
                    {msg.structured?.debuggingNotes && msg.structured.debuggingNotes.length > 0 && (
                      <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 space-y-1 text-xs">
                        <div className="font-semibold text-amber-800 dark:text-amber-300">Debugging Findings</div>
                        <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-slate-300">
                          {msg.structured.debuggingNotes.map((dn, di) => (
                            <li key={di}><InlineMathText text={dn} /></li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Example I/O (explicitly labeled AI-predicted) & Complexity */}
                    {(msg.structured?.exampleIO?.length || msg.structured?.complexity) && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                        {msg.structured.exampleIO && msg.structured.exampleIO.length > 0 && (
                          <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5">
                            <div className="font-semibold text-slate-700 dark:text-slate-300">
                              Example I/O (AI-Predicted Trace)
                            </div>
                            {msg.structured.exampleIO.map((io, ii) => (
                              <div key={ii} className="font-mono space-y-0.5">
                                <div className="text-slate-600 dark:text-slate-400">In: {io.input}</div>
                                <div className="text-emerald-600 dark:text-emerald-400">Out: {io.output}</div>
                              </div>
                            ))}
                          </div>
                        )}
                        {msg.structured.complexity && (
                          <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
                            <div className="font-semibold text-slate-700 dark:text-slate-300">Complexity Analysis</div>
                            <div>Time: <InlineMathText text={msg.structured.complexity.time} /></div>
                            <div>Space: <InlineMathText text={msg.structured.complexity.space} /></div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Conceptual Lesson Summary when intent === learn_concept */}
                    {msg.structured?.conceptualLessonSummary && (
                      <div className="p-3.5 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900 text-xs space-y-1">
                        <div className="font-semibold text-indigo-700 dark:text-indigo-300">Conceptual Summary</div>
                        <p><span className="font-semibold">What:</span> <InlineMathText text={msg.structured.conceptualLessonSummary.what} /></p>
                        <p><span className="font-semibold">Why:</span> <InlineMathText text={msg.structured.conceptualLessonSummary.why} /></p>
                        <p><span className="font-semibold">How:</span> <InlineMathText text={msg.structured.conceptualLessonSummary.how} /></p>
                      </div>
                    )}

                    {/* Follow-up Prompts */}
                    {msg.structured?.followUps && msg.structured.followUps.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {msg.structured.followUps.map((fu) => (
                          <button
                            key={fu}
                            type="button"
                            onClick={() => void sendCodingPrompt(fu)}
                            className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-xs cursor-pointer"
                          >
                            <InlineMathText text={fu} />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendCodingPrompt(assistantInput);
            }}
            className="flex gap-2 pt-2 border-t border-slate-200 dark:border-slate-800"
          >
            <input
              type="text"
              value={assistantInput}
              onChange={(e) => setAssistantInput(e.target.value)}
              placeholder="Ask to write code, explain line-by-line, debug errors, trace output, or optimize..."
              aria-label="Coding assistant prompt"
              className="flex-1 px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              disabled={assistantLoading || !assistantInput.trim()}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              {assistantLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span>{assistantLoading ? 'Thinking...' : 'Ask'}</span>
            </button>
          </form>
        </div>
      )}

      {/* ================= MODE 2: ISOLATED PRACTICE SANDBOX ================= */}
      {mode === 'sandbox' && (
        <>
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Select Coding Practice Exercise
              </div>
              <Code2 className="w-4 h-4 text-blue-600 dark:text-sky-400" />
            </div>
            <div className="flex flex-wrap gap-2">
              {CODING_EXERCISES.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => selectExercise(ex)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-medium border cursor-pointer ${
                    selectedEx.id === ex.id
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {ex.title} ({ex.language})
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Problem & Test Cases */}
            <div className="lg:col-span-5 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="text-xs text-blue-600 dark:text-sky-400 font-medium">
                {selectedEx.category} · {selectedEx.difficulty} · {selectedEx.language.toUpperCase()}
              </div>
              <h2 className="font-display text-xl font-bold">{selectedEx.title}</h2>
              <SafeRichText
                content={selectedEx.description}
                className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed"
              />

              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500">Test Cases</div>
                {selectedEx.testCases.map((tc, i) => (
                  <div key={i} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono text-xs space-y-1">
                    <div>Input: {tc.input}</div>
                    <div className="text-emerald-600 dark:text-emerald-400">Expected: {tc.expected}</div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowHint(!showHint)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs inline-flex items-center gap-1 cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>{showHint ? 'Hide Hint' : 'Hint'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowSolution(!showSolution)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs inline-flex items-center gap-1 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{showSolution ? 'Hide Solution' : 'Step-by-Step Solution'}</span>
                </button>
              </div>

              {showHint && (
                <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-xs text-indigo-800 dark:text-indigo-200">
                  <InlineMathText text={selectedEx.hint} />
                </div>
              )}

              {showSolution && (
                <CodeBlock
                  code={selectedEx.solutionCode}
                  language={selectedEx.language}
                  title="Reference Solution"
                  showLineNumbers
                />
              )}
            </div>

            {/* Code Editor & Output */}
            <div className="lg:col-span-7 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-mono text-slate-500">
                  {selectedEx.language === 'javascript'
                    ? 'Isolated Browser JS Sandbox (Web Worker)'
                    : 'Python Editor · Code Editing & AI-Assisted Review'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCode(selectedEx.starterCode);
                      setOutput(null);
                      setExecError(null);
                    }}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                </div>
              </div>

              <textarea
                rows={12}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                spellCheck={false}
                aria-label="Code editor"
                className="w-full p-4 rounded-xl bg-slate-950 text-sky-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 focus:outline-none focus:border-blue-500"
              />

              <div className="flex flex-wrap gap-2">
                {selectedEx.language === 'javascript' ? (
                  <button
                    type="button"
                    disabled={running}
                    onClick={runJavaScriptInWorker}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>{running ? 'Running...' : 'Run JavaScript Safely'}</span>
                  </button>
                ) : (
                  <div className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs text-slate-600 dark:text-slate-300">
                    Browser Python execution is not enabled—use AI Explain &amp; Debug below to trace and review your Python code.
                  </div>
                )}
                <button
                  type="button"
                  disabled={aiReviewLoading}
                  onClick={requestAiReview}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{aiReviewLoading ? 'Reviewing...' : 'AI Explain & Debug Code'}</span>
                </button>
              </div>

              {(output !== null || execError) && (
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono space-y-1">
                  <div className="text-slate-400">Expected Output: {selectedEx.expectedOutput}</div>
                  {output !== null && (
                    <div className="text-emerald-400 whitespace-pre-wrap">
                      Actual Browser Sandbox Output: {output}
                      {output.trim() === selectedEx.expectedOutput.trim() ? '  (Matches Expected)' : ''}
                    </div>
                  )}
                  {execError && <div className="text-red-400">Error: {execError}</div>}
                </div>
              )}

              {aiError && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200">
                  {aiError}
                </div>
              )}

              {aiReview && (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm space-y-2">
                  <div className="font-semibold text-indigo-600 dark:text-indigo-400">
                    AI Code Review (Static Guidance) · {aiReview.clarityRating}
                  </div>
                  <div>
                    <span className="font-semibold">Strengths:</span>{' '}
                    <InlineMathText text={aiReview.strengths.join(' ')} />
                  </div>
                  <div>
                    <span className="font-semibold">Improvements:</span>{' '}
                    <InlineMathText text={aiReview.improvements.join(' ')} />
                  </div>
                  <div>
                    <div className="font-semibold mb-1">Guidance:</div>
                    <SafeRichText content={aiReview.modelGuidance} />
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
