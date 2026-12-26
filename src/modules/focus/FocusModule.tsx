import {
  CheckCircle2,
  Clock,
  Coffee,
  Flame,
  Pause,
  Play,
  RotateCcw,
  Target,
  Trash2,
} from 'lucide-react';
import { useMemo } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { useFocusTimer } from '../../store/useFocusTimer';
import type { FocusPresetId } from '../../types/focus';
import { formatDiaryDateShort } from '../../utils/diary';
import {
  computeFocusStats,
  formatFocusDuration,
  formatTimerDisplay,
} from '../../utils/focus';
import { DeadlineBadge } from '../todo/DeadlineBadge';

const PRESETS: { id: FocusPresetId; label: string; sub: string }[] = [
  { id: '25-5', label: '25 / 5', sub: 'Classic' },
  { id: '50-10', label: '50 / 10', sub: 'Deep Work' },
  { id: 'custom', label: 'Custom', sub: 'Your pace' },
];

export function FocusModule() {
  const { data, searchQuery, deleteFocusSession } = useAppStore();
  const {
    preset,
    customFocusMinutes,
    customBreakMinutes,
    focusMinutes,
    breakMinutes,
    phase,
    isRunning,
    secondsLeft,
    totalPhaseSeconds,
    selectedTask,
    setPreset,
    setCustomDurations,
    selectTask,
    switchPhase,
    toggleTimer,
    resetTimer,
    finishEarly,
  } = useFocusTimer();

  const activeTasks = useMemo(
    () => data.todo.tasks.filter((t) => !t.completed),
    [data.todo.tasks],
  );

  const stats = useMemo(
    () => computeFocusStats(data.focus.sessions),
    [data.focus.sessions],
  );

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const visibleSessions = useMemo(() => {
    if (!normalizedSearch) return data.focus.sessions;
    return data.focus.sessions.filter((s) => {
      return (
        (s.taskTitle ?? 'General Focus').toLowerCase().includes(normalizedSearch) ||
        s.date.toLowerCase().includes(normalizedSearch)
      );
    });
  }, [data.focus.sessions, normalizedSearch]);

  // SVG ring geometry
  const radius = 88;
  const circumference = 2 * Math.PI * radius;
  const progressRatio =
    totalPhaseSeconds > 0
      ? Math.max(0, Math.min(1, (totalPhaseSeconds - secondsLeft) / totalPhaseSeconds))
      : 0;
  const strokeDashoffset = circumference * (1 - progressRatio);

  const ringAccent = phase === 'focus' ? '#e95420' : '#10b981';

  return (
    <div className="flex-1 flex min-w-0 min-h-0 overflow-hidden">
      {/* Main Deep-Work Stage */}
      <main
        className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden"
        style={{ backgroundColor: 'var(--win-bg-canvas)' }}
      >
        <div className="flex-1 overflow-y-auto overflow-x-hidden px-6 py-4">
          <div className="max-w-2xl mx-auto space-y-3.5">
            {/* Header + Preset Selector */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: 'var(--win-accent-soft)',
                    color: 'var(--win-accent)',
                  }}
                >
                  <Target className="w-5 h-5" />
                </div>
                <div>
                  <h1
                    className="text-xl font-semibold tracking-tight"
                    style={{ color: 'var(--win-text-primary)' }}
                  >
                    Focus Mode
                  </h1>
                  <p className="text-xs" style={{ color: 'var(--win-text-secondary)' }}>
                    Pick a task from Plans, start the timer, and get things done
                  </p>
                </div>
              </div>

              {/* Pomodoro Preset Pills */}
              <div
                className="inline-flex items-center gap-1 p-1 rounded-xl border"
                style={{
                  backgroundColor: 'var(--win-bg-layer)',
                  borderColor: 'var(--win-border)',
                }}
              >
                {PRESETS.map((p) => {
                  const active = preset === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPreset(p.id)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                      style={{
                        backgroundColor: active ? '#e95420' : 'transparent',
                        color: active ? '#ffffff' : 'var(--win-text-secondary)',
                      }}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Duration Controls when Custom preset is selected */}
            {preset === 'custom' && (
              <div
                className="flex flex-wrap items-center gap-4 px-3.5 py-2 rounded-xl border"
                style={{
                  backgroundColor: 'var(--win-bg-card)',
                  borderColor: 'var(--win-border-strong)',
                }}
              >
                <label className="flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--win-text-secondary)' }}>
                  <span>Focus (min):</span>
                  <input
                    type="number"
                    min={1}
                    max={180}
                    value={customFocusMinutes}
                    onChange={(e) =>
                      setCustomDurations(Number(e.target.value), customBreakMinutes)
                    }
                    aria-label="Custom focus minutes"
                    className="w-18 px-2.5 py-1 rounded-md border text-xs font-semibold outline-none tabular-nums"
                    style={{
                      backgroundColor: 'var(--win-bg-layer)',
                      borderColor: 'var(--win-border-strong)',
                      color: 'var(--win-text-primary)',
                    }}
                  />
                </label>

                <label className="flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--win-text-secondary)' }}>
                  <span>Break (min):</span>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={customBreakMinutes}
                    onChange={(e) =>
                      setCustomDurations(customFocusMinutes, Number(e.target.value))
                    }
                    aria-label="Custom break minutes"
                    className="w-18 px-2.5 py-1 rounded-md border text-xs font-semibold outline-none tabular-nums"
                    style={{
                      backgroundColor: 'var(--win-bg-layer)',
                      borderColor: 'var(--win-border-strong)',
                      color: 'var(--win-text-primary)',
                    }}
                  />
                </label>
              </div>
            )}

            {/* Current Task Selector Card */}
            <section
              aria-label="Current focus task"
              className="p-3.5 rounded-2xl border space-y-2"
              style={{
                backgroundColor: 'var(--win-bg-card)',
                borderColor: selectedTask ? 'var(--win-accent)' : 'var(--win-border-strong)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="focus-task-select"
                  className="text-xs font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--win-text-secondary)' }}
                >
                  Working on
                </label>
                {selectedTask?.deadline && (
                  <DeadlineBadge deadline={selectedTask.deadline} showRelative={true} />
                )}
              </div>

              <select
                id="focus-task-select"
                value={selectedTask?.id ?? ''}
                onChange={(e) => selectTask(e.target.value || null)}
                aria-label="Select task from Plans"
                className="w-full px-3 py-2 rounded-lg border text-sm font-medium outline-none cursor-pointer"
                style={{
                  backgroundColor: 'var(--win-bg-layer)',
                  borderColor: 'var(--win-border-strong)',
                  color: 'var(--win-text-primary)',
                }}
              >
                <option value="">General Focus / Study (no linked task)</option>
                {activeTasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                    {t.deadline ? ` — due ${t.deadline.replace('T', ' ')}` : ''}
                  </option>
                ))}
              </select>

              {selectedTask && (
                <div
                  className="flex items-center justify-between gap-2 pt-1 text-xs"
                  style={{ color: 'var(--win-text-secondary)' }}
                >
                  <span className="truncate font-medium" style={{ color: 'var(--win-text-primary)' }}>
                    Active task: <span style={{ color: 'var(--win-accent)' }}>{selectedTask.title}</span>
                  </span>
                  {selectedTask.steps.length > 0 && (
                    <span className="shrink-0 text-[11px]">
                      {selectedTask.steps.filter((s) => s.completed).length}/{selectedTask.steps.length} steps
                    </span>
                  )}
                </div>
              )}
            </section>

            {/* Central Circular Pomodoro Timer Card */}
            <section
              aria-label="Pomodoro timer"
              className="rounded-2xl border px-5 py-4 flex flex-col items-center space-y-3.5 shadow-xs"
              style={{
                backgroundColor: 'var(--win-bg-card)',
                borderColor: 'var(--win-border-strong)',
              }}
            >
              {/* Phase Switcher */}
              <div
                className="inline-flex items-center gap-1 p-1 rounded-full border"
                style={{
                  backgroundColor: 'var(--win-bg-layer)',
                  borderColor: 'var(--win-border)',
                }}
              >
                <button
                  type="button"
                  onClick={() => switchPhase('focus')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer"
                  style={{
                    backgroundColor: phase === 'focus' ? '#e95420' : 'transparent',
                    color: phase === 'focus' ? '#ffffff' : 'var(--win-text-secondary)',
                  }}
                >
                  <Flame className="w-3.5 h-3.5" />
                  <span>Focus ({focusMinutes}m)</span>
                </button>

                <button
                  type="button"
                  onClick={() => switchPhase('break')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer"
                  style={{
                    backgroundColor: phase === 'break' ? '#10b981' : 'transparent',
                    color: phase === 'break' ? '#ffffff' : 'var(--win-text-secondary)',
                  }}
                >
                  <Coffee className="w-3.5 h-3.5" />
                  <span>Break ({breakMinutes}m)</span>
                </button>
              </div>

              {/* Circular SVG Timer */}
              <div className="relative w-[202px] h-[202px] flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 202 202">
                  <circle
                    cx="101"
                    cy="101"
                    r={radius}
                    fill="none"
                    stroke="var(--win-border-strong)"
                    strokeWidth="9"
                  />
                  <circle
                    cx="101"
                    cy="101"
                    r={radius}
                    fill="none"
                    stroke={ringAccent}
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    className="transition-[stroke-dashoffset] duration-300"
                  />
                </svg>

                <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
                  <span
                    className="text-[11px] font-bold uppercase tracking-widest"
                    style={{ color: ringAccent }}
                  >
                    {phase === 'focus' ? 'Focus' : 'Break'}
                  </span>
                  <div
                    data-testid="focus-timer-display"
                    className="text-[42px] leading-none font-bold tabular-nums tracking-tight mt-1"
                    style={{ color: 'var(--win-text-primary)' }}
                  >
                    {formatTimerDisplay(secondsLeft)}
                  </div>
                  <span
                    className="text-[11px] mt-1.5 max-w-[144px] truncate"
                    style={{ color: 'var(--win-text-secondary)' }}
                  >
                    {selectedTask ? selectedTask.title : 'General study / work'}
                  </span>
                </div>
              </div>

              {/* Controls: Start/Pause, Done (finish early), Reset */}
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={toggleTimer}
                  className="inline-flex items-center gap-2 px-6 py-2 rounded-full text-sm font-semibold text-white shadow-sm transition-transform active:scale-95 cursor-pointer"
                  style={{ backgroundColor: ringAccent }}
                >
                  {isRunning ? (
                    <>
                      <Pause className="w-4 h-4 fill-current" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current" />
                      <span>{secondsLeft < totalPhaseSeconds ? 'Resume' : 'Start'}</span>
                    </>
                  )}
                </button>

                {phase === 'focus' && (
                  <button
                    type="button"
                    onClick={finishEarly}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full border text-sm font-semibold transition-colors hover:bg-emerald-500/15 cursor-pointer"
                    style={{
                      borderColor: '#10b981',
                      color: '#10b981',
                      backgroundColor: 'rgba(16, 185, 129, 0.08)',
                    }}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Done</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={resetTimer}
                  aria-label="Reset timer"
                  title="Reset timer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-xs font-medium hover:bg-[var(--win-bg-hover)] cursor-pointer"
                  style={{
                    borderColor: 'var(--win-border-strong)',
                    color: 'var(--win-text-secondary)',
                    backgroundColor: 'var(--win-bg-layer)',
                  }}
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Reset</span>
                </button>
              </div>
            </section>
          </div>
        </div>
      </main>

      {/* Right Sidebar: Study / Work Time Stats & Recorded Sessions */}
      <aside
        aria-label="Focus stats and history"
        className="w-[300px] shrink-0 flex flex-col border-l overflow-hidden"
        style={{
          backgroundColor: 'var(--win-bg-layer)',
          borderColor: 'var(--win-border)',
        }}
      >
        {/* Stats summary */}
        <div className="p-4 border-b space-y-3" style={{ borderColor: 'var(--win-border)' }}>
          <h2
            className="text-xs font-semibold uppercase tracking-wider"
            style={{ color: 'var(--win-text-secondary)' }}
          >
            Study &amp; Work Time
          </h2>

          <div className="grid grid-cols-2 gap-2">
            <div
              className="p-3 rounded-xl border"
              style={{
                backgroundColor: 'var(--win-bg-card)',
                borderColor: 'var(--win-border)',
              }}
            >
              <div className="text-[11px]" style={{ color: 'var(--win-text-secondary)' }}>
                Today
              </div>
              <div
                className="text-lg font-bold tabular-nums mt-0.5"
                style={{ color: 'var(--win-accent)' }}
              >
                {formatFocusDuration(stats.todaySeconds)}
              </div>
            </div>

            <div
              className="p-3 rounded-xl border"
              style={{
                backgroundColor: 'var(--win-bg-card)',
                borderColor: 'var(--win-border)',
              }}
            >
              <div className="text-[11px]" style={{ color: 'var(--win-text-secondary)' }}>
                This Week
              </div>
              <div
                className="text-lg font-bold tabular-nums mt-0.5"
                style={{ color: 'var(--win-text-primary)' }}
              >
                {formatFocusDuration(stats.weekSeconds)}
              </div>
            </div>
          </div>

          <div
            className="flex items-center justify-between px-3 py-2 rounded-lg border text-xs"
            style={{
              backgroundColor: 'var(--win-bg-card)',
              borderColor: 'var(--win-border)',
              color: 'var(--win-text-secondary)',
            }}
          >
            <span>All-time: {formatFocusDuration(stats.totalSeconds)}</span>
            <span className="font-semibold tabular-nums" style={{ color: 'var(--win-text-primary)' }}>
              {stats.totalSessions} {stats.totalSessions === 1 ? 'session' : 'sessions'}
            </span>
          </div>
        </div>

        {/* Automatically Recorded Sessions List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          <div className="px-1">
            <span
              className="text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: 'var(--win-text-tertiary)' }}
            >
              Completed Sessions
            </span>
          </div>

          {visibleSessions.length === 0 ? (
            <div className="px-3 py-10 text-center space-y-1.5">
              <Clock
                className="w-7 h-7 mx-auto opacity-45"
                style={{ color: 'var(--win-text-tertiary)' }}
              />
              <p className="text-xs font-medium" style={{ color: 'var(--win-text-secondary)' }}>
                No recorded sessions yet
              </p>
              <p className="text-[11px]" style={{ color: 'var(--win-text-tertiary)' }}>
                Completed focus sessions are recorded here automatically.
              </p>
            </div>
          ) : (
            visibleSessions.map((session) => (
              <div
                key={session.id}
                className="group p-3 rounded-xl border space-y-1.5"
                style={{
                  backgroundColor: 'var(--win-bg-card)',
                  borderColor: 'var(--win-border)',
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div
                    className="text-xs font-semibold leading-snug break-words"
                    style={{ color: 'var(--win-text-primary)' }}
                  >
                    {session.taskTitle || 'General Focus'}
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteFocusSession(session.id)}
                    aria-label="Delete focus session"
                    className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-500/10 hover:text-red-600 cursor-pointer shrink-0"
                    style={{ color: 'var(--win-text-tertiary)' }}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span
                    className="font-semibold px-1.5 py-0.5 rounded"
                    style={{
                      backgroundColor: 'var(--win-accent-soft)',
                      color: 'var(--win-accent)',
                    }}
                  >
                    {formatFocusDuration(session.durationSeconds)}
                  </span>

                  {session.taskCompleted && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 font-medium">
                      <CheckCircle2 className="w-3 h-3" />
                      Task done
                    </span>
                  )}

                  {session.completedEarly && (
                    <span
                      className="px-1.5 py-0.5 rounded"
                      style={{
                        backgroundColor: 'var(--win-bg-subtle)',
                        color: 'var(--win-text-secondary)',
                      }}
                    >
                      Early
                    </span>
                  )}

                  <span className="ml-auto" style={{ color: 'var(--win-text-tertiary)' }}>
                    {formatDiaryDateShort(session.date)} ·{' '}
                    {new Date(session.endedAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
