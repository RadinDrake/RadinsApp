export type ListColor = 'blue' | 'purple' | 'emerald' | 'amber' | 'rose' | 'slate';

export interface PlanStep {
  id: string;
  title: string;
  completed: boolean;
}

export interface PlanTask {
  id: string;
  title: string;
  completed: boolean;
  completedAt: string | null;
  important: boolean;
  myDay: boolean;
  /**
   * Local deadline string:
   * - Date-only: "YYYY-MM-DD"
   * - Date + time: "YYYY-MM-DDTHH:mm"
   * - None: null
   */
  deadline: string | null;
  notes: string;
  steps: PlanStep[];
  listId: string;
  createdAt: string;
  updatedAt: string;
}

export interface TaskList {
  id: string;
  name: string;
  color: ListColor;
  createdAt: string;
}

export type SmartView = 'my-day' | 'important' | 'deadlines' | 'all' | 'completed';

export type ActiveNav =
  | { kind: 'smart'; view: SmartView }
  | { kind: 'list'; listId: string };

export type SortOption = 'deadline' | 'important' | 'created' | 'alphabetical';

export interface TodoData {
  lists: TaskList[];
  tasks: PlanTask[];
}
