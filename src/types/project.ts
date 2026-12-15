export type TaskStatus = 'To Do' | 'Todo' | 'In Progress' | 'Blocked' | 'Review' | 'Completed' | 'Done';

export type ProcessStage = 'To Do' | 'In Progress' | 'Review' | 'Done';

export const PROCESS_WIP_LIMITS: Record<ProcessStage, number | null> = {
  'To Do': null,
  'In Progress': 4,
  Review: 3,
  Done: null,
};

export type TaskPriority = 'Critical' | 'Urgent' | 'High' | 'Medium' | 'Low';

export type ActiveTab = 'dashboard' | 'process-kanban' | 'user-kanban' | 'notices' | 'ai-insights' | 'reports';

export type DashboardViewMode = 'list' | 'board';

export type AppTheme = 'light' | 'slate-dark';

export type TaskAssignee = 'Harshith Reddy K' | 'Jiya' | 'Ramya Kulkarni' | 'Vignesh G' | string;

export type NoticeCategory = 'Urgent' | 'Milestone' | 'Client Update' | 'General';

export interface Notice {
  id: string;
  title: string;
  message: string;
  category: NoticeCategory;
  author: string;
  timestamp: string;
  isPinned: boolean;
}

export interface NoticeFormData {
  title: string;
  message: string;
  category: NoticeCategory;
  author: string;
  isPinned: boolean;
}

export interface TeamMember {
  id: string;
  name: string;
  usn: string;
  role: string;
  avatarUrl: string;
  initials: string;
  weeklyCapacityHours: number;
}

export interface ProjectMeta {
  name: string;
  client: string;
  department: string;
  institution: string;
  sprintName: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  assigneeId: string;
  assignee: TaskAssignee;
  status: TaskStatus;
  priority: TaskPriority;
  deadline: string; // YYYY-MM-DD
  estimatedHours: number;
  completionPct: number; // 0-100
  blockers: string;
  updatedAt: string;
}

export interface TaskFormData {
  title: string;
  description: string;
  assigneeId: string;
  assignee?: TaskAssignee;
  status: TaskStatus;
  priority: TaskPriority;
  deadline: string;
  estimatedHours: number;
  completionPct: number;
  blockers: string;
}

export interface TaskFilters {
  search: string;
  assigneeId: string; // 'ALL' or member id
  status: 'ALL' | TaskStatus;
  priority: 'ALL' | TaskPriority;
}

export interface BottleneckAlert {
  taskId: string;
  taskTitle: string;
  assigneeName: string;
  severity: 'Critical' | 'High' | 'Moderate';
  delayRiskReason: string;
  overloadedMemberFlag?: string;
}

export interface PriorityRecommendation {
  rank: number;
  taskId: string;
  taskTitle: string;
  assigneeName: string;
  deadline: string;
  priority: TaskPriority;
  reasoning: string;
}

export interface RebalancingSuggestion {
  id: string;
  taskId: string;
  taskTitle: string;
  fromAssigneeId: string;
  fromAssigneeName: string;
  toAssigneeId: string;
  toAssigneeName: string;
  impactHours: number;
  rationale: string;
  applied: boolean;
}

export interface AIAnalysisResult {
  generatedAt: string;
  source: 'gemini' | 'heuristic';
  fallbackReason?: string;
  executiveSummary: string;
  bottlenecks: BottleneckAlert[];
  priorityQueue: PriorityRecommendation[];
  rebalancingSuggestions: RebalancingSuggestion[];
}

export interface KPIData {
  overallCompletionPct: number;
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  blockedTasks: number;
  overdueOrAtRiskCount: number;
  overdueCount: number;
  dueSoonCount: number;
  totalEstimatedHours: number;
  completedHours: number;
  activeVelocityHours: number;
}

export interface TeamWorkloadRow {
  memberId: string;
  name: string;
  shortName: string;
  usn: string;
  role: string;
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  overdueTasks: number;
  completedHours: number;
  pendingOnTrackHours: number;
  overdueOrBlockedHours: number;
  totalAssignedHours: number;
  capacityHours: number;
  utilizationPct: number;
  isOverloaded: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: string;
}

export interface TaskTemplate {
  id: string;
  label: string;
  description: string;
  estimatedHours: number;
  priority: TaskPriority;
  status: TaskStatus;
  titlePlaceholder: string;
}


