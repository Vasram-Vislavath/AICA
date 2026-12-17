import React, { useEffect, useMemo, useState } from 'react';
import { Search, BookOpen, MessageSquare, Target, RotateCcw, SunMoon, ArrowRight, X } from 'lucide-react';
import { AicaStore, NavRoute } from '../types/aica';
import { SUBJECT_CATEGORIES } from '../data/curriculum';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  store: AicaStore;
  onNavigate: (route: NavRoute) => void;
  onLearnConcept: (topic: string) => void;
  onToggleTheme: () => void;
  onSelectConversation: (id: string) => void;
}

interface SearchItem {
  id: string;
  label: string;
  category: string;
  action: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  store,
  onNavigate,
  onLearnConcept,
  onToggleTheme,
  onSelectConversation,
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!isOpen) setQuery('');
  }, [isOpen]);

  const items = useMemo<SearchItem[]>(() => {
    const q = query.trim().toLowerCase();
    const all: SearchItem[] = [
      {
        id: 'cmd-learn',
        label: q ? `Learn "${query.trim()}" in Concept Engine` : 'Learn a new concept',
        category: 'Quick Command',
        action: () => {
          if (query.trim()) onLearnConcept(query.trim());
          else onNavigate('learn');
          onClose();
        },
      },
      {
        id: 'cmd-bomma',
        label: 'Ask Bomma AI Companion',
        category: 'Quick Command',
        action: () => {
          onNavigate('bomma');
          onClose();
        },
      },
      {
        id: 'cmd-practice',
        label: 'Start Practice Arena Session',
        category: 'Quick Command',
        action: () => {
          onNavigate('practice');
          onClose();
        },
      },
      {
        id: 'cmd-revision',
        label: 'Open Revision Centre',
        category: 'Quick Command',
        action: () => {
          onNavigate('revision');
          onClose();
        },
      },
      {
        id: 'cmd-continue',
        label: 'Continue Learning (Dashboard)',
        category: 'Quick Command',
        action: () => {
          onNavigate('dashboard');
          onClose();
        },
      },
      {
        id: 'cmd-theme',
        label: 'Switch Dark / Light Theme',
        category: 'Quick Command',
        action: () => {
          onToggleTheme();
          onClose();
        },
      },
    ];

    for (const sub of SUBJECT_CATEGORIES) {
      all.push({
        id: `sub-${sub.id}`,
        label: sub.name,
        category: 'Subject',
        action: () => {
          onNavigate('subjects');
          onClose();
        },
      });
      for (const topic of sub.topics) {
        all.push({
          id: `topic-${sub.id}-${topic}`,
          label: topic,
          category: sub.name,
          action: () => {
            onLearnConcept(topic);
            onClose();
          },
        });
      }
    }

    for (const note of store.notes) {
      all.push({
        id: `note-${note.id}`,
        label: note.title,
        category: `Note · ${note.subject}`,
        action: () => {
          onNavigate('notes');
          onClose();
        },
      });
    }

    for (const bm of store.bookmarks) {
      all.push({
        id: `bm-${bm.id}`,
        label: bm.title,
        category: `Bookmark · ${bm.kind}`,
        action: () => {
          onNavigate('bookmarks');
          onClose();
        },
      });
    }

    for (const hist of store.history.slice(0, 10)) {
      all.push({
        id: `hist-${hist.id}`,
        label: hist.topicTitle,
        category: 'Learning History',
        action: () => {
          onLearnConcept(hist.topicTitle);
          onClose();
        },
      });
    }

    for (const chat of store.conversations) {
      all.push({
        id: `chat-${chat.id}`,
        label: chat.title,
        category: 'Bomma Chat',
        action: () => {
          onSelectConversation(chat.id);
          onNavigate('bomma');
          onClose();
        },
      });
    }

    if (!q) return all.slice(0, 14);
    return all
      .filter((item) => item.category === 'Quick Command' && item.id === 'cmd-learn' ? true : item.label.toLowerCase().includes(q) || item.category.toLowerCase().includes(q))
      .slice(0, 16);
  }, [query, store, onNavigate, onLearnConcept, onToggleTheme, onClose, onSelectConversation]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-start justify-center pt-16 sm:pt-24 px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Global search and command palette"
    >
      <div className="w-full max-w-xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              if (e.key === 'Enter' && items[0]) items[0].action();
            }}
            placeholder="Search subjects, concepts, notes, bookmarks, or run a command..."
            aria-label="Search concepts, notes, bookmarks, or commands"
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search palette"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={item.action}
              className="w-full px-4 py-3 text-left flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-blue-500 shrink-0">
                  {item.category === 'Bomma Chat' ? (
                    <MessageSquare className="w-4 h-4" />
                  ) : item.id === 'cmd-practice' ? (
                    <Target className="w-4 h-4" />
                  ) : item.id === 'cmd-revision' ? (
                    <RotateCcw className="w-4 h-4" />
                  ) : item.id === 'cmd-theme' ? (
                    <SunMoon className="w-4 h-4" />
                  ) : (
                    <BookOpen className="w-4 h-4" />
                  )}
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                    {item.label}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {item.category}
                  </div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
