import { AlertTriangle, CheckSquare, Gauge, Layers } from 'lucide-react';
import { KPIData } from '../types/project';

interface KPISummaryStripProps {
  kpis: KPIData;
}

export function KPISummaryStrip({ kpis }: KPISummaryStripProps) {
  return (
    <section aria-label="Project Key Performance Indicators" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 flex flex-col justify-between transition-colors">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[var(--text-muted)]">Overall Project Completion</span>
          <CheckSquare className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" aria-hidden="true" />
        </div>
        <div className="mt-3 flex items-baseline justify-between gap-2">
          <span className="text-3xl font-bold tracking-tight text-[var(--text-primary)] font-display tabular-nums">
            {kpis.overallCompletionPct}%
          </span>
          <span className="text-xs text-[var(--text-muted)] font-mono tabular-nums">
            {kpis.completedTasks}/{kpis.totalTasks} done
          </span>
        </div>
        <div className="mt-3 h-1.5 w-full rounded-full bg-[var(--bg-surface-subtle)] overflow-hidden" aria-hidden="true">
          <div
            className="h-full rounded-full bg-indigo-600 dark:bg-indigo-500 transition-all duration-300"
            style={{ width: `${Math.min(100, Math.max(0, kpis.overallCompletionPct))}%` }}
          />
        </div>
      </div>

      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 flex flex-col justify-between transition-colors">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[var(--text-muted)]">Total Sprint Tasks</span>
          <Layers className="w-4 h-4 text-[var(--text-muted)] shrink-0" aria-hidden="true" />
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-3xl font-bold tracking-tight text-[var(--text-primary)] font-display tabular-nums">
            {kpis.totalTasks}
          </span>
          <span className="text-xs text-[var(--text-muted)]">deliverables</span>
        </div>
        <p className="mt-3 text-xs text-[var(--text-muted)] tabular-nums">
          {kpis.inProgressTasks} in progress · {kpis.totalTasks - kpis.completedTasks - kpis.inProgressTasks - kpis.blockedTasks} queued
        </p>
      </div>

      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 flex flex-col justify-between transition-colors">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[var(--text-muted)]">Overdue &amp; At-Risk Tasks</span>
          <AlertTriangle
            className={`w-4 h-4 shrink-0 ${
              kpis.overdueOrAtRiskCount > 0
                ? 'text-red-600 dark:text-red-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
            aria-hidden="true"
          />
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span
            className={`text-3xl font-bold tracking-tight font-display tabular-nums ${
              kpis.overdueOrAtRiskCount > 0 ? 'text-red-600 dark:text-red-400' : 'text-[var(--text-primary)]'
            }`}
          >
            {kpis.overdueOrAtRiskCount}
          </span>
          <span className="text-xs text-[var(--text-muted)]">require attention</span>
        </div>
        <p className="mt-3 text-xs text-[var(--text-muted)] tabular-nums">
          {kpis.overdueCount} overdue · {kpis.dueSoonCount} due within 48h · {kpis.blockedTasks} blocked
        </p>
      </div>

      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 flex flex-col justify-between transition-colors">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[var(--text-muted)]">Active Team Velocity</span>
          <Gauge className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-3xl font-bold tracking-tight text-[var(--text-primary)] font-display tabular-nums">
            {kpis.activeVelocityHours}h
          </span>
          <span className="text-xs text-[var(--text-muted)] font-mono tabular-nums">
            / {kpis.totalEstimatedHours}h est.
          </span>
        </div>
        <p className="mt-3 text-xs text-[var(--text-muted)] tabular-nums">
          {Math.max(0, kpis.totalEstimatedHours - kpis.activeVelocityHours)}h remaining across 3 engineers
        </p>
      </div>
    </section>
  );
}
