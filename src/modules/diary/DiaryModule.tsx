import {
  BookOpen,
  Check,
  Clock,
  Pencil,
  PlusCircle,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useAppStore } from '../../store/useAppStore';
import type { DiaryMood } from '../../types/diary';
import { getTodayDateString } from '../../utils/deadlines';
import {
  countWords,
  DIARY_MOODS,
  formatDiaryDateHeading,
  formatDiaryDateShort,
} from '../../utils/diary';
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
  const [isEditingFull, setIsEditingFull] = useState(false);
  const [fullEditDraft, setFullEditDraft] = useState('');
  const [titleDraft, setTitleDraft] = useState('');

  const entryEndRef = useRef<HTMLDivElement>(null);
  const additionInputRef = useRef<HTMLTextAreaElement>(null);

  const entry = useMemo(
    () => data.diary.entries.find((e) => e.date === selectedDate) ?? null,
    [data.diary.entries, selectedDate],
  );

  // Sync local drafts when switching dates
  useEffect(() => {
    setIsEditingFull(false);
    setTitleDraft(entry?.title ?? '');
    setFullEditDraft(entry?.content ?? '');
  }, [selectedDate, entry?.id]);

  // Keep fullEditDraft synced when not actively editing full text
  useEffect(() => {
    if (!isEditingFull) {
      setFullEditDraft(entry?.content ?? '');
    }
  }, [entry?.content, isEditingFull]);

  // Ctrl+N focuses the diary addition box when inside the Diary module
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
  const totalWords = countWords(entry?.content ?? '');
  const draftWords = countWords(draftAddition);
  const isToday = selectedDate === getTodayDateString();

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

  const handleCommitTitle = () => {
    const trimmed = titleDraft.trim();
    if (trimmed !== (entry?.title ?? '')) {
      updateDiaryEntry(selectedDate, { title: trimmed });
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

  const handleToggleMood = (mood: Exclude<DiaryMood, null>) => {
    const nextMood: DiaryMood = entry?.mood === mood ? null : mood;
    updateDiaryEntry(selectedDate, { mood: nextMood });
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

      <main
        className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden"
        style={{ backgroundColor: 'var(--win-bg-canvas)' }}
      >
        <div className="flex-1 overflow-y-auto overflow-x-hidden px-6 py-5">
          <div className="max-w-3xl mx-auto space-y-5">
            {/* Day Header */}
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
                  style={{
                    backgroundColor: 'rgba(124, 58, 237, 0.12)',
                    color: '#7c3aed',
                  }}
                >
                  <BookOpen className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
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
                          color: 'var(--win-accent)',
                        }}
                      >
                        Today
                      </span>
                    )}
                  </div>

                  {/* Optional day title */}
                  <input
                    type="text"
                    value={titleDraft}
                    onChange={(e) => setTitleDraft(e.target.value)}
                    onBlur={handleCommitTitle}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') e.currentTarget.blur();
                    }}
                    placeholder="Add a title for this day (optional)..."
                    aria-label="Diary day title"
                    className="w-full bg-transparent text-xs font-medium outline-none placeholder:text-[var(--win-text-tertiary)]"
                    style={{ color: 'var(--win-text-secondary)' }}
                  />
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

            {/* Mood & Meta Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className="text-[11px] font-medium mr-1"
                  style={{ color: 'var(--win-text-secondary)' }}
                >
                  Mood:
                </span>
                {DIARY_MOODS.map((m) => {
                  const active = entry?.mood === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleToggleMood(m.id)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer"
                      style={{
                        backgroundColor: active ? `${m.color}1f` : 'var(--win-bg-card)',
                        borderColor: active ? m.color : 'var(--win-border)',
                        color: active ? m.color : 'var(--win-text-secondary)',
                      }}
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: m.color }}
                      />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="text-[11px] tabular-nums" style={{ color: 'var(--win-text-secondary)' }}>
                {totalWords} {totalWords === 1 ? 'word' : 'words'}
                {entry && entry.additionsCount > 1 ? ` · ${entry.additionsCount} parts saved` : ''}
              </div>
            </div>

            {/* Existing Diary Page Card */}
            <section
              aria-label="Saved diary text"
              className="rounded-xl border shadow-xs overflow-hidden"
              style={{
                backgroundColor: 'var(--win-bg-card)',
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
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-md text-xs font-semibold text-white cursor-pointer"
                        style={{ backgroundColor: '#e95420' }}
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
              ) : hasContent ? (
                <div className="p-5 space-y-4 select-text">
                  {renderedBlocks.map((block) => (
                    <div key={block.key} className="space-y-1">
                      {block.time && (
                        <div className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-purple-500/12 text-purple-700 dark:bg-purple-400/20 dark:text-purple-200">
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
              ) : (
                <div className="px-6 py-10 text-center space-y-1.5">
                  <BookOpen
                    className="w-8 h-8 mx-auto opacity-55"
                    style={{ color: '#7c3aed' }}
                  />
                  <h2
                    className="text-sm font-semibold"
                    style={{ color: 'var(--win-text-primary)' }}
                  >
                    {isToday
                      ? "Your diary for today is ready"
                      : `No entry written for ${formatDiaryDateShort(selectedDate)}`}
                  </h2>
                  <p
                    className="text-xs max-w-md mx-auto"
                    style={{ color: 'var(--win-text-secondary)' }}
                  >
                    Write below and click <strong>Add to Diary</strong>. Anytime you come back later,
                    what you write next will automatically be added onto what you wrote earlier.
                  </p>
                </div>
              )}
            </section>

            {/* Quick Append Composer — hidden while editing full text */}
            {!isEditingFull && (
              <form
                onSubmit={handleAppendSubmit}
                className="rounded-xl border shadow-xs transition-shadow focus-within:shadow-md overflow-hidden"
                style={{
                  backgroundColor: 'var(--win-bg-card)',
                  borderColor: 'var(--win-border-strong)',
                }}
              >
                <div className="p-4 pb-2">
                  <div className="flex items-center justify-between mb-2">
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
                      Ctrl+Enter to save
                    </span>
                  </div>

                  <textarea
                    id="diary-append-input"
                    ref={additionInputRef}
                    rows={4}
                    value={draftAddition}
                    onChange={(e) => setDraftAddition(e.target.value)}
                    onKeyDown={(e) => {
                      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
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
                        className="w-3.5 h-3.5 accent-[#e95420]"
                      />
                      <span>Add time stamp to each part</span>
                    </label>

                    <div className="flex items-center gap-3">
                      {draftWords > 0 && (
                        <span className="text-[11px] tabular-nums" style={{ color: 'var(--win-text-tertiary)' }}>
                          +{draftWords} {draftWords === 1 ? 'word' : 'words'}
                        </span>
                      )}
                      <button
                        type="submit"
                        disabled={!draftAddition.trim()}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold text-white transition-opacity disabled:opacity-40 cursor-pointer"
                        style={{ backgroundColor: '#e95420' }}
                      >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>{hasContent ? 'Add to Diary' : 'Save Entry'}</span>
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
