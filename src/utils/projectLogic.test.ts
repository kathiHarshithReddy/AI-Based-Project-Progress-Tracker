import test from 'node:test';
import assert from 'node:assert/strict';
import { BOARD_MEMBERS, createDemoNotices, createDemoTasks, PROJECT_META, TEAM_ROSTER } from '../data/mockProjectData';
import {
  applyRebalancingSuggestion,
  buildProjectChatContext,
  bulkAssignTasks,
  bulkDeleteTasks,
  bulkUpdateTaskStatus,
  calculateKPIs,
  computeProcessStageStats,
  computeTeamWorkload,
  computeUserActiveWorkload,
  createNoticeItem,
  deleteNoticeById,
  filterNotices,
  filterTasks,
  fromProcessStage,
  generateCSVReport,
  getDeadlineStatus,
  getLatestPinnedNotice,
  getNextTheme,
  getTaskTemplateById,
  moveTaskToUserInList,
  normalizeTaskAssignee,
  normalizeTaskStatus,
  parseStoredTheme,
  PROCESS_STAGES,
  runHeuristicAnalysis,
  sortNotices,
  TASK_TEMPLATES,
  togglePinNoticeById,
  toProcessStage,
} from './projectLogic';

const FIXED_DATE = new Date(2026, 10, 29); // 2026-11-29

test('demo data seeds 9 tasks with exactly 2 overdue and 2 due within 48 hours', () => {
  const tasks = createDemoTasks(FIXED_DATE);
  assert.equal(tasks.length, 9);

  const overdue = tasks.filter((t) => getDeadlineStatus(t.deadline, t.status, FIXED_DATE).urgency === 'overdue');
  const dueSoon = tasks.filter((t) => getDeadlineStatus(t.deadline, t.status, FIXED_DATE).urgency === 'due-soon');

  assert.equal(overdue.length, 2);
  assert.equal(dueSoon.length, 2);
});

test('getDeadlineStatus formats overdue, due today, due tomorrow, and completed accurately', () => {
  assert.equal(getDeadlineStatus('2026-11-26', 'In Progress', FIXED_DATE).label, 'Overdue by 3 days');
  assert.equal(getDeadlineStatus('2026-11-29', 'In Progress', FIXED_DATE).label, 'Due Today');
  assert.equal(getDeadlineStatus('2026-11-30', 'To Do', FIXED_DATE).label, 'Due Tomorrow');
  assert.equal(getDeadlineStatus('2026-11-20', 'Completed', FIXED_DATE).label, 'Completed');
});

test('calculateKPIs computes weighted completion, overdue counts, and velocity', () => {
  const tasks = createDemoTasks(FIXED_DATE);
  const kpis = calculateKPIs(tasks, TEAM_ROSTER, FIXED_DATE);

  assert.equal(kpis.totalTasks, 9);
  assert.equal(kpis.completedTasks, 2);
  assert.equal(kpis.blockedTasks, 1);
  assert.equal(kpis.overdueCount, 2);
  assert.equal(kpis.dueSoonCount, 2);
  assert.ok(kpis.overallCompletionPct > 0 && kpis.overallCompletionPct < 100);
  assert.ok(kpis.activeVelocityHours > 0);
});

test('filterTasks filters by assignee, status, priority, and search text', () => {
  const tasks = createDemoTasks(FIXED_DATE);

  const jiyaBlocked = filterTasks(tasks, {
    search: '',
    assigneeId: 'jiya',
    status: 'Blocked',
    priority: 'ALL',
  });
  assert.equal(jiyaBlocked.length, 1);
  assert.equal(jiyaBlocked[0].id, 'SB-102');

  const searchMatches = filterTasks(tasks, {
    search: 'webhook',
    assigneeId: 'ALL',
    status: 'ALL',
    priority: 'ALL',
  });
  assert.equal(searchMatches.length, 2); // SB-102 title & SB-107 blocker reference
});

test('runHeuristicAnalysis returns bottlenecks, top 5 priorities, and actionable rebalancing suggestions', () => {
  const tasks = createDemoTasks(FIXED_DATE);
  const analysis = runHeuristicAnalysis(tasks, TEAM_ROSTER, FIXED_DATE);

  assert.equal(analysis.source, 'heuristic');
  assert.ok(analysis.bottlenecks.length >= 3);
  assert.equal(analysis.priorityQueue.length, 5);
  assert.ok(analysis.rebalancingSuggestions.length >= 1);

  const suggestion = analysis.rebalancingSuggestions[0];
  const updatedTasks = applyRebalancingSuggestion(tasks, suggestion, FIXED_DATE);
  const reassigned = updatedTasks.find((t) => t.id === suggestion.taskId);
  assert.equal(reassigned?.assigneeId, suggestion.toAssigneeId);
});

test('computeTeamWorkload tracks per-engineer capacity and hours accurately', () => {
  const tasks = createDemoTasks(FIXED_DATE);
  const workload = computeTeamWorkload(tasks, TEAM_ROSTER, FIXED_DATE);

  assert.equal(workload.length, 3);
  const jiyaRow = workload.find((w) => w.memberId === 'jiya');
  assert.ok(jiyaRow);
  assert.equal(jiyaRow.overdueTasks, 2);
  assert.equal(jiyaRow.isOverloaded, true);
});

test('generateCSVReport produces properly escaped CSV rows', () => {
  const tasks = createDemoTasks(FIXED_DATE);
  const csv = generateCSVReport(tasks, TEAM_ROSTER, 'Enterprise AI Workflow Automation', 'Sudoboat', FIXED_DATE);
  const lines = csv.split('\n');
  assert.ok(lines.length >= 13);
  assert.match(lines[0], /Enterprise AI Workflow Automation/);
  assert.match(lines[3], /Task ID,Title,Assignee/);
});

test('bulkUpdateTaskStatus, bulkAssignTasks, and bulkDeleteTasks operate on selected IDs cleanly', () => {
  const tasks = createDemoTasks(FIXED_DATE);
  const targetIds = ['SB-107', 'SB-108'];

  const statusUpdated = bulkUpdateTaskStatus(tasks, targetIds, 'Completed', FIXED_DATE);
  assert.equal(statusUpdated.find((t) => t.id === 'SB-107')?.status, 'Completed');
  assert.equal(statusUpdated.find((t) => t.id === 'SB-107')?.completionPct, 100);
  assert.equal(statusUpdated.find((t) => t.id === 'SB-108')?.status, 'Completed');
  assert.equal(statusUpdated.find((t) => t.id === 'SB-109')?.status, 'To Do');

  const reopened = bulkUpdateTaskStatus(statusUpdated, ['SB-107'], 'In Progress', FIXED_DATE);
  assert.equal(reopened.find((t) => t.id === 'SB-107')?.status, 'In Progress');
  assert.equal(reopened.find((t) => t.id === 'SB-107')?.completionPct, 75);

  const reassigned = bulkAssignTasks(tasks, targetIds, 'harshith', FIXED_DATE);
  assert.equal(reassigned.find((t) => t.id === 'SB-107')?.assigneeId, 'harshith');
  assert.equal(reassigned.find((t) => t.id === 'SB-108')?.assigneeId, 'harshith');

  const deleted = bulkDeleteTasks(tasks, targetIds);
  assert.equal(deleted.length, tasks.length - 2);
  assert.equal(deleted.some((t) => t.id === 'SB-107' || t.id === 'SB-108'), false);
});

test('buildProjectChatContext includes enriched task status, assignee names, and KPI summary', () => {
  const tasks = createDemoTasks(FIXED_DATE);
  const ctx = buildProjectChatContext(tasks, TEAM_ROSTER, PROJECT_META, FIXED_DATE);

  assert.equal(ctx.referenceDate, '2026-11-29');
  assert.equal(ctx.project.client, 'Sudoboat');
  assert.equal(ctx.tasks.length, 9);
  assert.equal(ctx.kpis.blockedTasks, 1);

  const blocked = ctx.tasks.find((t) => t.id === 'SB-102');
  assert.ok(blocked);
  assert.equal(blocked.assigneeName, 'Jiya');
  assert.equal(blocked.status, 'Blocked');
  assert.equal(blocked.urgency, 'overdue');
  assert.equal(blocked.scheduleStatus, 'Overdue by 3 days');
  assert.equal(blocked.remainingHours, 4.8);
});

test('TASK_TEMPLATES provides Bug Fix, Feature Development, and Documentation presets', () => {
  assert.ok(TASK_TEMPLATES.length >= 3);
  const bugFix = getTaskTemplateById('bug-fix');
  const feature = getTaskTemplateById('feature-development');
  const docs = getTaskTemplateById('documentation');

  assert.equal(bugFix?.label, 'Bug Fix');
  assert.equal(bugFix?.estimatedHours, 4);
  assert.ok(bugFix?.description.length && bugFix.description.length > 20);

  assert.equal(feature?.label, 'Feature Development');
  assert.equal(feature?.estimatedHours, 12);

  assert.equal(docs?.label, 'Documentation');
  assert.equal(docs?.estimatedHours, 3);
  assert.equal(docs?.priority, 'Medium');
});

test('parseStoredTheme and getNextTheme toggle cleanly between light and slate-dark', () => {
  assert.equal(parseStoredTheme(null), 'light');
  assert.equal(parseStoredTheme('unknown'), 'light');
  assert.equal(parseStoredTheme('slate-dark'), 'slate-dark');
  assert.equal(getNextTheme('light'), 'slate-dark');
  assert.equal(getNextTheme('slate-dark'), 'light');
});

test('Notice Board logic seeds demo notices, filters, sorts pinned first, creates, toggles pin, and deletes', () => {
  const notices = createDemoNotices(FIXED_DATE);
  assert.equal(notices.length, 4);
  assert.ok(notices.some((n) => n.title.includes('Vignesh G') && n.isPinned));

  const sorted = sortNotices(notices);
  assert.equal(sorted[0].isPinned, true);
  assert.equal(sorted[sorted.length - 1].isPinned, false);

  const urgentOnly = filterNotices(notices, 'Urgent');
  assert.equal(urgentOnly.length, 1);
  assert.equal(urgentOnly[0].category, 'Urgent');

  const created = createNoticeItem(
    notices,
    {
      title: 'Staging Smoke Test Complete',
      message: 'All endpoints healthy ahead of Sudoboat client demo.',
      category: 'Milestone',
      author: 'Ramya Kulkarni',
      isPinned: true,
    },
    new Date(FIXED_DATE.getTime() + 60 * 60 * 1000)
  );
  assert.equal(created.id, 'NT-105');

  const withCreated = [created, ...notices];
  assert.equal(getLatestPinnedNotice(withCreated)?.id, 'NT-105');

  const unpinned = togglePinNoticeById(withCreated, 'NT-105');
  assert.equal(unpinned.find((n) => n.id === 'NT-105')?.isPinned, false);

  const afterDelete = deleteNoticeById(unpinned, 'NT-105');
  assert.equal(afterDelete.length, 4);
  assert.equal(afterDelete.some((n) => n.id === 'NT-105'), false);
});

test('User Kanban Board logic populates all 4 team members, moves tasks, and flags >25h active workload', () => {
  const tasks = createDemoTasks(FIXED_DATE);
  const assignees = new Set(tasks.map((t) => t.assignee));
  assert.equal(assignees.has('Harshith Reddy K'), true);
  assert.equal(assignees.has('Jiya'), true);
  assert.equal(assignees.has('Ramya Kulkarni'), true);
  assert.equal(assignees.has('Vignesh G'), true);

  const jiyaActive = computeUserActiveWorkload(tasks.filter((t) => t.assignee === 'Jiya'));
  assert.equal(jiyaActive.activeTaskCount, 3);
  assert.equal(jiyaActive.activeEstimatedHours, 39);
  assert.equal(jiyaActive.isOverloaded, true);

  const vigneshActive = computeUserActiveWorkload(tasks.filter((t) => t.assignee === 'Vignesh G'));
  assert.equal(vigneshActive.activeTaskCount, 1);
  assert.equal(vigneshActive.isOverloaded, false);

  const moved = moveTaskToUserInList(tasks, 'SB-107', 'Vignesh G', BOARD_MEMBERS, 'Review', FIXED_DATE);
  const movedTask = moved.find((t) => t.id === 'SB-107');
  assert.equal(movedTask?.assigneeId, 'vignesh');
  assert.equal(movedTask?.assignee, 'Vignesh G');
  assert.equal(movedTask?.status, 'Review');

  const legacyTask = { ...tasks[0], assignee: '' };
  const normalized = normalizeTaskAssignee(legacyTask, BOARD_MEMBERS);
  assert.equal(normalized.assignee, 'Harshith Reddy K');
});

test('Process Kanban Board logic maps stages, enforces WIP limits, and normalizes Todo/Done aliases', () => {
  assert.deepEqual(PROCESS_STAGES, ['To Do', 'In Progress', 'Review', 'Done']);
  assert.equal(normalizeTaskStatus('Todo'), 'To Do');
  assert.equal(normalizeTaskStatus('Done'), 'Completed');
  assert.equal(toProcessStage('Blocked'), 'Review');
  assert.equal(fromProcessStage('Done'), 'Completed');

  const tasks = createDemoTasks(FIXED_DATE);
  const inProgressStats = computeProcessStageStats(tasks, 'In Progress');
  assert.equal(inProgressStats.count, 3);
  assert.equal(inProgressStats.wipLimit, 4);
  assert.equal(inProgressStats.isOverWipLimit, false);

  // Move two To Do tasks into In Progress -> 5 > 4 WIP limit
  const pushedOverLimit = tasks.map((t) =>
    t.id === 'SB-107' || t.id === 'SB-108' ? { ...t, status: 'In Progress' as const } : t
  );
  const overStats = computeProcessStageStats(pushedOverLimit, 'In Progress');
  assert.equal(overStats.count, 5);
  assert.equal(overStats.isOverWipLimit, true);
});


