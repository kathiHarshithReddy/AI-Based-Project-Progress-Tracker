import { useState } from 'react';
import {
  ArrowRight,
  BrainCircuit,
  Columns3,
  List,
  Moon,
  Pin,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Sun,
  Users,
} from 'lucide-react';
import { BOARD_MEMBERS, PROJECT_META, TEAM_ROSTER } from './data/mockProjectData';
import { ActiveTab, Task, TaskPriority, TaskStatus } from './types/project';
import { formatNoticeRelativeTime } from './utils/projectLogic';
import { DEFAULT_FILTERS, useProjectStore } from './hooks/useProjectStore';
import { KPISummaryStrip } from './components/KPISummaryStrip';
import { TaskListView } from './components/TaskListView';
import { TaskBoardView } from './components/TaskBoardView';
import { TaskModal } from './components/TaskModal';
import { AIInsightsPanel } from './components/AIInsightsPanel';
import { ReportsAnalytics } from './components/ReportsAnalytics';
import { PrintableEvaluationReport } from './components/PrintableEvaluationReport';
import { ProjectChatWidget } from './components/ProjectChatWidget';
import { NoticeBoard } from './components/NoticeBoard';
import { MobileNavbar, Navbar } from './components/Navbar';
import { UserKanbanBoard } from './components/UserKanbanBoard';
import { ProcessKanbanBoard } from './components/ProcessKanbanBoard';

export default function App() {
  const {
    tasks,
    notices,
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
    progressChange,
    addNotice,
    deleteNotice,
    togglePinNotice,
    markNoticesSeen,
    resetDemoData,
    runAIAnalysis,
    applySuggestion,
    dismissStatusNotice,
  } = useProjectStore();

  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [viewMode, setViewMode] = useState<'list' | 'board'>('list');
  const [kanbanAssigneeFilter, setKanbanAssigneeFilter] = useState<string>('ALL');
  const [kanbanPriorityFilter, setKanbanPriorityFilter] = useState<'ALL' | TaskPriority>('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [defaultAssigneeId, setDefaultAssigneeId] = useState<string | null>(null);
  const [defaultStatus, setDefaultStatus] = useState<TaskStatus | null>(null);

  const handleSelectTab = (tab: ActiveTab) => {
    setActiveTab(tab);
    if (tab === 'notices') {
      markNoticesSeen();
    }
  };

  const handleOpenNewTask = () => {
    setEditingTask(null);
    setDefaultAssigneeId(null);
    setDefaultStatus(null);
    setIsModalOpen(true);
  };

  const handleOpenAssignTaskForUser = (memberId: string) => {
    setEditingTask(null);
    setDefaultAssigneeId(memberId);
    setDefaultStatus(null);
    setIsModalOpen(true);
  };

  const handleOpenAddTaskForStage = (stageStatus: TaskStatus) => {
    setEditingTask(null);
    setDefaultAssigneeId(kanbanAssigneeFilter !== 'ALL' ? kanbanAssigneeFilter : null);
    setDefaultStatus(stageStatus);
    setIsModalOpen(true);
  };

  const handleOpenEditTask = (task: Task) => {
    setEditingTask(task);
    setDefaultAssigneeId(null);
    setDefaultStatus(null);
    setIsModalOpen(true);
  };

  const handleRunAIAnalysis = async () => {
    setActiveTab('ai-insights');
    await runAIAnalysis();
  };

  const isKanbanWorkspace = activeTab === 'process-kanban' || activeTab === 'user-kanban';

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[var(--bg-canvas)] text-[var(--text-primary)] transition-colors">
      <Navbar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        pinnedNoticesCount={pinnedNoticesCount}
        unreadNoticesCount={unreadNoticesCount}
        project={PROJECT_META}
        team={TEAM_ROSTER}
        teamWorkload={teamWorkload}
        onRunAIAnalysis={handleRunAIAnalysis}
      />

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract: Breadcrumb | Actions */}
        <header className="bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4 no-print transition-colors">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
              <span className="font-medium text-[var(--text-secondary)]">{PROJECT_META.client}</span>
              <span aria-hidden="true">/</span>
              <span className="truncate">{PROJECT_META.name}</span>
            </div>
            <h1 className="text-base sm:text-lg font-bold text-[var(--text-primary)] font-display truncate">
              AI-Based Project Progress Tracker
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-pressed={theme === 'slate-dark'}
              aria-label={theme === 'slate-dark' ? 'Switch to Light theme' : 'Switch to Slate-Dark theme'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-muted)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {theme === 'slate-dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                  <span>Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                  <span>Slate-Dark</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-muted)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-[var(--text-muted)]" aria-hidden="true" />
              <span>Print to PDF</span>
            </button>

            <button
              type="button"
              onClick={resetDemoData}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-muted)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[var(--text-muted)]" aria-hidden="true" />
              <span>Reset Demo Data</span>
            </button>

            <button
              type="button"
              onClick={handleOpenNewTask}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add Task</span>
            </button>
          </div>
        </header>

        <MobileNavbar
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          pinnedNoticesCount={pinnedNoticesCount}
          unreadNoticesCount={unreadNoticesCount}
        />

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1360px] w-full mx-auto space-y-6">
          {statusNotice && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-lg bg-slate-900 dark:bg-slate-800 border border-slate-800 dark:border-slate-700 text-white px-4 py-2.5 text-xs font-medium flex items-center justify-between no-print"
            >
              <span>{statusNotice}</span>
              <div className="flex items-center gap-3 ml-4">
                {undoTasksSnapshot && (
                  <button
                    type="button"
                    onClick={undoDelete}
                    className="text-indigo-300 hover:text-indigo-200 font-semibold underline underline-offset-2 cursor-pointer"
                  >
                    Undo
                  </button>
                )}
                <button
                  type="button"
                  onClick={dismissStatusNotice}
                  className="text-slate-300 hover:text-white text-xs cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          <div className="no-print space-y-6">
            {activeTab === 'dashboard' && (
              <div className="space-y-6">
                {latestPinnedNotice && (
                  <section
                    aria-label="Latest Pinned Notice"
                    className={`bg-[var(--bg-surface)] border border-[var(--border-subtle)] border-l-4 ${
                      latestPinnedNotice.category === 'Urgent' || latestPinnedNotice.category === 'Client Update'
                        ? 'border-l-amber-500 dark:border-l-amber-400'
                        : 'border-l-indigo-600 dark:border-l-indigo-400'
                    } rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors`}
                  >
                    <div className="min-w-0 flex items-start gap-3">
                      <span className="mt-0.5 inline-flex items-center justify-center w-7 h-7 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/70 text-amber-700 dark:text-amber-300 shrink-0">
                        <Pin className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                            Latest Pinned Notice
                          </span>
                          <span className="inline-flex items-center rounded-md bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                            {latestPinnedNotice.category}
                          </span>
                          <span className="text-[11px] text-[var(--text-muted)]">
                            {latestPinnedNotice.author} · {formatNoticeRelativeTime(latestPinnedNotice.timestamp)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs sm:text-sm font-semibold text-[var(--text-primary)] truncate">
                          {latestPinnedNotice.title}
                        </p>
                        <p className="text-xs text-[var(--text-muted)] line-clamp-1">
                          {latestPinnedNotice.message}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSelectTab('notices')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-muted)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
                    >
                      <span>View Notice Board</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </section>
                )}

                <KPISummaryStrip kpis={kpis} />

                {/* Workspace Toolbar */}
                <section
                  aria-label="Task workspace controls"
                  className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3.5 transition-colors"
                >
                  <div className="flex flex-wrap items-center gap-2.5">
                    {/* View Mode Switcher */}
                    <div className="inline-flex items-center p-1 rounded-lg bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)]">
                      <button
                        type="button"
                        onClick={() => setViewMode('list')}
                        aria-pressed={viewMode === 'list'}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          viewMode === 'list'
                            ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <List className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>List View</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode('board')}
                        aria-pressed={viewMode === 'board'}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          viewMode === 'board'
                            ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <Columns3 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Kanban Board</span>
                      </button>
                    </div>

                    {/* Search Input */}
                    <div className="relative flex-1 min-w-[200px] sm:w-56">
                      <Search
                        className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        aria-label="Search tasks"
                        value={filters.search}
                        onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
                        placeholder="Search tasks or blockers..."
                        className="w-full rounded-lg border border-[var(--border-muted)] bg-[var(--bg-surface)] pl-8 pr-3 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                      />
                    </div>
                  </div>

                  {/* Filters & Quick AI Action */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <select
                      aria-label="Filter by Assignee"
                      value={filters.assigneeId}
                      onChange={(e) => setFilters((f) => ({ ...f, assigneeId: e.target.value }))}
                      className="rounded-lg border border-[var(--border-muted)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                    >
                      <option value="ALL">All Assignees</option>
                      {BOARD_MEMBERS.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>

                    <select
                      aria-label="Filter by Status"
                      value={filters.status}
                      onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as 'ALL' | TaskStatus }))}
                      className="rounded-lg border border-[var(--border-muted)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                    >
                      <option value="ALL">All Statuses</option>
                      <option value="To Do">To Do</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Review">Review</option>
                      <option value="Blocked">Blocked</option>
                      <option value="Completed">Completed</option>
                    </select>

                    <select
                      aria-label="Filter by Priority"
                      value={filters.priority}
                      onChange={(e) =>
                        setFilters((f) => ({ ...f, priority: e.target.value as 'ALL' | TaskPriority }))
                      }
                      className="rounded-lg border border-[var(--border-muted)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                    >
                      <option value="ALL">All Priorities</option>
                      <option value="Critical">Critical</option>
                      <option value="Urgent">Urgent</option>
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                    </select>

                    <button
                      type="button"
                      onClick={handleRunAIAnalysis}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/60 px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <BrainCircuit className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Analyze Risks &amp; Prioritize with AI</span>
                    </button>
                  </div>
                </section>

                {viewMode === 'list' ? (
                  <TaskListView
                    tasks={filteredTasks}
                    totalTaskCount={tasks.length}
                    team={BOARD_MEMBERS}
                    onEdit={handleOpenEditTask}
                    onDelete={deleteTask}
                    onStatusChange={updateTaskStatus}
                    onProgressChange={progressChange}
                    onBulkStatusChange={bulkStatusChange}
                    onBulkAssign={bulkAssign}
                    onBulkDelete={bulkDelete}
                    onClearFilters={() => setFilters(DEFAULT_FILTERS)}
                    onCreateNew={handleOpenNewTask}
                  />
                ) : (
                  <TaskBoardView
                    tasks={filteredTasks}
                    team={BOARD_MEMBERS}
                    onEdit={handleOpenEditTask}
                    onStatusChange={updateTaskStatus}
                  />
                )}

                <ProjectChatWidget
                  tasks={tasks}
                  team={BOARD_MEMBERS}
                  project={PROJECT_META}
                  messages={chatMessages}
                  onMessagesChange={setChatMessages}
                />
              </div>
            )}

            {isKanbanWorkspace && (
              <div className="space-y-5">
                {/* Unified Kanban Workspace Header with Segmented Toggle */}
                <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                      {activeTab === 'process-kanban' ? (
                        <Columns3 className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Users className="w-4 h-4" aria-hidden="true" />
                      )}
                      <span>
                        {activeTab === 'process-kanban'
                          ? 'Process Pipeline · WIP Limits & Stage Transitions'
                          : 'Team Workload View · Drag & Drop Assignment'}
                      </span>
                    </div>
                    <h2 className="text-lg sm:text-xl font-bold text-[var(--text-primary)] font-display">
                      {activeTab === 'process-kanban' ? 'Process Kanban Board' : 'Team Board (User Kanban)'}
                    </h2>
                    <p className="text-xs sm:text-sm text-[var(--text-muted)]">
                      {activeTab === 'process-kanban'
                        ? 'Track deliverables across To Do, In Progress (WIP 4), Review (WIP 3), and Done stages.'
                        : 'Rebalance active sprint deliverables across Harshith, Jiya, Ramya, and Vignesh G (>25h flagged).'}
                    </p>
                  </div>

                  {/* Segmented View Switcher: Process View | Team View */}
                  <div
                    role="group"
                    aria-label="Kanban workspace view switcher"
                    className="inline-flex items-center p-1 rounded-lg bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] self-start lg:self-center shrink-0"
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectTab('process-kanban')}
                      aria-pressed={activeTab === 'process-kanban'}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        activeTab === 'process-kanban'
                          ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Columns3 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Process View</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectTab('user-kanban')}
                      aria-pressed={activeTab === 'user-kanban'}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        activeTab === 'user-kanban'
                          ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Users className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Team View</span>
                    </button>
                  </div>
                </section>

                {activeTab === 'process-kanban' ? (
                  <ProcessKanbanBoard
                    tasks={tasks}
                    allTasks={tasks}
                    members={BOARD_MEMBERS}
                    assigneeFilter={kanbanAssigneeFilter}
                    priorityFilter={kanbanPriorityFilter}
                    onAssigneeFilterChange={setKanbanAssigneeFilter}
                    onPriorityFilterChange={setKanbanPriorityFilter}
                    onUpdateTaskStatus={updateTaskStatus}
                    onMoveTaskToUser={moveTaskToUser}
                    onAddTaskForStage={handleOpenAddTaskForStage}
                    onEditTask={handleOpenEditTask}
                  />
                ) : (
                  <UserKanbanBoard
                    tasks={tasks}
                    members={BOARD_MEMBERS}
                    assigneeFilter={kanbanAssigneeFilter}
                    priorityFilter={kanbanPriorityFilter}
                    hideHeader
                    onMoveTaskToUser={moveTaskToUser}
                    onStatusChange={updateTaskStatus}
                    onAssignTaskToUser={handleOpenAssignTaskForUser}
                    onEditTask={handleOpenEditTask}
                  />
                )}
              </div>
            )}

            {activeTab === 'notices' && (
              <NoticeBoard
                notices={notices}
                team={TEAM_ROSTER}
                onAddNotice={addNotice}
                onDeleteNotice={deleteNotice}
                onTogglePinNotice={togglePinNotice}
              />
            )}

            {activeTab === 'ai-insights' && (
              <AIInsightsPanel
                analysis={analysis}
                isLoading={isAnalyzing}
                error={analysisError}
                onRunAnalysis={handleRunAIAnalysis}
                onApplySuggestion={applySuggestion}
              />
            )}

            {activeTab === 'reports' && (
              <ReportsAnalytics
                tasks={tasks}
                team={TEAM_ROSTER}
                project={PROJECT_META}
                isDark={theme === 'slate-dark'}
              />
            )}
          </div>

          <PrintableEvaluationReport
            tasks={tasks}
            team={BOARD_MEMBERS}
            project={PROJECT_META}
            analysis={analysis}
          />
        </main>

        {/* Academic Attribution Footer */}
        <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-4 pb-16 lg:pb-4 text-center text-xs text-[var(--text-muted)] transition-colors">
          AI-Based Project Progress Tracker | Academic Mini-Project by Harshith Reddy K (1CR24IS076), Jiya
          (1CR24IS082) &amp; Ramya Kulkarni (1CR24IS140) — Dept. of ISE, CMR Institute of Technology, Bengaluru |
          Industry Project: Sudoboat
        </footer>
      </div>

      <TaskModal
        isOpen={isModalOpen}
        editingTask={editingTask}
        defaultAssigneeId={defaultAssigneeId}
        defaultStatus={defaultStatus}
        team={BOARD_MEMBERS}
        onClose={() => setIsModalOpen(false)}
        onSave={saveTask}
      />
    </div>
  );
}
