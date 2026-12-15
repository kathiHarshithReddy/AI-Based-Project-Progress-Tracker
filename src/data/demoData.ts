import { Notice, ProjectMeta, Task, TeamMember } from '../types/project';

export const PROJECT_META: ProjectMeta = {
  name: 'Enterprise AI Workflow Automation',
  client: 'Sudoboat',
  department: 'Dept. of ISE',
  institution: 'CMR Institute of Technology, Bengaluru',
  sprintName: 'Sprint 4 · Release Candidate',
};

export const TEAM_ROSTER: TeamMember[] = [
  {
    id: 'harshith',
    name: 'Harshith Reddy K',
    usn: '1CR24IS076',
    role: 'Lead Full-Stack & AI Engineer',
    avatarUrl: '/src/assets/images/avatar_harshith_1796013413688.jpg',
    initials: 'HR',
    weeklyCapacityHours: 32,
  },
  {
    id: 'jiya',
    name: 'Jiya',
    usn: '1CR24IS082',
    role: 'Backend & Data Engineer',
    avatarUrl: '/src/assets/images/avatar_jiya_1796013414079.jpg',
    initials: 'JY',
    weeklyCapacityHours: 32,
  },
  {
    id: 'ramya',
    name: 'Ramya Kulkarni',
    usn: '1CR24IS140',
    role: 'Frontend & QA Engineer',
    avatarUrl: '/src/assets/images/avatar_ramya_1796013414444.jpg',
    initials: 'RK',
    weeklyCapacityHours: 32,
  },
];

export const CLIENT_LEAD_MEMBER: TeamMember = {
  id: 'vignesh',
  name: 'Vignesh G',
  usn: 'SUDO-PM',
  role: 'Client Lead & Technical Reviewer',
  avatarUrl: '',
  initials: 'VG',
  weeklyCapacityHours: 25,
};

export const BOARD_MEMBERS: TeamMember[] = [...TEAM_ROSTER, CLIENT_LEAD_MEMBER];

export function formatLocalISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getRelativeISODate(offsetDays: number, baseDate: Date = new Date()): string {
  const target = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + offsetDays);
  return formatLocalISODate(target);
}

export function createDemoTasks(baseDate: Date = new Date()): Task[] {
  const timestamp = baseDate.toISOString();
  return [
    {
      id: 'SB-101',
      title: 'Multi-Agent Workflow Orchestrator API',
      description:
        'Implement Express orchestration endpoints with retry queues and deterministic state checkpoints for Sudoboat enterprise triggers.',
      assigneeId: 'harshith',
      assignee: 'Harshith Reddy K',
      status: 'Completed',
      priority: 'Critical',
      deadline: getRelativeISODate(-5, baseDate),
      estimatedHours: 14,
      completionPct: 100,
      blockers: '',
      updatedAt: timestamp,
    },
    {
      id: 'SB-102',
      title: 'Webhook Event Ingestion & Schema Validator',
      description:
        'Validate incoming ERP and CRM webhook payloads using strict JSON schemas before routing events into the worker pipeline.',
      assigneeId: 'jiya',
      assignee: 'Jiya',
      status: 'Blocked',
      priority: 'Critical',
      deadline: getRelativeISODate(-3, baseDate),
      estimatedHours: 12,
      completionPct: 60,
      blockers: 'Waiting on Sudoboat staging sandbox OAuth client credentials and webhook signing secret.',
      updatedAt: timestamp,
    },
    {
      id: 'SB-103',
      title: 'Vector Embeddings & Semantic Document Indexer',
      description:
        'Build batch chunking and metadata tagging pipeline for enterprise SOP PDFs so workflow steps retrieve grounded context.',
      assigneeId: 'jiya',
      assignee: 'Jiya',
      status: 'In Progress',
      priority: 'High',
      deadline: getRelativeISODate(-2, baseDate),
      estimatedHours: 16,
      completionPct: 70,
      blockers: 'Large PDF OCR batch latency exceeded 8s SLA; optimizing chunk concurrency.',
      updatedAt: timestamp,
    },
    {
      id: 'SB-104',
      title: 'Prompt Guardrails & Structured JSON Evaluator',
      description:
        'Enforce deterministic schema validation and hallucination fallback checks on LLM workflow node outputs.',
      assigneeId: 'harshith',
      assignee: 'Harshith Reddy K',
      status: 'In Progress',
      priority: 'Critical',
      deadline: getRelativeISODate(0, baseDate),
      estimatedHours: 10,
      completionPct: 75,
      blockers: '',
      updatedAt: timestamp,
    },
    {
      id: 'SB-105',
      title: 'Workflow Execution Audit Log & Diff Viewer',
      description:
        'Build searchable execution trace table showing node inputs, latency, and step-by-step payload diffs for QA sign-off.',
      assigneeId: 'ramya',
      assignee: 'Ramya Kulkarni',
      status: 'In Progress',
      priority: 'High',
      deadline: getRelativeISODate(1, baseDate),
      estimatedHours: 10,
      completionPct: 65,
      blockers: '',
      updatedAt: timestamp,
    },
    {
      id: 'SB-106',
      title: 'Role-Based Approval Gate UI & Notifications',
      description:
        'Create human-in-the-loop approval drawer allowing ops managers to approve or reject high-risk automated actions.',
      assigneeId: 'ramya',
      assignee: 'Ramya Kulkarni',
      status: 'Completed',
      priority: 'High',
      deadline: getRelativeISODate(-4, baseDate),
      estimatedHours: 9,
      completionPct: 100,
      blockers: '',
      updatedAt: timestamp,
    },
    {
      id: 'SB-107',
      title: 'Tenant Rate Limiter & Token Quota Middleware',
      description:
        'Add Redis-backed sliding window rate limiting and per-workspace LLM token budget alerts across all API routes.',
      assigneeId: 'jiya',
      assignee: 'Jiya',
      status: 'To Do',
      priority: 'High',
      deadline: getRelativeISODate(4, baseDate),
      estimatedHours: 11,
      completionPct: 15,
      blockers: 'Dependent on SB-102 webhook contract finalization.',
      updatedAt: timestamp,
    },
    {
      id: 'SB-108',
      title: 'Automated E2E Regression & Load Test Suite',
      description:
        'Write Playwright and API integration tests covering workflow triggers, error retries, and concurrent tenant runs.',
      assigneeId: 'ramya',
      assignee: 'Ramya Kulkarni',
      status: 'To Do',
      priority: 'Medium',
      deadline: getRelativeISODate(6, baseDate),
      estimatedHours: 8,
      completionPct: 0,
      blockers: '',
      updatedAt: timestamp,
    },
    {
      id: 'SB-109',
      title: 'Sudoboat Client Deployment Runbook & Telemetry',
      description:
        'Document environment variables, Cloud Run health checks, and stakeholder handover guide for Sprint 4 evaluation.',
      assigneeId: 'vignesh',
      assignee: 'Vignesh G',
      status: 'To Do',
      priority: 'Low',
      deadline: getRelativeISODate(8, baseDate),
      estimatedHours: 6,
      completionPct: 20,
      blockers: '',
      updatedAt: timestamp,
    },
  ];
}

export function createDemoNotices(baseDate: Date = new Date()): Notice[] {
  const hoursAgo = (hrs: number) => new Date(baseDate.getTime() - hrs * 60 * 60 * 1000).toISOString();

  return [
    {
      id: 'NT-101',
      title: 'Client Demo Review with Vignesh G',
      message:
        'Sudoboat Sprint 4 Release Candidate walkthrough with Vignesh G is scheduled for Thursday at 4:00 PM IST. Please ensure SB-104 prompt guardrails and SB-105 execution audit diffs are verified on staging before the call.',
      category: 'Client Update',
      author: 'Harshith Reddy K',
      timestamp: hoursAgo(2),
      isPinned: true,
    },
    {
      id: 'NT-102',
      title: 'API Schema Freeze & Webhook Signing Secret',
      message:
        'Express orchestration endpoints (SB-101) are frozen for Sprint 4 RC. Jiya is coordinating with Sudoboat DevOps to unblock SB-102 staging OAuth credentials and signing secrets ahead of integration testing.',
      category: 'Urgent',
      author: 'Harshith Reddy K',
      timestamp: hoursAgo(6),
      isPinned: true,
    },
    {
      id: 'NT-103',
      title: 'QA Regression & Audit Log Testing Window',
      message:
        'Playwright E2E regression and Workflow Execution Audit Log UI verification window is open through Friday. Log any payload diff mismatches or latency spikes directly on SB-108.',
      category: 'Milestone',
      author: 'Ramya Kulkarni',
      timestamp: hoursAgo(22),
      isPinned: false,
    },
    {
      id: 'NT-104',
      title: 'CMRIT Dept. of ISE Evaluation Telemetry Sync',
      message:
        'Printable PDF evaluation report and deployment runbook (SB-109) are updated to reflect current Sprint 4 velocity and CMR Institute of Technology mini-project submission guidelines.',
      category: 'General',
      author: 'Jiya',
      timestamp: hoursAgo(46),
      isPinned: false,
    },
  ];
}
