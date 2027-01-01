import { BookOpen, Calendar, Flame, Lightbulb, PenLine } from 'lucide-react';
import { useMemo } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { getTodayDateString } from '../../utils/deadlines';
import {
  calculateDiaryStreak,
  formatDiaryDateShort,
  getEntryPreview,
} from '../../utils/diary';

interface DiarySidebarProps {
  selectedDate: string;
  onSelectDate: (date: string) => void;
}

export function DiarySidebar({ selectedDate, onSelectDate }: DiarySidebarProps) {
  const { data, searchQuery } = useAppStore();
  const todayStr = getTodayDateString();
  const normalizedSearch = searchQuery.trim().toLowerCase();

  const sortedEntries = useMemo(() => {
    const filtered = data.diary.entries.filter((entry) => {
      const hasAnyText =
        entry.content.trim().length > 0 || (entry.lessonOfTheDay ?? '').trim().length > 0;
      if (!hasAnyText) return false;
      if (!normalizedSearch) return true;
      return (
        entry.date.toLowerCase().includes(normalizedSearch) ||
        entry.content.toLowerCase().includes(normalizedSearch) ||
        (entry.lessonOfTheDay ?? '').toLowerCase().includes(normalizedSearch)
      );
    });
    return [...filtered].sort((a, b) => b.date.localeCompare(a.date));
  }, [data.diary.entries, normalizedSearch]);

  const streak = useMemo(() => calculateDiaryStreak(data.diary.entries), [data.diary.entries]);
  const totalSavedDays = useMemo(
    () =>
      data.diary.entries.filter(
        (e) => e.content.trim().length > 0 || (e.lessonOfTheDay ?? '').trim().length > 0,
      ).length,
    [data.diary.entries],
  );

  return (
    <aside
      aria-label="Diary entries"
      className="phone-drawer w-[244px] shrink-0 flex flex-col border-r select-none theme-sidebar"
      style={{
        borderColor: 'var(--win-border)',
      }}
    >
      {/* Top controls: Today + Date jump + Streak */}
      <div className="p-3 space-y-2.5 border-b" style={{ borderColor: 'var(--win-border)' }}>
        <button
          type="button"
          onClick={() => onSelectDate(todayStr)}
          className="w-full flex items-center justify-between px-3 py-2 theme-control text-xs font-semibold transition-colors cursor-pointer"
          style={{
            backgroundColor: selectedDate === todayStr ? 'var(--win-accent)' : 'var(--win-bg-card)',
            color:
              selectedDate === todayStr ? 'var(--win-accent-contrast)' : 'var(--win-text-primary)',
            border:
              selectedDate === todayStr
                ? '1px solid var(--win-accent)'
                : '1px solid var(--win-border-strong)',
          }}
        >
          <span className="inline-flex items-center gap-2">
            <PenLine className="w-3.5 h-3.5" />
            <span>Today&apos;s Diary</span>
          </span>
          <span className="text-[11px] opacity-85">{todayStr.slice(5)}</span>
        </button>

        <label
          className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-xs"
          style={{
            backgroundColor: 'var(--win-bg-card)',
            borderColor: 'var(--win-border)',
            color: 'var(--win-text-secondary)',
          }}
        >
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium shrink-0">
            <Calendar className="w-3.5 h-3.5" />
            <span>Jump to</span>
          </span>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => {
              if (e.target.value) onSelectDate(e.target.value);
            }}
            aria-label="Jump to diary date"
            className="bg-transparent text-[11px] outline-none min-w-0"
            style={{ color: 'var(--win-text-primary)' }}
          />
        </label>

        <div
          className="flex items-center justify-between px-1 text-[11px]"
          style={{ color: 'var(--win-text-secondary)' }}
        >
          <span className="inline-flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-amber-500" />
            <span>{streak} day streak</span>
          </span>
          <span>
            {totalSavedDays} {totalSavedDays === 1 ? 'day' : 'days'} saved
          </span>
        </div>
      </div>

      {/* Saved Diary Days List */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-1">
        <div className="px-2 py-1">
          <span
            className="text-[11px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--win-text-tertiary)' }}
          >
            {normalizedSearch ? 'Matching Entries' : 'Saved Entries'}
          </span>
        </div>

        {sortedEntries.length === 0 ? (
          <div className="px-3 py-8 text-center space-y-1.5">
            <BookOpen
              className="w-6 h-6 mx-auto opacity-45"
              style={{ color: 'var(--win-text-tertiary)' }}
            />
            <p className="text-xs font-medium" style={{ color: 'var(--win-text-secondary)' }}>
              {normalizedSearch ? 'No matching diary entries' : 'No saved entries yet'}
            </p>
          </div>
        ) : (
          sortedEntries.map((entry) => {
            const isSelected = entry.date === selectedDate;
            const hasLesson = Boolean((entry.lessonOfTheDay ?? '').trim());

            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => onSelectDate(entry.date)}
                className="relative w-full text-left px-3 py-2.5 rounded-lg transition-colors cursor-pointer space-y-1"
                style={{
                  backgroundColor: isSelected ? 'var(--win-bg-hover)' : 'transparent',
                }}
              >
                {isSelected && (
                  <span
                    className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-full"
                    style={{ backgroundColor: 'var(--win-accent)' }}
                  />
                )}

                <div className="flex items-center justify-between gap-2">
                  <span
                    className="text-xs font-semibold truncate"
                    style={{ color: 'var(--win-text-primary)' }}
                  >
                    {formatDiaryDateShort(entry.date)}
                  </span>
                  {hasLesson && (
                    <span title="Has Lesson of the day">
                      <Lightbulb className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    </span>
                  )}
                </div>

                <div
                  className="text-[11px] line-clamp-2 leading-snug"
                  style={{ color: 'var(--win-text-secondary)' }}
                >
                  {getEntryPreview(entry)}
                </div>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}
