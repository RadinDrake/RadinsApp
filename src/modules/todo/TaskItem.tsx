import { Check, ListChecks, Star, StickyNote, Sun } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import type { PlanTask, TaskList } from '../../types/todo';
import { DeadlineBadge } from './DeadlineBadge';
import { LIST_COLORS } from './listColors';

interface TaskItemProps {
  task: PlanTask;
  list?: TaskList;
  showListBadge?: boolean;
}

export function TaskItem({ task, list, showListBadge = true }: TaskItemProps) {
  const {
    selectedTaskId,
    setSelectedTaskId,
    toggleTaskComplete,
    toggleTaskImportant,
  } = useAppStore();

  const isSelected = selectedTaskId === task.id;
  const completedSteps = task.steps.filter((s) => s.completed).length;
  const listColor = list ? LIST_COLORS[list.color] ?? LIST_COLORS.blue : null;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => setSelectedTaskId(isSelected ? null : task.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setSelectedTaskId(isSelected ? null : task.id);
        }
      }}
      className="group flex items-start gap-3 px-3.5 py-2.5 theme-card border transition-all cursor-pointer"
      style={{
        backgroundColor: isSelected ? 'var(--win-accent-soft)' : 'var(--win-bg-card)',
        borderColor: isSelected ? 'var(--win-accent)' : 'var(--win-border)',
      }}
    >
      {/* Circular Microsoft To Do check button */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          toggleTaskComplete(task.id);
        }}
        aria-label={task.completed ? `Mark "${task.title}" incomplete` : `Complete "${task.title}"`}
        className="mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
        style={{
          borderColor: task.completed ? 'var(--win-accent)' : 'var(--win-text-tertiary)',
          backgroundColor: task.completed ? 'var(--win-accent)' : 'transparent',
          color: 'var(--win-accent-contrast)',
        }}
      >
        {task.completed ? (
          <Check className="w-3 h-3 stroke-[3]" />
        ) : (
          <Check className="w-3 h-3 stroke-[2.5] opacity-0 group-hover:opacity-45 text-[var(--win-accent)]" />
        )}
      </button>

      {/* Center content */}
      <div className="flex-1 min-w-0">
        <div
          className={`text-[13.5px] font-medium leading-snug break-words ${
            task.completed ? 'line-through opacity-55' : ''
          }`}
          style={{ color: 'var(--win-text-primary)' }}
        >
          {task.title}
        </div>

        {/* Metadata row */}
        <div className="flex flex-wrap items-center gap-2 mt-1.5">
          <DeadlineBadge deadline={task.deadline} isCompleted={task.completed} />

          {showListBadge && list && listColor && (
            <span
              className="inline-flex items-center gap-1.5 text-[11px]"
              style={{ color: 'var(--win-text-secondary)' }}
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: listColor.dot }}
              />
              <span>{list.name}</span>
            </span>
          )}

          {task.myDay && (
            <span
              className="inline-flex items-center gap-1 text-[11px]"
              style={{ color: 'var(--win-text-secondary)' }}
            >
              <Sun className="w-3 h-3 text-amber-500" />
              <span>My Day</span>
            </span>
          )}

          {task.steps.length > 0 && (
            <span
              className="inline-flex items-center gap-1 text-[11px]"
              style={{ color: 'var(--win-text-secondary)' }}
            >
              <ListChecks className="w-3 h-3" />
              <span>
                {completedSteps} of {task.steps.length}
              </span>
            </span>
          )}

          {task.notes && (
            <span
              className="inline-flex items-center gap-1 text-[11px]"
              style={{ color: 'var(--win-text-secondary)' }}
              title={task.notes}
            >
              <StickyNote className="w-3 h-3" />
              <span>Note</span>
            </span>
          )}
        </div>
      </div>

      {/* Right: Important star */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          toggleTaskImportant(task.id);
        }}
        aria-label={task.important ? 'Remove from Important' : 'Mark as Important'}
        title={task.important ? 'Remove from Important' : 'Mark as Important'}
        className="p-1.5 rounded-md transition-colors hover:bg-[var(--win-bg-hover)] cursor-pointer shrink-0"
        style={{ color: task.important ? '#e11d48' : 'var(--win-text-tertiary)' }}
      >
        <Star className="w-4 h-4" fill={task.important ? '#e11d48' : 'none'} />
      </button>
    </div>
  );
}
