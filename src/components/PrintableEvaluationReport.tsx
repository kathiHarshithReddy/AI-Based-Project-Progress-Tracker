import { AIAnalysisResult, ProjectMeta, Task, TeamMember } from '../types/project';
import {
  calculateKPIs,
  computeTeamWorkload,
  getDeadlineStatus,
} from '../utils/projectLogic';

interface PrintableEvaluationReportProps {
  tasks: Task[];
  team: TeamMember[];
  project: ProjectMeta;
  analysis: AIAnalysisResult | null;
}

export function PrintableEvaluationReport({
  tasks,
  team,
  project,
  analysis,
}: PrintableEvaluationReportProps) {
  const kpis = calculateKPIs(tasks, team);
  const workload = computeTeamWorkload(tasks, team);
  const memberMap = new Map(team.map((m) => [m.id, m]));

  const statusCounts = [
    {
      label: 'Completed',
      count: tasks.filter((t) => t.status === 'Completed').length,
      color: '#16A34A',
    },
    {
      label: 'In Progress',
      count: tasks.filter((t) => t.status === 'In Progress').length,
      color: '#4F46E5',
    },
    {
      label: 'To Do',
      count: tasks.filter((t) => t.status === 'To Do').length,
      color: '#64748B',
    },
    {
      label: 'Blocked',
      count: tasks.filter((t) => t.status === 'Blocked').length,
      color: '#DC2626',
    },
  ];

  const totalCount = Math.max(1, tasks.length);
  const generatedStamp = new Date().toLocaleString([], {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <article
      data-testid="printable-evaluation-report"
      className="hidden print:block bg-white text-slate-900 space-y-6"
    >
      {/* Academic Evaluation Document Header */}
      <header className="border-b-2 border-slate-900 pb-4 flex items-start justify-between gap-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-700">
            {project.department} · {project.institution}
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 font-display">
            AI-Based Project Progress Tracker — Evaluation Report
          </h1>
          <p className="mt-1 text-sm text-slate-700">
            Project: <strong>{project.name}</strong> · Industry Client: <strong>{project.client}</strong> ·{' '}
            {project.sprintName}
          </p>
        </div>
        <div className="text-right text-xs text-slate-600 shrink-0">
          <p className="font-semibold text-slate-900">Generated</p>
          <p className="font-mono tabular-nums mt-0.5">{generatedStamp}</p>
        </div>
      </header>

      {/* KPI Summary Grid */}
      <section className="grid grid-cols-4 gap-3 print-break-inside-avoid">
        <div className="border border-slate-300 rounded-lg p-3">
          <p className="text-[11px] font-medium text-slate-500">Overall Completion</p>
          <p className="mt-1 text-xl font-bold text-slate-900 font-display tabular-nums">
            {kpis.overallCompletionPct}%
          </p>
          <p className="text-[11px] text-slate-600 font-mono tabular-nums">
            {kpis.completedTasks}/{kpis.totalTasks} tasks done
          </p>
        </div>
        <div className="border border-slate-300 rounded-lg p-3">
          <p className="text-[11px] font-medium text-slate-500">Total Deliverables</p>
          <p className="mt-1 text-xl font-bold text-slate-900 font-display tabular-nums">
            {kpis.totalTasks}
          </p>
          <p className="text-[11px] text-slate-600 tabular-nums">
            {kpis.inProgressTasks} in progress · {kpis.blockedTasks} blocked
          </p>
        </div>
        <div className="border border-slate-300 rounded-lg p-3">
          <p className="text-[11px] font-medium text-slate-500">Overdue &amp; At-Risk</p>
          <p className="mt-1 text-xl font-bold text-red-700 font-display tabular-nums">
            {kpis.overdueOrAtRiskCount}
          </p>
          <p className="text-[11px] text-slate-600 tabular-nums">
            {kpis.overdueCount} overdue · {kpis.dueSoonCount} due ≤48h
          </p>
        </div>
        <div className="border border-slate-300 rounded-lg p-3">
          <p className="text-[11px] font-medium text-slate-500">Team Velocity</p>
          <p className="mt-1 text-xl font-bold text-slate-900 font-display tabular-nums">
            {kpis.activeVelocityHours}h / {kpis.totalEstimatedHours}h
          </p>
          <p className="text-[11px] text-slate-600 tabular-nums">
            {Math.max(0, kpis.totalEstimatedHours - kpis.activeVelocityHours)}h remaining
          </p>
        </div>
      </section>

      {/* Visual Analytics Summary (Print-Native Vector Bars) */}
      <section className="grid grid-cols-2 gap-4 print-break-inside-avoid">
        <div className="border border-slate-300 rounded-lg p-4">
          <h2 className="text-sm font-bold text-slate-900 font-display">
            Task Status Distribution
          </h2>
          <div className="mt-3 h-4 w-full rounded overflow-hidden flex border border-slate-200">
            {statusCounts.map((item) => {
              const widthPct = (item.count / totalCount) * 100;
              if (widthPct <= 0) return null;
              return (
                <div
                  key={item.label}
                  style={{ width: `${widthPct}%`, backgroundColor: item.color }}
                  title={`${item.label}: ${item.count}`}
                />
              );
            })}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            {statusCounts.map((item) => (
              <div key={item.label} className="flex items-center justify-between border-b border-slate-100 pb-1">
                <span className="flex items-center gap-1.5 text-slate-700">
                  <span
                    className="inline-block w-2.5 h-2.5 rounded-xs"
                    style={{ backgroundColor: item.color }}
                  />
                  {item.label}
                </span>
                <span className="font-mono font-semibold tabular-nums text-slate-900">
                  {item.count} ({Math.round((item.count / totalCount) * 100)}%)
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="border border-slate-300 rounded-lg p-4">
          <h2 className="text-sm font-bold text-slate-900 font-display">
            Team Capacity Utilization (32h Cap)
          </h2>
          <div className="mt-3 space-y-2.5">
            {workload.map((row) => {
              const barScale = Math.max(32, row.totalAssignedHours);
              const donePct = (row.completedHours / barScale) * 100;
              const pendingPct = (row.pendingOnTrackHours / barScale) * 100;
              const overduePct = (row.overdueOrBlockedHours / barScale) * 100;
              return (
                <div key={row.memberId}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium text-slate-900">
                      {row.name} ({row.usn})
                    </span>
                    <span className="font-mono tabular-nums text-slate-700">
                      {row.completedHours}h / {row.totalAssignedHours}h ({row.utilizationPct}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded bg-slate-100 overflow-hidden flex border border-slate-200">
                    <div style={{ width: `${donePct}%`, backgroundColor: '#16A34A' }} />
                    <div style={{ width: `${pendingPct}%`, backgroundColor: '#4F46E5' }} />
                    <div style={{ width: `${overduePct}%`, backgroundColor: '#DC2626' }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Engineering Team Workload Summary */}
      <section className="print-break-inside-avoid">
        <h2 className="text-sm font-bold text-slate-900 font-display mb-2">
          Engineering Team Workload Summary
        </h2>
        <table className="w-full text-left border border-slate-300 text-xs">
          <thead>
            <tr className="bg-slate-100 border-b border-slate-300 text-slate-700 font-semibold">
              <th className="py-2 px-3">Team Member</th>
              <th className="py-2 px-3">USN</th>
              <th className="py-2 px-3">Role</th>
              <th className="py-2 px-3 text-right">Assigned</th>
              <th className="py-2 px-3 text-right">Completed</th>
              <th className="py-2 px-3 text-right">Overdue</th>
              <th className="py-2 px-3 text-right">Hours (Done / Total)</th>
              <th className="py-2 px-3 text-right">Capacity</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {workload.map((row) => (
              <tr key={row.memberId}>
                <td className="py-2 px-3 font-semibold text-slate-900">{row.name}</td>
                <td className="py-2 px-3 font-mono text-slate-700">{row.usn}</td>
                <td className="py-2 px-3 text-slate-700">{row.role}</td>
                <td className="py-2 px-3 text-right font-mono tabular-nums">{row.totalTasks}</td>
                <td className="py-2 px-3 text-right font-mono tabular-nums">{row.completedTasks}</td>
                <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold">
                  {row.overdueTasks}
                </td>
                <td className="py-2 px-3 text-right font-mono tabular-nums">
                  {row.completedHours}h / {row.totalAssignedHours}h
                </td>
                <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold">
                  {row.utilizationPct}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Complete Task Deliverables Summary Table */}
      <section>
        <h2 className="text-sm font-bold text-slate-900 font-display mb-2">
          Sprint Task Deliverables Summary ({tasks.length} Tasks)
        </h2>
        <table className="w-full text-left border border-slate-300 text-xs">
          <thead>
            <tr className="bg-slate-100 border-b border-slate-300 text-slate-700 font-semibold">
              <th className="py-2 px-2.5">ID</th>
              <th className="py-2 px-2.5">Task &amp; Blockers</th>
              <th className="py-2 px-2.5">Assignee</th>
              <th className="py-2 px-2.5">Priority</th>
              <th className="py-2 px-2.5">Deadline</th>
              <th className="py-2 px-2.5 text-right">Est.</th>
              <th className="py-2 px-2.5 text-right">Done</th>
              <th className="py-2 px-2.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {tasks.map((task) => {
              const member = memberMap.get(task.assigneeId);
              const dl = getDeadlineStatus(task.deadline, task.status);
              return (
                <tr key={task.id} className="align-top">
                  <td className="py-2 px-2.5 font-mono font-medium text-slate-800 whitespace-nowrap">
                    {task.id}
                  </td>
                  <td className="py-2 px-2.5">
                    <p className="font-semibold text-slate-900">{task.title}</p>
                    {task.blockers && (
                      <p className="text-[11px] text-red-700 mt-0.5">Blocker: {task.blockers}</p>
                    )}
                  </td>
                  <td className="py-2 px-2.5 whitespace-nowrap text-slate-800">
                    {member ? member.name : 'Unassigned'}
                  </td>
                  <td className="py-2 px-2.5 whitespace-nowrap font-medium">{task.priority}</td>
                  <td className="py-2 px-2.5 whitespace-nowrap">
                    <span className="font-mono tabular-nums">{task.deadline}</span>
                    <span className="block text-[10px] text-slate-600">{dl.label}</span>
                  </td>
                  <td className="py-2 px-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                    {task.estimatedHours}h
                  </td>
                  <td className="py-2 px-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                    {task.completionPct}%
                  </td>
                  <td className="py-2 px-2.5 whitespace-nowrap font-semibold">{task.status}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {/* AI Risk Assessment Snapshot (when available) */}
      {analysis && (
        <section className="border border-slate-300 rounded-lg p-4 print-break-inside-avoid">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-2">
            <h2 className="text-sm font-bold text-slate-900 font-display">
              AI Risk Assessment &amp; Priority Summary
            </h2>
            <span className="text-[11px] text-slate-600">
              {analysis.source === 'gemini' ? 'Gemini AI' : 'Heuristic Risk Engine'}
            </span>
          </div>
          <p className="text-xs text-slate-800 leading-relaxed">{analysis.executiveSummary}</p>
          {analysis.priorityQueue.length > 0 && (
            <ol className="mt-2.5 space-y-1 text-xs text-slate-700 list-decimal list-inside">
              {analysis.priorityQueue.slice(0, 5).map((item) => (
                <li key={item.taskId}>
                  <span className="font-mono font-semibold">{item.taskId}</span> — {item.taskTitle} (
                  {item.assigneeName}, Due {item.deadline})
                </li>
              ))}
            </ol>
          )}
        </section>
      )}
    </article>
  );
}
