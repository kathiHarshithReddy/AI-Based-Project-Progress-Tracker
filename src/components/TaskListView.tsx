import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronDown,
  Pencil,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { Task, TaskStatus, TeamMember } from '../types/project';
import { DeadlineBadge, PriorityTag } from './StatusBadge';
import { TeamAvatar } from './TeamAvatar';

interface TaskListViewProps {
  tasks: Task[];
  totalTaskCount: number;
  team: TeamMember[];
  onEdit: (task: Task) => void;
  onDelete: (taskId: string) => void;
  onStatusChange: (taskId: string, status: TaskStatus) => void;
  onProgressChange: (taskId: string, completionPct: number) => void;
  onBulkStatusChange: (taskIds: string[], status: TaskStatus) => void;
  onBulkAssign: (taskIds: string[], assigneeId: string) => void;
  onBulkDelete: (taskIds: string[]) => void;
  onClearFilters: () => void;
  onCreateNew: () => void;
}

const STATUSES: TaskStatus[] = ['To Do', 'In Progress', 'Review', 'Blocked', 'Completed'];

export function TaskListView({
  tasks,
  totalTaskCount,
  team,
  onEdit,
  onDelete,
  onStatusChange,
  onProgressChange,
  onBulkStatusChange,
  onBulkAssign,
  onBulkDelete,
  onClearFilters,
  onCreateNew,
}: TaskListViewProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isBulkMenuOpen, setIsBulkMenuOpen] = useState(false);

  const selectAllRef = useRef<HTMLInputElement>(null);
  const menuContainerRef = useRef<HTMLDivElement>(null);

  const memberMap = useMemo(() => new Map(team.map((m) => [m.id, m])), [team]);
  const visibleTaskIds = useMemo(() => tasks.map((t) => t.id), [tasks]);
  const visibleSet = useMemo(() => new Set(visibleTaskIds), [visibleTaskIds]);

  const activeSelectedIds = useMemo(
    () => selectedIds.filter((id) => visibleSet.has(id)),
    [selectedIds, visibleSet]
  );

  const selectedSet = useMemo(() => new Set(activeSelectedIds), [activeSelectedIds]);
  const allVisibleSelected = tasks.length > 0 && activeSelectedIds.length === tasks.length;
  const someVisibleSelected = activeSelectedIds.length > 0 && activeSelectedIds.length < tasks.length;

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = someVisibleSelected;
    }
  }, [someVisibleSelected]);

  useEffect(() => {
    if (activeSelectedIds.length === 0 && isBulkMenuOpen) {
      setIsBulkMenuOpen(false);
    }
  }, [activeSelectedIds.length, isBulkMenuOpen]);

  useEffect(() => {
    if (!isBulkMenuOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(event.target as Node)) {
        setIsBulkMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsBulkMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isBulkMenuOpen]);

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(visibleTaskIds);
    }
  };

  const toggleTaskSelection = (taskId: string) => {
    setSelectedIds((prev) =>
      prev.includes(taskId) ? prev.filter((id) => id !== taskId) : [...prev, taskId]
    );
  };

  const clearSelection = () => {
    setSelectedIds([]);
    setIsBulkMenuOpen(false);
  };

  const handleBatchStatus = (status: TaskStatus) => {
    if (activeSelectedIds.length === 0) return;
    onBulkStatusChange(activeSelectedIds, status);
    clearSelection();
  };

  const handleBatchAssign = (assigneeId: string) => {
    if (activeSelectedIds.length === 0) return;
    onBulkAssign(activeSelectedIds, assigneeId);
    clearSelection();
  };

  const handleBatchDelete = () => {
    if (activeSelectedIds.length === 0) return;
    onBulkDelete(activeSelectedIds);
    clearSelection();
  };

  if (tasks.length === 0) {
    return (
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-10 text-center transition-colors">
        <p className="text-sm font-semibold text-[var(--text-primary)]">
          {totalTaskCount === 0 ? 'No project tasks created yet' : 'No tasks match your active filters'}
        </p>
        <p className="text-xs text-[var(--text-muted)] mt-1.5 max-w-md mx-auto">
          {totalTaskCount === 0
            ? 'Add your first deliverable to start tracking Sudoboat sprint progress and AI delay risks.'
            : 'Try clearing one or more filters or adjusting your search query.'}
        </p>
        <div className="mt-5 flex items-center justify-center gap-3">
          {totalTaskCount > 0 ? (
            <button
              type="button"
              onClick={onClearFilters}
              className="px-4 py-2 rounded-lg border border-[var(--border-muted)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] transition-colors cursor-pointer"
            >
              Clear Filters
            </button>
          ) : (
            <button
              type="button"
              onClick={onCreateNew}
              className="px-4 py-2 rounded-lg bg-indigo-600 text-xs font-medium text-white hover:bg-indigo-700 transition-colors cursor-pointer"
            >
              Create First Task
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl relative transition-colors">
      {/* Contextual Bulk Actions Bar */}
      <div
        className={`px-5 py-2.5 border-b rounded-t-xl flex flex-wrap items-center justify-between gap-3 transition-colors ${
          activeSelectedIds.length > 0
            ? 'bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800/70'
            : 'bg-[var(--bg-surface)] border-[var(--border-subtle)]'
        }`}
      >
        <div className="flex items-center gap-3 text-xs">
          <span
            className={`font-medium tabular-nums ${
              activeSelectedIds.length > 0
                ? 'text-indigo-900 dark:text-indigo-200 font-semibold'
                : 'text-[var(--text-muted)]'
            }`}
          >
            {activeSelectedIds.length > 0
              ? `${activeSelectedIds.length} ${activeSelectedIds.length === 1 ? 'task' : 'tasks'} selected`
              : 'Select rows for batch updates'}
          </span>

          {activeSelectedIds.length > 0 && (
            <button
              type="button"
              onClick={clearSelection}
              className="text-xs font-medium text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-indigo-100 underline underline-offset-2 cursor-pointer whitespace-nowrap"
            >
              Clear selection
            </button>
          )}
        </div>

        <div className="relative" ref={menuContainerRef}>
          <button
            type="button"
            disabled={activeSelectedIds.length === 0}
            aria-haspopup="menu"
            aria-expanded={isBulkMenuOpen}
            onClick={() => setIsBulkMenuOpen((open) => !open)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeSelectedIds.length > 0
                ? 'bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer'
                : 'bg-[var(--bg-surface-subtle)] text-[var(--text-muted)] border border-[var(--border-subtle)] cursor-not-allowed'
            }`}
          >
            <span>Bulk Actions</span>
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          {isBulkMenuOpen && activeSelectedIds.length > 0 && (
            <div
              role="menu"
              aria-label="Bulk actions menu"
              className="absolute right-0 mt-2 w-64 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-muted)] shadow-lg py-1.5 z-30"
            >
              <div className="px-3 py-1.5 text-[11px] font-semibold text-[var(--text-muted)]">
                Update Status ({activeSelectedIds.length})
              </div>
              {STATUSES.map((status) => (
                <button
                  key={status}
                  type="button"
                  role="menuitem"
                  onClick={() => handleBatchStatus(status)}
                  className="w-full px-3 py-1.5 text-left text-xs font-medium text-[var(--text-secondary)] hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-700 dark:hover:text-indigo-300 flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5 text-[var(--text-muted)]" aria-hidden="true" />
                  <span>Set Status: {status}</span>
                </button>
              ))}

              <div className="my-1.5 border-t border-[var(--border-subtle)]" />

              <div className="px-3 py-1.5 text-[11px] font-semibold text-[var(--text-muted)]">
                Assign to Member
              </div>
              {team.map((member) => (
                <button
                  key={member.id}
                  type="button"
                  role="menuitem"
                  onClick={() => handleBatchAssign(member.id)}
                  className="w-full px-3 py-1.5 text-left text-xs font-medium text-[var(--text-secondary)] hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-700 dark:hover:text-indigo-300 flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <UserCheck className="w-3.5 h-3.5 text-[var(--text-muted)]" aria-hidden="true" />
                  <span>Assign to {member.name}</span>
                </button>
              ))}

              <div className="my-1.5 border-t border-[var(--border-subtle)]" />

              <button
                type="button"
                role="menuitem"
                onClick={handleBatchDelete}
                className="w-full px-3 py-2 text-left text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Delete Selected ({activeSelectedIds.length})</span>
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="overflow-x-auto rounded-b-xl">
        <table className="w-full text-left border-collapse min-w-[960px]">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] bg-slate-50/80 dark:bg-slate-900/80 text-[11px] font-semibold text-[var(--text-muted)] tracking-wide">
              <th scope="col" className="py-3 pl-5 pr-2 w-10">
                <input
                  ref={selectAllRef}
                  type="checkbox"
                  checked={allVisibleSelected}
                  onChange={toggleSelectAll}
                  aria-label="Select all visible tasks"
                  className="w-4 h-4 rounded border-[var(--border-muted)] text-indigo-600 accent-indigo-600 dark:accent-indigo-400 cursor-pointer align-middle"
                />
              </th>
              <th scope="col" className="py-3 px-3">Task &amp; Blockers</th>
              <th scope="col" className="py-3 px-3">Assignee</th>
              <th scope="col" className="py-3 px-3">Priority</th>
              <th scope="col" className="py-3 px-3">Deadline</th>
              <th scope="col" className="py-3 px-3">Progress</th>
              <th scope="col" className="py-3 px-3">Status</th>
              <th scope="col" className="py-3 pl-3 pr-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
            {tasks.map((task) => {
              const member = memberMap.get(task.assigneeId);
              const isSelected = selectedSet.has(task.id);
              return (
                <tr
                  key={task.id}
                  className={`transition-colors align-top ${
                    isSelected
                      ? 'bg-indigo-50/40 dark:bg-indigo-950/30 hover:bg-indigo-50/60 dark:hover:bg-indigo-950/45'
                      : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <td className="py-4 pl-5 pr-2 w-10">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleTaskSelection(task.id)}
                      aria-label={`Select '${task.title}'`}
                      className="w-4 h-4 rounded border-[var(--border-muted)] text-indigo-600 accent-indigo-600 dark:accent-indigo-400 cursor-pointer"
                    />
                  </td>

                  <td className="py-3.5 px-3 max-w-md">
                    <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] font-mono tabular-nums">
                      <span>{task.id}</span>
                      <span aria-hidden="true">·</span>
                      <span>{task.estimatedHours}h est.</span>
                    </div>
                    <p className="font-medium text-[var(--text-primary)] mt-0.5 leading-snug">{task.title}</p>
                    {task.description && (
                      <p className="text-xs text-[var(--text-muted)] mt-1 line-clamp-1">{task.description}</p>
                    )}
                    {task.blockers && (
                      <div className="mt-1.5 flex items-start gap-1.5 text-xs text-red-700 dark:text-red-400">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{task.blockers}</span>
                      </div>
                    )}
                  </td>

                  <td className="py-3.5 px-3 whitespace-nowrap">
                    {member ? (
                      <div className="flex items-center gap-2.5">
                        <TeamAvatar member={member} size="sm" />
                        <div>
                          <p className="text-xs font-medium text-[var(--text-primary)]">{member.name}</p>
                          <p className="text-[11px] text-[var(--text-muted)] font-mono">{member.usn}</p>
                        </div>
                      </div>
                    ) : (
                      <span className="text-xs text-[var(--text-muted)]">Unassigned</span>
                    )}
                  </td>

                  <td className="py-3.5 px-3 whitespace-nowrap">
                    <PriorityTag priority={task.priority} />
                  </td>

                  <td className="py-3.5 px-3 whitespace-nowrap">
                    <div className="flex flex-col items-start gap-1">
                      <span className="text-xs font-mono text-[var(--text-secondary)] tabular-nums">{task.deadline}</span>
                      <DeadlineBadge deadline={task.deadline} status={task.status} />
                    </div>
                  </td>

                  <td className="py-3.5 px-3 w-40">
                    <div className="flex items-center gap-2.5">
                      <input
                        type="range"
                        min="0"
                        max="100"
                        step="5"
                        value={task.completionPct}
                        aria-label={`Completion percentage for ${task.title}`}
                        onChange={(e) => onProgressChange(task.id, Number(e.target.value))}
                        className="w-24 accent-indigo-600 dark:accent-indigo-400 cursor-pointer"
                      />
                      <span className="text-xs font-mono font-medium text-[var(--text-secondary)] tabular-nums w-9 text-right">
                        {task.completionPct}%
                      </span>
                    </div>
                  </td>

                  <td className="py-3.5 px-3 whitespace-nowrap">
                    <select
                      aria-label={`Status for ${task.title}`}
                      value={task.status}
                      onChange={(e) => onStatusChange(task.id, e.target.value as TaskStatus)}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/30 ${
                        task.status === 'Completed'
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                          : task.status === 'Blocked'
                          ? 'bg-red-50 dark:bg-red-950/60 border-red-200 dark:border-red-800 text-red-800 dark:text-red-300'
                          : task.status === 'Review'
                          ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300'
                          : task.status === 'In Progress'
                          ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200 dark:border-indigo-800 text-indigo-800 dark:text-indigo-300'
                          : 'bg-[var(--bg-surface-subtle)] border-[var(--border-muted)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s} className="bg-[var(--bg-surface)] text-[var(--text-primary)]">
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>

                  <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => onEdit(task)}
                        aria-label={`Edit '${task.title}'`}
                        className="p-2 rounded-lg text-[var(--text-muted)] hover:text-indigo-600 dark:hover:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition-colors cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(task.id)}
                        aria-label={`Delete '${task.title}'`}
                        className="p-2 rounded-lg text-[var(--text-muted)] hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
