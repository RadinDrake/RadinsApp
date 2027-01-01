import {
  Check,
  Flame,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useAppStore } from '../../store/useAppStore';
import type {
  Habit,
  HabitColor,
  HabitSchedule,
  HabitScheduleType,
} from '../../types/habits';
import {
  buildHeatmapGrid,
  computeHabitsOverview,
  formatScheduleLabel,
  getHabitCompletionRate,
  getHabitStreaks,
  getRecentDays,
  HABIT_COLOR_MAP,
  isHabitScheduledOnDate,
  isWeeklyHabit,
  parseLocalDate,
  toLocalDateString,
  type HeatmapCell,
} from '../../utils/habits';

type FilterTab = 'all' | 'daily' | 'weekly';

const COLOR_OPTIONS: HabitColor[] = ['orange', 'emerald', 'blue', 'purple', 'amber', 'rose'];

const WEEKDAY_BUTTONS: { dow: number; label: string }[] = [
  { dow: 1, label: 'Mon' },
  { dow: 2, label: 'Tue' },
  { dow: 3, label: 'Wed' },
  { dow: 4, label: 'Thu' },
  { dow: 5, label: 'Fri' },
  { dow: 6, label: 'Sat' },
  { dow: 0, label: 'Sun' },
];

const QUICK_STARTERS: { name: string; color: HabitColor; schedule: HabitSchedule }[] = [
  { name: 'Study operating systems for 1 hour', color: 'orange', schedule: { type: 'weekdays' } },
  { name: 'Read 10 pages', color: 'purple', schedule: { type: 'daily' } },
  { name: 'Go to the gym', color: 'emerald', schedule: { type: 'weekly-target', timesPerWeek: 3 } },
  { name: 'Practice programming', color: 'blue', schedule: { type: 'daily' } },
  { name: 'Sleep before midnight', color: 'amber', schedule: { type: 'daily' } },
  { name: 'Drink enough water', color: 'rose', schedule: { type: 'daily' } },
];

function formatHeatmapDateLabel(dateStr: string): string {
  const d = parseLocalDate(dateStr);
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

function getHeatmapCellColor(
  level: 0 | 1 | 2 | 3 | 4,
  accentHex: string,
  isDark: boolean,
  isFuture: boolean,
): string {
  if (isFuture) {
    return isDark ? 'rgba(255, 255, 255, 0.03)' : 'rgba(15, 23, 42, 0.03)';
  }
  if (level === 0) {
    return isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 23, 42, 0.08)';
  }
  // Convert hex to rgb for smooth intensity levels
  const clean = accentHex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const alphas = isDark ? [0, 0.3, 0.52, 0.76, 1] : [0, 0.25, 0.48, 0.74, 1];
  return `rgba(${r}, ${g}, ${b}, ${alphas[level]})`;
}

export function HabitsModule() {
  const {
    data,
    searchQuery,
    resolvedTheme,
    activeModuleTheme,
    addHabit,
    updateHabit,
    toggleHabitDate,
    deleteHabit,
  } = useAppStore();

  const todayStr = toLocalDateString();
  const isDark = resolvedTheme === 'dark';
  const moduleAccentHex = activeModuleTheme.effectiveConfig.accentColor;

  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [heatmapHabitId, setHeatmapHabitId] = useState<string>('all');
  const [hoveredCell, setHoveredCell] = useState<HeatmapCell | null>(null);

  // Add / Edit form state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingHabitId, setEditingHabitId] = useState<string | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [colorInput, setColorInput] = useState<HabitColor>('orange');
  const [scheduleType, setScheduleType] = useState<HabitScheduleType>('daily');
  const [customDays, setCustomDays] = useState<number[]>([1, 3, 5]);
  const [timesPerWeek, setTimesPerWeek] = useState<number>(3);

  const habits = data.habits.habits;

  const recentDays = useMemo(() => getRecentDays(todayStr, 7), [todayStr]);
  const overview = useMemo(() => computeHabitsOverview(habits, todayStr), [habits, todayStr]);

  const effectiveHeatmapHabitId = useMemo(() => {
    if (heatmapHabitId === 'all') return null;
    return habits.some((h) => h.id === heatmapHabitId) ? heatmapHabitId : null;
  }, [habits, heatmapHabitId]);

  const heatmapAccentHex = useMemo(() => {
    if (!effectiveHeatmapHabitId) return moduleAccentHex;
    const found = habits.find((h) => h.id === effectiveHeatmapHabitId);
    return found ? HABIT_COLOR_MAP[found.color].hex : moduleAccentHex;
  }, [effectiveHeatmapHabitId, habits, moduleAccentHex]);

  const heatmapWeeks = useMemo(
    () => buildHeatmapGrid(habits, todayStr, 16, effectiveHeatmapHabitId),
    [effectiveHeatmapHabitId, habits, todayStr],
  );

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const visibleHabits = useMemo(() => {
    return habits.filter((h) => {
      if (filterTab === 'daily' && isWeeklyHabit(h)) return false;
      if (filterTab === 'weekly' && !isWeeklyHabit(h)) return false;
      if (normalizedSearch && !h.name.toLowerCase().includes(normalizedSearch)) {
        return false;
      }
      return true;
    });
  }, [filterTab, habits, normalizedSearch]);

  const openCreateForm = () => {
    setEditingHabitId(null);
    setNameInput('');
    setColorInput('orange');
    setScheduleType('daily');
    setCustomDays([1, 3, 5]);
    setTimesPerWeek(3);
    setIsFormOpen(true);
  };

  const openEditForm = (habit: Habit) => {
    setEditingHabitId(habit.id);
    setNameInput(habit.name);
    setColorInput(habit.color);
    setScheduleType(habit.schedule.type);
    setCustomDays(
      habit.schedule.daysOfWeek && habit.schedule.daysOfWeek.length > 0
        ? habit.schedule.daysOfWeek
        : [1, 3, 5],
    );
    setTimesPerWeek(habit.schedule.timesPerWeek ?? 3);
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingHabitId(null);
    setNameInput('');
  };

  const toggleCustomDay = (dow: number) => {
    setCustomDays((prev) => {
      if (prev.includes(dow)) {
        return prev.length > 1 ? prev.filter((d) => d !== dow) : prev;
      }
      return [...prev, dow];
    });
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = nameInput.trim();
    if (!cleanName) return;

    const schedule: HabitSchedule =
      scheduleType === 'custom-days'
        ? { type: 'custom-days', daysOfWeek: customDays }
        : scheduleType === 'weekly-target'
          ? { type: 'weekly-target', timesPerWeek }
          : { type: scheduleType };

    if (editingHabitId) {
      updateHabit(editingHabitId, {
        name: cleanName,
        color: colorInput,
        schedule,
      });
    } else {
      addHabit({
        name: cleanName,
        color: colorInput,
        schedule,
      });
    }

    closeForm();
  };

  const todayDisplay = parseLocalDate(todayStr).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  const todayProgressPct =
    overview.dueToday > 0
      ? Math.min(100, Math.round((overview.completedToday / overview.dueToday) * 100))
      : 0;

  return (
    <div className="habits-root flex-1 flex min-w-0 min-h-0 overflow-hidden">
      {/* Main Habit Check-in Area */}
      <main className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden theme-canvas">
        {/* Header */}
        <div
          className="px-6 pt-5 pb-3.5 border-b flex flex-wrap items-center justify-between gap-3 shrink-0"
          style={{ borderColor: 'var(--win-border)' }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 theme-control flex items-center justify-center shrink-0 shadow-xs"
              style={{
                background: 'var(--win-hero-gradient)',
                color: 'var(--win-accent-contrast)',
              }}
            >
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <h1
                className="text-xl font-semibold tracking-tight"
                style={{ color: 'var(--win-text-primary)' }}
              >
                Habit Tracker
              </h1>
              <p className="text-xs" style={{ color: 'var(--win-text-secondary)' }}>
                {todayDisplay} · Simple recurring routines, one check-in at a time
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Daily / Weekly Filter */}
            <div
              className="inline-flex items-center gap-0.5 p-0.5 theme-control border"
              style={{
                backgroundColor: 'var(--win-bg-layer)',
                borderColor: 'var(--win-border)',
              }}
            >
              {(['all', 'daily', 'weekly'] as FilterTab[]).map((tab) => {
                const active = filterTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setFilterTab(tab)}
                    className="px-2.5 py-1 theme-control text-xs font-medium capitalize transition-colors cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--win-accent)' : 'transparent',
                      color: active ? 'var(--win-accent-contrast)' : 'var(--win-text-secondary)',
                    }}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={openCreateForm}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 theme-control text-xs font-semibold shadow-xs transition-transform active:scale-95 cursor-pointer"
              style={{
                backgroundColor: 'var(--win-accent)',
                color: 'var(--win-accent-contrast)',
              }}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Habit</span>
            </button>
          </div>
        </div>

        {/* Scrollable Habit List & Inline Form */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
          {/* Lightweight Inline Add / Edit Form */}
          {isFormOpen && (
            <form
              onSubmit={handleSubmitForm}
              aria-label={editingHabitId ? 'Edit habit' : 'Create habit'}
              className="p-4 theme-card border space-y-3.5"
              style={{
                borderColor: 'var(--win-accent)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="text-xs font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--win-accent)' }}
                >
                  {editingHabitId ? 'Edit Habit' : 'New Recurring Habit'}
                </span>
                <button
                  type="button"
                  onClick={closeForm}
                  aria-label="Close habit form"
                  className="p-1 rounded-md hover:bg-[var(--win-bg-hover)] cursor-pointer"
                  style={{ color: 'var(--win-text-secondary)' }}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="e.g. Read 10 pages, Go to the gym, Sleep before midnight..."
                aria-label="Habit name"
                autoFocus
                className="w-full px-3 py-2 theme-control border text-sm outline-none focus:ring-2 focus:ring-[var(--win-accent)]/30"
                style={{
                  backgroundColor: 'var(--win-bg-layer)',
                  borderColor: 'var(--win-border-strong)',
                  color: 'var(--win-text-primary)',
                }}
              />

              {/* Flexible Schedule Selector */}
              <div className="space-y-2">
                <div
                  className="text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--win-text-secondary)' }}
                >
                  Schedule
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'daily', label: 'Every day' },
                      { id: 'weekdays', label: 'Weekdays' },
                      { id: 'custom-days', label: 'Specific days' },
                      { id: 'weekly-target', label: 'Times / week' },
                    ] as { id: HabitScheduleType; label: string }[]
                  ).map((opt) => {
                    const active = scheduleType === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setScheduleType(opt.id)}
                        className="px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer"
                        style={{
                          backgroundColor: active ? 'var(--win-accent-soft)' : 'var(--win-bg-layer)',
                          borderColor: active ? 'var(--win-accent)' : 'var(--win-border-strong)',
                          color: active ? 'var(--win-accent)' : 'var(--win-text-secondary)',
                        }}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {scheduleType === 'custom-days' && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {WEEKDAY_BUTTONS.map((day) => {
                      const active = customDays.includes(day.dow);
                      return (
                        <button
                          key={day.dow}
                          type="button"
                          onClick={() => toggleCustomDay(day.dow)}
                          aria-pressed={active}
                          className="px-2.5 py-1 rounded-md border text-xs font-semibold transition-colors cursor-pointer"
                          style={{
                            backgroundColor: active ? 'var(--win-accent)' : 'var(--win-bg-layer)',
                            borderColor: active ? 'var(--win-accent)' : 'var(--win-border-strong)',
                            color: active
                              ? 'var(--win-accent-contrast)'
                              : 'var(--win-text-secondary)',
                          }}
                        >
                          {day.label}
                        </button>
                      );
                    })}
                  </div>
                )}

                {scheduleType === 'weekly-target' && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="text-xs" style={{ color: 'var(--win-text-secondary)' }}>
                      Target:
                    </span>
                    {[1, 2, 3, 4, 5, 6, 7].map((count) => {
                      const active = timesPerWeek === count;
                      return (
                        <button
                          key={count}
                          type="button"
                          onClick={() => setTimesPerWeek(count)}
                          aria-label={`${count} times per week`}
                          className="w-7 h-7 rounded-md border text-xs font-semibold transition-colors cursor-pointer"
                          style={{
                            backgroundColor: active ? 'var(--win-accent)' : 'var(--win-bg-layer)',
                            borderColor: active ? 'var(--win-accent)' : 'var(--win-border-strong)',
                            color: active
                              ? 'var(--win-accent-contrast)'
                              : 'var(--win-text-secondary)',
                          }}
                        >
                          {count}
                        </button>
                      );
                    })}
                    <span className="text-xs" style={{ color: 'var(--win-text-secondary)' }}>
                      times per week
                    </span>
                  </div>
                )}
              </div>

              {/* Color Picker + Submit */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-medium" style={{ color: 'var(--win-text-secondary)' }}>
                    Color
                  </span>
                  <div className="flex items-center gap-1.5">
                    {COLOR_OPTIONS.map((c) => {
                      const selected = colorInput === c;
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setColorInput(c)}
                          aria-label={`Select ${HABIT_COLOR_MAP[c].label} color`}
                          className="w-5 h-5 rounded-full transition-transform cursor-pointer"
                          style={{
                            backgroundColor: HABIT_COLOR_MAP[c].hex,
                            transform: selected ? 'scale(1.18)' : 'scale(1)',
                            boxShadow: selected
                              ? `0 0 0 2px var(--win-bg-card), 0 0 0 4px ${HABIT_COLOR_MAP[c].hex}`
                              : 'none',
                          }}
                        />
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={closeForm}
                    className="px-3 py-1.5 rounded-lg border text-xs font-medium hover:bg-[var(--win-bg-hover)] cursor-pointer"
                    style={{
                      borderColor: 'var(--win-border-strong)',
                      color: 'var(--win-text-secondary)',
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!nameInput.trim()}
                    className="px-4 py-1.5 theme-control text-xs font-semibold disabled:opacity-45 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--win-accent)',
                      color: 'var(--win-accent-contrast)',
                    }}
                  >
                    {editingHabitId ? 'Save Changes' : 'Add Habit'}
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Empty State with Quick-Add Examples */}
          {habits.length === 0 ? (
            <div
              className="theme-card border p-6 text-center space-y-4"
              style={{
                borderColor: 'var(--win-border)',
              }}
            >
              <div
                className="w-11 h-11 rounded-2xl mx-auto flex items-center justify-center"
                style={{
                  backgroundColor: 'var(--win-accent-soft)',
                  color: 'var(--win-accent)',
                }}
              >
                <Sparkles className="w-5 h-5" />
              </div>

              <div className="space-y-1 max-w-md mx-auto">
                <h2
                  className="text-base font-semibold"
                  style={{ color: 'var(--win-text-primary)' }}
                >
                  Build simple daily &amp; weekly habits
                </h2>
                <p className="text-xs" style={{ color: 'var(--win-text-secondary)' }}>
                  No complicated fields or deadlines — just tap to check in each day and watch your streaks and calendar fill up.
                </p>
              </div>

              <div className="space-y-2 pt-1">
                <div
                  className="text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--win-text-tertiary)' }}
                >
                  Quick start — click to add
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 max-w-xl mx-auto">
                  {QUICK_STARTERS.map((starter) => (
                    <button
                      key={starter.name}
                      type="button"
                      onClick={() => addHabit(starter)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium transition-colors hover:bg-[var(--win-bg-hover)] cursor-pointer"
                      style={{
                        backgroundColor: 'var(--win-bg-layer)',
                        borderColor: 'var(--win-border-strong)',
                        color: 'var(--win-text-primary)',
                      }}
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: HABIT_COLOR_MAP[starter.color].hex }}
                      />
                      <span>{starter.name}</span>
                      <span
                        className="text-[10px]"
                        style={{ color: 'var(--win-text-tertiary)' }}
                      >
                        · {formatScheduleLabel(starter.schedule)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : visibleHabits.length === 0 ? (
            <div
              className="rounded-xl border px-4 py-10 text-center text-xs"
              style={{
                backgroundColor: 'var(--win-bg-card)',
                borderColor: 'var(--win-border)',
                color: 'var(--win-text-secondary)',
              }}
            >
              No habits match this filter.
            </div>
          ) : (
            <div className="space-y-2.5">
              {visibleHabits.map((habit) => {
                const palette = HABIT_COLOR_MAP[habit.color];
                const doneToday = habit.completedDates.includes(todayStr);
                const scheduledToday = isHabitScheduledOnDate(habit, todayStr);
                const streak = getHabitStreaks(habit, todayStr);
                const rate30d = getHabitCompletionRate(habit, todayStr, 30);

                return (
                  <div
                    key={habit.id}
                    data-testid={`habit-card-${habit.id}`}
                    className="group theme-card border px-4 py-3 flex flex-wrap items-center justify-between gap-3 transition-colors"
                    style={{
                      borderColor: doneToday ? palette.hex : 'var(--win-border)',
                    }}
                  >
                    {/* Left: Today Check-in + Title + Schedule */}
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => toggleHabitDate(habit.id, todayStr)}
                        aria-label={
                          doneToday
                            ? `Uncheck "${habit.name}" for today`
                            : `Check off "${habit.name}" for today`
                        }
                        aria-pressed={doneToday}
                        className="w-8 h-8 rounded-full border-2 flex items-center justify-center shrink-0 transition-transform active:scale-90 cursor-pointer"
                        style={{
                          backgroundColor: doneToday ? palette.hex : 'transparent',
                          borderColor: doneToday
                            ? palette.hex
                            : scheduledToday
                              ? palette.hex
                              : 'var(--win-border-strong)',
                          color: '#ffffff',
                        }}
                      >
                        {doneToday && <Check className="w-4 h-4 stroke-[3]" />}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span
                            className="text-sm font-semibold truncate"
                            style={{ color: 'var(--win-text-primary)' }}
                          >
                            {habit.name}
                          </span>
                          {!scheduledToday && !doneToday && (
                            <span
                              className="text-[10px] font-medium px-1.5 py-0.5 rounded shrink-0"
                              style={{
                                backgroundColor: 'var(--win-bg-subtle)',
                                color: 'var(--win-text-tertiary)',
                              }}
                            >
                              Rest day
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[11px]">
                          <span
                            className="px-1.5 py-0.5 rounded font-medium"
                            style={{
                              backgroundColor: palette.soft,
                              color: palette.hex,
                            }}
                          >
                            {formatScheduleLabel(habit.schedule)}
                          </span>

                          {streak.thisWeekTarget !== null && (
                            <span
                              className="font-semibold tabular-nums"
                              style={{
                                color:
                                  streak.thisWeekCount >= streak.thisWeekTarget
                                    ? '#10b981'
                                    : 'var(--win-text-secondary)',
                              }}
                            >
                              {streak.thisWeekCount}/{streak.thisWeekTarget} this week
                            </span>
                          )}

                          <span
                            className="tabular-nums"
                            style={{ color: 'var(--win-text-tertiary)' }}
                          >
                            {rate30d}% (30d)
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Right: 7-Day Mini Strip + Streak Badge + Edit/Delete */}
                    <div className="flex items-center gap-3 shrink-0">
                      {/* Last 7 Days Check-in Strip */}
                      <div className="flex items-center gap-1" aria-label={`Last 7 days for ${habit.name}`}>
                        {recentDays.map((slot) => {
                          const completed = habit.completedDates.includes(slot.date);
                          const scheduled = isHabitScheduledOnDate(habit, slot.date);
                          return (
                            <button
                              key={slot.date}
                              type="button"
                              onClick={() => toggleHabitDate(habit.id, slot.date)}
                              title={`${slot.dayShort} ${slot.dayNumber} · ${
                                completed ? 'Completed' : scheduled ? 'Not checked' : 'Rest day'
                              }`}
                              aria-label={`${habit.name} on ${slot.date}`}
                              className="flex flex-col items-center gap-0.5 cursor-pointer group/day"
                            >
                              <span
                                className="text-[9px] font-semibold leading-none"
                                style={{
                                  color: slot.isToday
                                    ? palette.hex
                                    : 'var(--win-text-tertiary)',
                                }}
                              >
                                {slot.dayLetter}
                              </span>
                              <span
                                className="w-6 h-6 rounded-md border flex items-center justify-center transition-transform group-hover/day:scale-105"
                                style={{
                                  backgroundColor: completed
                                    ? palette.hex
                                    : 'var(--win-bg-layer)',
                                  borderColor: completed
                                    ? palette.hex
                                    : slot.isToday
                                      ? palette.hex
                                      : 'var(--win-border-strong)',
                                  borderStyle: !completed && !scheduled ? 'dashed' : 'solid',
                                  opacity: !completed && !scheduled ? 0.55 : 1,
                                  color: '#ffffff',
                                }}
                              >
                                {completed && <Check className="w-3 h-3 stroke-[3]" />}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {/* Streak Pill */}
                      <div
                        title={`Current streak: ${streak.current}${streak.unit === 'week' ? ' weeks' : ' days'} · Best: ${streak.best}${streak.unit === 'week' ? 'w' : 'd'}`}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-bold tabular-nums min-w-[50px] justify-center"
                        style={{
                          backgroundColor:
                            streak.current > 0 ? palette.soft : 'var(--win-bg-subtle)',
                          color:
                            streak.current > 0 ? palette.hex : 'var(--win-text-tertiary)',
                        }}
                      >
                        <Flame className="w-3.5 h-3.5" />
                        <span>
                          {streak.current}
                          {streak.unit === 'week' ? 'w' : 'd'}
                        </span>
                      </div>

                      {/* Edit & Delete Actions */}
                      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={() => openEditForm(habit)}
                          aria-label={`Edit ${habit.name}`}
                          title="Edit habit"
                          className="p-1.5 rounded-md hover:bg-[var(--win-bg-hover)] cursor-pointer"
                          style={{ color: 'var(--win-text-secondary)' }}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteHabit(habit.id)}
                          aria-label={`Delete ${habit.name}`}
                          title="Delete habit"
                          className="p-1.5 rounded-md hover:bg-red-500/10 hover:text-red-500 cursor-pointer"
                          style={{ color: 'var(--win-text-secondary)' }}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* Right Sidebar: Completion Statistics & Calendar Heatmap */}
      <aside
        aria-label="Habit statistics and heatmap"
        className="habits-stats w-[348px] shrink-0 flex flex-col border-l overflow-y-auto theme-sidebar"
        style={{
          borderColor: 'var(--win-border)',
        }}
      >
        {/* Completion Statistics */}
        <div className="p-4 border-b space-y-3" style={{ borderColor: 'var(--win-border)' }}>
          <h2
            className="text-xs font-semibold uppercase tracking-wider"
            style={{ color: 'var(--win-text-secondary)' }}
          >
            Completion Statistics
          </h2>

          <div className="grid grid-cols-2 gap-2">
            <div
              className="p-3 theme-card border space-y-1.5"
              style={{
                borderColor: 'var(--win-border)',
              }}
            >
              <div className="text-[11px]" style={{ color: 'var(--win-text-secondary)' }}>
                Today
              </div>
              <div
                data-testid="habits-stat-today"
                className="text-lg font-bold tabular-nums leading-none"
                style={{ color: 'var(--win-accent-text)' }}
              >
                {overview.completedToday} / {overview.dueToday}
              </div>
              <div
                className="h-1.5 rounded-full overflow-hidden"
                style={{ backgroundColor: 'var(--win-bg-subtle)' }}
              >
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${todayProgressPct}%`,
                    backgroundColor: 'var(--win-accent)',
                  }}
                />
              </div>
            </div>

            <div
              className="p-3 theme-card border space-y-1.5"
              style={{
                borderColor: 'var(--win-border)',
              }}
            >
              <div className="text-[11px]" style={{ color: 'var(--win-text-secondary)' }}>
                Active Streak
              </div>
              <div
                data-testid="habits-stat-streak"
                className="text-lg font-bold tabular-nums leading-none flex items-center gap-1"
                style={{ color: 'var(--win-text-primary)' }}
              >
                <Flame className="w-4 h-4" style={{ color: 'var(--win-accent)' }} />
                <span>{overview.bestStreakLabel}</span>
              </div>
              <div className="text-[10px]" style={{ color: 'var(--win-text-tertiary)' }}>
                Highest current run
              </div>
            </div>

            <div
              className="p-3 theme-card border space-y-1"
              style={{
                borderColor: 'var(--win-border)',
              }}
            >
              <div className="text-[11px]" style={{ color: 'var(--win-text-secondary)' }}>
                30-Day Rate
              </div>
              <div
                data-testid="habits-stat-rate"
                className="text-lg font-bold tabular-nums leading-none"
                style={{ color: 'var(--win-accent-secondary-text)' }}
              >
                {overview.completionRate30d}%
              </div>
            </div>

            <div
              className="p-3 theme-card border space-y-1"
              style={{
                borderColor: 'var(--win-border)',
              }}
            >
              <div className="text-[11px]" style={{ color: 'var(--win-text-secondary)' }}>
                Total Check-ins
              </div>
              <div
                data-testid="habits-stat-total"
                className="text-lg font-bold tabular-nums leading-none"
                style={{ color: 'var(--win-text-primary)' }}
              >
                {overview.totalCheckIns}
              </div>
            </div>
          </div>
        </div>

        {/* Calendar Heatmap */}
        <div className="p-4 border-b space-y-3" style={{ borderColor: 'var(--win-border)' }}>
          <div className="flex items-center justify-between gap-2">
            <h2
              className="text-xs font-semibold uppercase tracking-wider"
              style={{ color: 'var(--win-text-secondary)' }}
            >
              Calendar Heatmap
            </h2>

            {habits.length > 0 && (
              <select
                value={effectiveHeatmapHabitId ?? 'all'}
                onChange={(e) => setHeatmapHabitId(e.target.value)}
                aria-label="Filter heatmap by habit"
                className="max-w-[148px] px-2 py-1 rounded-md border text-[11px] font-medium outline-none cursor-pointer"
                style={{
                  backgroundColor: 'var(--win-bg-card)',
                  borderColor: 'var(--win-border-strong)',
                  color: 'var(--win-text-primary)',
                }}
              >
                <option value="all">All Habits</option>
                {habits.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div
            aria-label="Habit completion calendar heatmap"
            className="p-3 theme-card border space-y-2"
            style={{
              borderColor: 'var(--win-border)',
            }}
          >
            {/* Month labels row */}
            <div className="flex items-center pl-4 gap-[3px]">
              {heatmapWeeks.map((col) => (
                <div
                  key={col.weekStart}
                  className="w-[14px] text-[9px] leading-none font-medium overflow-visible whitespace-nowrap"
                  style={{ color: 'var(--win-text-tertiary)' }}
                >
                  {col.monthLabel ?? ''}
                </div>
              ))}
            </div>

            {/* Grid body: day labels + 16 week columns */}
            <div className="flex items-start gap-1">
              <div
                className="flex flex-col justify-between h-[116px] text-[9px] leading-none pr-0.5 pt-0.5"
                style={{ color: 'var(--win-text-tertiary)' }}
              >
                <span>M</span>
                <span>W</span>
                <span>F</span>
                <span>S</span>
              </div>

              <div className="flex gap-[3px]">
                {heatmapWeeks.map((col) => (
                  <div key={col.weekStart} className="flex flex-col gap-[3px]">
                    {col.days.map((cell) => {
                      const title = cell.isFuture
                        ? formatHeatmapDateLabel(cell.date)
                        : effectiveHeatmapHabitId
                          ? `${formatHeatmapDateLabel(cell.date)}: ${
                              cell.count > 0 ? 'Completed' : 'Missed / Rest'
                            }`
                          : `${formatHeatmapDateLabel(cell.date)}: ${cell.count}/${cell.dueCount} completed`;

                      return (
                        <div
                          key={cell.date}
                          title={title}
                          onMouseEnter={() => setHoveredCell(cell)}
                          onMouseLeave={() => setHoveredCell(null)}
                          className="w-[14px] h-[14px] rounded-[3px] transition-transform hover:scale-110"
                          style={{
                            backgroundColor: getHeatmapCellColor(
                              cell.level,
                              heatmapAccentHex,
                              isDark,
                              cell.isFuture,
                            ),
                            boxShadow: cell.isToday
                              ? `0 0 0 1.5px ${heatmapAccentHex}`
                              : 'none',
                          }}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            {/* Interactive Hover Status + Legend */}
            <div className="flex items-center justify-between gap-2 pt-1 text-[10px]">
              <span
                className="truncate"
                style={{ color: 'var(--win-text-secondary)' }}
              >
                {hoveredCell
                  ? hoveredCell.isFuture
                    ? formatHeatmapDateLabel(hoveredCell.date)
                    : effectiveHeatmapHabitId
                      ? `${formatHeatmapDateLabel(hoveredCell.date)} · ${
                          hoveredCell.count > 0 ? 'Done' : 'Not done'
                        }`
                      : `${formatHeatmapDateLabel(hoveredCell.date)} · ${hoveredCell.count}/${hoveredCell.dueCount} done`
                  : 'Last 16 weeks'}
              </span>

              <div className="flex items-center gap-1 shrink-0" style={{ color: 'var(--win-text-tertiary)' }}>
                <span>Less</span>
                {([0, 1, 2, 3, 4] as const).map((lvl) => (
                  <span
                    key={lvl}
                    className="w-2.5 h-2.5 rounded-[2px]"
                    style={{
                      backgroundColor: getHeatmapCellColor(lvl, heatmapAccentHex, isDark, false),
                    }}
                  />
                ))}
                <span>More</span>
              </div>
            </div>
          </div>
        </div>

        {/* Per-Habit Consistency Breakdown */}
        {habits.length > 0 && (
          <div className="p-4 space-y-2.5">
            <h2
              className="text-xs font-semibold uppercase tracking-wider"
              style={{ color: 'var(--win-text-secondary)' }}
            >
              Consistency (30 Days)
            </h2>

            <div className="space-y-2">
              {habits.map((h) => {
                const rate = getHabitCompletionRate(h, todayStr, 30);
                const streak = getHabitStreaks(h, todayStr);
                const palette = HABIT_COLOR_MAP[h.color];

                return (
                  <div key={h.id} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span
                        className="font-medium truncate"
                        style={{ color: 'var(--win-text-primary)' }}
                      >
                        {h.name}
                      </span>
                      <span
                        className="shrink-0 tabular-nums font-semibold"
                        style={{ color: 'var(--win-text-secondary)' }}
                      >
                        {rate}% · Best {streak.best}
                        {streak.unit === 'week' ? 'w' : 'd'}
                      </span>
                    </div>
                    <div
                      className="h-1.5 rounded-full overflow-hidden"
                      style={{ backgroundColor: 'var(--win-bg-subtle)' }}
                    >
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${rate}%`,
                          backgroundColor: palette.hex,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
