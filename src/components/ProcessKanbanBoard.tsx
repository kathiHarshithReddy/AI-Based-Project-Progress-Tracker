import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Clock,
  GripVertical,
  Pencil,
  Plus,
} from 'lucide-react';
import {
  ProcessStage,
  Task,
  TaskPriority,
  TaskStatus,
  TeamMember,
} from '../types/project';
import {
  computeProcessStageStats,
  fromProcessStage,
  PROCESS_STAGES,
  resolveMemberMatch,
  toProcessStage,
} from '../utils/projectLogic';
import { PriorityTag } from './StatusBadge';

interface ProcessKanbanBoardProps {
  tasks: Task[];
  allTasks?: Task[];
  members: TeamMember[];
  assigneeFilter: string;
  priorityFilter: 'ALL' | TaskPriority;
  onAssigneeFilterChange: (assigneeId: string) => void;
  onPriorityFilterChange: (priority: 'ALL' | TaskPriority) => void;
  onUpdateTaskStatus: (taskId: string, newStatus: TaskStatus) => void;
  onMoveTaskToUser: (taskId: string, newAssignee: string) => void;
  onAddTaskForStage: (stageStatus: TaskStatus) => void;
  onEditTask: (task: Task) => void;
}

const STAGE_ACCENTS: Record<ProcessStage, { dot: string; headerAccent: string }> = {
  'To Do': {
    dot: 'bg-slate-400 dark:bg-slate-500',
    headerAccent: 'border-t-2 border-t-slate-300 dark:border-t-slate-600',
  },
  'In Progress': {
    dot: 'bg-indigo-600 dark:bg-indigo-400',
    headerAccent: 'border-t-2 border-t-indigo-500 dark:border-t-indigo-400',
  },
  Review: {
    dot: 'bg-amber-500 dark:bg-amber-400',
    headerAccent: 'border-t-2 border-t-amber-500 dark:border-t-amber-400',
  },
  Done: {
    dot: 'bg-emerald-600 dark:bg-emerald-400',
    headerAccent: 'border-t-2 border-t-emerald-500 dark:border-t-emerald-400',
  },
};

const PRIORITY_OPTIONS: Array<'ALL' | TaskPriority> = ['ALL', 'Critical', 'Urgent', 'High', 'Medium', 'Low'];

export function ProcessKanbanBoard({
  tasks,
  allTasks,
  members,
  assigneeFilter,
  priorityFilter,
  onAssigneeFilterChange,
  onPriorityFilterChange,
  onUpdateTaskStatus,
  onMoveTaskToUser,
  onAddTaskForStage,
  onEditTask,
}: ProcessKanbanBoardProps) {
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<ProcessStage | null>(null);

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      if (assigneeFilter !== 'ALL') {
        const matched =
          resolveMemberMatch(task.assigneeId, members) ??
          (task.assignee ? resolveMemberMatch(task.assignee, members) : undefined);
        if (matched?.id !== assigneeFilter) return false;
      }
      if (priorityFilter !== 'ALL' && task.priority !== priorityFilter) {
        return false;
      }
      return true;
    });
  }, [tasks, members, assigneeFilter, priorityFilter]);

  const stageMap = useMemo(() => {
    const map = new Map<ProcessStage, Task[]>();
    for (const stage of PROCESS_STAGES) {
      map.set(stage, []);
    }
    for (const task of filteredTasks) {
      map.get(toProcessStage(task.status))?.push(task);
    }
    return map;
  }, [filteredTasks]);

  const stageStatsSource = allTasks ?? tasks;

  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    setDraggedTaskId(taskId);
    e.dataTransfer.setData('text/plain', taskId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, stage: ProcessStage) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverStage !== stage) {
      setDragOverStage(stage);
    }
  };

  const handleDrop = (e: React.DragEvent, targetStage: ProcessStage) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain') || draggedTaskId;
    setDragOverStage(null);
    setDraggedTaskId(null);
    if (taskId) {
      onUpdateTaskStatus(taskId, fromProcessStage(targetStage));
    }
  };

  return (
    <div className="space-y-4">
      {/* Process Filter Controls */}
      <section
        aria-label="Process board filters"
        className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 transition-colors"
      >
        <div
          role="group"
          aria-label="Filter process board by member"
          className="flex flex-wrap items-center gap-1.5"
        >
          <button
            type="button"
            onClick={() => onAssigneeFilterChange('ALL')}
            aria-pressed={assigneeFilter === 'ALL'}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              assigneeFilter === 'ALL'
                ? 'bg-indigo-600 text-white'
                : 'bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]'
            }`}
          >
            All Members
          </button>
          {members.map((member) => {
            const isActive = assigneeFilter === member.id;
            return (
              <button
                key={member.id}
                type="button"
                onClick={() => onAssigneeFilterChange(member.id)}
                aria-pressed={isActive}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-indigo-600 text-white'
                    : 'bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]'
                }`}
              >
                <span>{member.name}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <select
            aria-label="Filter process board by assignee"
            value={assigneeFilter}
            onChange={(e) => onAssigneeFilterChange(e.target.value)}
            className="rounded-lg border border-[var(--border-muted)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
          >
            <option value="ALL">All Members</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter process board by priority"
            value={priorityFilter}
            onChange={(e) => onPriorityFilterChange(e.target.value as 'ALL' | TaskPriority)}
            className="rounded-lg border border-[var(--border-muted)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
          >
            {PRIORITY_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt === 'ALL' ? 'All Priorities' : opt}
              </option>
            ))}
          </select>

          {(assigneeFilter !== 'ALL' || priorityFilter !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                onAssigneeFilterChange('ALL');
                onPriorityFilterChange('ALL');
              }}
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline underline-offset-2 cursor-pointer whitespace-nowrap"
            >
              Reset Filters
            </button>
          )}
        </div>
      </section>

      {/* Four Horizontal Workflow Columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
        {PROCESS_STAGES.map((stage) => {
          const columnTasks = stageMap.get(stage) ?? [];
          const stats = computeProcessStageStats(stageStatsSource, stage);
          const filteredHours = Math.round(
            columnTasks.reduce((sum, t) => sum + Math.max(0, t.estimatedHours), 0)
          );
          const isDropTarget = dragOverStage === stage;
          const accent = STAGE_ACCENTS[stage];

          return (
            <section
              key={stage}
              aria-label={`${stage} process column`}
              onDragOver={(e) => handleDragOver(e, stage)}
              onDragLeave={() => {
                if (dragOverStage === stage) setDragOverStage(null);
              }}
              onDrop={(e) => handleDrop(e, stage)}
              className={`rounded-xl border p-3.5 transition-all min-h-[400px] flex flex-col ${accent.headerAccent} ${
                isDropTarget
                  ? 'bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-400 dark:border-indigo-500 ring-2 ring-indigo-500/20'
                  : 'bg-slate-100/70 dark:bg-slate-900/70 border-[var(--border-subtle)]'
              }`}
            >
              {/* Column Header */}
              <div className="pb-3 mb-3 border-b border-[var(--border-subtle)] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`w-2 h-2 rounded-full shrink-0 ${accent.dot}`} aria-hidden="true" />
                    <h3 className="text-sm font-semibold text-[var(--text-primary)] font-display truncate">
                      {stage}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => onAddTaskForStage(fromProcessStage(stage))}
                    aria-label={`Add task to ${stage}`}
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--border-muted)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 transition-colors cursor-pointer shrink-0"
                  >
                    <Plus className="w-3 h-3" aria-hidden="true" />
                    <span>Add</span>
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span
                    data-testid={`stage-wip-${stage.toLowerCase().replace(/\s+/g, '-')}`}
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-mono font-semibold tabular-nums ${
                      stats.isOverWipLimit
                        ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                        : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                    }`}
                  >
                    {stats.isOverWipLimit && (
                      <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
                    )}
                    {stats.wipLimit !== null ? (
                      <span>
                        {stats.count}/{stats.wipLimit} WIP
                      </span>
                    ) : (
                      <span>
                        {columnTasks.length} {columnTasks.length === 1 ? 'task' : 'tasks'}
                      </span>
                    )}
                  </span>

                  <span className="inline-flex items-center gap-1 text-[11px] font-mono font-medium text-[var(--text-muted)] tabular-nums">
                    <Clock className="w-3 h-3" aria-hidden="true" />
                    <span>{filteredHours}h</span>
                  </span>
                </div>
              </div>

              {/* Cards Stack */}
              <div className="flex-1 space-y-3">
                {columnTasks.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-[var(--border-muted)] bg-white/50 dark:bg-slate-900/40 p-5 text-center text-xs text-[var(--text-muted)]">
                    Drop a task here to move to {stage}
                  </div>
                ) : (
                  columnTasks.map((task) => {
                    const matchedMember =
                      resolveMemberMatch(task.assigneeId, members) ??
                      (task.assignee ? resolveMemberMatch(task.assignee, members) : undefined);

                    return (
                      <article
                        key={task.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, task.id)}
                        onDragEnd={() => {
                          setDraggedTaskId(null);
                          setDragOverStage(null);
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
                          <div className="flex items-center gap-1.5 min-w-0 flex-1">
                            <span
                              aria-hidden="true"
                              className="w-6 h-6 rounded-full inline-flex shrink-0 items-center justify-center text-[10px] font-bold bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 select-none"
                            >
                              {matchedMember?.initials ?? '--'}
                            </span>
                            <select
                              aria-label={`Assignee for ${task.title}`}
                              value={matchedMember?.name ?? 'Unassigned'}
                              onChange={(e) => onMoveTaskToUser(task.id, e.target.value)}
                              className="min-w-0 flex-1 rounded-md border border-[var(--border-muted)] bg-[var(--bg-surface-subtle)] px-2 py-1 text-[11px] font-medium text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500/30 cursor-pointer truncate"
                            >
                              {members.map((m) => (
                                <option
                                  key={m.id}
                                  value={m.name}
                                  className="bg-[var(--bg-surface)] text-[var(--text-primary)]"
                                >
                                  {m.name}
                                </option>
                              ))}
                              <option
                                value="Unassigned"
                                className="bg-[var(--bg-surface)] text-[var(--text-primary)]"
                              >
                                Unassigned
                              </option>
                            </select>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <span className="rounded-md bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] px-1.5 py-0.5 text-[11px] font-mono font-medium text-[var(--text-secondary)] tabular-nums">
                              {task.estimatedHours}h
                            </span>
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
            </section>
          );
        })}
      </div>
    </div>
  );
}
