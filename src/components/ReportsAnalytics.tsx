import { Download, Printer } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ProjectMeta, Task, TeamMember } from '../types/project';
import {
  calculateKPIs,
  computeBurndownSeries,
  computeTeamWorkload,
  generateCSVReport,
} from '../utils/projectLogic';
import { TeamAvatar } from './TeamAvatar';

interface ReportsAnalyticsProps {
  tasks: Task[];
  team: TeamMember[];
  project: ProjectMeta;
  isDark?: boolean;
}

const STATUS_COLORS: Record<string, string> = {
  Completed: '#16A34A',
  'In Progress': '#4F46E5',
  'To Do': '#64748B',
  Blocked: '#DC2626',
};

export function ReportsAnalytics({ tasks, team, project, isDark = false }: ReportsAnalyticsProps) {
  const kpis = calculateKPIs(tasks, team);
  const workload = computeTeamWorkload(tasks, team);
  const burndown = computeBurndownSeries(tasks);

  const gridStroke = isDark ? '#1E293B' : '#E2E8F0';
  const tickFill = isDark ? '#94A3B8' : '#475569';
  const tooltipStyle = {
    backgroundColor: isDark ? '#111827' : '#FFFFFF',
    borderColor: isDark ? '#334155' : '#E2E8F0',
    color: isDark ? '#F1F5F9' : '#0F172A',
    borderRadius: '8px',
    fontSize: '12px',
  };

  const statusBreakdown = [
    { name: 'Completed', value: tasks.filter((t) => t.status === 'Completed').length },
    { name: 'In Progress', value: tasks.filter((t) => t.status === 'In Progress').length },
    { name: 'To Do', value: tasks.filter((t) => t.status === 'To Do').length },
    { name: 'Blocked', value: tasks.filter((t) => t.status === 'Blocked').length },
  ].filter((d) => d.value > 0);

  const handleExportCSV = () => {
    const csv = generateCSVReport(tasks, team, project.name, project.client);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sudoboat-project-status-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 transition-colors">
        <div>
          <p className="text-xs font-medium text-[var(--accent-text)]">
            Visual Reports &amp; Team Workload Analytics
          </p>
          <h2 className="mt-1 text-xl font-bold text-[var(--text-primary)] font-display">
            {project.name} — Sprint Evaluation Report
          </h2>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Client: {project.client} · {project.department}, {project.institution}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 no-print">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-muted)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4 text-[var(--text-muted)]" aria-hidden="true" />
            <span>Export CSV Report</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>Print to PDF</span>
          </button>
        </div>
      </section>

      {/* Top Charts Row: Donut + Grouped Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Task Status Breakdown (Donut Chart) */}
        <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 print-break-inside-avoid transition-colors">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
            <div>
              <h3 className="text-base font-semibold text-[var(--text-primary)] font-display">
                Task Status Breakdown
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Distribution across Completed, In Progress, To Do, and Blocked
              </p>
            </div>
            <span className="text-xs font-mono font-semibold text-[var(--text-secondary)] tabular-nums">
              {kpis.totalTasks} total
            </span>
          </div>

          <div className="mt-4 h-[270px] w-full" data-testid="chart-status-donut">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusBreakdown}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={62}
                  outerRadius={96}
                  paddingAngle={3}
                >
                  {statusBreakdown.map((entry) => (
                    <Cell key={entry.name} fill={STATUS_COLORS[entry.name] || '#64748B'} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: isDark ? '#F1F5F9' : '#0F172A' }} />
                <Legend
                  verticalAlign="bottom"
                  height={32}
                  iconType="circle"
                  wrapperStyle={{ fontSize: '12px', color: tickFill }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* 2. Team Workload & Capacity (Grouped Bar Chart) */}
        <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 print-break-inside-avoid transition-colors">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
            <div>
              <h3 className="text-base font-semibold text-[var(--text-primary)] font-display">
                Team Workload &amp; Capacity (Hours)
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Completed vs. On-Track Pending vs. Overdue/Blocked hours per engineer
              </p>
            </div>
            <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums whitespace-nowrap shrink-0">
              32h sprint cap
            </span>
          </div>

          <div className="mt-4 h-[270px] w-full" data-testid="chart-team-workload">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={workload} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="shortName" tick={{ fontSize: 12, fill: tickFill }} />
                <YAxis tick={{ fontSize: 12, fill: tickFill }} unit="h" />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px', color: tickFill }} />
                <Bar dataKey="completedHours" name="Completed (h)" fill="#16A34A" radius={[4, 4, 0, 0]} />
                <Bar dataKey="pendingOnTrackHours" name="Pending On-Track (h)" fill="#4F46E5" radius={[4, 4, 0, 0]} />
                <Bar dataKey="overdueOrBlockedHours" name="Overdue / Blocked (h)" fill="#DC2626" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* 3. Project Burndown / Progress Trend (Area Chart) */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 print-break-inside-avoid transition-colors">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
          <div>
            <h3 className="text-base font-semibold text-[var(--text-primary)] font-display">
              Project Burndown &amp; Progress Trajectory
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Planned vs. Actual remaining workload hours over Sprint 4 milestones
            </p>
          </div>
          <span className="text-xs font-mono text-[var(--accent-text)] tabular-nums">
            {kpis.overallCompletionPct}% actual progress
          </span>
        </div>

        <div className="mt-4 h-[270px] w-full" data-testid="chart-burndown">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={burndown} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="actualFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366F1" stopOpacity={isDark ? 0.34 : 0.22} />
                  <stop offset="95%" stopColor="#6366F1" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis dataKey="sprintDay" tick={{ fontSize: 12, fill: tickFill }} />
              <YAxis tick={{ fontSize: 12, fill: tickFill }} unit="h" />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: '12px', color: tickFill }} />
              <Area
                type="monotone"
                dataKey="plannedRemaining"
                name="Planned Remaining (h)"
                stroke="#94A3B8"
                strokeDasharray="5 5"
                fill="transparent"
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="actualRemaining"
                name="Actual Remaining (h)"
                stroke={isDark ? '#818CF8' : '#4F46E5'}
                fill="url(#actualFill)"
                strokeWidth={2.5}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Team Capacity & Deliverables Summary Table (Evaluation Ready) */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl overflow-hidden print-break-inside-avoid transition-colors">
        <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-[var(--text-primary)] font-display">
              Engineering Team Workload &amp; Evaluation Summary
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Per-member capacity utilization, completed deliverables, and overdue flags
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] bg-slate-50/80 dark:bg-slate-900/80 text-[11px] font-semibold text-[var(--text-muted)]">
                <th scope="col" className="py-3 pl-5 pr-3">Engineer</th>
                <th scope="col" className="py-3 px-3">Role</th>
                <th scope="col" className="py-3 px-3 text-right">Assigned</th>
                <th scope="col" className="py-3 px-3 text-right">Completed</th>
                <th scope="col" className="py-3 px-3 text-right">Overdue</th>
                <th scope="col" className="py-3 px-3 text-right">Hours (Done / Total)</th>
                <th scope="col" className="py-3 pl-3 pr-5 text-right">Capacity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
              {workload.map((row) => {
                const member = team.find((m) => m.id === row.memberId);
                return (
                  <tr key={row.memberId}>
                    <td className="py-3.5 pl-5 pr-3">
                      <div className="flex items-center gap-2.5">
                        {member && <TeamAvatar member={member} size="sm" />}
                        <div>
                          <p className="text-xs font-semibold text-[var(--text-primary)]">{row.name}</p>
                          <p className="text-[11px] font-mono text-[var(--text-muted)]">{row.usn}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-xs text-[var(--text-secondary)]">{row.role}</td>
                    <td className="py-3.5 px-3 text-right font-mono text-xs text-[var(--text-primary)] tabular-nums">
                      {row.totalTasks}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-xs text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {row.completedTasks}
                    </td>
                    <td
                      className={`py-3.5 px-3 text-right font-mono text-xs tabular-nums ${
                        row.overdueTasks > 0 ? 'font-semibold text-red-600 dark:text-red-400' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {row.overdueTasks}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-xs text-[var(--text-secondary)] tabular-nums">
                      {row.completedHours}h / {row.totalAssignedHours}h
                    </td>
                    <td className="py-3.5 pl-3 pr-5 text-right font-mono text-xs tabular-nums">
                      <span
                        className={`inline-flex rounded-md px-2 py-0.5 font-semibold border ${
                          row.isOverloaded
                            ? 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800/70'
                            : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70'
                        }`}
                      >
                        {row.utilizationPct}%
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
