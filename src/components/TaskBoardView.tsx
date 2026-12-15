import React, { useState } from 'react';
import { AlertCircle, ChevronLeft, ChevronRight, Pencil } from 'lucide-react';
import { Task, TaskStatus, TeamMember } from '../types/project';
import { DeadlineBadge, PriorityTag } from './StatusBadge';
import { TeamAvatar } from './TeamAvatar';

interface TaskBoardViewProps {
  tasks: Task[];
  team: TeamMember[];
  onEdit: (task: Task) => void;
  onStatusChange: (taskId: string, status: TaskStatus) => void;
}

const COLUMNS: TaskStatus[] = ['To Do', 'In Progress', 'Blocked', 'Completed'];

export function TaskBoardView({ tasks, team, onEdit, onStatusChange }: TaskBoardViewProps) {
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<TaskStatus | null>(null);

  const memberMap = new Map(team.map((m) => [m.id, m]));

  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    setDraggedTaskId(taskId);
    e.dataTransfer.setData('text/plain', taskId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, column: TaskStatus) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverColumn !== column) {
      setDragOverColumn(column);
    }
  };

  const handleDrop = (e: React.DragEvent, targetColumn: TaskStatus) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain') || draggedTaskId;
    setDragOverColumn(null);
    setDraggedTaskId(null);
    if (taskId) {
      onStatusChange(taskId, targetColumn);
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
      {COLUMNS.map((column, colIdx) => {
        const columnTasks = tasks.filter((t) =>
          column === 'In Progress' ? t.status === 'In Progress' || t.status === 'Review' : t.status === column
        );
        const isDropTarget = dragOverColumn === column;

        return (
          <section
            key={column}
            aria-label={`${column} column`}
            onDragOver={(e) => handleDragOver(e, column)}
            onDragLeave={() => setDragOverColumn(null)}
            onDrop={(e) => handleDrop(e, column)}
            className={`rounded-xl border p-3.5 transition-colors min-h-[320px] ${
              isDropTarget
                ? 'bg-indigo-50/60 dark:bg-indigo-950/40 border-indigo-300 dark:border-indigo-700'
                : 'bg-slate-100/70 dark:bg-slate-900/70 border-[var(--border-subtle)]'
            }`}
          >
            <div className="flex items-center justify-between px-1 pb-3 border-b border-[var(--border-subtle)] mb-3">
              <h3 className="text-xs font-semibold text-[var(--text-primary)] tracking-wide font-display">
                {column}
              </h3>
              <span className="text-xs font-mono font-medium text-[var(--text-muted)] tabular-nums">
                {columnTasks.length}
              </span>
            </div>

            {columnTasks.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[var(--border-muted)] bg-white/50 dark:bg-slate-900/40 p-5 text-center text-xs text-[var(--text-muted)]">
                Drop task here or move via card controls
              </div>
            ) : (
              <div className="space-y-3">
                {columnTasks.map((task) => {
                  const member = memberMap.get(task.assigneeId);
                  const prevCol = colIdx > 0 ? COLUMNS[colIdx - 1] : null;
                  const nextCol = colIdx < COLUMNS.length - 1 ? COLUMNS[colIdx + 1] : null;

                  return (
                    <article
                      key={task.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, task.id)}
                      onDragEnd={() => {
                        setDraggedTaskId(null);
                        setDragOverColumn(null);
                      }}
                      className={`bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] cursor-grab active:cursor-grabbing transition-opacity ${
                        draggedTaskId === task.id ? 'opacity-60' : 'opacity-100'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-[11px] font-mono text-[var(--text-muted)] tabular-nums whitespace-nowrap shrink-0">
                          <span>{task.id}</span>
                          <span aria-hidden="true">·</span>
                          <span>{task.estimatedHours}h</span>
                          <span aria-hidden="true">·</span>
                          <span>{task.completionPct}%</span>
                        </div>
                        <PriorityTag priority={task.priority} />
                      </div>

                      <h4 className="mt-2 text-sm font-semibold text-[var(--text-primary)] leading-snug">
                        {task.title}
                      </h4>

                      {task.blockers && (
                        <div className="mt-2 flex items-start gap-1.5 text-[11px] text-red-700 dark:text-red-300 bg-red-50/70 dark:bg-red-950/40 rounded-md px-2 py-1.5 border border-red-100 dark:border-red-900/60">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                          <span className="line-clamp-2">{task.blockers}</span>
                        </div>
                      )}

                      <div className="mt-3 pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
                        {member ? (
                          <div className="flex items-center gap-2 min-w-0">
                            <TeamAvatar member={member} size="sm" />
                            <span className="text-xs text-[var(--text-secondary)] truncate">
                              {member.name.split(' ')[0]}
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-[var(--text-muted)]">Unassigned</span>
                        )}
                        <DeadlineBadge deadline={task.deadline} status={task.status} />
                      </div>

                      <div className="mt-2.5 pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-1">
                        <div className="flex items-center gap-1">
                          {prevCol && (
                            <button
                              type="button"
                              onClick={() => onStatusChange(task.id, prevCol)}
                              aria-label={`Move '${task.title}' to ${prevCol}`}
                              title={`Move to ${prevCol}`}
                              className="inline-flex items-center gap-0.5 rounded-md border border-[var(--border-muted)] px-1.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                            >
                              <ChevronLeft className="w-3 h-3" aria-hidden="true" />
                              <span className="sr-only sm:not-sr-only">{prevCol}</span>
                            </button>
                          )}
                          {nextCol && (
                            <button
                              type="button"
                              onClick={() => onStatusChange(task.id, nextCol)}
                              aria-label={`Move '${task.title}' to ${nextCol}`}
                              title={`Move to ${nextCol}`}
                              className="inline-flex items-center gap-0.5 rounded-md border border-[var(--border-muted)] px-1.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                            >
                              <span className="sr-only sm:not-sr-only">{nextCol}</span>
                              <ChevronRight className="w-3 h-3" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => onEdit(task)}
                          aria-label={`Edit '${task.title}'`}
                          className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-indigo-600 dark:hover:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
