import { AlertCircle, CalendarClock } from 'lucide-react';
import { formatDeadlineLabel } from '../../utils/deadlines';

interface DeadlineBadgeProps {
  deadline: string | null;
  isCompleted?: boolean;
  showRelative?: boolean;
}

export function DeadlineBadge({
  deadline,
  isCompleted = false,
  showRelative = true,
}: DeadlineBadgeProps) {
  if (!deadline) return null;

  const { text, relative, bucket } = formatDeadlineLabel(deadline, new Date(), isCompleted);

  let styleClass =
    'bg-blue-500/10 text-blue-700 dark:bg-sky-400/15 dark:text-sky-300 border-blue-500/20';

  if (isCompleted) {
    styleClass =
      'bg-zinc-500/10 text-zinc-500 dark:text-zinc-400 border-zinc-500/15';
  } else if (bucket === 'overdue') {
    styleClass =
      'bg-red-500/12 text-red-700 dark:bg-red-500/20 dark:text-red-300 border-red-500/25';
  } else if (bucket === 'today') {
    styleClass =
      'bg-amber-500/15 text-amber-800 dark:bg-amber-400/20 dark:text-amber-300 border-amber-500/30';
  } else if (bucket === 'tomorrow') {
    styleClass =
      'bg-indigo-500/10 text-indigo-700 dark:bg-indigo-400/15 dark:text-indigo-300 border-indigo-500/20';
  }

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border ${styleClass}`}
    >
      {bucket === 'overdue' && !isCompleted ? (
        <AlertCircle className="w-3 h-3 shrink-0" />
      ) : (
        <CalendarClock className="w-3 h-3 shrink-0" />
      )}
      <span>{text}</span>
      {showRelative && relative && (
        <span className="opacity-80">({relative})</span>
      )}
    </span>
  );
}
