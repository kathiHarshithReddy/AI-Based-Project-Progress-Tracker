import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Task, TaskFormData, TaskPriority, TaskStatus, TeamMember } from '../types/project';
import { formatLocalISODate } from '../data/demoData';
import { getTaskTemplateById, TASK_TEMPLATES } from '../utils/projectLogic';

interface TaskModalProps {
  isOpen: boolean;
  editingTask: Task | null;
  defaultAssigneeId?: string | null;
  defaultStatus?: TaskStatus | null;
  team: TeamMember[];
  onClose: () => void;
  onSave: (data: TaskFormData, existingTaskId?: string) => void;
}

const STATUSES: TaskStatus[] = ['To Do', 'In Progress', 'Review', 'Blocked', 'Completed'];
const PRIORITIES: TaskPriority[] = ['Critical', 'Urgent', 'High', 'Medium', 'Low'];

export function TaskModal({
  isOpen,
  editingTask,
  defaultAssigneeId = null,
  defaultStatus = null,
  team,
  onClose,
  onSave,
}: TaskModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assigneeId, setAssigneeId] = useState(team[0]?.id ?? 'harshith');
  const [status, setStatus] = useState<TaskStatus>('To Do');
  const [priority, setPriority] = useState<TaskPriority>('High');
  const [deadline, setDeadline] = useState(formatLocalISODate(new Date()));
  const [estimatedHours, setEstimatedHours] = useState('8');
  const [completionPct, setCompletionPct] = useState(0);
  const [blockers, setBlockers] = useState('');
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setSelectedTemplateId('');
    if (editingTask) {
      setTitle(editingTask.title);
      setDescription(editingTask.description);
      setAssigneeId(editingTask.assigneeId);
      setStatus(editingTask.status);
      setPriority(editingTask.priority);
      setDeadline(editingTask.deadline);
      setEstimatedHours(String(editingTask.estimatedHours));
      setCompletionPct(editingTask.completionPct);
      setBlockers(editingTask.blockers);
    } else {
      const defaultDue = new Date();
      defaultDue.setDate(defaultDue.getDate() + 3);
      const initialStatus = defaultStatus || 'To Do';
      setTitle('');
      setDescription('');
      setAssigneeId(defaultAssigneeId || team[0]?.id || 'harshith');
      setStatus(initialStatus);
      setPriority('High');
      setDeadline(formatLocalISODate(defaultDue));
      setEstimatedHours('8');
      setCompletionPct(initialStatus === 'Completed' || initialStatus === 'Done' ? 100 : 0);
      setBlockers('');
    }
  }, [isOpen, editingTask, defaultAssigneeId, defaultStatus, team]);

  if (!isOpen) return null;

  const activeTemplate = selectedTemplateId ? getTaskTemplateById(selectedTemplateId) : undefined;

  const handleTemplateChange = (templateId: string) => {
    setSelectedTemplateId(templateId);
    if (!templateId) return;
    const template = getTaskTemplateById(templateId);
    if (!template) return;

    setDescription(template.description);
    setEstimatedHours(String(template.estimatedHours));
    setPriority(template.priority);
    setStatus(template.status);
    setCompletionPct(0);
    setError('');
  };

  const handleStatusChange = (nextStatus: TaskStatus) => {
    setStatus(nextStatus);
    if (nextStatus === 'Completed') {
      setCompletionPct(100);
    } else if (completionPct === 100) {
      setCompletionPct(75);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const parsedHours = Number(estimatedHours);

    if (!trimmedTitle) {
      setError('Task title is required.');
      return;
    }
    if (!deadline) {
      setError('Deadline date is required.');
      return;
    }
    if (!Number.isFinite(parsedHours) || parsedHours <= 0) {
      setError('Estimated hours must be greater than 0.');
      return;
    }

    const matchedMember = team.find((m) => m.id === assigneeId);

    onSave(
      {
        title: trimmedTitle,
        description: description.trim(),
        assigneeId,
        assignee: matchedMember?.name ?? 'Unassigned',
        status,
        priority,
        deadline,
        estimatedHours: parsedHours,
        completionPct: status === 'Completed' ? 100 : completionPct,
        blockers: blockers.trim(),
      },
      editingTask?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-[1px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
    >
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl shadow-lg w-full max-w-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-subtle)]">
          <div>
            <h2 id="task-modal-title" className="text-lg font-semibold text-[var(--text-primary)] font-display">
              {editingTask ? `Edit Task ${editingTask.id}` : 'Create New Task'}
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Enterprise AI Workflow Automation · Sudoboat
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close task dialog"
            className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/70 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:text-red-300"
            >
              {error}
            </div>
          )}

          {!editingTask && (
            <div className="rounded-lg bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] px-3.5 py-3">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label htmlFor="task-template" className="text-xs font-semibold text-[var(--text-secondary)]">
                  Task Templates
                </label>
                {activeTemplate && (
                  <span className="text-[11px] font-medium text-[var(--accent-text)] tabular-nums">
                    Auto-filled · {activeTemplate.estimatedHours}h · {activeTemplate.priority}
                  </span>
                )}
              </div>
              <select
                id="task-template"
                aria-label="Task Templates"
                value={selectedTemplateId}
                onChange={(e) => handleTemplateChange(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-muted)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              >
                <option value="">None (start from scratch)</option>
                {TASK_TEMPLATES.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    {tpl.label} ({tpl.estimatedHours}h · {tpl.priority})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label htmlFor="task-title" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Task Title <span className="text-red-600 dark:text-red-400">*</span>
            </label>
            <input
              id="task-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={activeTemplate?.titlePlaceholder ?? 'e.g., Implement Retry Dead-Letter Queue'}
              className="w-full rounded-lg border border-[var(--border-muted)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
          </div>

          <div>
            <label htmlFor="task-description" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Description
            </label>
            <textarea
              id="task-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Scope, acceptance criteria, or technical context..."
              className="w-full rounded-lg border border-[var(--border-muted)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="task-assignee" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Assignee
              </label>
              <select
                id="task-assignee"
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-muted)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              >
                {team.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name} ({member.usn})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="task-priority" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Priority
              </label>
              <select
                id="task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full rounded-lg border border-[var(--border-muted)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="task-status" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Status
              </label>
              <select
                id="task-status"
                value={status}
                onChange={(e) => handleStatusChange(e.target.value as TaskStatus)}
                className="w-full rounded-lg border border-[var(--border-muted)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="task-deadline" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Deadline Date <span className="text-red-600 dark:text-red-400">*</span>
              </label>
              <input
                id="task-deadline"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-muted)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              />
            </div>

            <div>
              <label htmlFor="task-hours" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Est. Hours <span className="text-red-600 dark:text-red-400">*</span>
              </label>
              <input
                id="task-hours"
                type="number"
                min="1"
                max="200"
                step="1"
                value={estimatedHours}
                onChange={(e) => setEstimatedHours(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-muted)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="task-completion" className="text-xs font-medium text-[var(--text-secondary)]">
                Completion Progress
              </label>
              <span className="text-xs font-mono font-semibold text-[var(--accent-text)] tabular-nums">
                {completionPct}%
              </span>
            </div>
            <input
              id="task-completion"
              type="range"
              min="0"
              max="100"
              step="5"
              value={completionPct}
              onChange={(e) => setCompletionPct(Number(e.target.value))}
              className="w-full accent-indigo-600 dark:accent-indigo-400"
            />
          </div>

          <div>
            <label htmlFor="task-blockers" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Blockers / Dependencies / Notes
            </label>
            <textarea
              id="task-blockers"
              rows={2}
              value={blockers}
              onChange={(e) => setBlockers(e.target.value)}
              placeholder="Any API dependency, review wait, or risk notes..."
              className="w-full rounded-lg border border-[var(--border-muted)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-[var(--border-muted)] bg-[var(--bg-surface)] text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] transition-colors whitespace-nowrap cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-indigo-600 text-sm font-medium text-white hover:bg-indigo-700 transition-colors whitespace-nowrap cursor-pointer"
            >
              {editingTask ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
