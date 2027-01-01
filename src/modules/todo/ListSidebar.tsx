import {
  CalendarClock,
  Check,
  CheckCircle2,
  Inbox,
  Pencil,
  Plus,
  Star,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useAppStore } from '../../store/useAppStore';
import type { ListColor, SmartView } from '../../types/todo';
import { getDeadlineBucket, isDueTodayOrOverdue } from '../../utils/deadlines';
import { LIST_COLOR_KEYS, LIST_COLORS } from './listColors';

export function ListSidebar() {
  const {
    data,
    activeNav,
    setActiveNav,
    setSearchQuery,
    addList,
    renameList,
    deleteList,
  } = useAppStore();

  const [isAddingList, setIsAddingList] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [newListColor, setNewListColor] = useState<ListColor>('blue');

  const [editingListId, setEditingListId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  const counts = useMemo(() => {
    const now = new Date();
    const tasks = data.todo.tasks;
    let myDay = 0;
    let important = 0;
    let deadlines = 0;
    let overdue = 0;
    let allActive = 0;
    let completed = 0;
    const byList: Record<string, number> = {};

    for (const task of tasks) {
      if (task.completed) {
        completed += 1;
        continue;
      }
      allActive += 1;
      byList[task.listId] = (byList[task.listId] ?? 0) + 1;

      if (task.important) important += 1;
      if (task.myDay || isDueTodayOrOverdue(task.deadline, now)) myDay += 1;
      if (task.deadline) {
        deadlines += 1;
        if (getDeadlineBucket(task.deadline, now, false) === 'overdue') {
          overdue += 1;
        }
      }
    }

    return { myDay, important, deadlines, overdue, allActive, completed, byList };
  }, [data.todo.tasks]);

  const smartItems: {
    view: SmartView;
    label: string;
    icon: typeof Sun;
    color: string;
    count: number;
    overdueCount?: number;
  }[] = [
    {
      view: 'deadlines',
      label: 'Deadlines',
      icon: CalendarClock,
      color: 'var(--win-accent)',
      count: counts.deadlines,
      overdueCount: counts.overdue,
    },
    {
      view: 'my-day',
      label: 'My Day',
      icon: Sun,
      color: '#d97706',
      count: counts.myDay,
    },
    {
      view: 'important',
      label: 'Important',
      icon: Star,
      color: '#e11d48',
      count: counts.important,
    },
    {
      view: 'all',
      label: 'All Plans',
      icon: Inbox,
      color: '#059669',
      count: counts.allActive,
    },
    {
      view: 'completed',
      label: 'Completed',
      icon: CheckCircle2,
      color: '#64748b',
      count: counts.completed,
    },
  ];

  const handleCreateList = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newListName.trim();
    if (!trimmed) return;
    const created = addList(trimmed, newListColor);
    setNewListName('');
    setNewListColor('blue');
    setIsAddingList(false);
    setActiveNav({ kind: 'list', listId: created.id });
    setSearchQuery('');
  };

  const handleCommitRename = (listId: string) => {
    if (editingName.trim()) {
      renameList(listId, editingName.trim());
    }
    setEditingListId(null);
    setEditingName('');
  };

  return (
    <aside
      aria-label="Task lists and views"
      className="phone-drawer w-[224px] shrink-0 flex flex-col border-r select-none theme-sidebar"
      style={{
        borderColor: 'var(--win-border)',
      }}
    >
      <div className="p-2.5 space-y-0.5">
        {smartItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeNav.kind === 'smart' && activeNav.view === item.view;
          return (
            <button
              key={item.view}
              type="button"
              onClick={() => {
                setActiveNav({ kind: 'smart', view: item.view });
                setSearchQuery('');
              }}
              className="relative w-full flex items-center justify-between px-3 py-2 rounded-lg text-[13px] transition-colors cursor-pointer"
              style={{
                backgroundColor: isActive ? 'var(--win-bg-hover)' : 'transparent',
                color: 'var(--win-text-primary)',
                fontWeight: isActive ? 600 : 400,
              }}
            >
              {isActive && (
                <span
                  className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full"
                  style={{ backgroundColor: 'var(--win-accent)' }}
                />
              )}
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" style={{ color: item.color }} />
                <span className="truncate">{item.label}</span>
              </span>
              <span className="flex items-center gap-1.5">
                {item.overdueCount ? (
                  <span
                    className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-red-500/15 text-red-600 dark:text-red-300"
                    title={`${item.overdueCount} overdue`}
                  >
                    {item.overdueCount} overdue
                  </span>
                ) : null}
                {item.count > 0 && (
                  <span
                    className="text-xs tabular-nums"
                    style={{ color: 'var(--win-text-secondary)' }}
                  >
                    {item.count}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mx-3 border-t" style={{ borderColor: 'var(--win-border)' }} />

      {/* Custom Lists */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-1">
        <div className="flex items-center justify-between px-2 py-1">
          <span
            className="text-[11px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--win-text-tertiary)' }}
          >
            My Lists
          </span>
          <button
            type="button"
            onClick={() => setIsAddingList((v) => !v)}
            title="New List"
            aria-label="Create new list"
            className="p-1 rounded-md hover:bg-[var(--win-bg-hover)] cursor-pointer"
            style={{ color: 'var(--win-text-secondary)' }}
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        {data.todo.lists.map((list) => {
          const isActive = activeNav.kind === 'list' && activeNav.listId === list.id;
          const colorInfo = LIST_COLORS[list.color] ?? LIST_COLORS.blue;
          const count = counts.byList[list.id] ?? 0;

          if (editingListId === list.id) {
            return (
              <form
                key={list.id}
                onSubmit={(e) => {
                  e.preventDefault();
                  handleCommitRename(list.id);
                }}
                className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg border"
                style={{
                  backgroundColor: 'var(--win-bg-card)',
                  borderColor: 'var(--win-accent)',
                }}
              >
                <input
                  type="text"
                  autoFocus
                  value={editingName}
                  onChange={(e) => setEditingName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setEditingListId(null);
                    }
                  }}
                  className="flex-1 min-w-0 bg-transparent text-xs outline-none"
                  style={{ color: 'var(--win-text-primary)' }}
                />
                <button
                  type="submit"
                  aria-label="Save list name"
                  className="p-0.5 rounded hover:bg-[var(--win-bg-hover)] text-emerald-600 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setEditingListId(null)}
                  aria-label="Cancel rename"
                  className="p-0.5 rounded hover:bg-[var(--win-bg-hover)] cursor-pointer"
                  style={{ color: 'var(--win-text-secondary)' }}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </form>
            );
          }

          return (
            <div
              key={list.id}
              className="group relative flex items-center justify-between rounded-lg transition-colors"
              style={{
                backgroundColor: isActive ? 'var(--win-bg-hover)' : 'transparent',
              }}
            >
              {isActive && (
                <span
                  className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full"
                  style={{ backgroundColor: colorInfo.dot }}
                />
              )}
              <button
                type="button"
                onClick={() => {
                  setActiveNav({ kind: 'list', listId: list.id });
                  setSearchQuery('');
                }}
                className="flex-1 min-w-0 flex items-center gap-2.5 px-3 py-2 text-[13px] text-left cursor-pointer"
                style={{
                  color: 'var(--win-text-primary)',
                  fontWeight: isActive ? 600 : 400,
                }}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: colorInfo.dot }}
                />
                <span className="truncate">{list.name}</span>
              </button>

              <div className="flex items-center pr-2 gap-0.5">
                <div className="hidden group-hover:flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingListId(list.id);
                      setEditingName(list.name);
                    }}
                    title="Rename list"
                    aria-label={`Rename ${list.name}`}
                    className="p-1 rounded hover:bg-[var(--win-bg-hover)] cursor-pointer"
                    style={{ color: 'var(--win-text-secondary)' }}
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                  {data.todo.lists.length > 1 && (
                    <button
                      type="button"
                      onClick={() => deleteList(list.id)}
                      title="Delete list"
                      aria-label={`Delete ${list.name}`}
                      className="p-1 rounded hover:bg-red-500/15 hover:text-red-600 cursor-pointer"
                      style={{ color: 'var(--win-text-secondary)' }}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
                {count > 0 && (
                  <span
                    className="text-xs tabular-nums px-1 group-hover:hidden"
                    style={{ color: 'var(--win-text-secondary)' }}
                  >
                    {count}
                  </span>
                )}
              </div>
            </div>
          );
        })}

        {isAddingList && (
          <form
            onSubmit={handleCreateList}
            className="mt-2 p-2.5 rounded-lg border space-y-2"
            style={{
              backgroundColor: 'var(--win-bg-card)',
              borderColor: 'var(--win-border-strong)',
            }}
          >
            <input
              type="text"
              autoFocus
              value={newListName}
              onChange={(e) => setNewListName(e.target.value)}
              placeholder="List name (e.g. University)"
              className="w-full bg-transparent text-xs outline-none pb-1 border-b"
              style={{
                color: 'var(--win-text-primary)',
                borderColor: 'var(--win-border)',
              }}
            />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                {LIST_COLOR_KEYS.map((colorKey) => (
                  <button
                    key={colorKey}
                    type="button"
                    onClick={() => setNewListColor(colorKey)}
                    aria-label={`Select ${colorKey} color`}
                    className="w-4 h-4 rounded-full cursor-pointer transition-transform"
                    style={{
                      backgroundColor: LIST_COLORS[colorKey].dot,
                      transform: newListColor === colorKey ? 'scale(1.25)' : 'scale(1)',
                      outline: newListColor === colorKey ? '2px solid var(--win-text-primary)' : 'none',
                      outlineOffset: '1px',
                    }}
                  />
                ))}
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddingList(false);
                    setNewListName('');
                  }}
                  className="px-2 py-1 rounded text-[11px] hover:bg-[var(--win-bg-hover)] cursor-pointer"
                  style={{ color: 'var(--win-text-secondary)' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newListName.trim()}
                  className="px-2.5 py-1 rounded text-[11px] font-medium disabled:opacity-40 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--win-accent)',
                    color: 'var(--win-accent-contrast)',
                  }}
                >
                  Add
                </button>
              </div>
            </div>
          </form>
        )}
      </div>

      {/* Bottom quick button */}
      {!isAddingList && (
        <div className="p-2.5 border-t" style={{ borderColor: 'var(--win-border)' }}>
          <button
            type="button"
            onClick={() => setIsAddingList(true)}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors hover:bg-[var(--win-bg-hover)] cursor-pointer"
            style={{ color: 'var(--win-accent)' }}
          >
            <Plus className="w-4 h-4" />
            <span>New List</span>
          </button>
        </div>
      )}
    </aside>
  );
}
