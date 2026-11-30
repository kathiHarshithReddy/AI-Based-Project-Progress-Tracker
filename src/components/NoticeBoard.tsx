import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Bell,
  Briefcase,
  CheckCircle2,
  Megaphone,
  Pin,
  PinOff,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { Notice, NoticeCategory, NoticeFormData, TeamMember } from '../types/project';
import {
  filterNotices,
  formatNoticeRelativeTime,
  NOTICE_CATEGORIES,
} from '../utils/projectLogic';
import { TeamAvatar } from './TeamAvatar';

interface NoticeBoardProps {
  notices: Notice[];
  team: TeamMember[];
  onAddNotice: (data: NoticeFormData) => void;
  onDeleteNotice: (noticeId: string) => void;
  onTogglePinNotice: (noticeId: string) => void;
}

type CategoryFilter = 'ALL' | NoticeCategory;

function getCategoryStyle(category: NoticeCategory) {
  switch (category) {
    case 'Urgent':
      return {
        badge:
          'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800/70',
        border: 'border-l-amber-500 dark:border-l-amber-400',
        icon: AlertCircle,
      };
    case 'Client Update':
      return {
        badge:
          'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/70',
        border: 'border-l-amber-500 dark:border-l-amber-400',
        icon: Briefcase,
      };
    case 'Milestone':
      return {
        badge:
          'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800/70',
        border: 'border-l-indigo-600 dark:border-l-indigo-400',
        icon: CheckCircle2,
      };
    default:
      return {
        badge:
          'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700',
        border: 'border-l-indigo-500 dark:border-l-indigo-400',
        icon: Bell,
      };
  }
}

export function NoticeBoard({
  notices,
  team,
  onAddNotice,
  onDeleteNotice,
  onTogglePinNotice,
}: NoticeBoardProps) {
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('ALL');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<NoticeCategory>('Client Update');
  const [author, setAuthor] = useState<string>(team[0]?.name ?? 'Harshith Reddy K');
  const [message, setMessage] = useState('');
  const [isPinned, setIsPinned] = useState(false);

  const visibleNotices = filterNotices(notices, selectedCategory);
  const pinnedNotices = visibleNotices.filter((n) => n.isPinned);
  const regularNotices = visibleNotices.filter((n) => !n.isPinned);

  const totalPinnedCount = notices.filter((n) => n.isPinned).length;

  const categoryCounts: Record<CategoryFilter, number> = {
    ALL: notices.length,
    Urgent: notices.filter((n) => n.category === 'Urgent').length,
    'Client Update': notices.filter((n) => n.category === 'Client Update').length,
    Milestone: notices.filter((n) => n.category === 'Milestone').length,
    General: notices.filter((n) => n.category === 'General').length,
  };

  const resetForm = () => {
    setTitle('');
    setCategory('Client Update');
    setAuthor(team[0]?.name ?? 'Harshith Reddy K');
    setMessage('');
    setIsPinned(false);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;

    onAddNotice({
      title: title.trim(),
      category,
      author,
      message: message.trim(),
      isPinned,
    });
    resetForm();
    setIsFormOpen(false);
  };

  const renderNoticeCard = (notice: Notice) => {
    const style = getCategoryStyle(notice.category);
    const CategoryIcon = style.icon;
    const matchedMember = team.find((m) => m.name === notice.author);

    return (
      <article
        key={notice.id}
        className={`bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 transition-colors ${
          notice.isPinned
            ? `border-l-4 ${style.border} bg-amber-50/20 dark:bg-amber-950/10`
            : 'hover:border-[var(--border-muted)]'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${style.badge}`}
            >
              <CategoryIcon className="w-3 h-3" aria-hidden="true" />
              {notice.category}
            </span>

            {notice.isPinned && (
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 dark:bg-amber-950/50 px-2 py-0.5 text-xs font-semibold text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/70 whitespace-nowrap">
                <Pin className="w-3 h-3" aria-hidden="true" />
                Pinned
              </span>
            )}

            <span className="text-[11px] font-mono text-[var(--text-muted)]">{notice.id}</span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onTogglePinNotice(notice.id)}
              aria-pressed={notice.isPinned}
              aria-label={notice.isPinned ? `Unpin notice "${notice.title}"` : `Pin notice "${notice.title}"`}
              title={notice.isPinned ? 'Unpin notice' : 'Pin notice to top'}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                notice.isPinned
                  ? 'border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/50'
                  : 'border-[var(--border-muted)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]'
              }`}
            >
              {notice.isPinned ? (
                <>
                  <PinOff className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Unpin</span>
                </>
              ) : (
                <>
                  <Pin className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Pin</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onDeleteNotice(notice.id)}
              aria-label={`Delete notice "${notice.title}"`}
              title="Delete notice"
              className="inline-flex items-center justify-center rounded-lg border border-transparent p-1.5 text-[var(--text-muted)] hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <h3 className="mt-3 text-sm sm:text-base font-semibold text-[var(--text-primary)] leading-snug">
          {notice.title}
        </h3>
        <p className="mt-1.5 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">
          {notice.message}
        </p>

        <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
          <div className="flex items-center gap-2">
            {matchedMember ? (
              <TeamAvatar member={matchedMember} size="sm" />
            ) : (
              <span
                aria-hidden="true"
                className="w-7 h-7 inline-flex items-center justify-center rounded-full bg-indigo-50 dark:bg-indigo-950/70 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800"
              >
                {notice.author.slice(0, 2).toUpperCase()}
              </span>
            )}
            <span className="font-medium text-[var(--text-primary)]">{notice.author}</span>
            {matchedMember && (
              <span className="text-[11px] font-mono text-[var(--text-muted)]">({matchedMember.usn})</span>
            )}
          </div>
          <span className="text-[11px] tabular-nums">{formatNoticeRelativeTime(notice.timestamp)}</span>
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
            <Megaphone className="w-4 h-4" aria-hidden="true" />
            <span>Team Communications · Sudoboat Sprint 4</span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-[var(--text-primary)] font-display">
            Team Notice Board
          </h2>
          <p className="text-xs sm:text-sm text-[var(--text-muted)]">
            Pinned stakeholder updates, API freezes, QA windows, and team announcements ({totalPinnedCount} pinned ·{' '}
            {notices.length} total).
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsFormOpen((open) => !open)}
          aria-expanded={isFormOpen}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {isFormOpen ? (
            <>
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Close Form</span>
            </>
          ) : (
            <>
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Post Notice</span>
            </>
          )}
        </button>
      </section>

      {/* Quick Post Notice Inline Form */}
      {isFormOpen && (
        <section
          aria-label="Post a new team notice"
          className="bg-[var(--bg-surface)] border border-indigo-200 dark:border-indigo-800/80 rounded-xl p-5 sm:p-6 shadow-xs transition-colors"
        >
          <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-[var(--border-subtle)]">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">Post Team Announcement</h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Broadcast a sprint update, client review note, or urgent blocker to the team.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                resetForm();
                setIsFormOpen(false);
              }}
              aria-label="Cancel posting notice"
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-1">
                <label
                  htmlFor="notice-title"
                  className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
                >
                  Notice Title
                </label>
                <input
                  id="notice-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Staging Freeze Before Demo"
                  className="w-full rounded-lg border border-[var(--border-muted)] bg-[var(--bg-surface)] px-3 py-2 text-xs sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                />
              </div>

              <div>
                <label
                  htmlFor="notice-category"
                  className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
                >
                  Category
                </label>
                <select
                  id="notice-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as NoticeCategory)}
                  className="w-full rounded-lg border border-[var(--border-muted)] bg-[var(--bg-surface)] px-3 py-2 text-xs sm:text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                >
                  {NOTICE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="notice-author"
                  className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
                >
                  Author
                </label>
                <select
                  id="notice-author"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-muted)] bg-[var(--bg-surface)] px-3 py-2 text-xs sm:text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                >
                  {team.map((member) => (
                    <option key={member.id} value={member.name}>
                      {member.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="notice-message"
                className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
              >
                Message
              </label>
              <textarea
                id="notice-message"
                required
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share details, action items, schedule timings, or impacted task IDs..."
                className="w-full rounded-lg border border-[var(--border-muted)] bg-[var(--bg-surface)] px-3 py-2 text-xs sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isPinned}
                  onChange={(e) => setIsPinned(e.target.checked)}
                  className="w-4 h-4 rounded border-[var(--border-muted)] text-indigo-600 focus:ring-indigo-500"
                />
                <Pin className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
                <span>Pin announcement to top &amp; Dashboard banner</span>
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setIsFormOpen(false);
                  }}
                  className="rounded-lg border border-[var(--border-muted)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors cursor-pointer"
                >
                  <Megaphone className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Post Notice</span>
                </button>
              </div>
            </div>
          </form>
        </section>
      )}

      {/* Category Filter Toolbar */}
      <section
        aria-label="Notice category filters"
        className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 transition-colors"
      >
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter notices by category">
          {(['ALL', ...NOTICE_CATEGORIES] as CategoryFilter[]).map((cat) => {
            const label = cat === 'ALL' ? 'All' : cat;
            const isActive = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                aria-pressed={isActive}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-indigo-600 text-white'
                    : 'bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]'
                }`}
              >
                <span>{label}</span>
                <span
                  className={`text-[11px] font-mono tabular-nums ${
                    isActive ? 'text-indigo-100' : 'text-[var(--text-muted)]'
                  }`}
                >
                  {categoryCounts[cat]}
                </span>
              </button>
            );
          })}
        </div>

        <span className="text-xs text-[var(--text-muted)] tabular-nums">
          Showing {visibleNotices.length} {visibleNotices.length === 1 ? 'notice' : 'notices'}
        </span>
      </section>

      {/* Notice Feed */}
      {visibleNotices.length === 0 ? (
        <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-10 text-center space-y-3">
          <Megaphone className="w-8 h-8 text-[var(--text-muted)] mx-auto" aria-hidden="true" />
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              No notices in {selectedCategory === 'ALL' ? 'this board' : `"${selectedCategory}"`}
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Post a new team announcement or switch category filters to view existing updates.
            </p>
          </div>
          <div className="flex items-center justify-center gap-2 pt-1">
            {selectedCategory !== 'ALL' && (
              <button
                type="button"
                onClick={() => setSelectedCategory('ALL')}
                className="rounded-lg border border-[var(--border-muted)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
              >
                Show All Categories
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsFormOpen(true)}
              className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
            >
              + Post Notice
            </button>
          </div>
        </section>
      ) : (
        <div className="space-y-6">
          {pinnedNotices.length > 0 && (
            <section aria-label="Pinned announcements" className="space-y-3">
              <div className="flex items-center gap-2">
                <Pin className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Pinned Announcements ({pinnedNotices.length})
                </h3>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {pinnedNotices.map(renderNoticeCard)}
              </div>
            </section>
          )}

          {regularNotices.length > 0 && (
            <section aria-label="Recent notices" className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Team Updates ({regularNotices.length})
              </h3>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {regularNotices.map(renderNoticeCard)}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
