import type { LucideIcon } from 'lucide-react';
import { BookOpen, CheckSquare, Music } from 'lucide-react';
import type { ModuleId } from '../types/app';

export interface AppModuleDefinition {
  id: ModuleId;
  name: string;
  shortName: string;
  description: string;
  icon: LucideIcon;
}

/**
 * Central registry for Radin's App life modules.
 * New daily-life modules (Notes, Habits, Calendar, Finances, etc.) can be
 * registered here and mounted into the shell without changing core layout code.
 */
export const APP_MODULES: AppModuleDefinition[] = [
  {
    id: 'todo',
    name: 'Plans & Tasks',
    shortName: 'Plans',
    description: 'Checklists, work plans, and deadlines',
    icon: CheckSquare,
  },
  {
    id: 'diary',
    name: 'Daily Diary',
    shortName: 'Diary',
    description: 'Daily journal that appends new thoughts as your day goes on',
    icon: BookOpen,
  },
  {
    id: 'music',
    name: 'Offline Music',
    shortName: 'Music',
    description: 'Spotify-style offline music player reading from your music folder',
    icon: Music,
  },
];
