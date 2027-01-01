import {
  BookOpen,
  Check,
  Clock,
  Lightbulb,
  Pencil,
  PlusCircle,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { getTodayDateString } from '../../utils/deadlines';
import { formatDiaryDateHeading, formatDiaryDateShort } from '../../utils/diary';
import { DiarySidebar } from './DiarySidebar';

export function DiaryModule() {
  const {
    data,
    appendToDiary,
    updateDiaryEntry,
    deleteDiaryEntry,
    setDiaryIncludeTimestamps,
    showToast,
  } = useAppStore();

  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayDateString());
  const [draftAddition, setDraftAddition] = useState('');
  const [lessonDraft, setLessonDraft] = useState('');
  const [isEditingFull, setIsEditingFull] = useState(false);
  const [fullEditDraft, setFullEditDraft] = useState('');

  const entryEndRef = useRef<HTMLDivElement>(null);
  const additionInputRef = useRef<HTMLTextAreaElement>(null);

  const entry = useMemo(
    () => data.diary.entries.find((e) => e.date === selectedDate) ?? null,
    [data.diary.entries, selectedDate],
  );

  // Sync drafts when switching calendar dates
  useEffect(() => {
    setIsEditingFull(false);
    setFullEditDraft(entry?.content ?? '');
    setLessonDraft(entry?.lessonOfTheDay ?? '');
  }, [selectedDate, entry?.id]);

  useEffect(() => {
    if (!isEditingFull) {
      setFullEditDraft(entry?.content ?? '');
    }
  }, [entry?.content, isEditingFull]);

  // Ctrl+N focuses the diary writing box
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setIsEditingFull(false);
        additionInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const hasContent = Boolean(entry?.content.trim());
  const isToday = selectedDate === getTodayDateString();
  const lessonDirty = lessonDraft.trim() !== (entry?.lessonOfTheDay ?? '').trim();

  const handleAppendSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!draftAddition.trim()) return;

    const hadEarlier = hasContent;
    appendToDiary(selectedDate, draftAddition);
    setDraftAddition('');
    showToast(
      hadEarlier
        ? 'Added to your earlier diary text & saved'
        : 'Diary entry saved locally',
    );

    window.setTimeout(() => {
      entryEndRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'end' });
      additionInputRef.current?.focus();
    }, 30);
  };

  const handleSaveLesson = (notify = true) => {
    const trimmed = lessonDraft.trim();
    if (trimmed === (entry?.lessonOfTheDay ?? '').trim()) return;
    updateDiaryEntry(selectedDate, { lessonOfTheDay: trimmed });
    if (notify) {
      showToast('Lesson of the day saved');
    }
  };

  const handleStartFullEdit = () => {
    setFullEditDraft(entry?.content ?? '');
    setIsEditingFull(true);
  };

  const handleSaveFullEdit = () => {
    updateDiaryEntry(selectedDate, { content: fullEditDraft });
    setIsEditingFull(false);
    showToast('Diary text updated & saved');
  };

  // Render paragraphs cleanly with styled [HH:mm] timestamp dividers
  const renderedBlocks = useMemo(() => {
    if (!entry?.content.trim()) return [];
    return entry.content.split(/\n{2,}/).map((block, index) => {
      const lines = block.split('\n');
      const firstLine = lines[0]?.trim() ?? '';
      const timeMatch = /^\[(\d{2}:\d{2})\]$/.exec(firstLine);
      if (timeMatch && lines.length > 1) {
        return {
          key: `${index}-${timeMatch[1]}`,
          time: timeMatch[1],
          body: lines.slice(1).join('\n'),
        };
      }
      return {
        key: `${index}-plain`,
        time: null,
        body: block,
      };
    });
  }, [entry?.content]);

  return (
    <div className="flex-1 flex min-w-0 min-h-0 overflow-hidden">
      <DiarySidebar selectedDate={selectedDate} onSelectDate={setSelectedDate} />

      <main className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden theme-canvas">
        <div className="flex-1 overflow-y-auto overflow-x-hidden px-6 py-5">
          <div className="max-w-3xl mx-auto space-y-5">
            {/* Day Header */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div
                  className="w-10 h-10 theme-control flex items-center justify-center shrink-0 shadow-xs"
                  style={{
                    background: 'var(--win-hero-gradient)',
                    color: 'var(--win-accent-contrast)',
                  }}
                >
                  <BookOpen className="w-5 h-5" />
                </div>
                <div className="flex items-center gap-2 flex-wrap min-w-0">
                  <h1
                    className="text-xl font-semibold tracking-tight"
                    style={{ color: 'var(--win-text-primary)' }}
                  >
                    {formatDiaryDateHeading(selectedDate)}
                  </h1>
                  {isToday && (
                    <span
                      className="px-2 py-0.5 rounded-full text-[11px] font-semibold"
                      style={{
                        backgroundColor: 'var(--win-accent-soft)',
                        color: 'var(--win-accent-text)',
                      }}
                    >
                      Today
                    </span>
                  )}
                </div>
              </div>

              {/* Right actions */}
              <div className="flex items-center gap-2 shrink-0">
                {hasContent && !isEditingFull && (
                  <button
                    type="button"
                    onClick={handleStartFullEdit}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors hover:bg-[var(--win-bg-hover)] cursor-pointer"
                    style={{
                      backgroundColor: 'var(--win-bg-card)',
                      borderColor: 'var(--win-border-strong)',
                      color: 'var(--win-text-primary)',
                    }}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit Text</span>
                  </button>
                )}

                {entry && (
                  <button
                    type="button"
                    onClick={() => deleteDiaryEntry(selectedDate)}
                    title="Delete this day's diary entry"
                    aria-label="Delete diary entry"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--win-bg-card)',
                      borderColor: 'var(--win-border)',
                    }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Saved Diary Text Card — only shown when content exists or in full edit mode */}
            {(hasContent || isEditingFull) && (
              <section
                aria-label="Saved diary text"
                className="theme-card border overflow-hidden"
                style={{
                  borderColor: 'var(--win-border-strong)',
                }}
              >
                {isEditingFull ? (
                  <div className="p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span
                        className="text-xs font-semibold"
                        style={{ color: 'var(--win-text-secondary)' }}
                      >
                        Editing full diary text for {formatDiaryDateShort(selectedDate)}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setIsEditingFull(false);
                            setFullEditDraft(entry?.content ?? '');
                          }}
                          className="px-2.5 py-1 rounded-md text-xs hover:bg-[var(--win-bg-hover)] cursor-pointer"
                          style={{ color: 'var(--win-text-secondary)' }}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleSaveFullEdit}
                          className="inline-flex items-center gap-1 px-3 py-1 theme-control text-xs font-semibold cursor-pointer"
                          style={{
                            backgroundColor: 'var(--win-accent)',
                            color: 'var(--win-accent-contrast)',
                          }}
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Save Changes</span>
                        </button>
                      </div>
                    </div>

                    <textarea
                      rows={12}
                      autoFocus
                      value={fullEditDraft}
                      onChange={(e) => setFullEditDraft(e.target.value)}
                      aria-label="Edit full diary text"
                      className="w-full p-3 rounded-lg border text-sm leading-relaxed outline-none resize-y select-text"
                      style={{
                        backgroundColor: 'var(--win-bg-layer)',
                        borderColor: 'var(--win-border-strong)',
                        color: 'var(--win-text-primary)',
                      }}
                    />
                  </div>
                ) : (
                  <div className="p-5 space-y-4 select-text">
                    {renderedBlocks.map((block) => (
                      <div key={block.key} className="space-y-1">
                        {block.time && (
                          <div
                            className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md"
                            style={{
                              backgroundColor: 'var(--win-accent-secondary-soft)',
                              color: 'var(--win-accent-secondary-text)',
                            }}
                          >
                            <Clock className="w-3 h-3" />
                            <span>{block.time}</span>
                          </div>
                        )}
                        <p
                          className="text-[14px] leading-relaxed whitespace-pre-wrap break-words"
                          style={{ color: 'var(--win-text-primary)' }}
                        >
                          {block.body}
                        </p>
                      </div>
                    ))}
                    <div ref={entryEndRef} />
                  </div>
                )}
              </section>
            )}

            {/* Quick Append Composer — Enter saves, Shift+Enter inserts new line */}
            {!isEditingFull && (
              <form
                onSubmit={handleAppendSubmit}
                className="theme-card border transition-shadow focus-within:shadow-md overflow-hidden"
                style={{
                  borderColor: 'var(--win-border-strong)',
                }}
              >
                <div className="p-4 pb-2">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <label
                      htmlFor="diary-append-input"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold"
                      style={{ color: 'var(--win-text-primary)' }}
                    >
                      <PlusCircle className="w-3.5 h-3.5" style={{ color: 'var(--win-accent)' }} />
                      <span>
                        {hasContent
                          ? 'Continue writing (adds to your earlier text)'
                          : 'Write your diary entry'}
                      </span>
                    </label>
                    <span className="text-[11px]" style={{ color: 'var(--win-text-tertiary)' }}>
                      Enter to save · Shift+Enter for new line
                    </span>
                  </div>

                  <textarea
                    id="diary-append-input"
                    ref={additionInputRef}
                    rows={4}
                    value={draftAddition}
                    onChange={(e) => setDraftAddition(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleAppendSubmit();
                      }
                    }}
                    placeholder={
                      hasContent
                        ? 'Write what happened next... this will be added below your earlier text.'
                        : 'How is your day going? Write your thoughts here...'
                    }
                    aria-label="Write diary addition"
                    className="w-full bg-transparent text-sm leading-relaxed outline-none resize-y select-text placeholder:text-[var(--win-text-tertiary)]"
                    style={{ color: 'var(--win-text-primary)' }}
                  />
                </div>

                <div
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-t"
                  style={{
                    backgroundColor: 'var(--win-bg-subtle)',
                    borderColor: 'var(--win-border)',
                  }}
                >
                  <label
                    className="inline-flex items-center gap-2 text-xs cursor-pointer"
                    style={{ color: 'var(--win-text-secondary)' }}
                  >
                    <input
                      type="checkbox"
                      checked={data.diary.includeTimestamps}
                      onChange={(e) => setDiaryIncludeTimestamps(e.target.checked)}
                      className="w-3.5 h-3.5"
                      style={{ accentColor: 'var(--win-accent)' }}
                    />
                    <span>Add time stamp to each part</span>
                  </label>

                  <button
                    type="submit"
                    disabled={!draftAddition.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 theme-control text-xs font-semibold transition-opacity disabled:opacity-40 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--win-accent)',
                      color: 'var(--win-accent-contrast)',
                    }}
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>{hasContent ? 'Add to Diary' : 'Save Entry'}</span>
                  </button>
                </div>
              </form>
            )}

            {/* Lesson of the day card — available for every day */}
            <section
              aria-label="Lesson of the day section"
              className="theme-card border overflow-hidden"
              style={{
                borderColor: 'var(--win-border-strong)',
              }}
            >
              <div className="p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="diary-lesson-input"
                    className="inline-flex items-center gap-2 text-xs font-semibold"
                    style={{ color: 'var(--win-text-primary)' }}
                  >
                    <Lightbulb className="w-4 h-4" style={{ color: 'var(--win-accent-secondary)' }} />
                    <span>Lesson of the day</span>
                  </label>

                  <div className="flex items-center gap-2">
                    <span className="text-[11px]" style={{ color: 'var(--win-text-tertiary)' }}>
                      Enter to save · Shift+Enter for new line
                    </span>
                    {lessonDirty && (
                      <button
                        type="button"
                        onClick={() => handleSaveLesson(true)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 theme-control text-[11px] font-semibold cursor-pointer"
                        style={{
                          backgroundColor: 'var(--win-accent)',
                          color: 'var(--win-accent-contrast)',
                        }}
                      >
                        <Check className="w-3 h-3" />
                        <span>Save</span>
                      </button>
                    )}
                  </div>
                </div>

                <textarea
                  id="diary-lesson-input"
                  rows={2}
                  value={lessonDraft}
                  onChange={(e) => setLessonDraft(e.target.value)}
                  onBlur={() => handleSaveLesson(false)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSaveLesson(true);
                    }
                  }}
                  placeholder="What did you learn today?"
                  aria-label="Lesson of the day"
                  className="w-full bg-transparent text-sm leading-relaxed outline-none resize-y select-text placeholder:text-[var(--win-text-tertiary)]"
                  style={{ color: 'var(--win-text-primary)' }}
                />
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
