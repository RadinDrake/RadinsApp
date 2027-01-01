import {
  ArrowUpDown,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Inbox,
  Star,
  Sun,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useAppStore } from '../../store/useAppStore';
import type { PlanTask, SortOption, TaskList } from '../../types/todo';
import {
  DEADLINE_GROUP_LABELS,
  DEADLINE_GROUP_ORDER,
  getDeadlineBucket,
  isDueTodayOrOverdue,
  sortTasks,
  type DeadlineBucket,
} from '../../utils/deadlines';
import { LIST_COLORS } from './listColors';
import { ListSidebar } from './ListSidebar';
import { TaskComposer } from './TaskComposer';
import { TaskDetailPanel } from './TaskDetailPanel';
import { TaskItem } from './TaskItem';

export function TodoModule() {
  const {
    data,
    activeNav,
    searchQuery,
    sortBy,
    setSortBy,
    clearCompletedTasks,
  } = useAppStore();

  const [completedExpanded, setCompletedExpanded] = useState(true);

  const listMap = useMemo(() => {
    const map = new Map<string, TaskList>();
    for (const l of data.todo.lists) {
      map.set(l.id, l);
    }
    return map;
  }, [data.todo.lists]);

  const now = new Date();
  const normalizedSearch = searchQuery.trim().toLowerCase();

  // Filter tasks based on active view & search query
  const { activeTasks, completedTasks } = useMemo(() => {
    const matchesSearch = (t: PlanTask) => {
      if (!normalizedSearch) return true;
      return (
        t.title.toLowerCase().includes(normalizedSearch) ||
        t.notes.toLowerCase().includes(normalizedSearch) ||
        t.steps.some((s) => s.title.toLowerCase().includes(normalizedSearch))
      );
    };

    const matchesNav = (t: PlanTask) => {
      if (normalizedSearch) return true; // Global search searches all plans
      if (activeNav.kind === 'list') {
        return t.listId === activeNav.listId;
      }
      switch (activeNav.view) {
        case 'my-day':
          return t.myDay || isDueTodayOrOverdue(t.deadline, now);
        case 'important':
          return t.important;
        case 'deadlines':
          return Boolean(t.deadline);
        case 'completed':
          return t.completed;
        case 'all':
        default:
          return true;
      }
    };

    const filtered = data.todo.tasks.filter((t) => matchesNav(t) && matchesSearch(t));
    const active = sortTasks(
      filtered.filter((t) => !t.completed),
      sortBy,
    );
    const completed = filtered
      .filter((t) => t.completed)
      .sort((a, b) => (b.completedAt ?? b.updatedAt).localeCompare(a.completedAt ?? a.updatedAt));

    return { activeTasks: active, completedTasks: completed };
  }, [data.todo.tasks, activeNav, normalizedSearch, sortBy]);

  // Deadline overview stats (shown in Deadlines view)
  const deadlineStats = useMemo(() => {
    let overdue = 0;
    let today = 0;
    let upcoming = 0;
    let completed = 0;

    for (const t of data.todo.tasks) {
      if (t.completed) {
        if (t.deadline) completed += 1;
        continue;
      }
      if (!t.deadline) continue;
      const bucket = getDeadlineBucket(t.deadline, now, false);
      if (bucket === 'overdue') overdue += 1;
      else if (bucket === 'today') today += 1;
      else upcoming += 1;
    }

    return { overdue, today, upcoming, completed };
  }, [data.todo.tasks]);

  // Group active tasks by deadline bucket when viewing Deadlines
  const groupedByDeadline = useMemo(() => {
    const groups = new Map<DeadlineBucket, PlanTask[]>();
    for (const bucket of DEADLINE_GROUP_ORDER) {
      groups.set(bucket, []);
    }
    for (const task of activeTasks) {
      const bucket = getDeadlineBucket(task.deadline, now, false);
      groups.get(bucket)!.push(task);
    }
    return DEADLINE_GROUP_ORDER.map((bucket) => ({
      bucket,
      label: DEADLINE_GROUP_LABELS[bucket],
      tasks: groups.get(bucket)!,
    })).filter((g) => g.tasks.length > 0);
  }, [activeTasks]);

  const headerInfo = useMemo(() => {
    const todayFormatted = now.toLocaleDateString([], {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    });

    if (normalizedSearch) {
      return {
        title: `Search: "${searchQuery.trim()}"`,
        subtitle: `${activeTasks.length + completedTasks.length} matching plan${
          activeTasks.length + completedTasks.length === 1 ? '' : 's'
        }`,
        icon: Inbox,
        accent: 'var(--win-accent)',
        accentSoft: 'var(--win-accent-soft)',
      };
    }

    if (activeNav.kind === 'list') {
      const list = listMap.get(activeNav.listId);
      const color = list ? LIST_COLORS[list.color]?.dot ?? 'var(--win-accent)' : 'var(--win-accent)';
      return {
        title: list?.name ?? 'List',
        subtitle: `${activeTasks.length} active plan${activeTasks.length === 1 ? '' : 's'}`,
        icon: Inbox,
        accent: color,
        accentSoft: list ? `${LIST_COLORS[list.color]?.dot}18` : 'var(--win-accent-soft)',
      };
    }

    switch (activeNav.view) {
      case 'deadlines':
        return {
          title: 'Deadlines & Plans',
          subtitle: 'Every saved plan with a deadline, grouped by urgency',
          icon: CalendarClock,
          accent: 'var(--win-accent)',
          accentSoft: 'var(--win-accent-soft)',
        };
      case 'my-day':
        return {
          title: 'My Day',
          subtitle: todayFormatted,
          icon: Sun,
          accent: '#d97706',
          accentSoft: 'rgba(217, 119, 6, 0.14)',
        };
      case 'important':
        return {
          title: 'Important',
          subtitle: 'High-priority plans starred for focus',
          icon: Star,
          accent: 'var(--win-accent-secondary)',
          accentSoft: 'var(--win-accent-secondary-soft)',
        };
      case 'completed':
        return {
          title: 'Completed',
          subtitle: 'Finished plans saved in your history',
          icon: CheckCircle2,
          accent: '#64748b',
          accentSoft: 'rgba(100, 116, 139, 0.14)',
        };
      case 'all':
      default:
        return {
          title: 'All Plans',
          subtitle: 'Every plan across all your lists',
          icon: Inbox,
          accent: 'var(--win-accent)',
          accentSoft: 'var(--win-accent-soft)',
        };
    }
  }, [activeNav, listMap, normalizedSearch, searchQuery, activeTasks.length, completedTasks.length]);

  const HeaderIcon = headerInfo.icon;
  const isCompletedView = !normalizedSearch && activeNav.kind === 'smart' && activeNav.view === 'completed';
  const isDeadlinesView = !normalizedSearch && activeNav.kind === 'smart' && activeNav.view === 'deadlines';

  return (
    <div className="relative flex-1 flex min-w-0 min-h-0 overflow-hidden">
      <ListSidebar />

      {/* Main planner workspace */}
      <main className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden theme-canvas">
        <div className="flex-1 overflow-y-auto overflow-x-hidden px-6 py-5">
          <div className="max-w-4xl mx-auto space-y-5">
            {/* Header row */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 theme-control flex items-center justify-center shrink-0 shadow-xs"
                  style={{
                    backgroundColor: headerInfo.accentSoft,
                    color: headerInfo.accent,
                  }}
                >
                  <HeaderIcon className="w-5 h-5" />
                </div>
                <div>
                  <h1 className="text-xl font-semibold tracking-tight" style={{ color: 'var(--win-text-primary)' }}>
                    {headerInfo.title}
                  </h1>
                  <p className="text-xs" style={{ color: 'var(--win-text-secondary)' }}>
                    {headerInfo.subtitle}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {!isCompletedView && (
                  <label
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs"
                    style={{
                      backgroundColor: 'var(--win-bg-card)',
                      borderColor: 'var(--win-border)',
                      color: 'var(--win-text-secondary)',
                    }}
                  >
                    <ArrowUpDown className="w-3.5 h-3.5" />
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as SortOption)}
                      aria-label="Sort plans"
                      className="bg-transparent outline-none cursor-pointer"
                      style={{ color: 'var(--win-text-primary)' }}
                    >
                      <option value="deadline">Deadline</option>
                      <option value="important">Important</option>
                      <option value="created">Newest</option>
                      <option value="alphabetical">A to Z</option>
                    </select>
                  </label>
                )}

                {isCompletedView && completedTasks.length > 0 && (
                  <button
                    type="button"
                    onClick={clearCompletedTasks}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--win-bg-card)',
                      borderColor: 'var(--win-border)',
                    }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear Completed</span>
                  </button>
                )}
              </div>
            </div>

            {/* Deadline summary strip in Deadlines view */}
            {isDeadlinesView && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  {
                    label: 'Overdue',
                    value: deadlineStats.overdue,
                    accent: deadlineStats.overdue > 0 ? '#dc2626' : 'var(--win-text-tertiary)',
                  },
                  {
                    label: 'Due Today',
                    value: deadlineStats.today,
                    accent: deadlineStats.today > 0 ? '#d97706' : 'var(--win-text-tertiary)',
                  },
                  {
                    label: 'Upcoming',
                    value: deadlineStats.upcoming,
                    accent: 'var(--win-accent-text)',
                  },
                  {
                    label: 'Completed',
                    value: deadlineStats.completed,
                    accent: 'var(--win-accent-secondary-text)',
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="min-w-0 px-3.5 py-2.5 theme-card border"
                    style={{
                      borderColor: 'var(--win-border)',
                    }}
                  >
                    <div className="text-[11px] font-medium truncate" style={{ color: 'var(--win-text-secondary)' }}>
                      {stat.label}
                    </div>
                    <div
                      className="text-xl font-semibold tabular-nums mt-0.5"
                      style={{ color: stat.accent }}
                    >
                      {stat.value}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Plan & Deadline Composer (hidden only on Completed view) */}
            {!isCompletedView && <TaskComposer />}

            {/* Task list area */}
            {!isCompletedView && (
              <div className="space-y-4">
                {activeTasks.length === 0 ? (
                  <div
                    className="flex flex-col items-center justify-center text-center py-14 px-6 theme-card border border-dashed"
                    style={{
                      borderColor: 'var(--win-border-strong)',
                    }}
                  >
                    <CalendarClock
                      className="w-10 h-10 mb-3 opacity-60"
                      style={{ color: 'var(--win-accent)' }}
                    />
                    <h2 className="text-sm font-semibold" style={{ color: 'var(--win-text-primary)' }}>
                      {normalizedSearch
                        ? 'No matching plans found'
                        : isDeadlinesView
                          ? 'No plans with deadlines yet'
                          : 'Nothing planned here yet'}
                    </h2>
                    <p
                      className="text-xs mt-1 max-w-sm"
                      style={{ color: 'var(--win-text-secondary)' }}
                    >
                      {normalizedSearch
                        ? 'Try a different keyword or clear the search bar.'
                        : 'Type a plan above, pick a deadline date (and optional time), and click Save Plan. Everything saves automatically to your PC.'}
                    </p>
                  </div>
                ) : isDeadlinesView ? (
                  groupedByDeadline.map((group) => (
                    <section key={group.bucket} className="space-y-2">
                      <div className="flex items-center gap-2 px-1">
                        <h2
                          className={`text-xs font-semibold uppercase tracking-wider ${
                            group.bucket === 'overdue'
                              ? 'text-red-600 dark:text-red-400'
                              : group.bucket === 'today'
                                ? 'text-amber-700 dark:text-amber-400'
                                : ''
                          }`}
                          style={
                            group.bucket !== 'overdue' && group.bucket !== 'today'
                              ? { color: 'var(--win-text-secondary)' }
                              : undefined
                          }
                        >
                          {group.label}
                        </h2>
                        <span
                          className="text-[11px] px-1.5 py-0.5 rounded-full tabular-nums"
                          style={{
                            backgroundColor: 'var(--win-bg-subtle)',
                            color: 'var(--win-text-secondary)',
                          }}
                        >
                          {group.tasks.length}
                        </span>
                      </div>
                      <div className="space-y-2">
                        {group.tasks.map((task) => (
                          <TaskItem
                            key={task.id}
                            task={task}
                            list={listMap.get(task.listId)}
                            showListBadge={true}
                          />
                        ))}
                      </div>
                    </section>
                  ))
                ) : (
                  <div className="space-y-2">
                    {activeTasks.map((task) => (
                      <TaskItem
                        key={task.id}
                        task={task}
                        list={listMap.get(task.listId)}
                        showListBadge={activeNav.kind !== 'list'}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Completed section */}
            {completedTasks.length > 0 && (
              <section className="space-y-2 pt-2">
                {!isCompletedView && (
                  <button
                    type="button"
                    onClick={() => setCompletedExpanded((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium hover:bg-[var(--win-bg-hover)] cursor-pointer"
                    style={{
                      backgroundColor: 'var(--win-bg-subtle)',
                      color: 'var(--win-text-secondary)',
                    }}
                  >
                    {completedExpanded ? (
                      <ChevronDown className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5" />
                    )}
                    <span>Completed ({completedTasks.length})</span>
                  </button>
                )}

                {(isCompletedView || completedExpanded) && (
                  <div className="space-y-2">
                    {completedTasks.map((task) => (
                      <TaskItem
                        key={task.id}
                        task={task}
                        list={listMap.get(task.listId)}
                        showListBadge={activeNav.kind !== 'list'}
                      />
                    ))}
                  </div>
                )}
              </section>
            )}

            {isCompletedView && completedTasks.length === 0 && (
              <div
                className="flex flex-col items-center justify-center text-center py-14 px-6 theme-card border border-dashed"
                style={{
                  borderColor: 'var(--win-border-strong)',
                }}
              >
                <CheckCircle2 className="w-10 h-10 mb-3 opacity-50" style={{ color: 'var(--win-text-tertiary)' }} />
                <h2 className="text-sm font-semibold" style={{ color: 'var(--win-text-primary)' }}>
                  No completed plans yet
                </h2>
                <p className="text-xs mt-1" style={{ color: 'var(--win-text-secondary)' }}>
                  Check off any plan to keep track of what you have finished.
                </p>
              </div>
            )}
          </div>
        </div>
      </main>

      <TaskDetailPanel />
    </div>
  );
}
