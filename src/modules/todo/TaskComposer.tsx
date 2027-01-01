import {
  CalendarClock,
  ChevronDown,
  ChevronUp,
  Clock,
  Plus,
  Star,
  StickyNote,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAppStore } from '../../store/useAppStore';
import {
  combineDeadline,
  getOffsetDateString,
  getTodayDateString,
  getTomorrowDateString,
} from '../../utils/deadlines';

export function TaskComposer() {
  const { data, activeNav, addTask, showToast } = useAppStore();

  const [title, setTitle] = useState('');
  const [deadlineDate, setDeadlineDate] = useState<string>(() =>
    activeNav.kind === 'smart' && activeNav.view === 'my-day' ? getTodayDateString() : '',
  );
  const [deadlineTime, setDeadlineTime] = useState('');
  const [important, setImportant] = useState(
    activeNav.kind === 'smart' && activeNav.view === 'important',
  );
  const [listId, setListId] = useState<string>(() =>
    activeNav.kind === 'list' ? activeNav.listId : data.todo.lists[0]?.id ?? 'list-personal',
  );
  const [notes, setNotes] = useState('');
  const [showNotes, setShowNotes] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);

  // Sync smart defaults when switching views
  useEffect(() => {
    if (activeNav.kind === 'list') {
      setListId(activeNav.listId);
    } else if (data.todo.lists.length > 0 && !data.todo.lists.some((l) => l.id === listId)) {
      setListId(data.todo.lists[0].id);
    }

    if (activeNav.kind === 'smart' && activeNav.view === 'important') {
      setImportant(true);
    } else {
      setImportant(false);
    }

    if (activeNav.kind === 'smart' && activeNav.view === 'my-day') {
      setDeadlineDate((prev) => prev || getTodayDateString());
    }
  }, [activeNav, data.todo.lists, listId]);

  // Ctrl+N focuses the plan input
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;

    const deadline = combineDeadline(deadlineDate, deadlineTime);
    const created = addTask({
      title: trimmed,
      deadline,
      important,
      myDay: activeNav.kind === 'smart' && activeNav.view === 'my-day',
      listId,
      notes,
    });

    setTitle('');
    setNotes('');
    setShowNotes(false);
    setDeadlineTime('');
    if (!(activeNav.kind === 'smart' && activeNav.view === 'important')) {
      setImportant(false);
    }
    if (!(activeNav.kind === 'smart' && activeNav.view === 'my-day')) {
      setDeadlineDate('');
    }

    showToast(
      created.deadline
        ? `Plan saved with deadline (${created.deadline.replace('T', ' ')})`
        : 'Plan saved',
    );
    inputRef.current?.focus();
  };

  const todayStr = getTodayDateString();
  const tomorrowStr = getTomorrowDateString();
  const nextWeekStr = getOffsetDateString(7);

  return (
      <form
      onSubmit={handleSubmit}
      className="theme-card border overflow-hidden transition-shadow focus-within:shadow-md"
      style={{
        borderColor: 'var(--win-border-strong)',
      }}
    >
      {/* Main plan title input row */}
      <div className="flex items-center gap-2.5 px-3.5 py-3 min-w-0">
        <Plus className="w-5 h-5 shrink-0" style={{ color: 'var(--win-accent)' }} />
        <input
          ref={inputRef}
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add a new plan... (Ctrl+N)"
          aria-label="New plan title"
          className="flex-1 min-w-0 bg-transparent text-sm outline-none placeholder:text-[var(--win-text-tertiary)]"
          style={{ color: 'var(--win-text-primary)' }}
        />

        <button
          type="button"
          onClick={() => setImportant((v) => !v)}
          title={important ? 'Marked as important' : 'Mark as important'}
          aria-label="Toggle important"
          className="p-1.5 rounded-md transition-colors hover:bg-[var(--win-bg-hover)] cursor-pointer"
          style={{ color: important ? '#e11d48' : 'var(--win-text-tertiary)' }}
        >
          <Star className="w-4 h-4" fill={important ? '#e11d48' : 'none'} />
        </button>

        <button
          type="submit"
          disabled={!title.trim()}
          className="px-3.5 py-1.5 theme-control text-xs font-semibold transition-opacity disabled:opacity-40 cursor-pointer shrink-0"
          style={{
            backgroundColor: 'var(--win-accent)',
            color: 'var(--win-accent-contrast)',
          }}
        >
          Save Plan
        </button>
      </div>

      {/* Dedicated Deadline & metadata toolbar */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-t rounded-b-xl"
        style={{
          backgroundColor: 'var(--win-bg-subtle)',
          borderColor: 'var(--win-border)',
        }}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className="inline-flex items-center gap-1 text-[11px] font-semibold mr-1"
            style={{ color: 'var(--win-text-secondary)' }}
          >
            <CalendarClock className="w-3.5 h-3.5" style={{ color: 'var(--win-accent)' }} />
            Deadline:
          </span>

          {/* Quick deadline presets */}
          {[
            { label: 'Today', value: todayStr },
            { label: 'Tomorrow', value: tomorrowStr },
            { label: 'Next Week', value: nextWeekStr },
          ].map((preset) => {
            const active = deadlineDate === preset.value;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => setDeadlineDate(preset.value)}
                className="px-2 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--win-accent-soft)' : 'var(--win-bg-card)',
                  borderColor: active ? 'var(--win-accent)' : 'var(--win-border)',
                  color: active ? 'var(--win-accent)' : 'var(--win-text-secondary)',
                }}
              >
                {preset.label}
              </button>
            );
          })}

          {/* Exact date input */}
          <input
            type="date"
            value={deadlineDate}
            onChange={(e) => setDeadlineDate(e.target.value)}
            aria-label="Deadline date"
            className="px-2 py-1 rounded-md text-[11px] border outline-none"
            style={{
              backgroundColor: 'var(--win-bg-card)',
              borderColor: deadlineDate ? 'var(--win-accent)' : 'var(--win-border)',
              color: 'var(--win-text-primary)',
            }}
          />

          {/* Optional exact time input (enabled once a date is picked) */}
          {deadlineDate && (
            <div className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3" style={{ color: 'var(--win-text-tertiary)' }} />
              <input
                type="time"
                value={deadlineTime}
                onChange={(e) => setDeadlineTime(e.target.value)}
                aria-label="Deadline time (optional)"
                title="Optional deadline time"
                className="px-2 py-1 rounded-md text-[11px] border outline-none"
                style={{
                  backgroundColor: 'var(--win-bg-card)',
                  borderColor: deadlineTime ? 'var(--win-accent)' : 'var(--win-border)',
                  color: 'var(--win-text-primary)',
                }}
              />
              <button
                type="button"
                onClick={() => {
                  setDeadlineDate('');
                  setDeadlineTime('');
                }}
                title="Clear deadline"
                aria-label="Clear deadline"
                className="p-1 rounded-md hover:bg-[var(--win-bg-hover)] cursor-pointer"
                style={{ color: 'var(--win-text-secondary)' }}
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>

        {/* Right side: list picker + notes toggle */}
        <div className="flex items-center gap-2">
          <select
            value={listId}
            onChange={(e) => setListId(e.target.value)}
            aria-label="Plan list"
            className="px-2 py-1 rounded-md text-[11px] border outline-none"
            style={{
              backgroundColor: 'var(--win-bg-card)',
              borderColor: 'var(--win-border)',
              color: 'var(--win-text-primary)',
            }}
          >
            {data.todo.lists.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowNotes((v) => !v)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] border transition-colors hover:bg-[var(--win-bg-hover)] cursor-pointer"
            style={{
              backgroundColor: showNotes ? 'var(--win-accent-soft)' : 'var(--win-bg-card)',
              borderColor: showNotes ? 'var(--win-accent)' : 'var(--win-border)',
              color: showNotes ? 'var(--win-accent)' : 'var(--win-text-secondary)',
            }}
          >
            <StickyNote className="w-3 h-3" />
            <span>Notes</span>
            {showNotes ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
        </div>
      </div>

      {showNotes && (
        <div
          className="px-4 py-2.5 border-t"
          style={{ borderColor: 'var(--win-border)' }}
        >
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add extra details or notes for this plan..."
            className="w-full bg-transparent text-xs outline-none resize-none placeholder:text-[var(--win-text-tertiary)]"
            style={{ color: 'var(--win-text-primary)' }}
          />
        </div>
      )}
    </form>
  );
}
