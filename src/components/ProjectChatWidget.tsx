import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  MessageSquareText,
  RotateCcw,
  SendHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { formatLocalISODate } from '../data/demoData';
import { ChatMessage, ProjectMeta, Task, TeamMember } from '../types/project';

interface ProjectChatWidgetProps {
  tasks: Task[];
  team: TeamMember[];
  project: ProjectMeta;
  messages: ChatMessage[];
  onMessagesChange: (updater: (prev: ChatMessage[]) => ChatMessage[]) => void;
}

const SUGGESTED_QUESTIONS = [
  'What is the most critical item currently blocked?',
  'Which tasks are overdue or due within 48 hours?',
  'Who has the heaviest workload right now?',
];

function renderFormattedLine(line: string, lineIndex: number) {
  // Safely render **bold** spans without raw HTML injection
  const segments = line.split(/(\*\*[^*]+\*\*)/g);
  return (
    <span key={lineIndex}>
      {segments.map((segment, idx) => {
        if (segment.startsWith('**') && segment.endsWith('**') && segment.length > 4) {
          return (
            <strong key={idx} className="font-semibold text-[var(--text-primary)]">
              {segment.slice(2, -2)}
            </strong>
          );
        }
        return <span key={idx}>{segment}</span>;
      })}
    </span>
  );
}

function FormattedAnswer({ text }: { text: string }) {
  const lines = text.split(/\r?\n/);
  return (
    <div className="space-y-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
      {lines.map((rawLine, idx) => {
        const trimmed = rawLine.trim();
        if (!trimmed) {
          return <div key={idx} className="h-1" aria-hidden="true" />;
        }
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-0.5">
              <span className="text-indigo-500 dark:text-indigo-400 font-bold leading-5 shrink-0" aria-hidden="true">
                •
              </span>
              <p className="flex-1">{renderFormattedLine(trimmed.slice(2), idx)}</p>
            </div>
          );
        }
        return <p key={idx}>{renderFormattedLine(trimmed, idx)}</p>;
      })}
    </div>
  );
}

export function ProjectChatWidget({
  tasks,
  team,
  project,
  messages,
  onMessagesChange,
}: ProjectChatWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastFailedQuestion, setLastFailedQuestion] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const scrollAnchorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 60);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      scrollAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages, isSending, isOpen]);

  const sendQuestion = async (rawQuestion: string, appendUserMessage = true) => {
    const question = rawQuestion.trim();
    if (!question || isSending) return;

    setErrorMessage(null);
    setLastFailedQuestion(null);

    const historyBeforeAsk = messages.map((m) => ({ role: m.role, text: m.text }));

    if (appendUserMessage) {
      const userMsg: ChatMessage = {
        id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        role: 'user',
        text: question,
        createdAt: new Date().toISOString(),
      };
      onMessagesChange((prev) => [...prev, userMsg]);
      setInputValue('');
    }

    setIsSending(true);
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          history: historyBeforeAsk,
          tasks,
          team,
          project,
          currentDate: formatLocalISODate(new Date()),
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          typeof data?.error === 'string' && data.error
            ? data.error
            : `Project chat service returned ${response.status}`
        );
      }

      const answerText = typeof data?.answer === 'string' ? data.answer.trim() : '';
      if (!answerText) {
        throw new Error('Gemini returned an empty response. Please try asking again.');
      }

      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        role: 'assistant',
        text: answerText,
        createdAt: data?.answeredAt || new Date().toISOString(),
      };
      onMessagesChange((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach Gemini right now.';
      setErrorMessage(msg);
      setLastFailedQuestion(question);
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void sendQuestion(inputValue, true);
  };

  const handleClearChat = () => {
    onMessagesChange(() => []);
    setErrorMessage(null);
    setLastFailedQuestion(null);
    inputRef.current?.focus();
  };

  return (
    <div className="no-print">
      {isOpen && (
        <section
          role="dialog"
          aria-label="Ask AI about this project"
          data-testid="project-ai-chat-dialog"
          className="fixed bottom-16 left-3 right-3 sm:left-auto sm:right-5 sm:bottom-20 sm:w-[410px] z-40 flex flex-col bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl shadow-xl overflow-hidden max-h-[min(540px,calc(100vh-6rem))]"
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center justify-between gap-3 shrink-0">
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-[var(--text-primary)] font-display truncate">
                Ask AI about this project
              </h2>
              <p className="text-[11px] text-[var(--text-muted)] truncate tabular-nums">
                {project.client} · {tasks.length} live {tasks.length === 1 ? 'task' : 'tasks'} synced
              </p>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearChat}
                  disabled={isSending}
                  aria-label="Clear chat history"
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-3 h-3" aria-hidden="true" />
                  <span>Clear</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close project AI chat"
                className="inline-flex items-center justify-center rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Messages Viewport */}
          <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3 bg-slate-50/80 dark:bg-slate-950/60 min-h-[240px]">
            {messages.length === 0 ? (
              <div className="space-y-3">
                <div className="rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3 text-xs text-[var(--text-secondary)] leading-relaxed">
                  Ask natural-language questions about blockers, overdue deliverables, task progress, or team
                  capacity. Responses read your live Sprint 4 task list.
                </div>

                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-[var(--text-muted)] px-0.5">
                    Suggested questions
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {SUGGESTED_QUESTIONS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        disabled={isSending}
                        onClick={() => void sendQuestion(q, true)}
                        className="text-left rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:border-indigo-400 dark:hover:border-indigo-500 hover:bg-indigo-50/60 dark:hover:bg-indigo-950/50 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <>
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    {msg.role === 'user' ? (
                      <div className="max-w-[85%] rounded-xl bg-indigo-600 px-3.5 py-2.5 text-xs leading-relaxed text-white">
                        {msg.text}
                      </div>
                    ) : (
                      <div className="max-w-[94%] rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3.5 py-2.5">
                        <FormattedAnswer text={msg.text} />
                      </div>
                    )}
                  </div>
                ))}
              </>
            )}

            {isSending && (
              <div className="flex justify-start" role="status" aria-live="polite">
                <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3.5 py-2.5 text-xs text-[var(--text-muted)] inline-flex items-center gap-2">
                  <span className="inline-flex gap-1" aria-hidden="true">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce [animation-delay:-0.2s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce [animation-delay:-0.1s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce" />
                  </span>
                  <span>Analyzing live task list...</span>
                </div>
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/50 px-3 py-2.5 text-xs text-rose-800 dark:text-rose-300 space-y-2"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="leading-relaxed">{errorMessage}</p>
                </div>
                {lastFailedQuestion && (
                  <button
                    type="button"
                    onClick={() => void sendQuestion(lastFailedQuestion, false)}
                    disabled={isSending}
                    className="inline-flex items-center gap-1 rounded-md border border-rose-300 dark:border-rose-700 bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-100/60 dark:hover:bg-rose-900/40 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    <span>Retry</span>
                  </button>
                )}
              </div>
            )}

            <div ref={scrollAnchorRef} />
          </div>

          {/* Quick-ask strip when conversation already started */}
          {messages.length > 0 && !isSending && (
            <div className="px-3 py-1.5 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center gap-1.5 overflow-x-auto">
              <button
                type="button"
                onClick={() => void sendQuestion('What is the most critical item currently blocked?', true)}
                className="text-[11px] font-medium text-[var(--text-secondary)] hover:text-indigo-700 dark:hover:text-indigo-300 bg-[var(--bg-surface-subtle)] hover:bg-indigo-50 dark:hover:bg-indigo-950/60 rounded-md px-2 py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                Most critical blocker?
              </button>
              <button
                type="button"
                onClick={() => void sendQuestion('Which tasks are overdue?', true)}
                className="text-[11px] font-medium text-[var(--text-secondary)] hover:text-indigo-700 dark:hover:text-indigo-300 bg-[var(--bg-surface-subtle)] hover:bg-indigo-50 dark:hover:bg-indigo-950/60 rounded-md px-2 py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                Overdue tasks?
              </button>
            </div>
          )}

          {/* Composer */}
          <form onSubmit={handleSubmit} className="p-3 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center gap-2 shrink-0">
            <label htmlFor="project-ai-chat-input" className="sr-only">
              Ask a question about this project
            </label>
            <input
              ref={inputRef}
              id="project-ai-chat-input"
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Ask about blockers, deadlines, or workload..."
              disabled={isSending}
              className="flex-1 min-w-0 rounded-lg border border-[var(--border-muted)] bg-[var(--bg-surface-subtle)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:bg-[var(--bg-surface)] focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!inputValue.trim() || isSending}
              aria-label="Send question"
              className="inline-flex items-center justify-center rounded-lg bg-indigo-600 p-2 text-white hover:bg-indigo-700 transition-colors shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <SendHorizontal className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </section>
      )}

      {/* Floating Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label="Ask AI about this project"
        className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-40 inline-flex items-center gap-2 rounded-full bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-lg hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
      >
        <MessageSquareText className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>Ask AI about this project</span>
      </button>
    </div>
  );
}
