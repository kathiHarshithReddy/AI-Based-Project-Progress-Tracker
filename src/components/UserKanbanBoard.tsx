import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Clock,
  GripVertical,
  Pencil,
  Plus,
  Users,
} from 'lucide-react';
import { Task, TaskPriority, TaskStatus, TeamMember } from '../types/project';
import { computeUserActiveWorkload, resolveMemberMatch } from '../utils/projectLogic';
import { PriorityTag } from './StatusBadge';

export type BoardStatusFilter = 'All' | 'Todo' | 'In Progress' | 'Review' | 'Done';
export type BoardCardStatus = 'Todo' | 'In Progress' | 'Review' | 'Done';

interface UserKanbanBoardProps {
  tasks: Task[];
  members: TeamMember[];
  priorityFilter?: 'ALL' | TaskPriority;
  assigneeFilter?: string;
  hideHeader?: boolean;
  onMoveTaskToUser: (taskId: string, newAssignee: string) => void;
  onStatusChange: (taskId: string, status: TaskStatus) => void;
  onAssignTaskToUser: (memberId: string) => void;
  onEditTask: (task: Task) => void;
}

const FILTER_OPTIONS: BoardStatusFilter[] = ['All', 'Todo', 'In Progress', 'Review', 'Done'];
const CARD_STATUS_OPTIONS: BoardCardStatus[] = ['Todo', 'In Progress', 'Review', 'Done'];

function toBoardStatus(status: TaskStatus): BoardCardStatus {
  switch (status) {
    case 'Completed':
      return 'Done';
    case 'In Progress':
      return 'In Progress';
    case 'Review':
    case 'Blocked':
      return 'Review';
    default:
      return 'Todo';
  }
}

function fromBoardStatus(label: BoardCardStatus): TaskStatus {
  switch (label) {
    case 'Done':
      return 'Completed';
    case 'In Progress':
      return 'In Progress';
    case 'Review':
      return 'Review';
    default:
      return 'To Do';
  }
}

export function UserKanbanBoard({
  tasks,
  members,
  priorityFilter = 'ALL',
  assigneeFilter = 'ALL',
  hideHeader = false,
  onMoveTaskToUser,
  onStatusChange,
  onAssignTaskToUser,
  onEditTask,
}: UserKanbanBoardProps) {
  const [statusFilter, setStatusFilter] = useState<BoardStatusFilter>('All');
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverColumnKey, setDragOverColumnKey] = useState<string | null>(null);

  const visibleMembers = useMemo(
    () => (assigneeFilter === 'ALL' ? members : members.filter((m) => m.id === assigneeFilter)),
    [members, assigneeFilter]
  );

  const filteredByPriority = useMemo(
    () => (priorityFilter === 'ALL' ? tasks : tasks.filter((t) => t.priority === priorityFilter)),
    [tasks, priorityFilter]
  );

  const filteredTasks = useMemo(() => {
    if (statusFilter === 'All') return filteredByPriority;
    return filteredByPriority.filter((t) => toBoardStatus(t.status) === statusFilter);
  }, [filteredByPriority, statusFilter]);

  const statusCounts = useMemo<Record<BoardStatusFilter, number>>(() => {
    const counts: Record<BoardStatusFilter, number> = {
      All: filteredByPriority.length,
      Todo: 0,
      'In Progress': 0,
      Review: 0,
      Done: 0,
    };
    for (const task of filteredByPriority) {
      counts[toBoardStatus(task.status)] += 1;
    }
    return counts;
  }, [filteredByPriority]);

  const tasksByColumn = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const m of members) {
      map.set(m.id, []);
    }
    const unassigned: Task[] = [];

    for (const task of filteredTasks) {
      const matched =
        resolveMemberMatch(task.assigneeId, members) ??
        (task.assignee ? resolveMemberMatch(task.assignee, members) : undefined);
      if (matched) {
        map.get(matched.id)?.push(task);
      } else {
        unassigned.push(task);
      }
    }

    return { map, unassigned };
  }, [filteredTasks, members]);

  // Active workload per user is always computed from all tasks assigned to that user (not clipped by status filter)
  const workloadByMemberId = useMemo(() => {
    const map = new Map<string, ReturnType<typeof computeUserActiveWorkload>>();
    for (const m of members) {
      const memberAllTasks = tasks.filter((t) => {
        const matched =
          resolveMemberMatch(t.assigneeId, members) ??
          (t.assignee ? resolveMemberMatch(t.assignee, members) : undefined);
        return matched?.id === m.id;
      });
      map.set(m.id, computeUserActiveWorkload(memberAllTasks));
    }
    return map;
  }, [tasks, members]);

  const hasAnyUnassignedAllTasks = useMemo(
    () =>
      tasks.some((t) => {
        const matched =
          resolveMemberMatch(t.assigneeId, members) ??
          (t.assignee ? resolveMemberMatch(t.assignee, members) : undefined);
        return !matched;
      }),
    [tasks, members]
  );

  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    setDraggedTaskId(taskId);
    e.dataTransfer.setData('text/plain', taskId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, columnKey: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverColumnKey !== columnKey) {
      setDragOverColumnKey(columnKey);
    }
  };

  const handleDrop = (e: React.DragEvent, targetAssigneeName: string) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain') || draggedTaskId;
    setDragOverColumnKey(null);
    setDraggedTaskId(null);
    if (taskId) {
      onMoveTaskToUser(taskId, targetAssigneeName);
    }
  };

  const totalActiveHoursAcrossTeam = Array.from(workloadByMemberId.values()).reduce(
    (sum, w) => sum + w.activeEstimatedHours,
    0
  );
  const overloadedUsersCount = Array.from(workloadByMemberId.values()).filter((w) => w.isOverloaded).length;

  return (
    <div className="space-y-4">
      {hideHeader ? (
        <section
          aria-label="Team board status filters"
          className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 transition-colors"
        >
          <div
            role="group"
            aria-label="Filter team board by status"
            className="flex flex-wrap items-center gap-1.5"
          >
            {FILTER_OPTIONS.map((option) => {
              const isActive = statusFilter === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setStatusFilter(option)}
                  aria-pressed={isActive}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-indigo-600 text-white'
                      : 'bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]'
                  }`}
                >
                  <span>{option}</span>
                  <span
                    className={`text-[11px] font-mono tabular-nums ${
                      isActive ? 'text-indigo-100' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {statusCounts[option]}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="text-xs text-[var(--text-muted)]">
            {totalActiveHoursAcrossTeam}h active ·{' '}
            {overloadedUsersCount > 0 ? (
              <span className="font-semibold text-amber-700 dark:text-amber-300">
                {overloadedUsersCount} {overloadedUsersCount === 1 ? 'member' : 'members'} &gt;25h workload
              </span>
            ) : (
              'all members within 25h target'
            )}
          </p>
        </section>
      ) : (
        <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
              <Users className="w-4 h-4" aria-hidden="true" />
              <span>Team Workload View · Drag &amp; Drop Assignment</span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-[var(--text-primary)] font-display">
              Team Board (User Kanban)
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-muted)]">
              Rebalance active sprint tasks across Harshith, Jiya, Ramya, and Vignesh G ({totalActiveHoursAcrossTeam}h
              active ·{' '}
              {overloadedUsersCount > 0 ? (
                <span className="font-semibold text-amber-700 dark:text-amber-300">
                  {overloadedUsersCount} {overloadedUsersCount === 1 ? 'member' : 'members'} &gt;25h workload
                </span>
              ) : (
                'all members within 25h target'
              )}
              ).
            </p>
          </div>

          {/* Status Filter Pills */}
          <div
            role="group"
            aria-label="Filter team board by status"
            className="flex flex-wrap items-center gap-1.5"
          >
            {FILTER_OPTIONS.map((option) => {
              const isActive = statusFilter === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setStatusFilter(option)}
                  aria-pressed={isActive}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-indigo-600 text-white'
                      : 'bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]'
                  }`}
                >
                  <span>{option}</span>
                  <span
                    className={`text-[11px] font-mono tabular-nums ${
                      isActive ? 'text-indigo-100' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {statusCounts[option]}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Columns Grid */}
      <div
        className={`grid grid-cols-1 md:grid-cols-2 ${
          visibleMembers.length === 1
            ? 'xl:grid-cols-1 max-w-md'
            : hasAnyUnassignedAllTasks
            ? 'xl:grid-cols-5'
            : 'xl:grid-cols-4'
        } gap-4 items-start`}
      >
        {visibleMembers.map((member) => {
          const columnTasks = tasksByColumn.map.get(member.id) ?? [];
          const workload = workloadByMemberId.get(member.id) ?? {
            activeTaskCount: 0,
            activeEstimatedHours: 0,
            isOverloaded: false,
          };
          const isDropTarget = dragOverColumnKey === member.id;

          return (
            <section
              key={member.id}
              aria-label={`${member.name} workload column`}
              onDragOver={(e) => handleDragOver(e, member.id)}
              onDragLeave={() => {
                if (dragOverColumnKey === member.id) setDragOverColumnKey(null);
              }}
              onDrop={(e) => handleDrop(e, member.name)}
              className={`rounded-xl border p-3.5 transition-all min-h-[380px] flex flex-col ${
                isDropTarget
                  ? 'bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-400 dark:border-indigo-500 ring-2 ring-indigo-500/20'
                  : 'bg-slate-100/70 dark:bg-slate-900/70 border-[var(--border-subtle)]'
              }`}
            >
              {/* User Column Header */}
              <div className="pb-3 mb-3 border-b border-[var(--border-subtle)] space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      aria-hidden="true"
                      className={`w-9 h-9 rounded-full inline-flex shrink-0 items-center justify-center text-xs font-bold border select-none ${
                        workload.isOverloaded
                          ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                          : 'bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
                      }`}
                    >
                      {member.initials}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-[var(--text-primary)] font-display truncate">
                        {member.name}
                      </h3>
                      <p className="text-[11px] text-[var(--text-muted)] truncate">{member.role}</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] tabular-nums">
                    {workload.activeTaskCount} active
                  </span>

                  <span
                    data-testid={`user-hours-${member.id}`}
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-mono font-semibold tabular-nums ${
                      workload.isOverloaded
                        ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                        : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                    }`}
                  >
                    {workload.isOverloaded ? (
                      <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
                    ) : (
                      <Clock className="w-3 h-3 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                    )}
                    <span>{workload.activeEstimatedHours}h active</span>
                  </span>
                </div>
              </div>

              {/* Task Cards Stack */}
              <div className="flex-1 space-y-3">
                {columnTasks.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-[var(--border-muted)] bg-white/50 dark:bg-slate-900/40 p-5 text-center text-xs text-[var(--text-muted)]">
                    {statusFilter === 'All'
                      ? 'Drop a task here to assign'
                      : `No "${statusFilter}" tasks for ${member.name.split(' ')[0]}`}
                  </div>
                ) : (
                  columnTasks.map((task) => {
                    const cardStatus = toBoardStatus(task.status);
                    return (
                      <article
                        key={task.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, task.id)}
                        onDragEnd={() => {
                          setDraggedTaskId(null);
                          setDragOverColumnKey(null);
                        }}
                        className={`bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] cursor-grab active:cursor-grabbing transition-all hover:border-[var(--border-muted)] ${
                          draggedTaskId === task.id ? 'opacity-55 scale-[0.99]' : 'opacity-100'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <GripVertical
                              className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0"
                              aria-hidden="true"
                            />
                            <span className="text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
                              {task.id}
                            </span>
                            {task.status === 'Blocked' && (
                              <span className="inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-semibold bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800/70">
                                Blocked
                              </span>
                            )}
                          </div>
                          <PriorityTag priority={task.priority} />
                        </div>

                        <h4 className="mt-2 text-sm font-semibold text-[var(--text-primary)] leading-snug">
                          {task.title}
                        </h4>

                        {task.description && (
                          <p className="mt-1 text-xs text-[var(--text-muted)] line-clamp-2 leading-relaxed">
                            {task.description}
                          </p>
                        )}

                        <div className="mt-3 pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
                          <span className="text-xs font-mono font-medium text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
                            {task.estimatedHours}h est.
                          </span>

                          <div className="flex items-center gap-1.5">
                            <select
                              aria-label={`Status for ${task.title}`}
                              value={cardStatus}
                              onChange={(e) =>
                                onStatusChange(task.id, fromBoardStatus(e.target.value as BoardCardStatus))
                              }
                              className={`rounded-md border px-2 py-1 text-[11px] font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/30 cursor-pointer ${
                                cardStatus === 'Done'
                                  ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                                  : cardStatus === 'Review'
                                  ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300'
                                  : cardStatus === 'In Progress'
                                  ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200 dark:border-indigo-800 text-indigo-800 dark:text-indigo-300'
                                  : 'bg-[var(--bg-surface-subtle)] border-[var(--border-muted)] text-[var(--text-secondary)]'
                              }`}
                            >
                              {CARD_STATUS_OPTIONS.map((opt) => (
                                <option
                                  key={opt}
                                  value={opt}
                                  className="bg-[var(--bg-surface)] text-[var(--text-primary)]"
                                >
                                  {opt}
                                </option>
                              ))}
                            </select>

                            <button
                              type="button"
                              onClick={() => onEditTask(task)}
                              aria-label={`Edit '${task.title}'`}
                              title="Edit task details"
                              className="p-1 rounded-md text-[var(--text-muted)] hover:text-indigo-600 dark:hover:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>

              {/* Column Quick Action */}
              <button
                type="button"
                onClick={() => onAssignTaskToUser(member.id)}
                className="mt-3 w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-[var(--border-muted)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Assign Task</span>
              </button>
            </section>
          );
        })}

        {/* Optional Unassigned Column */}
        {hasAnyUnassignedAllTasks && (
          <section
            aria-label="Unassigned workload column"
            onDragOver={(e) => handleDragOver(e, 'unassigned')}
            onDragLeave={() => {
              if (dragOverColumnKey === 'unassigned') setDragOverColumnKey(null);
            }}
            onDrop={(e) => handleDrop(e, 'Unassigned')}
            className={`rounded-xl border p-3.5 transition-all min-h-[380px] flex flex-col ${
              dragOverColumnKey === 'unassigned'
                ? 'bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-400 dark:border-indigo-500 ring-2 ring-indigo-500/20'
                : 'bg-slate-100/70 dark:bg-slate-900/70 border-[var(--border-subtle)]'
            }`}
          >
            <div className="pb-3 mb-3 border-b border-[var(--border-subtle)] space-y-2">
              <div className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="w-9 h-9 rounded-full inline-flex shrink-0 items-center justify-center text-xs font-bold border bg-[var(--bg-surface)] text-[var(--text-muted)] border-[var(--border-muted)] select-none"
                >
                  --
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-[var(--text-primary)] font-display">Unassigned</h3>
                  <p className="text-[11px] text-[var(--text-muted)]">Needs owner assignment</p>
                </div>
              </div>
              <span className="inline-flex items-center rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] tabular-nums">
                {tasksByColumn.unassigned.length} shown
              </span>
            </div>

            <div className="flex-1 space-y-3">
              {tasksByColumn.unassigned.map((task) => {
                const cardStatus = toBoardStatus(task.status);
                return (
                  <article
                    key={task.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, task.id)}
                    onDragEnd={() => {
                      setDraggedTaskId(null);
                      setDragOverColumnKey(null);
                    }}
                    className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] cursor-grab active:cursor-grabbing"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono text-[var(--text-muted)]">{task.id}</span>
                      <PriorityTag priority={task.priority} />
                    </div>
                    <h4 className="mt-2 text-sm font-semibold text-[var(--text-primary)] leading-snug">
                      {task.title}
                    </h4>
                    {task.description && (
                      <p className="mt-1 text-xs text-[var(--text-muted)] line-clamp-2">{task.description}</p>
                    )}
                    <div className="mt-3 pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
                      <span className="text-xs font-mono text-[var(--text-secondary)]">
                        {task.estimatedHours}h est.
                      </span>
                      <select
                        aria-label={`Status for ${task.title}`}
                        value={cardStatus}
                        onChange={(e) =>
                          onStatusChange(task.id, fromBoardStatus(e.target.value as BoardCardStatus))
                        }
                        className="rounded-md border border-[var(--border-muted)] bg-[var(--bg-surface-subtle)] px-2 py-1 text-[11px] font-semibold text-[var(--text-secondary)]"
                      >
                        {CARD_STATUS_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
