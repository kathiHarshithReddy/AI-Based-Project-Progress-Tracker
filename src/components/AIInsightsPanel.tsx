import {
  AlertTriangle,
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  ListOrdered,
  RefreshCw,
  Users,
} from 'lucide-react';
import { AIAnalysisResult } from '../types/project';
import { PriorityTag } from './StatusBadge';

interface AIInsightsPanelProps {
  analysis: AIAnalysisResult | null;
  isLoading: boolean;
  error: string | null;
  onRunAnalysis: () => void;
  onApplySuggestion: (suggestionId: string) => void;
}

export function AIInsightsPanel({
  analysis,
  isLoading,
  error,
  onRunAnalysis,
  onApplySuggestion,
}: AIInsightsPanelProps) {
  return (
    <div className="space-y-6">
      <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 transition-colors">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--accent-text)]">
            <BrainCircuit className="w-4 h-4" aria-hidden="true" />
            <span>AI Delay Predictor &amp; Smart Prioritization Engine</span>
          </div>
          <h2 className="mt-1.5 text-xl font-bold text-[var(--text-primary)] font-display text-balance">
            Executive Risk Analysis &amp; Sprint Rebalancing
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)] leading-relaxed">
            Evaluates live task deadlines, blockers, completion velocity, and team capacity using{' '}
            <span className="font-mono text-xs text-[var(--text-primary)]">Gemini AI</span> (with deterministic
            heuristic fallback) to surface bottlenecks and actionable reassignments.
          </p>
        </div>

        <button
          type="button"
          onClick={onRunAnalysis}
          disabled={isLoading}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>{isLoading ? 'Analyzing Sprint State...' : 'Analyze Risks & Prioritize with AI'}</span>
        </button>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 dark:border-red-800/70 bg-red-50 dark:bg-red-950/50 px-5 py-4 text-sm text-red-800 dark:text-red-300"
        >
          {error}
        </div>
      )}

      {isLoading && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" aria-busy="true" aria-label="Loading AI analysis">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-6 animate-pulse space-y-3 ${
                idx === 3 ? 'lg:col-span-2' : ''
              }`}
            >
              <div className="h-4 w-44 rounded bg-slate-200 dark:bg-slate-700" />
              <div className="h-3 w-full rounded bg-slate-100 dark:bg-slate-800" />
              <div className="h-3 w-5/6 rounded bg-slate-100 dark:bg-slate-800" />
              <div className="h-16 w-full rounded bg-slate-100 dark:bg-slate-800 mt-4" />
            </div>
          ))}
        </div>
      )}

      {!isLoading && !analysis && (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-10 text-center transition-colors">
          <BrainCircuit className="w-8 h-8 text-indigo-600 dark:text-indigo-400 mx-auto" aria-hidden="true" />
          <h3 className="mt-3 text-base font-semibold text-[var(--text-primary)] font-display">
            Ready to Inspect Sprint 4 Risks
          </h3>
          <p className="mt-1.5 text-sm text-[var(--text-muted)] max-w-lg mx-auto">
            Click <strong className="text-[var(--text-primary)]">Analyze Risks &amp; Prioritize with AI</strong> to
            generate bottleneck alerts, a ranked top-5 execution queue, and one-click workload rebalancing
            recommendations.
          </p>
        </div>
      )}

      {!isLoading && analysis && (
        <div className="space-y-6" data-testid="ai-executive-action-panel">
          {/* Executive Summary Banner */}
          <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 transition-colors">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                <span className="font-semibold text-[var(--text-primary)]">AI Executive Action Panel</span>
                <span aria-hidden="true">·</span>
                <span>
                  {analysis.source === 'gemini'
                    ? 'Powered by Gemini AI'
                    : 'Heuristic Risk Engine (Local Fallback)'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {new Date(analysis.generatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              {analysis.fallbackReason && (
                <span className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/70 rounded-md px-2 py-0.5">
                  Fallback Active
                </span>
              )}
            </div>
            <p className="mt-3 text-sm text-[var(--text-secondary)] leading-relaxed">{analysis.executiveSummary}</p>
            {analysis.fallbackReason && (
              <p className="mt-2 text-xs text-[var(--text-muted)]">{analysis.fallbackReason}</p>
            )}
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {/* 1. Bottleneck & Delay Alerts */}
            <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 transition-colors">
              <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400" aria-hidden="true" />
                  <h3 className="text-base font-semibold text-[var(--text-primary)] font-display">
                    Bottleneck &amp; Delay Alerts
                  </h3>
                </div>
                <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums">
                  {analysis.bottlenecks.length} flagged
                </span>
              </div>

              {analysis.bottlenecks.length === 0 ? (
                <p className="py-6 text-sm text-[var(--text-muted)]">
                  No critical bottlenecks or schedule threats detected in the current sprint.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--border-subtle)]">
                  {analysis.bottlenecks.map((alert) => (
                    <li key={`${alert.taskId}-${alert.severity}`} className="py-3.5 first:pt-3 last:pb-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] font-mono">
                          <span>{alert.taskId}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-sans text-[var(--text-secondary)] font-medium">
                            {alert.assigneeName}
                          </span>
                        </div>
                        <span
                          className={`rounded-md px-2 py-0.5 text-xs font-semibold border whitespace-nowrap ${
                            alert.severity === 'Critical'
                              ? 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800/70'
                              : alert.severity === 'High'
                              ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/70'
                              : 'bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)] border-[var(--border-muted)]'
                          }`}
                        >
                          {alert.severity} Risk
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">{alert.taskTitle}</p>
                      <p className="mt-1 text-xs text-[var(--text-secondary)] leading-relaxed">
                        {alert.delayRiskReason}
                      </p>
                      {alert.overloadedMemberFlag && (
                        <p className="mt-1.5 text-xs font-medium text-amber-800 dark:text-amber-300">
                          Capacity Flag: {alert.overloadedMemberFlag}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* 2. AI-Recommended Priority Order */}
            <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 transition-colors">
              <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
                <div className="flex items-center gap-2">
                  <ListOrdered className="w-4 h-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                  <h3 className="text-base font-semibold text-[var(--text-primary)] font-display">
                    AI-Recommended Priority Order
                  </h3>
                </div>
                <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums">
                  Top {analysis.priorityQueue.length}
                </span>
              </div>

              <ol className="divide-y divide-[var(--border-subtle)]">
                {analysis.priorityQueue.map((item) => (
                  <li key={`${item.rank}-${item.taskId}`} className="py-3.5 first:pt-3 last:pb-1 flex items-start gap-3">
                    <span className="font-mono text-xs font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800/70 rounded-md w-7 h-7 flex items-center justify-center shrink-0 tabular-nums mt-0.5">
                      0{item.rank}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-mono text-[var(--text-muted)]">
                          {item.taskId} · {item.assigneeName} · Due {item.deadline}
                        </span>
                        <PriorityTag priority={item.priority} />
                      </div>
                      <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">{item.taskTitle}</p>
                      <p className="mt-1 text-xs text-[var(--text-secondary)] leading-relaxed">{item.reasoning}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          </div>

          {/* 3. Workload Rebalancing Suggestions */}
          <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 transition-colors">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                <h3 className="text-base font-semibold text-[var(--text-primary)] font-display">
                  Workload Rebalancing Suggestions
                </h3>
              </div>
              <span className="text-xs text-[var(--text-muted)]">One-click assignment updates</span>
            </div>

            {analysis.rebalancingSuggestions.length === 0 ? (
              <p className="py-6 text-sm text-[var(--text-muted)]">
                Team workload is currently balanced across all active engineers.
              </p>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {analysis.rebalancingSuggestions.map((suggestion) => (
                  <div
                    key={suggestion.id}
                    className="py-4 first:pt-3 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                        <span className="font-mono">{suggestion.taskId}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-[var(--text-primary)]">{suggestion.fromAssigneeName}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                        <span className="font-semibold text-[var(--accent-text)]">{suggestion.toAssigneeName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{suggestion.impactHours}h shifted</span>
                      </div>
                      <p className="text-sm font-semibold text-[var(--text-primary)]">{suggestion.taskTitle}</p>
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{suggestion.rationale}</p>
                    </div>

                    <div className="shrink-0">
                      {suggestion.applied ? (
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 px-3.5 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
                          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                          Suggestion Applied
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onApplySuggestion(suggestion.id)}
                          aria-label={`Apply AI Suggestion for ${suggestion.taskTitle}`}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-600 dark:hover:bg-indigo-500 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Apply AI Suggestion
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
