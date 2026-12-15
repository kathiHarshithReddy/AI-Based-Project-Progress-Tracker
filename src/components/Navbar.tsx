import { BarChart3, BrainCircuit, Columns3, LayoutDashboard, Megaphone, Pin, Users } from 'lucide-react';
import { ActiveTab, ProjectMeta, TeamMember, TeamWorkloadRow } from '../types/project';
import { TeamAvatar } from './TeamAvatar';

interface NavbarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  pinnedNoticesCount: number;
  unreadNoticesCount: number;
  project: ProjectMeta;
  team: TeamMember[];
  teamWorkload: TeamWorkloadRow[];
  onRunAIAnalysis: () => void;
}

export function Navbar({
  activeTab,
  onSelectTab,
  pinnedNoticesCount,
  unreadNoticesCount,
  project,
  team,
  teamWorkload,
  onRunAIAnalysis,
}: NavbarProps) {
  const navItems: { id: ActiveTab; label: string; mobileLabel: string; icon: typeof LayoutDashboard }[] = [
    { id: 'dashboard', label: 'Project Dashboard', mobileLabel: 'Dashboard', icon: LayoutDashboard },
    { id: 'process-kanban', label: 'Process Board', mobileLabel: 'Process', icon: Columns3 },
    { id: 'user-kanban', label: 'Team Board', mobileLabel: 'Team Board', icon: Users },
    { id: 'notices', label: 'Notice Board', mobileLabel: 'Notices', icon: Megaphone },
    { id: 'ai-insights', label: 'AI Risk Engine', mobileLabel: 'AI Risks', icon: BrainCircuit },
    { id: 'reports', label: 'Reports & Analytics', mobileLabel: 'Reports', icon: BarChart3 },
  ];

  const renderNoticeBadge = () => {
    if (unreadNoticesCount > 0) {
      return (
        <span
          aria-label={`${unreadNoticesCount} unread notices`}
          title={`${unreadNoticesCount} unread · ${pinnedNoticesCount} pinned`}
          className="ml-auto inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-md bg-indigo-600 text-white text-[11px] font-semibold tabular-nums"
        >
          {unreadNoticesCount}
        </span>
      );
    }
    if (pinnedNoticesCount > 0) {
      return (
        <span
          aria-label={`${pinnedNoticesCount} pinned notices`}
          title={`${pinnedNoticesCount} pinned`}
          className="ml-auto inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/70 text-[11px] font-semibold tabular-nums"
        >
          <Pin className="w-2.5 h-2.5" aria-hidden="true" />
          {pinnedNoticesCount}
        </span>
      );
    }
    return null;
  };

  return (
    <>
      {/* Desktop Sidebar (260px) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-[var(--bg-surface)] border-r border-[var(--border-subtle)] justify-between no-print transition-colors">
        <div className="p-5 space-y-6">
          {/* Brand Wordmark */}
          <div className="pb-4 border-b border-[var(--border-subtle)]">
            <p className="text-base font-bold tracking-tight text-[var(--text-primary)] font-display">
              Progress Tracker AI
            </p>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Sudoboat · CMRIT ISE
            </p>
          </div>

          {/* Primary Navigation */}
          <nav aria-label="Primary sections" className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                  {item.id === 'notices' && renderNoticeBadge()}
                </button>
              );
            })}
          </nav>

          {/* Active Project & Team Roster */}
          <div className="pt-4 border-t border-[var(--border-subtle)] space-y-4">
            <div>
              <p className="text-[11px] font-semibold text-[var(--text-muted)] tracking-wide">
                Active Engagement
              </p>
              <p className="mt-1 text-xs font-semibold text-[var(--text-primary)] leading-snug">
                {project.name}
              </p>
              <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                Client: {project.client} · {project.sprintName}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-semibold text-[var(--text-muted)] tracking-wide mb-2.5">
                Engineering Roster
              </p>
              <ul className="space-y-3">
                {team.map((member) => {
                  const stats = teamWorkload.find((w) => w.memberId === member.id);
                  return (
                    <li key={member.id} className="flex items-center gap-2.5">
                      <TeamAvatar member={member} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-[var(--text-primary)] truncate">{member.name}</p>
                        <p className="text-[11px] text-[var(--text-muted)] truncate tabular-nums">
                          {member.usn} · {stats ? `${stats.totalAssignedHours}h` : '0h'}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>

        <div className="p-5 border-t border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={onRunAIAnalysis}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 dark:bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-600 dark:hover:bg-indigo-500 transition-colors whitespace-nowrap cursor-pointer"
          >
            <BrainCircuit className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Analyze Risks &amp; Prioritize</span>
          </button>
        </div>
      </aside>
    </>
  );
}

export function MobileNavbar({
  activeTab,
  onSelectTab,
  pinnedNoticesCount,
  unreadNoticesCount,
}: Pick<NavbarProps, 'activeTab' | 'onSelectTab' | 'pinnedNoticesCount' | 'unreadNoticesCount'>) {
  const mobileItems: { id: ActiveTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'process-kanban', label: 'Process', icon: Columns3 },
    { id: 'user-kanban', label: 'Team Board', icon: Users },
    { id: 'notices', label: 'Notices', icon: Megaphone },
    { id: 'ai-insights', label: 'AI Risks', icon: BrainCircuit },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
  ];

  const badgeCount = unreadNoticesCount > 0 ? unreadNoticesCount : pinnedNoticesCount;

  return (
    <nav
      aria-label="Mobile sections"
      className="lg:hidden bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] px-3 py-2 flex items-center gap-1.5 overflow-x-auto no-print transition-colors"
    >
      {mobileItems.map((item) => {
        const Icon = item.icon;
        const isActive = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectTab(item.id)}
            aria-current={isActive ? 'page' : undefined}
            className={`inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              isActive
                ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)]'
            }`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{item.label}</span>
            {item.id === 'notices' && badgeCount > 0 && (
              <span
                className={`inline-flex items-center justify-center min-w-[16px] h-4 px-1 rounded text-[10px] font-semibold tabular-nums ${
                  unreadNoticesCount > 0
                    ? 'bg-indigo-600 text-white'
                    : 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300'
                }`}
              >
                {badgeCount}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
