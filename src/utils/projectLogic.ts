import {
  AIAnalysisResult,
  AppTheme,
  BottleneckAlert,
  KPIData,
  Notice,
  NoticeCategory,
  NoticeFormData,
  PROCESS_WIP_LIMITS,
  PriorityRecommendation,
  ProcessStage,
  RebalancingSuggestion,
  Task,
  TaskFilters,
  TaskPriority,
  TaskStatus,
  TaskTemplate,
  TeamMember,
  TeamWorkloadRow,
} from '../types/project';

const PRIORITY_WEIGHT: Record<TaskPriority, number> = {
  Critical: 4,
  Urgent: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

export interface DeadlineMeta {
  label: string;
  urgency: 'overdue' | 'due-soon' | 'on-track' | 'completed';
  daysDiff: number;
}

export function parseLocalDate(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function getDeadlineStatus(
  deadlineISO: string,
  status: TaskStatus,
  referenceDate: Date = new Date()
): DeadlineMeta {
  const today = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
  const due = parseLocalDate(deadlineISO);
  const msPerDay = 1000 * 60 * 60 * 24;
  const daysDiff = Math.round((due.getTime() - today.getTime()) / msPerDay);

  if (status === 'Completed' || status === 'Done') {
    return {
      label: 'Completed',
      urgency: 'completed',
      daysDiff,
    };
  }

  if (daysDiff < 0) {
    const absDays = Math.abs(daysDiff);
    return {
      label: `Overdue by ${absDays} ${absDays === 1 ? 'day' : 'days'}`,
      urgency: 'overdue',
      daysDiff,
    };
  }

  if (daysDiff === 0) {
    return {
      label: 'Due Today',
      urgency: 'due-soon',
      daysDiff,
    };
  }

  if (daysDiff === 1) {
    return {
      label: 'Due Tomorrow',
      urgency: 'due-soon',
      daysDiff,
    };
  }

  if (daysDiff === 2) {
    return {
      label: 'Due in 2 days',
      urgency: 'due-soon',
      daysDiff,
    };
  }

  return {
    label: `Due in ${daysDiff} days`,
    urgency: 'on-track',
    daysDiff,
  };
}

export function calculateKPIs(tasks: Task[], _team: TeamMember[], referenceDate: Date = new Date()): KPIData {
  const totalTasks = tasks.length;
  if (totalTasks === 0) {
    return {
      overallCompletionPct: 0,
      totalTasks: 0,
      completedTasks: 0,
      inProgressTasks: 0,
      blockedTasks: 0,
      overdueOrAtRiskCount: 0,
      overdueCount: 0,
      dueSoonCount: 0,
      totalEstimatedHours: 0,
      completedHours: 0,
      activeVelocityHours: 0,
    };
  }

  let completedTasks = 0;
  let inProgressTasks = 0;
  let blockedTasks = 0;
  let overdueCount = 0;
  let dueSoonCount = 0;
  let overdueOrAtRiskCount = 0;
  let totalEstimatedHours = 0;
  let completedHours = 0;
  let weightedPctSum = 0;

  for (const task of tasks) {
    const hours = Math.max(0, task.estimatedHours);
    const isCompleted = task.status === 'Completed' || task.status === 'Done';
    const pct = isCompleted ? 100 : Math.min(100, Math.max(0, task.completionPct));
    totalEstimatedHours += hours;
    completedHours += hours * (pct / 100);
    weightedPctSum += pct;

    if (isCompleted) {
      completedTasks += 1;
    } else if (task.status === 'In Progress') {
      inProgressTasks += 1;
    } else if (task.status === 'Blocked') {
      blockedTasks += 1;
    }

    const dl = getDeadlineStatus(task.deadline, task.status, referenceDate);
    if (dl.urgency === 'overdue') {
      overdueCount += 1;
    } else if (dl.urgency === 'due-soon') {
      dueSoonCount += 1;
    }

    if (!isCompleted && (dl.urgency === 'overdue' || dl.urgency === 'due-soon' || task.status === 'Blocked')) {
      overdueOrAtRiskCount += 1;
    }
  }

  const overallCompletionPct =
    totalEstimatedHours > 0
      ? Math.round((completedHours / totalEstimatedHours) * 100)
      : Math.round(weightedPctSum / totalTasks);

  return {
    overallCompletionPct,
    totalTasks,
    completedTasks,
    inProgressTasks,
    blockedTasks,
    overdueOrAtRiskCount,
    overdueCount,
    dueSoonCount,
    totalEstimatedHours: Math.round(totalEstimatedHours),
    completedHours: Math.round(completedHours * 10) / 10,
    activeVelocityHours: Math.round(completedHours),
  };
}

export function filterTasks(tasks: Task[], filters: TaskFilters): Task[] {
  const query = filters.search.trim().toLowerCase();
  return tasks.filter((task) => {
    if (filters.assigneeId !== 'ALL' && task.assigneeId !== filters.assigneeId) {
      return false;
    }
    if (filters.status !== 'ALL' && task.status !== filters.status) {
      return false;
    }
    if (filters.priority !== 'ALL' && task.priority !== filters.priority) {
      return false;
    }
    if (query) {
      const haystack = `${task.id} ${task.title} ${task.description} ${task.blockers}`.toLowerCase();
      if (!haystack.includes(query)) {
        return false;
      }
    }
    return true;
  });
}

export function computeTeamWorkload(
  tasks: Task[],
  team: TeamMember[],
  referenceDate: Date = new Date()
): TeamWorkloadRow[] {
  return team.map((member) => {
    const memberTasks = tasks.filter((t) => t.assigneeId === member.id);
    let completedTasks = 0;
    let pendingTasks = 0;
    let overdueTasks = 0;
    let completedHours = 0;
    let pendingOnTrackHours = 0;
    let overdueOrBlockedHours = 0;
    let totalAssignedHours = 0;

    for (const task of memberTasks) {
      const hours = Math.max(0, task.estimatedHours);
      const pct = task.status === 'Completed' ? 100 : Math.min(100, Math.max(0, task.completionPct));
      const doneHrs = hours * (pct / 100);
      const remainingHrs = Math.max(0, hours - doneHrs);
      totalAssignedHours += hours;
      completedHours += doneHrs;

      if (task.status === 'Completed') {
        completedTasks += 1;
      } else {
        pendingTasks += 1;
        const dl = getDeadlineStatus(task.deadline, task.status, referenceDate);
        if (dl.urgency === 'overdue' || task.status === 'Blocked') {
          if (dl.urgency === 'overdue') overdueTasks += 1;
          overdueOrBlockedHours += remainingHrs;
        } else {
          pendingOnTrackHours += remainingHrs;
        }
      }
    }

    const activePendingHours = pendingOnTrackHours + overdueOrBlockedHours;
    const utilizationPct =
      member.weeklyCapacityHours > 0
        ? Math.round((totalAssignedHours / member.weeklyCapacityHours) * 100)
        : 0;

    return {
      memberId: member.id,
      name: member.name,
      shortName: member.name.split(' ')[0],
      usn: member.usn,
      role: member.role,
      totalTasks: memberTasks.length,
      completedTasks,
      pendingTasks,
      overdueTasks,
      completedHours: Math.round(completedHours * 10) / 10,
      pendingOnTrackHours: Math.round(pendingOnTrackHours * 10) / 10,
      overdueOrBlockedHours: Math.round(overdueOrBlockedHours * 10) / 10,
      totalAssignedHours: Math.round(totalAssignedHours),
      capacityHours: member.weeklyCapacityHours,
      utilizationPct,
      isOverloaded: activePendingHours > 20 || overdueTasks > 0 || utilizationPct >= 105,
    };
  });
}

export interface BurndownPoint {
  sprintDay: string;
  plannedRemaining: number;
  actualRemaining: number;
  completedCumulative: number;
}

export function computeBurndownSeries(tasks: Task[]): BurndownPoint[] {
  const totalHours = Math.max(
    1,
    tasks.reduce((sum, t) => sum + Math.max(0, t.estimatedHours), 0)
  );
  const completedHours = tasks.reduce((sum, t) => {
    const pct = t.status === 'Completed' ? 100 : Math.min(100, Math.max(0, t.completionPct));
    return sum + Math.max(0, t.estimatedHours) * (pct / 100);
  }, 0);
  const currentRemaining = Math.max(0, Math.round(totalHours - completedHours));

  const stages = ['Day 1', 'Day 3', 'Day 5', 'Day 7', 'Day 9', 'Today'];
  const actualProgressFractions = [0.04, 0.14, 0.25, 0.36, 0.48, completedHours / totalHours];

  return stages.map((label, idx) => {
    const plannedRemaining = Math.max(0, Math.round(totalHours * (1 - idx / (stages.length - 1))));
    const actualFrac = Math.min(1, Math.max(0, actualProgressFractions[idx]));
    const actualRemaining =
      idx === stages.length - 1
        ? currentRemaining
        : Math.max(0, Math.round(totalHours * (1 - actualFrac)));
    const completedCumulative = Math.max(0, Math.round(totalHours - actualRemaining));

    return {
      sprintDay: label,
      plannedRemaining,
      actualRemaining,
      completedCumulative,
    };
  });
}

export function runHeuristicAnalysis(
  tasks: Task[],
  team: TeamMember[],
  referenceDate: Date = new Date(),
  fallbackReason?: string
): AIAnalysisResult {
  const memberMap = new Map(team.map((m) => [m.id, m]));
  const workload = computeTeamWorkload(tasks, team, referenceDate);
  const overloadedMembers = workload.filter((w) => w.isOverloaded);
  const pendingTasks = tasks.filter((t) => t.status !== 'Completed');

  // 1. Bottleneck & Delay Alerts
  const bottlenecks: BottleneckAlert[] = [];
  for (const task of pendingTasks) {
    const dl = getDeadlineStatus(task.deadline, task.status, referenceDate);
    const member = memberMap.get(task.assigneeId);
    const assigneeName = member?.name ?? 'Unassigned';
    const memberWorkload = workload.find((w) => w.memberId === task.assigneeId);

    if (dl.urgency === 'overdue' || task.status === 'Blocked' || (dl.urgency === 'due-soon' && PRIORITY_WEIGHT[task.priority] >= 3)) {
      const reasons: string[] = [];
      if (dl.urgency === 'overdue') {
        reasons.push(`${dl.label} while only ${task.completionPct}% complete`);
      } else if (dl.urgency === 'due-soon') {
        reasons.push(`${dl.label} with ${Math.max(0, Math.round(task.estimatedHours * (1 - task.completionPct / 100)))}h remaining`);
      }
      if (task.status === 'Blocked') {
        reasons.push(task.blockers ? `Blocked: ${task.blockers}` : 'Currently marked Blocked with unresolved dependency');
      }
      if (task.priority === 'Critical') {
        reasons.push('Critical-path deliverable for Sudoboat Sprint 4 milestone');
      }

      const severity: BottleneckAlert['severity'] =
        task.status === 'Blocked' || (dl.urgency === 'overdue' && task.priority === 'Critical')
          ? 'Critical'
          : dl.urgency === 'overdue' || task.priority === 'Critical'
          ? 'High'
          : 'Moderate';

      bottlenecks.push({
        taskId: task.id,
        taskTitle: task.title,
        assigneeName,
        severity,
        delayRiskReason: `${reasons.join('. ')}.`,
        overloadedMemberFlag: memberWorkload?.isOverloaded
          ? `${memberWorkload.shortName} has ${memberWorkload.totalAssignedHours}h assigned (${memberWorkload.utilizationPct}% capacity)`
          : undefined,
      });
    }
  }

  bottlenecks.sort((a, b) => {
    const order = { Critical: 0, High: 1, Moderate: 2 };
    return order[a.severity] - order[b.severity];
  });

  // 2. Top 5 AI-Recommended Priority Order
  const scoredPending = pendingTasks
    .map((task) => {
      const dl = getDeadlineStatus(task.deadline, task.status, referenceDate);
      let score = PRIORITY_WEIGHT[task.priority] * 25;
      if (dl.urgency === 'overdue') score += 50 + Math.abs(dl.daysDiff) * 6;
      else if (dl.urgency === 'due-soon') score += 35 - dl.daysDiff * 5;
      else score += Math.max(0, 15 - dl.daysDiff);

      if (task.status === 'Blocked') score += 18;
      if (task.status === 'In Progress') score += 8;

      const reasonParts: string[] = [];
      if (dl.urgency === 'overdue') reasonParts.push(`${dl.label}`);
      else if (dl.urgency === 'due-soon') reasonParts.push(`${dl.label}`);
      else reasonParts.push(`Due ${task.deadline}`);

      reasonParts.push(`${task.priority} priority`);
      if (task.status === 'Blocked') reasonParts.push('unblocking unlocks downstream work');
      else if (task.completionPct >= 60) reasonParts.push(`${task.completionPct}% done — fast win to close`);

      return {
        task,
        score,
        reasoning: `Prioritize immediately: ${reasonParts.join(' · ')}.`,
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  const priorityQueue: PriorityRecommendation[] = scoredPending.map((item, idx) => ({
    rank: idx + 1,
    taskId: item.task.id,
    taskTitle: item.task.title,
    assigneeName: memberMap.get(item.task.assigneeId)?.name ?? 'Unassigned',
    deadline: item.task.deadline,
    priority: item.task.priority,
    reasoning: item.reasoning,
  }));

  // 3. Workload Rebalancing Suggestions
  const sortedByRemaining = [...workload].sort(
    (a, b) =>
      b.pendingOnTrackHours + b.overdueOrBlockedHours - (a.pendingOnTrackHours + a.overdueOrBlockedHours)
  );
  const sortedByTotalLoad = [...workload].sort(
    (a, b) => a.totalAssignedHours - b.totalAssignedHours || a.pendingTasks - b.pendingTasks
  );

  const rebalancingSuggestions: RebalancingSuggestion[] = [];
  const busiest = sortedByRemaining[0];
  const lightest = sortedByTotalLoad.find((m) => m.memberId !== busiest?.memberId);

  if (busiest && lightest && busiest.memberId !== lightest.memberId) {
    const candidateTasks = pendingTasks
      .filter((t) => t.assigneeId === busiest.memberId && t.status !== 'Completed')
      .sort((a, b) => {
        const aTodoRank = a.status === 'To Do' ? 0 : 1;
        const bTodoRank = b.status === 'To Do' ? 0 : 1;
        if (aTodoRank !== bTodoRank) return aTodoRank - bTodoRank;
        return a.completionPct - b.completionPct || PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
      });

    for (const candidate of candidateTasks.slice(0, 2)) {
      const remainingHrs = Math.max(
        2,
        Math.round(candidate.estimatedHours * (1 - candidate.completionPct / 100))
      );
      rebalancingSuggestions.push({
        id: `rebalance-${candidate.id}-${lightest.memberId}`,
        taskId: candidate.id,
        taskTitle: candidate.title,
        fromAssigneeId: busiest.memberId,
        fromAssigneeName: busiest.name,
        toAssigneeId: lightest.memberId,
        toAssigneeName: lightest.name,
        impactHours: remainingHrs,
        rationale: `${busiest.shortName} currently carries ${Math.round(
          busiest.pendingOnTrackHours + busiest.overdueOrBlockedHours
        )}h of remaining work (${busiest.overdueTasks} overdue, ${busiest.totalAssignedHours}h total), while ${lightest.shortName} has ${lightest.totalAssignedHours}h total assigned. Reassigning "${candidate.title}" relieves ${remainingHrs}h so ${busiest.shortName} can clear critical blockers.`,
        applied: false,
      });
    }
  }

  const kpis = calculateKPIs(tasks, team, referenceDate);
  const overloadedSummary =
    overloadedMembers.length > 0
      ? ` Overloaded capacity flagged for ${overloadedMembers.map((m) => m.shortName).join(', ')}.`
      : '';

  return {
    generatedAt: new Date().toISOString(),
    source: 'heuristic',
    fallbackReason,
    executiveSummary: `Sprint 4 is at ${kpis.overallCompletionPct}% weighted completion (${kpis.completedTasks}/${kpis.totalTasks} tasks done). ${kpis.overdueCount} overdue and ${kpis.blockedTasks} blocked deliverables pose immediate schedule risk to the Sudoboat milestone.${overloadedSummary}`,
    bottlenecks: bottlenecks.slice(0, 5),
    priorityQueue,
    rebalancingSuggestions,
  };
}

export function applyRebalancingSuggestion(
  tasks: Task[],
  suggestion: RebalancingSuggestion,
  now: Date = new Date()
): Task[] {
  return tasks.map((task) =>
    task.id === suggestion.taskId
      ? {
          ...task,
          assigneeId: suggestion.toAssigneeId,
          assignee: suggestion.toAssigneeName,
          updatedAt: now.toISOString(),
        }
      : task
  );
}

export function bulkUpdateTaskStatus(
  tasks: Task[],
  taskIds: string[],
  nextStatus: TaskStatus,
  now: Date = new Date()
): Task[] {
  const idSet = new Set(taskIds);
  const timestamp = now.toISOString();
  return tasks.map((task) => {
    if (!idSet.has(task.id)) return task;
    const nextPct =
      nextStatus === 'Completed'
        ? 100
        : task.completionPct === 100
        ? 75
        : task.completionPct;
    return {
      ...task,
      status: nextStatus,
      completionPct: nextPct,
      updatedAt: timestamp,
    };
  });
}

export function bulkAssignTasks(
  tasks: Task[],
  taskIds: string[],
  assigneeId: string,
  now: Date = new Date(),
  team: TeamMember[] = []
): Task[] {
  const idSet = new Set(taskIds);
  const timestamp = now.toISOString();
  const matchedMember = team.find((m) => m.id === assigneeId || m.name === assigneeId);
  return tasks.map((task) =>
    idSet.has(task.id)
      ? {
          ...task,
          assigneeId: matchedMember?.id ?? assigneeId,
          assignee: matchedMember?.name ?? task.assignee ?? assigneeId,
          updatedAt: timestamp,
        }
      : task
  );
}

export function bulkDeleteTasks(tasks: Task[], taskIds: string[]): Task[] {
  const idSet = new Set(taskIds);
  return tasks.filter((task) => !idSet.has(task.id));
}

function escapeCSVField(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function generateCSVReport(
  tasks: Task[],
  team: TeamMember[],
  projectTitle: string,
  clientName: string,
  referenceDate: Date = new Date()
): string {
  const memberMap = new Map(team.map((m) => [m.id, m]));
  const kpis = calculateKPIs(tasks, team, referenceDate);

  const lines: string[] = [
    ['Project', projectTitle, 'Client', clientName, 'Generated', referenceDate.toISOString()].map(escapeCSVField).join(','),
    [
      'Overall Completion %',
      `${kpis.overallCompletionPct}%`,
      'Total Tasks',
      kpis.totalTasks,
      'Overdue / At-Risk',
      kpis.overdueOrAtRiskCount,
    ]
      .map(escapeCSVField)
      .join(','),
    '',
    ['Task ID', 'Title', 'Assignee', 'USN', 'Status', 'Priority', 'Deadline', 'Schedule Status', 'Est. Hours', 'Completion %', 'Blockers']
      .map(escapeCSVField)
      .join(','),
  ];

  for (const task of tasks) {
    const member = memberMap.get(task.assigneeId);
    const dl = getDeadlineStatus(task.deadline, task.status, referenceDate);
    lines.push(
      [
        task.id,
        task.title,
        member?.name ?? 'Unassigned',
        member?.usn ?? '',
        task.status,
        task.priority,
        task.deadline,
        dl.label,
        task.estimatedHours,
        `${task.completionPct}%`,
        task.blockers || 'None',
      ]
        .map(escapeCSVField)
        .join(',')
    );
  }

  return lines.join('\n');
}

export interface ProjectChatContextPayload {
  referenceDate: string;
  project: {
    name: string;
    client: string;
    sprintName: string;
    department: string;
    institution: string;
  };
  kpis: KPIData;
  teamWorkload: TeamWorkloadRow[];
  tasks: Array<{
    id: string;
    title: string;
    description: string;
    assigneeId: string;
    assigneeName: string;
    status: TaskStatus;
    priority: TaskPriority;
    deadline: string;
    scheduleStatus: string;
    urgency: DeadlineMeta['urgency'];
    estimatedHours: number;
    remainingHours: number;
    completionPct: number;
    blockers: string;
  }>;
}

export function buildProjectChatContext(
  tasks: Task[],
  team: TeamMember[],
  project: { name: string; client: string; sprintName: string; department: string; institution: string },
  referenceDate: Date = new Date()
): ProjectChatContextPayload {
  const memberMap = new Map(team.map((m) => [m.id, m]));
  const year = referenceDate.getFullYear();
  const month = String(referenceDate.getMonth() + 1).padStart(2, '0');
  const day = String(referenceDate.getDate()).padStart(2, '0');

  return {
    referenceDate: `${year}-${month}-${day}`,
    project: {
      name: project.name,
      client: project.client,
      sprintName: project.sprintName,
      department: project.department,
      institution: project.institution,
    },
    kpis: calculateKPIs(tasks, team, referenceDate),
    teamWorkload: computeTeamWorkload(tasks, team, referenceDate),
    tasks: tasks.map((task) => {
      const dl = getDeadlineStatus(task.deadline, task.status, referenceDate);
      const pct = task.status === 'Completed' ? 100 : Math.min(100, Math.max(0, task.completionPct));
      const remainingHours = Math.max(0, Math.round(task.estimatedHours * (1 - pct / 100) * 10) / 10);
      return {
        id: task.id,
        title: task.title,
        description: task.description,
        assigneeId: task.assigneeId,
        assigneeName: memberMap.get(task.assigneeId)?.name ?? 'Unassigned',
        status: task.status,
        priority: task.priority,
        deadline: task.deadline,
        scheduleStatus: dl.label,
        urgency: dl.urgency,
        estimatedHours: task.estimatedHours,
        remainingHours,
        completionPct: pct,
        blockers: task.blockers,
      };
    }),
  };
}

export const TASK_TEMPLATES: TaskTemplate[] = [
  {
    id: 'bug-fix',
    label: 'Bug Fix',
    description:
      'Root Cause: Reproduce the issue and inspect logs or failing inputs.\nFix & Guardrails: Patch the defect with edge-case validation.\nVerification: Add regression coverage and confirm fix.',
    estimatedHours: 4,
    priority: 'High',
    status: 'To Do',
    titlePlaceholder: 'e.g., Fix webhook signature validation timeout',
  },
  {
    id: 'feature-development',
    label: 'Feature Development',
    description:
      'Scope: Implement end-to-end UI and API workflow per Sprint 4 specification.\nAcceptance Criteria: Handle loading, empty, and error states cleanly.\nTesting: Verify core logic with unit and browser checks.',
    estimatedHours: 12,
    priority: 'High',
    status: 'To Do',
    titlePlaceholder: 'e.g., Implement Retry Dead-Letter Queue',
  },
  {
    id: 'documentation',
    label: 'Documentation',
    description:
      'Deliverables: Document architecture decisions, environment variables, and API contracts.\nReview: Validate setup instructions on a clean environment for evaluation.',
    estimatedHours: 3,
    priority: 'Medium',
    status: 'To Do',
    titlePlaceholder: 'e.g., Update Sudoboat API & deployment runbook',
  },
  {
    id: 'qa-testing',
    label: 'QA & Regression Testing',
    description:
      'Test Matrix: Execute unit, API, and UI regression checks across desktop and mobile.\nSign-off: Record pass/fail status and verify zero critical blockers remain.',
    estimatedHours: 6,
    priority: 'Medium',
    status: 'To Do',
    titlePlaceholder: 'e.g., Run E2E regression suite for Sprint 4 RC',
  },
  {
    id: 'api-integration',
    label: 'API & Security Hardening',
    description:
      'Integration: Connect service endpoints with strict schema validation and timeouts.\nSecurity: Enforce access checks, rate limits, and clean error responses.',
    estimatedHours: 8,
    priority: 'Critical',
    status: 'To Do',
    titlePlaceholder: 'e.g., Add OAuth token verification middleware',
  },
];

export function getTaskTemplateById(templateId: string): TaskTemplate | undefined {
  return TASK_TEMPLATES.find((t) => t.id === templateId);
}

export const THEME_STORAGE_KEY = 'ai_tracker_theme_v1';

export function parseStoredTheme(raw: string | null | undefined): AppTheme {
  return raw === 'slate-dark' ? 'slate-dark' : 'light';
}

export function getNextTheme(current: AppTheme): AppTheme {
  return current === 'slate-dark' ? 'light' : 'slate-dark';
}

export const NOTICE_CATEGORIES: NoticeCategory[] = ['Urgent', 'Client Update', 'Milestone', 'General'];

export function sortNotices(notices: Notice[]): Notice[] {
  return [...notices].sort((a, b) => {
    if (a.isPinned !== b.isPinned) {
      return a.isPinned ? -1 : 1;
    }
    return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
  });
}

export function filterNotices(notices: Notice[], category: 'ALL' | NoticeCategory): Notice[] {
  const filtered = category === 'ALL' ? notices : notices.filter((n) => n.category === category);
  return sortNotices(filtered);
}

export function createNoticeItem(
  existingNotices: Notice[],
  formData: NoticeFormData,
  now: Date = new Date()
): Notice {
  const maxNum = existingNotices.reduce((max, n) => {
    const match = n.id.match(/NT-(\d+)/);
    const num = match ? Number(match[1]) : 100;
    return Math.max(max, num);
  }, 100);

  return {
    id: `NT-${maxNum + 1}`,
    title: formData.title.trim(),
    message: formData.message.trim(),
    category: formData.category,
    author: formData.author.trim() || 'Harshith Reddy K',
    timestamp: now.toISOString(),
    isPinned: formData.isPinned,
  };
}

export function togglePinNoticeById(notices: Notice[], noticeId: string): Notice[] {
  return notices.map((n) => (n.id === noticeId ? { ...n, isPinned: !n.isPinned } : n));
}

export function deleteNoticeById(notices: Notice[], noticeId: string): Notice[] {
  return notices.filter((n) => n.id !== noticeId);
}

export function getLatestPinnedNotice(notices: Notice[]): Notice | null {
  const pinned = sortNotices(notices.filter((n) => n.isPinned));
  return pinned[0] ?? null;
}

export function formatNoticeRelativeTime(timestampIso: string, referenceDate: Date = new Date()): string {
  const date = new Date(timestampIso);
  if (Number.isNaN(date.getTime())) return 'Recently';
  const diffMs = referenceDate.getTime() - date.getTime();
  const diffMins = Math.max(0, Math.floor(diffMs / (1000 * 60)));

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function resolveMemberMatch(assigneeOrId: string, members: TeamMember[]): TeamMember | undefined {
  const normalized = assigneeOrId.trim().toLowerCase();
  if (!normalized || normalized === 'unassigned') return undefined;
  return members.find(
    (m) => m.id.toLowerCase() === normalized || m.name.toLowerCase() === normalized
  );
}

export function normalizeTaskAssignee(task: Task, members: TeamMember[]): Task {
  const matched =
    resolveMemberMatch(task.assigneeId, members) ??
    (task.assignee ? resolveMemberMatch(task.assignee, members) : undefined);

  if (matched) {
    return {
      ...task,
      assigneeId: matched.id,
      assignee: matched.name,
    };
  }

  const fallbackAssignee = task.assignee?.trim() || (task.assigneeId?.trim() ? task.assigneeId : 'Unassigned');
  return {
    ...task,
    assigneeId: task.assigneeId?.trim() || '',
    assignee: fallbackAssignee,
  };
}

export function moveTaskToUserInList(
  tasks: Task[],
  taskId: string,
  newAssignee: string,
  members: TeamMember[],
  newStatus?: TaskStatus,
  now: Date = new Date()
): Task[] {
  const trimmed = newAssignee.trim();
  const isUnassigned = !trimmed || trimmed.toLowerCase() === 'unassigned';
  const matched = isUnassigned ? undefined : resolveMemberMatch(trimmed, members);
  const timestamp = now.toISOString();

  return tasks.map((task) => {
    if (task.id !== taskId) return task;
    const resolvedStatus = newStatus ?? task.status;
    const nextPct =
      resolvedStatus === 'Completed'
        ? 100
        : newStatus && task.completionPct === 100
        ? 75
        : task.completionPct;

    return {
      ...task,
      assigneeId: isUnassigned ? '' : matched?.id ?? trimmed,
      assignee: isUnassigned ? 'Unassigned' : matched?.name ?? trimmed,
      status: resolvedStatus,
      completionPct: nextPct,
      updatedAt: timestamp,
    };
  });
}

export interface UserWorkloadSummary {
  activeTaskCount: number;
  activeEstimatedHours: number;
  isOverloaded: boolean;
}

export function computeUserActiveWorkload(tasks: Task[]): UserWorkloadSummary {
  const activeTasks = tasks.filter((t) => t.status !== 'Completed' && t.status !== 'Done');
  const activeEstimatedHours = Math.round(
    activeTasks.reduce((sum, t) => sum + Math.max(0, t.estimatedHours), 0)
  );
  return {
    activeTaskCount: activeTasks.length,
    activeEstimatedHours,
    isOverloaded: activeEstimatedHours > 25,
  };
}

export const PROCESS_STAGES: ProcessStage[] = ['To Do', 'In Progress', 'Review', 'Done'];

export function normalizeTaskStatus(status: TaskStatus): TaskStatus {
  if (status === 'Todo') return 'To Do';
  if (status === 'Done') return 'Completed';
  return status;
}

export function toProcessStage(status: TaskStatus): ProcessStage {
  switch (status) {
    case 'Completed':
    case 'Done':
      return 'Done';
    case 'In Progress':
      return 'In Progress';
    case 'Review':
    case 'Blocked':
      return 'Review';
    default:
      return 'To Do';
  }
}

export function fromProcessStage(stage: ProcessStage): TaskStatus {
  return stage === 'Done' ? 'Completed' : stage;
}

export interface ProcessStageStats {
  stage: ProcessStage;
  count: number;
  estimatedHours: number;
  wipLimit: number | null;
  isOverWipLimit: boolean;
}

export function computeProcessStageStats(tasks: Task[], stage: ProcessStage): ProcessStageStats {
  const stageTasks = tasks.filter((t) => toProcessStage(t.status) === stage);
  const count = stageTasks.length;
  const estimatedHours = Math.round(
    stageTasks.reduce((sum, t) => sum + Math.max(0, t.estimatedHours), 0)
  );
  const wipLimit = PROCESS_WIP_LIMITS[stage];
  return {
    stage,
    count,
    estimatedHours,
    wipLimit,
    isOverWipLimit: wipLimit !== null && count > wipLimit,
  };
}
