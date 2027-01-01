import {
  CalendarClock,
  Check,
  Clock,
  Folder,
  Plus,
  Star,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAppStore } from '../../store/useAppStore';
import {
  combineDeadline,
  getOffsetDateString,
  getTodayDateString,
  getTomorrowDateString,
  parseDeadline,
} from '../../utils/deadlines';
import { DeadlineBadge } from './DeadlineBadge';

export function TaskDetailPanel() {
  const {
    data,
    selectedTaskId,
    setSelectedTaskId,
    updateTask,
    toggleTaskComplete,
    toggleTaskImportant,
    toggleTaskMyDay,
    deleteTask,
    addStep,
    toggleStep,
    deleteStep,
  } = useAppStore();

  const task = data.todo.tasks.find((t) => t.id === selectedTaskId);

  const [titleDraft, setTitleDraft] = useState('');
  const [notesDraft, setNotesDraft] = useState('');
  const [newStepTitle, setNewStepTitle] = useState('');

  useEffect(() => {
    if (task) {
      setTitleDraft(task.title);
      setNotesDraft(task.notes);
      setNewStepTitle('');
    }
  }, [task?.id]); // Only reset drafts when switching selected task

  // Escape closes detail panel
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && selectedTaskId) {
        setSelectedTaskId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedTaskId, setSelectedTaskId]);

  if (!task) return null;

  const parsedDeadline = parseDeadline(task.deadline);
  const currentDatePart = parsedDeadline?.datePart ?? '';
  const currentTimePart = parsedDeadline?.timePart ?? '';

  const commitTitle = () => {
    const trimmed = titleDraft.trim();
    if (trimmed && trimmed !== task.title) {
      updateTask(task.id, { title: trimmed });
    } else if (!trimmed) {
      setTitleDraft(task.title);
    }
  };

  const commitNotes = () => {
    if (notesDraft !== task.notes) {
      updateTask(task.id, { notes: notesDraft });
    }
  };

  const handleSetDate = (dateStr: string) => {
    updateTask(task.id, { deadline: combineDeadline(dateStr, currentTimePart) });
  };

  const handleSetTime = (timeStr: string) => {
    if (!currentDatePart) return;
    updateTask(task.id, { deadline: combineDeadline(currentDatePart, timeStr) });
  };

  const handleAddStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStepTitle.trim()) return;
    addStep(task.id, newStepTitle);
    setNewStepTitle('');
  };

  const completedSteps = task.steps.filter((s) => s.completed).length;

  return (
    <aside
      aria-label="Plan details"
      className="task-detail absolute right-0 inset-y-0 z-30 w-[316px] shrink-0 flex flex-col border-l overflow-hidden shadow-2xl xl:static xl:z-auto xl:shadow-none theme-sidebar"
      style={{
        borderColor: 'var(--win-border)',
      }}
    >
      {/* Top header */}
      <div
        className="flex items-center justify-between px-4 py-3 border-b"
        style={{ borderColor: 'var(--win-border)' }}
      >
        <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--win-text-secondary)' }}>
          Plan Details
        </span>
        <button
          type="button"
          onClick={() => setSelectedTaskId(null)}
          aria-label="Close plan details"
          className="p-1 rounded-md hover:bg-[var(--win-bg-hover)] cursor-pointer"
          style={{ color: 'var(--win-text-secondary)' }}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
        {/* Title card */}
        <div
          className="p-3 theme-card border space-y-3"
          style={{
            borderColor: 'var(--win-border)',
          }}
        >
          <div className="flex items-start gap-2.5">
            <button
              type="button"
              onClick={() => toggleTaskComplete(task.id)}
              aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
              className="mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 cursor-pointer"
              style={{
                borderColor: task.completed ? 'var(--win-accent)' : 'var(--win-text-tertiary)',
                backgroundColor: task.completed ? 'var(--win-accent)' : 'transparent',
                color: 'var(--win-accent-contrast)',
              }}
            >
              {task.completed && <Check className="w-3 h-3 stroke-[3]" />}
            </button>

            <input
              type="text"
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={commitTitle}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.currentTarget.blur();
                }
              }}
              aria-label="Edit plan title"
              className={`flex-1 bg-transparent text-sm font-semibold outline-none ${
                task.completed ? 'line-through opacity-60' : ''
              }`}
              style={{ color: 'var(--win-text-primary)' }}
            />

            <button
              type="button"
              onClick={() => toggleTaskImportant(task.id)}
              aria-label="Toggle important"
              className="p-1 rounded-md hover:bg-[var(--win-bg-hover)] cursor-pointer"
              style={{ color: task.important ? '#e11d48' : 'var(--win-text-tertiary)' }}
            >
              <Star className="w-4 h-4" fill={task.important ? '#e11d48' : 'none'} />
            </button>
          </div>

          {/* Checklist steps inside card */}
          <div className="space-y-1.5 pt-2 border-t" style={{ borderColor: 'var(--win-border)' }}>
            <div className="flex items-center justify-between text-[11px]" style={{ color: 'var(--win-text-secondary)' }}>
              <span className="font-medium">Checklist Steps</span>
              {task.steps.length > 0 && (
                <span>
                  {completedSteps}/{task.steps.length} done
                </span>
              )}
            </div>

            {task.steps.map((step) => (
              <div
                key={step.id}
                className="group flex items-center gap-2 py-1 px-1 rounded-md hover:bg-[var(--win-bg-subtle)]"
              >
                <button
                  type="button"
                  onClick={() => toggleStep(task.id, step.id)}
                  aria-label={`Toggle step "${step.title}"`}
                  className="w-4 h-4 rounded-full border flex items-center justify-center shrink-0 cursor-pointer"
                  style={{
                    borderColor: step.completed ? 'var(--win-accent)' : 'var(--win-text-tertiary)',
                    backgroundColor: step.completed ? 'var(--win-accent)' : 'transparent',
                    color: 'var(--win-accent-contrast)',
                  }}
                >
                  {step.completed && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                </button>
                <span
                  className={`flex-1 text-xs break-words ${step.completed ? 'line-through opacity-55' : ''}`}
                  style={{ color: 'var(--win-text-primary)' }}
                >
                  {step.title}
                </span>
                <button
                  type="button"
                  onClick={() => deleteStep(task.id, step.id)}
                  aria-label={`Delete step "${step.title}"`}
                  className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-[var(--win-bg-hover)] cursor-pointer"
                  style={{ color: 'var(--win-text-secondary)' }}
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}

            <form onSubmit={handleAddStep} className="flex items-center gap-2 pt-1">
              <Plus className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--win-accent)' }} />
              <input
                type="text"
                value={newStepTitle}
                onChange={(e) => setNewStepTitle(e.target.value)}
                placeholder="Add step..."
                aria-label="Add checklist step"
                className="flex-1 bg-transparent text-xs outline-none placeholder:text-[var(--win-text-tertiary)]"
                style={{ color: 'var(--win-text-primary)' }}
              />
              {newStepTitle.trim() && (
                <button
                  type="submit"
                  className="text-[11px] font-semibold px-2 py-0.5 rounded cursor-pointer"
                  style={{ color: 'var(--win-accent)' }}
                >
                  Add
                </button>
              )}
            </form>
          </div>
        </div>

        {/* Dedicated Deadline Card */}
        <div
          className="p-3.5 rounded-xl border space-y-2.5"
          style={{
            backgroundColor: 'var(--win-bg-card)',
            borderColor: 'var(--win-border)',
          }}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--win-text-primary)' }}>
              <CalendarClock className="w-4 h-4" style={{ color: 'var(--win-accent)' }} />
              Deadline
            </span>
            {task.deadline && (
              <button
                type="button"
                onClick={() => updateTask(task.id, { deadline: null })}
                className="text-[11px] hover:underline cursor-pointer"
                style={{ color: 'var(--win-text-secondary)' }}
              >
                Clear
              </button>
            )}
          </div>

          {task.deadline && (
            <div>
              <DeadlineBadge deadline={task.deadline} isCompleted={task.completed} />
            </div>
          )}

          {/* Quick presets */}
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { label: 'Today', value: getTodayDateString() },
              { label: 'Tomorrow', value: getTomorrowDateString() },
              { label: '+7 Days', value: getOffsetDateString(7) },
            ].map((preset) => {
              const active = currentDatePart === preset.value;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => handleSetDate(preset.value)}
                  className="py-1.5 rounded-md text-[11px] font-medium border transition-colors cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--win-accent-soft)' : 'var(--win-bg-layer)',
                    borderColor: active ? 'var(--win-accent)' : 'var(--win-border)',
                    color: active ? 'var(--win-accent)' : 'var(--win-text-secondary)',
                  }}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {/* Exact date & optional time pickers */}
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="block text-[10px] font-medium uppercase" style={{ color: 'var(--win-text-tertiary)' }}>
                Date
              </span>
              <input
                type="date"
                value={currentDatePart}
                onChange={(e) => handleSetDate(e.target.value)}
                aria-label="Edit deadline date"
                className="w-full px-2 py-1.5 rounded-md text-xs border outline-none"
                style={{
                  backgroundColor: 'var(--win-bg-layer)',
                  borderColor: 'var(--win-border-strong)',
                  color: 'var(--win-text-primary)',
                }}
              />
            </label>

            <label className="space-y-1">
              <span className="inline-flex items-center gap-1 text-[10px] font-medium uppercase" style={{ color: 'var(--win-text-tertiary)' }}>
                <Clock className="w-3 h-3" />
                Time (optional)
              </span>
              <input
                type="time"
                disabled={!currentDatePart}
                value={currentTimePart}
                onChange={(e) => handleSetTime(e.target.value)}
                aria-label="Edit deadline time"
                className="w-full px-2 py-1.5 rounded-md text-xs border outline-none disabled:opacity-45"
                style={{
                  backgroundColor: 'var(--win-bg-layer)',
                  borderColor: 'var(--win-border-strong)',
                  color: 'var(--win-text-primary)',
                }}
              />
            </label>
          </div>
        </div>

        {/* My Day & List Controls */}
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => toggleTaskMyDay(task.id)}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs transition-colors hover:bg-[var(--win-bg-hover)] cursor-pointer"
            style={{
              backgroundColor: task.myDay ? 'var(--win-accent-soft)' : 'var(--win-bg-card)',
              borderColor: task.myDay ? 'var(--win-accent)' : 'var(--win-border-strong)',
              color: task.myDay ? 'var(--win-accent)' : 'var(--win-text-primary)',
            }}
          >
            <span className="inline-flex items-center gap-2 font-medium">
              <Sun className="w-4 h-4 text-amber-500" />
              <span>{task.myDay ? 'Added to My Day' : 'Add to My Day'}</span>
            </span>
            <span
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold"
              style={{
                backgroundColor: task.myDay ? 'var(--win-accent)' : 'var(--win-bg-subtle)',
                color: task.myDay ? '#ffffff' : 'var(--win-text-secondary)',
              }}
            >
              {task.myDay ? (
                <>
                  <Check className="w-3 h-3" />
                  <span>Active</span>
                </>
              ) : (
                <span>Add</span>
              )}
            </span>
          </button>

          <div
            className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs"
            style={{
              backgroundColor: 'var(--win-bg-card)',
              borderColor: 'var(--win-border)',
            }}
          >
            <span className="inline-flex items-center gap-2 font-medium" style={{ color: 'var(--win-text-secondary)' }}>
              <Folder className="w-4 h-4" />
              <span>List</span>
            </span>
            <select
              value={task.listId}
              onChange={(e) => updateTask(task.id, { listId: e.target.value })}
              aria-label="Move plan to list"
              className="text-xs px-2 py-1 rounded-md border outline-none"
              style={{
                backgroundColor: 'var(--win-bg-layer)',
                borderColor: 'var(--win-border-strong)',
                color: 'var(--win-text-primary)',
              }}
            >
              {data.todo.lists.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Notes */}
        <div
          className="p-3 rounded-xl border"
          style={{
            backgroundColor: 'var(--win-bg-card)',
            borderColor: 'var(--win-border)',
          }}
        >
          <textarea
            rows={4}
            value={notesDraft}
            onChange={(e) => setNotesDraft(e.target.value)}
            onBlur={commitNotes}
            placeholder="Add notes for this plan..."
            aria-label="Plan notes"
            className="w-full bg-transparent text-xs outline-none resize-y placeholder:text-[var(--win-text-tertiary)]"
            style={{ color: 'var(--win-text-primary)' }}
          />
        </div>
      </div>

      {/* Footer */}
      <div
        className="flex items-center justify-between px-4 py-2.5 border-t text-[11px]"
        style={{
          borderColor: 'var(--win-border)',
          color: 'var(--win-text-tertiary)',
        }}
      >
        <span>
          Created {new Date(task.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
        </span>
        <button
          type="button"
          onClick={() => deleteTask(task.id)}
          title="Delete plan"
          aria-label="Delete plan"
          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-red-600 dark:text-red-400 hover:bg-red-500/10 cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Delete</span>
        </button>
      </div>
    </aside>
  );
}
