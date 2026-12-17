import React, { useState } from 'react';
import { Award, CheckCircle2, ExternalLink, Eye, EyeOff, FileUp, Globe, Loader2 } from 'lucide-react';
import { EXAM_TRACKS } from '../data/curriculum';
import { InlineMathText, MathFormula, SafeRichText } from '../components/MathText';
import { CompetitiveExamQuestion, PracticeQuestion, SourceCitation } from '../types/aica';
import { evaluatePracticeAnswer } from '../utils/practiceScoring';
import { sanitizeExamQuestions, sanitizeSources } from '../utils/visualSchema';

interface CompetitiveExamsViewProps {
  onLearnTopic: (topic: string) => void;
}

export const CompetitiveExamsView: React.FC<CompetitiveExamsViewProps> = ({ onLearnTopic }) => {
  const [selectedTrackId, setSelectedTrackId] = useState(EXAM_TRACKS[0].id);
  const [customExamTopic, setCustomExamTopic] = useState('');
  const [useGrounding, setUseGrounding] = useState(true);
  const [checkedTopics, setCheckedTopics] = useState<Record<string, boolean>>({});

  // Rich AI Exam Questions (/api/ai/exam-questions)
  const [examQuestions, setExamQuestions] = useState<CompetitiveExamQuestion[]>([]);
  const [howTested, setHowTested] = useState<string>('');
  const [solvingMethodGuide, setSolvingMethodGuide] = useState<string>('');
  const [examSources, setExamSources] = useState<SourceCitation[]>([]);
  const [revealedSolutions, setRevealedSolutions] = useState<Record<string, boolean>>({});
  const [selectedExamAnswers, setSelectedExamAnswers] = useState<Record<string, string>>({});

  // User-uploaded paper practice
  const [uploadedQuestions, setUploadedQuestions] = useState<PracticeQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const track = EXAM_TRACKS.find((t) => t.id === selectedTrackId) ?? EXAM_TRACKS[0];

  const generateExamPractice = async () => {
    setLoading(true);
    setErrorMsg(null);
    setRevealedSolutions({});
    setSelectedExamAnswers({});
    try {
      const targetTopic = customExamTopic.trim() || track.subjects.slice(0, 3).join(', ');
      const res = await fetch('/api/ai/exam-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          examName: track.name,
          topic: targetTopic,
          count: 5,
          useGrounding,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.message || 'Unable to generate exam questions.');
        return;
      }
      setExamQuestions(sanitizeExamQuestions(data.questions));
      setHowTested(typeof data.howTested === 'string' ? data.howTested : '');
      setSolvingMethodGuide(typeof data.solvingMethodGuide === 'string' ? data.solvingMethodGuide : '');
      setExamSources(sanitizeSources(data.sources));
    } catch {
      setErrorMsg('Network error generating competitive exam questions.');
    } finally {
      setLoading(false);
    }
  };

  const handleUploadPaper = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      setErrorMsg('Question paper file must be under 1 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result || '');
        if (file.name.endsWith('.json')) {
          const parsed = JSON.parse(text);
          const arr = Array.isArray(parsed) ? parsed : parsed.questions;
          if (!Array.isArray(arr) || arr.length === 0) throw new Error('Invalid format');
          setUploadedQuestions(
            arr.slice(0, 20).map((q, idx) => ({
              id: `up-${idx}`,
              type: q.type || 'mcq',
              difficulty: q.difficulty || 'Intermediate',
              topic: q.topic || track.name,
              question: String(q.question || ''),
              options: Array.isArray(q.options) ? q.options : undefined,
              correctAnswer: q.correctAnswer ?? '',
              hint: q.hint || 'Review the core formula sheet above.',
              explanation: q.explanation || 'User-uploaded question.',
              sourceLabel: 'User Uploaded',
            }))
          );
          setSubmitted(false);
          setAnswers({});
        } else {
          const lines = text.split('\n').map((l) => l.trim()).filter((l) => l.length > 10).slice(0, 10);
          if (lines.length === 0) throw new Error('Empty file');
          setUploadedQuestions(
            lines.map((line, idx) => ({
              id: `up-txt-${idx}`,
              type: 'short_conceptual',
              difficulty: 'Intermediate',
              topic: track.name,
              question: line,
              correctAnswer: line,
              hint: 'Solve step-by-step using your uploaded paper key.',
              explanation: 'Uploaded from your own text file.',
              sourceLabel: 'User Uploaded',
            }))
          );
          setSubmitted(false);
          setAnswers({});
        }
      } catch {
        setErrorMsg('Could not parse uploaded paper. Upload a .txt file (one question per line) or .json array.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
              Competitive Examination Centre
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Preparation for GATE CS, GATE DA, GATE ECE, Engineering Exams, and Aptitude with solving guides &amp; shortcuts.
            </p>
          </div>
          <Award className="w-6 h-6 text-blue-600 dark:text-sky-400 shrink-0" />
        </div>

        <div className="flex flex-wrap gap-2">
          {EXAM_TRACKS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSelectedTrackId(t.id)}
              className={`px-4 py-2 rounded-xl text-xs font-medium border cursor-pointer ${
                selectedTrackId === t.id
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
              }`}
            >
              {t.name}
            </button>
          ))}
        </div>

        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
          Truthfulness Guarantee: AICA strictly distinguishes grounded previous-year references (only when backed by an official source URL) from <span className="font-semibold">Exam-style Practice Question — AI Generated</span>. Exam years and question numbers are never fabricated.
        </div>
      </div>

      {/* Syllabus Checklist + Formula Sheet */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <h2 className="font-display text-lg font-semibold">{track.fullName} — Revision Checklist</h2>
          <div className="space-y-2">
            {track.subjects.map((sub) => {
              const key = `${track.id}:${sub}`;
              const done = Boolean(checkedTopics[key]);
              return (
                <div
                  key={sub}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
                >
                  <label className="flex items-center gap-2.5 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={done}
                      onChange={() => setCheckedTopics((p) => ({ ...p, [key]: !done }))}
                    />
                    <span className={done ? 'line-through text-slate-400' : ''}>{sub}</span>
                  </label>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setCustomExamTopic(sub)}
                      className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                    >
                      Practice
                    </button>
                    <button
                      type="button"
                      onClick={() => onLearnTopic(sub)}
                      className="text-xs text-blue-600 dark:text-sky-400 hover:underline cursor-pointer"
                    >
                      Study
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <h2 className="font-display text-lg font-semibold">Core Formula Reference Sheet</h2>
          <div className="space-y-3">
            {track.formulaSheet.map((f) => (
              <div
                key={f.topic}
                className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5"
              >
                <div className="text-xs font-semibold text-blue-600 dark:text-sky-400">
                  <InlineMathText text={f.topic} />
                </div>
                <MathFormula latex={f.formulaLatex} block highlighted />
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  <InlineMathText text={f.note} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Exam Practice Generator + Paper Upload */}
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold">
              {track.name} Exam-Style Question Studio
            </h2>
            <p className="text-xs text-slate-500">
              Generate topic-targeted questions with required concepts, formulas, step-by-step solutions, and shortcuts, or upload your own paper.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer">
              <FileUp className="w-3.5 h-3.5" />
              <span>Upload Paper (.txt / .json)</span>
              <input type="file" accept=".txt,.json" onChange={handleUploadPaper} className="hidden" />
            </label>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
          <input
            type="text"
            value={customExamTopic}
            onChange={(e) => setCustomExamTopic(e.target.value)}
            placeholder={`Optional topic filter (e.g. ${track.subjects[0]})...`}
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm"
          />
          <label className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={useGrounding} onChange={(e) => setUseGrounding(e.target.checked)} />
            <Globe className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
            <span>Web Grounding</span>
          </label>
          <button
            type="button"
            disabled={loading}
            onClick={generateExamPractice}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Generate 5 {track.name} Questions</span>
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200">
            {errorMsg}
          </div>
        )}

        {(howTested || solvingMethodGuide) && (
          <div className="p-4 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900 space-y-1.5 text-xs">
            {howTested && (
              <p><span className="font-semibold">How {track.name} Tests This:</span> <InlineMathText text={howTested} /></p>
            )}
            {solvingMethodGuide && (
              <p><span className="font-semibold">Exam Solving Strategy:</span> <InlineMathText text={solvingMethodGuide} /></p>
            )}
          </div>
        )}

        {examQuestions.length > 0 && (
          <div className="space-y-4 pt-2">
            {examQuestions.map((eq, idx) => {
              const revealed = Boolean(revealedSolutions[eq.id]);
              const chosen = selectedExamAnswers[eq.id] || '';
              return (
                <div key={eq.id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span>
                      Q{idx + 1} · {eq.examName} · {eq.questionType} ·{' '}
                      <span className={eq.isVerifiedPyq ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-indigo-600 dark:text-indigo-400 font-medium'}>
                        {eq.sourceLabel}
                      </span>
                      {eq.year ? ` (${eq.year})` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => setRevealedSolutions((p) => ({ ...p, [eq.id]: !revealed }))}
                      className="px-3 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                    >
                      {revealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      <span>{revealed ? 'Hide Solution' : 'Reveal Solution'}</span>
                    </button>
                  </div>

                  <SafeRichText content={eq.question} className="text-sm font-medium text-slate-950 dark:text-white" />

                  {eq.options && eq.options.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {eq.options.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setSelectedExamAnswers((p) => ({ ...p, [eq.id]: opt }))}
                          className={`p-2.5 rounded-lg text-left text-xs border cursor-pointer ${
                            chosen === opt
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                          }`}
                        >
                          <InlineMathText text={opt} />
                        </button>
                      ))}
                    </div>
                  )}

                  {revealed && (
                    <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
                      <div className="font-semibold text-emerald-700 dark:text-emerald-400">
                        Answer: <InlineMathText text={eq.correctAnswer} />
                      </div>
                      <div>
                        <span className="font-semibold">Concept Required:</span> <InlineMathText text={eq.conceptRequired} />
                      </div>
                      {eq.formulaRequired && (
                        <MathFormula latex={eq.formulaRequired} block highlighted={false} label="Formula Required" />
                      )}
                      <ol className="list-decimal pl-4 space-y-1 text-slate-700 dark:text-slate-300">
                        {eq.solutionSteps.map((st, si) => (
                          <li key={si}><InlineMathText text={st} /></li>
                        ))}
                      </ol>
                      {eq.shortcut && (
                        <div className="text-blue-600 dark:text-sky-400">
                          <span className="font-semibold">Shortcut:</span> <InlineMathText text={eq.shortcut} />
                        </div>
                      )}
                      {eq.isVerifiedPyq && eq.officialSourceUrl && (
                        <a
                          href={eq.officialSourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-blue-600 dark:text-sky-400 hover:underline"
                        >
                          <span>Official Source</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {examSources.length > 0 && (
          <div className="pt-2 space-y-2">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">Grounded References</div>
            <div className="flex flex-wrap gap-2">
              {examSources.map((src) => (
                <a
                  key={src.url}
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-blue-500 text-xs inline-flex items-center gap-1.5"
                >
                  <span>{src.title}</span>
                  <ExternalLink className="w-3 h-3 text-blue-600 dark:text-sky-400" />
                </a>
              ))}
            </div>
          </div>
        )}

        {/* User Uploaded Question Paper Practice */}
        {uploadedQuestions.length > 0 && (
          <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
            <div className="text-xs font-semibold text-slate-500">User Uploaded Question Paper</div>
            {uploadedQuestions.map((q, idx) => {
              const ev = submitted ? evaluatePracticeAnswer(q, answers[q.id]) : null;
              return (
                <div key={q.id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5">
                  <div className="text-xs text-slate-500">
                    Q{idx + 1} · {q.sourceLabel}
                  </div>
                  <SafeRichText content={q.question} className="text-sm font-medium" />
                  {q.options && q.options.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          disabled={submitted}
                          onClick={() => setAnswers((p) => ({ ...p, [q.id]: opt }))}
                          className={`p-2.5 rounded-lg text-left text-xs border cursor-pointer ${
                            answers[q.id] === opt
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                          }`}
                        >
                          <InlineMathText text={opt} />
                        </button>
                      ))}
                    </div>
                  ) : (
                    <input
                      type="text"
                      disabled={submitted}
                      value={answers[q.id] || ''}
                      onChange={(e) => setAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                      placeholder="Your answer..."
                      className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
                    />
                  )}
                  {ev && (
                    <div
                      className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                        ev.isCorrect
                          ? 'bg-emerald-50/75 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                          : 'bg-amber-50/75 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                      }`}
                    >
                      <div className="font-semibold flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>{ev.isCorrect ? 'Correct' : <InlineMathText text={ev.feedback} />}</span>
                      </div>
                      <SafeRichText content={q.explanation} />
                    </div>
                  )}
                </div>
              );
            })}
            {!submitted && (
              <button
                type="button"
                onClick={() => setSubmitted(true)}
                className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-medium cursor-pointer"
              >
                Submit Uploaded Paper
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
