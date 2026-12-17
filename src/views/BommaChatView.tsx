import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  ExternalLink,
  Globe,
  MessageSquarePlus,
  RefreshCw,
  Search,
  Send,
  Square,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  BookOpen,
} from 'lucide-react';
import { BommaMascot } from '../components/BommaMascot';
import { InlineMathText, SafeRichText } from '../components/MathText';
import { BommaMood, ChatConversation, ChatMessage, ExplanationLanguage, LearningLevel, SourceCitation } from '../types/aica';
import { sanitizeSources } from '../utils/visualSchema';

interface BommaChatViewProps {
  conversations: ChatConversation[];
  activeConversationId: string;
  onSelectConversation: (id: string) => void;
  onCreateConversation: () => string;
  onRenameConversation: (id: string, title: string) => void;
  onDeleteConversation: (id: string) => void;
  onUpdateMessages: (id: string, messages: ChatMessage[]) => void;
  preferredLanguage: ExplanationLanguage;
  preferredLevel: LearningLevel;
  reducedMotion: boolean;
  onOpenFullLesson: (topic: string) => void;
  compact?: boolean;
}

const QUICK_ACTIONS = [
  { label: 'Explain simply', instruction: 'Explain this in very simple beginner-friendly language.' },
  { label: 'Give a real-world example', instruction: 'Give a relatable everyday real-world example.' },
  { label: 'Explain in Telugu', instruction: 'Explain clearly in Telugu (or Telugu + simple English terms).' },
  { label: 'Make it shorter', instruction: 'Summarize concisely in 3-4 short bullet points.' },
  { label: 'Explain step by step', instruction: 'Break this down step by step with numbered steps.' },
  { label: 'Show a diagram', instruction: 'Draw a clean ASCII/text flow diagram showing how the steps connect.' },
  { label: 'Give a practice question', instruction: 'Ask me one conceptual practice question and wait for my answer.' },
  { label: 'Test my understanding', instruction: 'Give me a short active-recall check to test my understanding.' },
];

export const BommaChatView: React.FC<BommaChatViewProps> = ({
  conversations,
  activeConversationId,
  onSelectConversation,
  onCreateConversation,
  onRenameConversation,
  onDeleteConversation,
  onUpdateMessages,
  preferredLanguage,
  preferredLevel,
  reducedMotion,
  onOpenFullLesson,
  compact = false,
}) => {
  const [input, setInput] = useState('');
  const [searchConv, setSearchConv] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [mood, setMood] = useState<BommaMood>('greeting');
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editingMsgText, setEditingMsgText] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [useGrounding, setUseGrounding] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);

  const activeConv =
    conversations.find((c) => c.id === activeConversationId) ?? conversations[0];

  const filteredConvs = useMemo(() => {
    const q = searchConv.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.messages.some((m) => m.content.toLowerCase().includes(q))
    );
  }, [conversations, searchConv]);

  useEffect(() => {
    const el = messagesContainerRef.current;
    if (el && (activeConv?.messages.length ?? 0) > 1) {
      el.scrollTop = el.scrollHeight;
    }
  }, [activeConv?.messages.length, streaming]);

  const sendMessage = async (
    text: string,
    quickAction?: string,
    overrideHistory?: ChatMessage[]
  ) => {
    if (!activeConv) return;
    const trimmed = text.trim();
    if (!trimmed && !quickAction) return;

    const baseMessages = overrideHistory ?? activeConv.messages;
    const userMsg: ChatMessage | null = trimmed
      ? {
          id: `u-${Date.now()}`,
          role: 'user',
          content: trimmed,
          timestamp: new Date().toISOString(),
        }
      : null;

    const nextMessages = userMsg ? [...baseMessages, userMsg] : [...baseMessages];
    const assistantId = `a-${Date.now() + 1}`;
    const placeholderAssistant: ChatMessage = {
      id: assistantId,
      role: 'assistant',
      content: '',
      timestamp: new Date().toISOString(),
      feedback: null,
    };

    const withPlaceholder = [...nextMessages, placeholderAssistant];
    onUpdateMessages(activeConv.id, withPlaceholder);

    if (
      userMsg &&
      (activeConv.title === 'New Conversation' || activeConv.title === 'Welcome Chat with Bomma') &&
      baseMessages.length <= 1
    ) {
      onRenameConversation(activeConv.id, trimmed.slice(0, 42));
    }

    setInput('');
    setStreaming(true);
    setMood('thinking');

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const apiMessages = nextMessages.map((m) => ({
        role: m.role,
        content: m.content,
      }));
      if (!userMsg && quickAction) {
        apiMessages.push({
          role: 'user',
          content: `Please apply this to your previous explanation: ${quickAction}`,
        });
      }

      const res = await fetch('/api/ai/bomma', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          messages: apiMessages,
          quickAction,
          language: preferredLanguage,
          level: preferredLevel,
          useGrounding,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({ message: 'Failed to reach Bomma AI.' }));
        onUpdateMessages(
          activeConv.id,
          withPlaceholder.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content: errData.message || 'Unable to reach Bomma right now.',
                  error: true,
                }
              : m
          )
        );
        setMood('encouraging');
        setStreaming(false);
        return;
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error('No response stream');

      const decoder = new TextDecoder();
      let buffer = '';
      let accumulated = '';
      let doneSources: SourceCitation[] = [];
      setMood('explaining');

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() || '';

        for (const ev of events) {
          const line = ev.trim();
          if (!line.startsWith('data:')) continue;
          const jsonStr = line.slice(5).trim();
          if (!jsonStr) continue;
          try {
            const payload = JSON.parse(jsonStr);
            if (payload.type === 'delta' && payload.text) {
              accumulated += payload.text;
              onUpdateMessages(
                activeConv.id,
                withPlaceholder.map((m) =>
                  m.id === assistantId ? { ...m, content: accumulated } : m
                )
              );
            } else if (payload.type === 'done' && Array.isArray(payload.sources)) {
              doneSources = sanitizeSources(payload.sources);
            } else if (payload.type === 'error') {
              onUpdateMessages(
                activeConv.id,
                withPlaceholder.map((m) =>
                  m.id === assistantId
                    ? { ...m, content: payload.message || 'Error generating response.', error: true }
                    : m
                )
              );
              setMood('encouraging');
            }
          } catch {
            // ignore partial SSE chunks
          }
        }
      }

      // Extract SUGGESTION: lines
      if (accumulated) {
        const lines = accumulated.split('\n');
        const suggestions: string[] = [];
        const bodyLines: string[] = [];
        for (const l of lines) {
          if (l.trim().startsWith('SUGGESTION:')) {
            suggestions.push(l.trim().replace(/^SUGGESTION:\s*/, ''));
          } else {
            bodyLines.push(l);
          }
        }
        onUpdateMessages(
          activeConv.id,
          withPlaceholder.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content: bodyLines.join('\n').trim(),
                  suggestions: suggestions.slice(0, 3),
                  sources: doneSources.length > 0 ? doneSources : undefined,
                }
              : m
          )
        );
      }
      setMood('idle');
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        setMood('idle');
      } else {
        onUpdateMessages(
          activeConv.id,
          withPlaceholder.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content: 'Network error while connecting to Bomma. Click Retry to try again.',
                  error: true,
                }
              : m
          )
        );
        setMood('encouraging');
      }
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
    setStreaming(false);
    setMood('idle');
  };

  const handleRegenerate = () => {
    if (!activeConv || streaming) return;
    const msgs = [...activeConv.messages];
    if (msgs.length === 0) return;
    if (msgs[msgs.length - 1].role === 'assistant') {
      msgs.pop();
    }
    const lastUser = [...msgs].reverse().find((m) => m.role === 'user');
    if (lastUser) {
      void sendMessage('', undefined, msgs);
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore clipboard denial
    }
  };

  const handleFeedback = (msgId: string, val: 'up' | 'down') => {
    if (!activeConv) return;
    onUpdateMessages(
      activeConv.id,
      activeConv.messages.map((m) => (m.id === msgId ? { ...m, feedback: val } : m))
    );
  };

  const handleClearChat = () => {
    if (!activeConv) return;
    onUpdateMessages(activeConv.id, [
      {
        id: `m-reset-${Date.now()}`,
        role: 'assistant',
        timestamp: new Date().toISOString(),
        content: "Chat cleared! What concept or question would you like to explore next?",
      },
    ]);
  };

  const lastUserTopic =
    [...(activeConv?.messages || [])].reverse().find((m) => m.role === 'user')?.content || '';

  return (
    <div
      className={`grid grid-cols-1 ${
        compact ? '' : 'lg:grid-cols-12'
      } gap-4 ${compact ? 'h-full' : 'min-h-[680px]'}`}
    >
      {/* Conversation History Sidebar */}
      {!compact && (
        <div className="lg:col-span-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-col gap-3">
          <button
            type="button"
            onClick={() => onSelectConversation(onCreateConversation())}
            className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium flex items-center justify-center gap-2 cursor-pointer"
          >
            <MessageSquarePlus className="w-4 h-4" />
            <span>New Chat</span>
          </button>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchConv}
              onChange={(e) => setSearchConv(e.target.value)}
              placeholder="Search chats..."
              aria-label="Search chat conversations"
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
            />
          </div>

          <div className="flex-1 overflow-y-auto space-y-1.5 max-h-[520px]">
            {filteredConvs.map((c) => (
              <div
                key={c.id}
                className={`p-2.5 rounded-xl border transition-colors ${
                  c.id === activeConv?.id
                    ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800'
                    : 'bg-transparent border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                {renamingId === c.id ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (renameText.trim()) onRenameConversation(c.id, renameText.trim());
                      setRenamingId(null);
                    }}
                    className="flex gap-1"
                  >
                    <input
                      autoFocus
                      value={renameText}
                      onChange={(e) => setRenameText(e.target.value)}
                      className="flex-1 px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    <button type="submit" className="px-2 py-1 text-xs bg-blue-600 text-white rounded cursor-pointer">
                      OK
                    </button>
                  </form>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectConversation(c.id)}
                      className="flex-1 text-left text-xs font-medium truncate text-slate-800 dark:text-slate-200 cursor-pointer"
                    >
                      {c.title}
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label={`Rename conversation ${c.title}`}
                        onClick={() => {
                          setRenamingId(c.id);
                          setRenameText(c.title);
                        }}
                        className="p-1 text-slate-400 hover:text-blue-600 cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                      {conversations.length > 1 && (
                        <button
                          type="button"
                          aria-label={`Delete conversation ${c.title}`}
                          onClick={() => onDeleteConversation(c.id)}
                          className="p-1 text-slate-400 hover:text-red-500 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Chat Panel */}
      <div
        className={`${
          compact ? '' : 'lg:col-span-9'
        } rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden`}
      >
        {/* Chat Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <BommaMascot mood={mood} size={44} reducedMotion={reducedMotion} />
            <div className="min-w-0">
              <div className="font-display font-semibold text-base text-slate-950 dark:text-white truncate">
                Bomma AI Companion
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {streaming ? 'Bomma is thinking and writing...' : `${preferredLanguage} · ${preferredLevel}`}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {lastUserTopic && (
              <button
                type="button"
                onClick={() => onOpenFullLesson(lastUserTopic)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:border-blue-500 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Open Full AICA Lesson</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleClearChat}
              className="px-3 py-1.5 rounded-lg text-xs text-slate-500 hover:text-red-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>

        {/* Messages */}
        <div
          ref={messagesContainerRef}
          className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 max-h-[460px]"
        >
          {activeConv?.messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[88%] min-w-0 overflow-hidden rounded-2xl px-4 py-3 text-sm ${
                  msg.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : msg.error
                      ? 'bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                      : 'bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100'
                }`}
              >
                {editingMsgId === msg.id ? (
                  <div className="space-y-2">
                    <textarea
                      rows={2}
                      value={editingMsgText}
                      onChange={(e) => setEditingMsgText(e.target.value)}
                      className="w-full p-2 rounded bg-white text-slate-900 text-xs"
                    />
                    <div className="flex gap-2 justify-end">
                      <button
                        type="button"
                        onClick={() => setEditingMsgId(null)}
                        className="px-2 py-1 text-xs rounded bg-slate-200 text-slate-800 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const idx = activeConv.messages.findIndex((m) => m.id === msg.id);
                          const truncated = activeConv.messages.slice(0, idx);
                          setEditingMsgId(null);
                          void sendMessage(editingMsgText, undefined, truncated);
                        }}
                        className="px-2 py-1 text-xs rounded bg-slate-900 text-white cursor-pointer"
                      >
                        Send Edited
                      </button>
                    </div>
                  </div>
                ) : msg.role === 'user' ? (
                  <div className="whitespace-pre-wrap">{msg.content}</div>
                ) : msg.content ? (
                  <SafeRichText content={msg.content} />
                ) : (
                  <span className="text-xs text-slate-400">Thinking...</span>
                )}
              </div>

              {/* Message controls */}
              <div className="flex items-center gap-2 mt-1 px-1 text-xs text-slate-400">
                {msg.role === 'user' && !streaming && (
                  <button
                    type="button"
                    aria-label="Edit user message"
                    onClick={() => {
                      setEditingMsgId(msg.id);
                      setEditingMsgText(msg.content);
                    }}
                    className="hover:text-blue-600 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                )}

                {msg.role === 'assistant' && msg.content && !streaming && (
                  <>
                    <button
                      type="button"
                      aria-label="Copy response"
                      onClick={() => void handleCopy(msg.id, msg.content)}
                      className="hover:text-blue-600 inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copiedId === msg.id ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedId === msg.id ? 'Copied' : 'Copy'}</span>
                    </button>
                    <button
                      type="button"
                      aria-label="Helpful response"
                      onClick={() => handleFeedback(msg.id, 'up')}
                      className={`hover:text-emerald-500 cursor-pointer ${msg.feedback === 'up' ? 'text-emerald-500' : ''}`}
                    >
                      <ThumbsUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      aria-label="Needs improvement"
                      onClick={() => handleFeedback(msg.id, 'down')}
                      className={`hover:text-amber-500 cursor-pointer ${msg.feedback === 'down' ? 'text-amber-500' : ''}`}
                    >
                      <ThumbsDown className="w-3 h-3" />
                    </button>
                    {msg.error && (
                      <button
                        type="button"
                        onClick={handleRegenerate}
                        className="text-amber-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Retry</span>
                      </button>
                    )}
                  </>
                )}
              </div>

              {/* Grounded Web Sources */}
              {msg.role === 'assistant' && msg.sources && msg.sources.length > 0 && !streaming && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {msg.sources.map((src) => (
                    <a
                      key={src.url}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 rounded-lg text-[11px] bg-slate-100 dark:bg-slate-800 hover:border-blue-500 border border-transparent inline-flex items-center gap-1 text-slate-700 dark:text-slate-300"
                    >
                      <span>{src.title}</span>
                      <ExternalLink className="w-3 h-3 text-blue-500" />
                    </a>
                  ))}
                </div>
              )}

              {/* Suggested follow-ups */}
              {msg.role === 'assistant' && msg.suggestions && msg.suggestions.length > 0 && !streaming && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {msg.suggestions.map((sug) => (
                    <button
                      key={sug}
                      type="button"
                      onClick={() => void sendMessage(sug)}
                      className="px-3 py-1 rounded-lg text-xs bg-slate-100 dark:bg-slate-800 hover:bg-blue-600 hover:text-white text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                    >
                      <InlineMathText text={sug} />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Quick Action Buttons */}
        <div className="px-4 py-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-1.5">
          <label className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={useGrounding}
              onChange={(e) => setUseGrounding(e.target.checked)}
            />
            <Globe className="w-3 h-3 text-blue-600 dark:text-sky-400" />
            <span>Web Grounding</span>
          </label>
          {QUICK_ACTIONS.map((qa) => (
            <button
              key={qa.label}
              type="button"
              disabled={streaming}
              onClick={() => void sendMessage('', qa.instruction)}
              className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-indigo-600 hover:text-white disabled:opacity-50 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              {qa.label}
            </button>
          ))}
          {!streaming && (activeConv?.messages.length ?? 0) > 1 && (
            <button
              type="button"
              onClick={handleRegenerate}
              className="px-2.5 py-1 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:border-blue-500 whitespace-nowrap shrink-0 inline-flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Regenerate</span>
            </button>
          )}
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="p-3 sm:p-4 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onFocus={() => !streaming && setMood('listening')}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Bomma anything—concepts, formulas, coding doubts, Telugu explanations..."
            aria-label="Message Bomma AI"
            className="flex-1 px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:border-blue-500"
          />
          {streaming ? (
            <button
              type="button"
              onClick={handleStop}
              aria-label="Stop generation"
              className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Square className="w-4 h-4" />
              <span>Stop</span>
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              aria-label="Send message"
              className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Send</span>
            </button>
          )}
        </form>
      </div>
    </div>
  );
};
