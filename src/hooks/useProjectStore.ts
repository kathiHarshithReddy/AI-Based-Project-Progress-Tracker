import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BOARD_MEMBERS,
  createDemoNotices,
  createDemoTasks,
  formatLocalISODate,
  PROJECT_META,
  TEAM_ROSTER,
} from '../data/mockProjectData';
import {
  AIAnalysisResult,
  AppTheme,
  ChatMessage,
  Notice,
  NoticeFormData,
  Task,
  TaskFilters,
  TaskFormData,
  TaskStatus,
} from '../types/project';
import {
  applyRebalancingSuggestion,
  bulkAssignTasks,
  bulkDeleteTasks,
  bulkUpdateTaskStatus,
  calculateKPIs,
  computeTeamWorkload,
  createNoticeItem,
  deleteNoticeById,
  filterTasks,
  getLatestPinnedNotice,
  getNextTheme,
  moveTaskToUserInList,
  normalizeTaskAssignee,
  normalizeTaskStatus,
  parseStoredTheme,
  resolveMemberMatch,
  runHeuristicAnalysis,
  sortNotices,
  THEME_STORAGE_KEY,
  togglePinNoticeById,
} from '../utils/projectLogic';

const STORAGE_KEY_TASKS = 'ai_tracker_sudoboat_tasks_v1';
const STORAGE_KEY_NOTICES = 'ai_tracker_sudoboat_notices_v1';
const STORAGE_KEY_SEEN_NOTICES = 'ai_tracker_sudoboat_seen_notices_v1';
const STORAGE_KEY_AI = 'ai_tracker_sudoboat_ai_v1';

export const DEFAULT_FILTERS: TaskFilters = {
  search: '',
  assigneeId: 'ALL',
  status: 'ALL',
  priority: 'ALL',
};

function loadSavedTasks(): Task[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_TASKS);
    if (!raw) return createDemoTasks();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map((t) => normalizeTaskAssignee(t as Task, BOARD_MEMBERS));
    }
  } catch {
    // Ignore storage parse failure and fall back to demo seed
  }
  return createDemoTasks();
}

function loadSavedNotices(): Notice[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_NOTICES);
    if (!raw) return createDemoNotices();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
    // Ignore storage parse failure and fall back to demo seed
  }
  return createDemoNotices();
}

function loadSeenNoticeIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SEEN_NOTICES);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((id): id is string => typeof id === 'string');
    }
  } catch {
    // Ignore storage parse failure
  }
  return [];
}

function loadSavedAnalysis(): AIAnalysisResult | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_AI);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.bottlenecks) && Array.isArray(parsed.priorityQueue)) {
      return parsed;
    }
  } catch {
    // Ignore invalid cached AI output
  }
  return null;
}

function loadSavedTheme(): AppTheme {
  try {
    return parseStoredTheme(localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return 'light';
  }
}

export function useProjectStore() {
  const [tasks, setTasks] = useState<Task[]>(loadSavedTasks);
  const [notices, setNotices] = useState<Notice[]>(loadSavedNotices);
  const [seenNoticeIds, setSeenNoticeIds] = useState<string[]>(loadSeenNoticeIds);
  const [analysis, setAnalysis] = useState<AIAnalysisResult | null>(loadSavedAnalysis);
  const [theme, setTheme] = useState<AppTheme>(loadSavedTheme);
  const [filters, setFilters] = useState<TaskFilters>(DEFAULT_FILTERS);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [undoTasksSnapshot, setUndoTasksSnapshot] = useState<Task[] | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  useEffect(() => {
    const isDark = theme === 'slate-dark';
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage failure
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_TASKS, JSON.stringify(tasks));
    } catch {
      // Ignore quota errors
    }
  }, [tasks]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_NOTICES, JSON.stringify(notices));
    } catch {
      // Ignore quota errors
    }
  }, [notices]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_SEEN_NOTICES, JSON.stringify(seenNoticeIds));
    } catch {
      // Ignore quota errors
    }
  }, [seenNoticeIds]);

  useEffect(() => {
    try {
      if (analysis) {
        localStorage.setItem(STORAGE_KEY_AI, JSON.stringify(analysis));
      } else {
        localStorage.removeItem(STORAGE_KEY_AI);
      }
    } catch {
      // Ignore quota errors
    }
  }, [analysis]);

  useEffect(() => {
    if (!statusNotice) return;
    const timer = window.setTimeout(() => {
      setStatusNotice(null);
      setUndoTasksSnapshot(null);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [statusNotice]);

  const kpis = useMemo(() => calculateKPIs(tasks, TEAM_ROSTER), [tasks]);
  const filteredTasks = useMemo(() => filterTasks(tasks, filters), [tasks, filters]);
  const teamWorkload = useMemo(() => computeTeamWorkload(tasks, TEAM_ROSTER), [tasks]);
  const sortedNotices = useMemo(() => sortNotices(notices), [notices]);
  const latestPinnedNotice = useMemo(() => getLatestPinnedNotice(notices), [notices]);
  const pinnedNoticesCount = useMemo(() => notices.filter((n) => n.isPinned).length, [notices]);
  const unreadNoticesCount = useMemo(() => {
    const seenSet = new Set(seenNoticeIds);
    return notices.filter((n) => !seenSet.has(n.id)).length;
  }, [notices, seenNoticeIds]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => getNextTheme(prev));
  }, []);

  const saveTask = useCallback(
    (formData: TaskFormData, existingTaskId?: string) => {
      const nowIso = new Date().toISOString();
      const matched = resolveMemberMatch(formData.assigneeId, BOARD_MEMBERS);
      const resolvedAssignee = formData.assignee ?? matched?.name ?? 'Unassigned';
      const normalizedForm: TaskFormData & { assignee: string } = {
        ...formData,
        assigneeId: matched?.id ?? formData.assigneeId,
        assignee: resolvedAssignee,
      };

      if (existingTaskId) {
        setTasks((prev) =>
          prev.map((t) =>
            t.id === existingTaskId
              ? {
                  ...t,
                  ...normalizedForm,
                  updatedAt: nowIso,
                }
              : t
          )
        );
        setStatusNotice(`Updated ${existingTaskId}: ${formData.title}`);
      } else {
        setTasks((prev) => {
          const maxNum = prev.reduce((max, t) => {
            const match = t.id.match(/SB-(\d+)/);
            const num = match ? Number(match[1]) : 100;
            return Math.max(max, num);
          }, 100);
          const newTask: Task = {
            id: `SB-${maxNum + 1}`,
            ...normalizedForm,
            updatedAt: nowIso,
          };
          setStatusNotice(`Added ${newTask.id}: ${newTask.title}`);
          return [newTask, ...prev];
        });
      }
    },
    []
  );

  const deleteTask = useCallback(
    (taskId: string) => {
      const target = tasks.find((t) => t.id === taskId);
      setUndoTasksSnapshot(tasks);
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      if (target) {
        setStatusNotice(`Removed ${target.id}`);
      }
    },
    [tasks]
  );

  const bulkStatusChange = useCallback((taskIds: string[], nextStatus: TaskStatus) => {
    setUndoTasksSnapshot(null);
    setTasks((prev) => bulkUpdateTaskStatus(prev, taskIds, nextStatus));
    setStatusNotice(`Updated status to "${nextStatus}" for ${taskIds.length} ${taskIds.length === 1 ? 'task' : 'tasks'}.`);
  }, []);

  const bulkAssign = useCallback((taskIds: string[], assigneeId: string) => {
    setUndoTasksSnapshot(null);
    const memberName = BOARD_MEMBERS.find((m) => m.id === assigneeId)?.name ?? 'team member';
    setTasks((prev) => bulkAssignTasks(prev, taskIds, assigneeId, new Date(), BOARD_MEMBERS));
    setStatusNotice(`Assigned ${taskIds.length} ${taskIds.length === 1 ? 'task' : 'tasks'} to ${memberName}.`);
  }, []);

  const moveTaskToUser = useCallback((taskId: string, newAssignee: string, newStatus?: TaskStatus) => {
    setUndoTasksSnapshot(null);
    setTasks((prev) => {
      const target = prev.find((t) => t.id === taskId);
      const updated = moveTaskToUserInList(prev, taskId, newAssignee, BOARD_MEMBERS, newStatus);
      const movedTask = updated.find((t) => t.id === taskId);
      if (target && movedTask) {
        setStatusNotice(`Moved ${taskId} to ${movedTask.assignee}${newStatus ? ` (${newStatus})` : ''}.`);
      }
      return updated;
    });
  }, []);

  const bulkDelete = useCallback(
    (taskIds: string[]) => {
      setUndoTasksSnapshot(tasks);
      setTasks((prev) => bulkDeleteTasks(prev, taskIds));
      setStatusNotice(`Deleted ${taskIds.length} ${taskIds.length === 1 ? 'task' : 'tasks'}.`);
    },
    [tasks]
  );

  const undoDelete = useCallback(() => {
    if (!undoTasksSnapshot) return;
    setTasks(undoTasksSnapshot);
    setUndoTasksSnapshot(null);
    setStatusNotice('Restored deleted tasks.');
  }, [undoTasksSnapshot]);

  const updateTaskStatus = useCallback((taskId: string, rawStatus: TaskStatus) => {
    const nextStatus = normalizeTaskStatus(rawStatus);
    const nowIso = new Date().toISOString();
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        const nextPct =
          nextStatus === 'Completed' ? 100 : t.completionPct === 100 ? 75 : t.completionPct;
        return {
          ...t,
          status: nextStatus,
          completionPct: nextPct,
          updatedAt: nowIso,
        };
      })
    );
  }, []);

  const progressChange = useCallback((taskId: string, nextPct: number) => {
    const nowIso = new Date().toISOString();
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        const nextStatus: TaskStatus =
          nextPct === 100
            ? 'Completed'
            : t.status === 'Completed'
            ? 'In Progress'
            : nextPct > 0 && t.status === 'To Do'
            ? 'In Progress'
            : t.status;
        return {
          ...t,
          completionPct: nextPct,
          status: nextStatus,
          updatedAt: nowIso,
        };
      })
    );
  }, []);

  const addNotice = useCallback((formData: NoticeFormData) => {
    setNotices((prev) => {
      const created = createNoticeItem(prev, formData);
      setStatusNotice(`Posted notice: ${created.title}`);
      setSeenNoticeIds((seen) => (seen.includes(created.id) ? seen : [...seen, created.id]));
      return [created, ...prev];
    });
  }, []);

  const deleteNotice = useCallback((noticeId: string) => {
    setNotices((prev) => {
      const target = prev.find((n) => n.id === noticeId);
      if (target) {
        setStatusNotice(`Deleted notice: ${target.title}`);
      }
      return deleteNoticeById(prev, noticeId);
    });
    setSeenNoticeIds((prev) => prev.filter((id) => id !== noticeId));
  }, []);

  const togglePinNotice = useCallback((noticeId: string) => {
    setNotices((prev) => {
      const target = prev.find((n) => n.id === noticeId);
      if (target) {
        setStatusNotice(target.isPinned ? `Unpinned "${target.title}"` : `Pinned "${target.title}"`);
      }
      return togglePinNoticeById(prev, noticeId);
    });
  }, []);

  const markNoticesSeen = useCallback(() => {
    setSeenNoticeIds((prev) => {
      const next = new Set(prev);
      for (const notice of notices) {
        next.add(notice.id);
      }
      return Array.from(next);
    });
  }, [notices]);

  const resetDemoData = useCallback(() => {
    const freshTasks = createDemoTasks();
    const freshNotices = createDemoNotices();
    setTasks(freshTasks);
    setNotices(freshNotices);
    setSeenNoticeIds([]);
    setAnalysis(null);
    setFilters(DEFAULT_FILTERS);
    setAnalysisError(null);
    setChatMessages([]);
    localStorage.removeItem(STORAGE_KEY_AI);
    localStorage.removeItem(STORAGE_KEY_SEEN_NOTICES);
    setStatusNotice('Restored Sudoboat Sprint 4 demo dataset & notices.');
  }, []);

  const runAIAnalysis = useCallback(async () => {
    setIsAnalyzing(true);
    setAnalysisError(null);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tasks,
          team: TEAM_ROSTER,
          project: PROJECT_META,
          currentDate: formatLocalISODate(new Date()),
        }),
      });

      if (!response.ok) {
        throw new Error(`Analysis endpoint returned ${response.status}`);
      }

      const result: AIAnalysisResult = await response.json();
      setAnalysis(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach AI analysis service';
      const fallback = runHeuristicAnalysis(
        tasks,
        TEAM_ROSTER,
        new Date(),
        `Server unreachable (${msg}); executed client-side heuristic risk engine.`
      );
      setAnalysis(fallback);
    } finally {
      setIsAnalyzing(false);
    }
  }, [tasks]);

  const applySuggestion = useCallback(
    (suggestionId: string) => {
      if (!analysis) return;
      const target = analysis.rebalancingSuggestions.find((s) => s.id === suggestionId);
      if (!target || target.applied) return;

      setTasks((prev) => applyRebalancingSuggestion(prev, target));
      setAnalysis((prev) =>
        prev
          ? {
              ...prev,
              rebalancingSuggestions: prev.rebalancingSuggestions.map((s) =>
                s.id === suggestionId ? { ...s, applied: true } : s
              ),
            }
          : null
      );
      setStatusNotice(`Reassigned ${target.taskId} to ${target.toAssigneeName}.`);
    },
    [analysis]
  );

  const dismissStatusNotice = useCallback(() => {
    setStatusNotice(null);
    setUndoTasksSnapshot(null);
  }, []);

  return {
    tasks,
    notices: sortedNotices,
    analysis,
    theme,
    filters,
    setFilters,
    isAnalyzing,
    analysisError,
    statusNotice,
    undoTasksSnapshot,
    chatMessages,
    setChatMessages,
    kpis,
    filteredTasks,
    teamWorkload,
    pinnedNoticesCount,
    unreadNoticesCount,
    latestPinnedNotice,
    toggleTheme,
    saveTask,
    deleteTask,
    bulkStatusChange,
    bulkAssign,
    moveTaskToUser,
    bulkDelete,
    undoDelete,
    updateTaskStatus,
    statusChange: updateTaskStatus,
    progressChange,
    addNotice,
    deleteNotice,
    togglePinNotice,
    markNoticesSeen,
    resetDemoData,
    runAIAnalysis,
    applySuggestion,
    dismissStatusNotice,
  };
}
