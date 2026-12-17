import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  Download,
  History,
  NotebookPen,
  Plus,
  Printer,
  Search,
  Trash2,
  Undo2,
} from 'lucide-react';
import { BookmarkItem, LearningHistoryEntry, UserNote } from '../types/aica';
import { SUBJECT_CATEGORIES } from '../data/curriculum';
import { InlineMathText, SafeRichText } from '../components/MathText';

/* ─────────────────────────── MY NOTES VIEW ─────────────────────────── */
interface MyNotesViewProps {
  notes: UserNote[];
  onSaveNote: (note: UserNote) => void;
  onDeleteNote: (id: string) => void;
}

export const MyNotesView: React.FC<MyNotesViewProps> = ({ notes, onSaveNote, onDeleteNote }) => {
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [activeId, setActiveId] = useState<string | null>(notes[0]?.id ?? null);
  const [deletedUndo, setDeletedUndo] = useState<UserNote | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [noteViewMode, setNoteViewMode] = useState<'write' | 'preview' | 'split'>('split');

  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState(SUBJECT_CATEGORIES[0].name);
  const [topic, setTopic] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [content, setContent] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes.filter((n) => {
      const matchSub = subjectFilter === 'All' || n.subject === subjectFilter;
      const matchQ =
        !q ||
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.tags.some((t) => t.toLowerCase().includes(q));
      return matchSub && matchQ;
    });
  }, [notes, search, subjectFilter]);

  const activeNote = notes.find((n) => n.id === activeId) ?? null;

  const startNewNote = () => {
    setActiveId(null);
    setTitle('');
    setTopic('');
    setTagsText('');
    setContent('');
  };

  const loadNoteIntoEditor = (n: UserNote) => {
    setActiveId(n.id);
    setTitle(n.title);
    setSubject(n.subject);
    setTopic(n.topic);
    setTagsText(n.tags.join(', '));
    setContent(n.content);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    const now = new Date().toISOString();
    const id = activeNote ? activeNote.id : `note-${Date.now()}`;
    const saved: UserNote = {
      id,
      title: title.trim(),
      subject,
      topic: topic.trim() || title.trim(),
      content: content.trim(),
      tags: tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      createdAt: activeNote ? activeNote.createdAt : now,
      updatedAt: now,
    };
    onSaveNote(saved);
    setActiveId(id);
  };

  const handleDeleteWithUndo = (note: UserNote) => {
    setDeletedUndo(note);
    onDeleteNote(note.id);
    if (activeId === note.id) startNewNote();
  };

  const handleExport = (format: 'md' | 'txt') => {
    const target = activeNote || { title: title || 'AICA_Notes', subject, content, tags: [] };
    const body =
      format === 'md'
        ? `# ${target.title}\n\nSubject: ${target.subject}\n\n${target.content}\n`
        : `${target.title}\nSubject: ${target.subject}\n\n${target.content}\n`;
    const blob = new Blob([body], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${target.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopy = async () => {
    const text = `${title}\n\n${content}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId('editor');
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">My Notes</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Organize conceptual takeaways, export as Markdown/TXT, or print cleanly.
          </p>
        </div>
        <button
          type="button"
          onClick={startNewNote}
          className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Note</span>
        </button>
      </div>

      {deletedUndo && (
        <div className="p-3.5 rounded-xl bg-slate-900 text-white text-xs flex items-center justify-between gap-3 no-print">
          <span>Deleted &ldquo;{deletedUndo.title}&rdquo;.</span>
          <button
            type="button"
            onClick={() => {
              onSaveNote(deletedUndo);
              loadNoteIntoEditor(deletedUndo);
              setDeletedUndo(null);
            }}
            className="px-3 py-1 rounded-lg bg-blue-600 text-white inline-flex items-center gap-1 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span>Undo</span>
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Notes Sidebar */}
        <div className="lg:col-span-4 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 no-print">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes or tags..."
              aria-label="Search notes"
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
            />
          </div>
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            aria-label="Filter notes by subject"
            className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
          >
            <option value="All">All Subjects</option>
            {SUBJECT_CATEGORIES.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
          </select>

          <div className="space-y-2 max-h-[420px] overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                <NotebookPen className="w-6 h-6 mx-auto mb-2 opacity-60" />
                No notes yet. Create one using the editor.
              </div>
            ) : (
              filtered.map((n) => (
                <div
                  key={n.id}
                  className={`p-3 rounded-xl border ${
                    activeId === n.id
                      ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => loadNoteIntoEditor(n)}
                      className="text-left flex-1 min-w-0 cursor-pointer"
                    >
                      <div className="font-medium text-xs sm:text-sm truncate">{n.title}</div>
                      <div className="text-[11px] text-slate-500 truncate mt-0.5">{n.subject}</div>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete note ${n.title}`}
                      onClick={() => handleDeleteWithUndo(n)}
                      className="p-1 text-slate-400 hover:text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Editor */}
        <form onSubmit={handleSave} className="lg:col-span-8 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 no-print">
            <div className="flex items-center gap-3">
              <span className="text-xs font-medium text-slate-500">
                {activeNote ? 'Editing Saved Note' : 'New Note'}
              </span>
              <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 text-xs">
                {(['write', 'split', 'preview'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setNoteViewMode(mode)}
                    className={`px-2.5 py-1 rounded-md capitalize cursor-pointer ${
                      noteViewMode === mode
                        ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-xs font-medium'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={handleCopy} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs inline-flex items-center gap-1 cursor-pointer">
                {copiedId === 'editor' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>Copy</span>
              </button>
              <button type="button" onClick={() => handleExport('md')} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs inline-flex items-center gap-1 cursor-pointer">
                <Download className="w-3.5 h-3.5" />
                <span>.MD</span>
              </button>
              <button type="button" onClick={() => handleExport('txt')} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs inline-flex items-center gap-1 cursor-pointer">
                <Download className="w-3.5 h-3.5" />
                <span>.TXT</span>
              </button>
              <button type="button" onClick={() => window.print()} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs inline-flex items-center gap-1 cursor-pointer">
                <Printer className="w-3.5 h-3.5" />
                <span>Print</span>
              </button>
            </div>
          </div>

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Note title..."
            aria-label="Note title"
            className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-base font-semibold"
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 no-print">
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              aria-label="Note subject"
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
            >
              {SUBJECT_CATEGORIES.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
            </select>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Topic"
              aria-label="Note topic"
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
            />
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="Tags (comma-separated)"
              aria-label="Note tags"
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 no-print">
            {noteViewMode !== 'preview' && (
              <textarea
                rows={noteViewMode === 'split' ? 7 : 11}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={'Write notes, Markdown tables, or LaTeX math ($E = mc^2$, $$\\int_a^b f(x)\\,dx$$)...'}
                aria-label="Note body"
                className="w-full min-w-0 p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm leading-relaxed"
              />
            )}
            {noteViewMode !== 'write' && (
              <div className="min-w-0 p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm min-h-[240px] overflow-x-auto">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-2">
                  Rendered Math &amp; Notes Preview
                </div>
                {content.trim() ? (
                  <SafeRichText content={content} />
                ) : (
                  <p className="text-xs text-slate-400">
                    Your formatted equations, tables, and bullet points will render here.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Clean rendered output when printing */}
          <div className="hidden print:block text-sm">
            <SafeRichText content={content} />
          </div>

          <div className="flex justify-end no-print">
            <button
              type="submit"
              disabled={!title.trim() || !content.trim()}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-medium cursor-pointer"
            >
              Save Note
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* ─────────────────────────── BOOKMARKS VIEW ─────────────────────────── */
export const BookmarksView: React.FC<{
  bookmarks: BookmarkItem[];
  onRemoveBookmark: (id: string) => void;
  onLearnTopic: (topic: string) => void;
}> = ({ bookmarks, onRemoveBookmark, onLearnTopic }) => {
  const [kindFilter, setKindFilter] = useState<'all' | 'concept' | 'formula' | 'question'>('all');
  const filtered = bookmarks.filter((b) => kindFilter === 'all' || b.kind === kindFilter);

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">Bookmarks</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Quick access to saved concepts, formulas, and practice questions.
          </p>
        </div>
        <div className="flex gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
          {(['all', 'concept', 'formula', 'question'] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKindFilter(k)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize cursor-pointer ${
                kindFilter === k ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {k}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-10 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-2">
          <Bookmark className="w-8 h-8 text-blue-500 mx-auto" />
          <p className="text-sm text-slate-500">
            No bookmarks saved yet. Open any lesson and click &ldquo;Bookmark&rdquo; to save it here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((b) => (
            <div key={b.id} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>{b.kind} · {b.subject}</span>
                <button
                  type="button"
                  aria-label={`Remove bookmark ${b.title}`}
                  onClick={() => onRemoveBookmark(b.id)}
                  className="text-slate-400 hover:text-red-500 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <h3 className="font-display font-semibold text-base">
                <InlineMathText text={b.title} />
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-3">
                <InlineMathText text={b.snippet} />
              </p>
              <button
                type="button"
                onClick={() => onLearnTopic(b.title)}
                className="text-xs text-blue-600 dark:text-sky-400 hover:underline cursor-pointer"
              >
                Open Concept
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* ─────────────────────────── LEARNING HISTORY VIEW ─────────────────────────── */
export const LearningHistoryView: React.FC<{
  history: LearningHistoryEntry[];
  onLearnTopic: (topic: string) => void;
}> = ({ history, onLearnTopic }) => {
  const [search, setSearch] = useState('');
  const filtered = history.filter(
    (h) =>
      h.topicTitle.toLowerCase().includes(search.toLowerCase()) ||
      h.subject.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">Learning History</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Every concept you have opened or completed ({history.length} records).
          </p>
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter history..."
          aria-label="Filter learning history"
          className="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:w-64"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="p-10 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-2">
          <History className="w-8 h-8 text-blue-500 mx-auto" />
          <p className="text-sm text-slate-500">
            Your learning history is empty. Study any topic in Learn a Concept to record progress.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
          {filtered.map((entry) => (
            <div key={entry.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="font-medium text-sm text-slate-950 dark:text-white">
                  {entry.topicTitle}
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {entry.subject} · {entry.level} · {entry.language} ·{' '}
                  {entry.completed ? 'Completed' : 'In Progress'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onLearnTopic(entry.topicTitle)}
                className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium self-start sm:self-auto cursor-pointer"
              >
                Revisit
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
