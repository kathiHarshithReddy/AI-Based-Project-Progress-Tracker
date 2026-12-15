import { AlertCircle, AlertTriangle, CheckCircle2, Circle, Clock, Flame } from 'lucide-react';
import { TaskPriority, TaskStatus } from '../types/project';
import { getDeadlineStatus } from '../utils/projectLogic';

export function StatusTag({ status }: { status: TaskStatus }) {
  switch (status) {
    case 'Completed':
    case 'Done':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70 whitespace-nowrap shrink-0">
          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
          Completed
        </span>
      );
    case 'In Progress':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 text-xs font-medium text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/70 whitespace-nowrap shrink-0">
          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
          In Progress
        </span>
      );
    case 'Blocked':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md bg-red-50 dark:bg-red-950/50 px-2 py-0.5 text-xs font-medium text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800/70 whitespace-nowrap shrink-0">
          <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
          Blocked
        </span>
      );
    case 'Review':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-50 dark:bg-amber-950/50 px-2 py-0.5 text-xs font-medium text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/70 whitespace-nowrap shrink-0">
          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
          Review
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 whitespace-nowrap shrink-0">
          <Circle className="w-3.5 h-3.5" aria-hidden="true" />
          To Do
        </span>
      );
  }
}

export function PriorityTag({ priority }: { priority: TaskPriority }) {
  switch (priority) {
    case 'Critical':
      return (
        <span className="inline-flex items-center gap-1 rounded-md bg-red-50 dark:bg-red-950/50 px-2 py-0.5 text-xs font-semibold text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800/70 whitespace-nowrap shrink-0">
          <Flame className="w-3 h-3" aria-hidden="true" />
          Critical
        </span>
      );
    case 'Urgent':
      return (
        <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 dark:bg-rose-950/50 px-2 py-0.5 text-xs font-semibold text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/70 whitespace-nowrap shrink-0">
          <Flame className="w-3 h-3" aria-hidden="true" />
          Urgent
        </span>
      );
    case 'High':
      return (
        <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 dark:bg-amber-950/50 px-2 py-0.5 text-xs font-semibold text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/70 whitespace-nowrap shrink-0">
          <AlertCircle className="w-3 h-3" aria-hidden="true" />
          High
        </span>
      );
    case 'Medium':
      return (
        <span className="inline-flex items-center rounded-md bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 text-xs font-medium text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/70 whitespace-nowrap shrink-0">
          Medium
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 whitespace-nowrap shrink-0">
          Low
        </span>
      );
  }
}

export function DeadlineBadge({ deadline, status }: { deadline: string; status: TaskStatus }) {
  const meta = getDeadlineStatus(deadline, status);

  if (meta.urgency === 'completed') {
    return (
      <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
        Completed
      </span>
    );
  }

  if (meta.urgency === 'overdue') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-red-50 dark:bg-red-950/50 px-2 py-0.5 text-xs font-semibold text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800/70 whitespace-nowrap">
        <AlertTriangle className="w-3 h-3" aria-hidden="true" />
        {meta.label}
      </span>
    );
  }

  if (meta.urgency === 'due-soon') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 dark:bg-amber-950/50 px-2 py-0.5 text-xs font-semibold text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/70 whitespace-nowrap">
        <Clock className="w-3 h-3" aria-hidden="true" />
        {meta.label}
      </span>
    );
  }

  return (
    <span className="text-xs font-medium text-slate-600 dark:text-slate-400 whitespace-nowrap">
      {meta.label}
    </span>
  );
}
