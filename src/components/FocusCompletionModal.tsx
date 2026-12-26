import { CheckCircle2, Coffee, Clock, XCircle } from 'lucide-react';
import { useFocusTimer } from '../store/useFocusTimer';
import { formatFocusDuration } from '../utils/focus';

export function FocusCompletionModal() {
  const { completionPrompt, resolvePrompt } = useFocusTimer();

  if (!completionPrompt) return null;

  const { taskId, taskTitle, durationSeconds, completedEarly, breakMinutes } = completionPrompt;
  const hasLinkedTask = Boolean(taskId && taskTitle);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-[2px] p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Focus session finished"
        className="w-full max-w-md rounded-2xl border shadow-2xl overflow-hidden"
        style={{
          backgroundColor: 'var(--win-bg-layer)',
          borderColor: 'var(--win-border-strong)',
        }}
      >
        <div className="p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--win-accent-soft)',
                color: 'var(--win-accent)',
              }}
            >
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h2
                className="text-base font-semibold"
                style={{ color: 'var(--win-text-primary)' }}
              >
                {completedEarly ? 'Focus Session Ended Early' : 'Focus Time Finished!'}
              </h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--win-text-secondary)' }}>
                Recorded <strong>{formatFocusDuration(durationSeconds)}</strong> of focused work automatically.
              </p>
            </div>
          </div>

          {hasLinkedTask ? (
            <div
              className="p-4 rounded-xl border space-y-3"
              style={{
                backgroundColor: 'var(--win-bg-card)',
                borderColor: 'var(--win-border-strong)',
              }}
            >
              <p className="text-sm font-medium" style={{ color: 'var(--win-text-primary)' }}>
                Did you complete <span style={{ color: 'var(--win-accent)' }}>&ldquo;{taskTitle}&rdquo;</span>?
              </p>
              <p className="text-xs" style={{ color: 'var(--win-text-secondary)' }}>
                Choosing Yes will automatically check this task off in Plans.
              </p>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => resolvePrompt({ markTaskCompleted: true, startBreak: false })}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-white cursor-pointer transition-transform active:scale-95"
                  style={{ backgroundColor: '#059669' }}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Yes, Completed</span>
                </button>

                <button
                  type="button"
                  onClick={() => resolvePrompt({ markTaskCompleted: false, startBreak: false })}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border text-xs font-semibold hover:bg-[var(--win-bg-hover)] cursor-pointer"
                  style={{
                    borderColor: 'var(--win-border-strong)',
                    color: 'var(--win-text-primary)',
                    backgroundColor: 'var(--win-bg-layer)',
                  }}
                >
                  <XCircle className="w-4 h-4" />
                  <span>Not Yet</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => resolvePrompt({ markTaskCompleted: true, startBreak: true })}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium hover:bg-[var(--win-bg-hover)] cursor-pointer"
                style={{
                  borderColor: 'var(--win-border)',
                  color: 'var(--win-accent)',
                }}
              >
                <Coffee className="w-3.5 h-3.5" />
                <span>Yes, Completed &amp; Start {breakMinutes}m Break</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => resolvePrompt({ markTaskCompleted: false, startBreak: false })}
                className="px-4 py-2 rounded-xl border text-xs font-semibold hover:bg-[var(--win-bg-hover)] cursor-pointer"
                style={{
                  borderColor: 'var(--win-border-strong)',
                  color: 'var(--win-text-primary)',
                }}
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => resolvePrompt({ markTaskCompleted: false, startBreak: true })}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer"
                style={{ backgroundColor: '#059669' }}
              >
                <Coffee className="w-3.5 h-3.5" />
                <span>Start {breakMinutes}m Break</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
