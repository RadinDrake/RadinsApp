import { Layers, Settings } from 'lucide-react';
import { APP_MODULES } from '../modules/registry';
import { useAppStore } from '../store/useAppStore';
import { useFocusTimer } from '../store/useFocusTimer';
import { formatTimerDisplay } from '../utils/focus';

export function ModuleRail() {
  const { activeModule, setActiveModule, setSettingsOpen } = useAppStore();
  const { isRunning, secondsLeft, phase } = useFocusTimer();

  return (
    <nav
      aria-label="App modules"
      className="w-[62px] shrink-0 flex flex-col items-center justify-between py-2.5 border-r select-none"
      style={{
        backgroundColor: 'var(--win-bg-canvas)',
        borderColor: 'var(--win-border)',
      }}
    >
      <div className="flex flex-col items-center gap-1.5 w-full px-1.5">
        {APP_MODULES.map((mod) => {
          const Icon = mod.icon;
          const isActive = activeModule === mod.id;
          const showLiveTimer = mod.id === 'focus' && isRunning;
          return (
            <button
              key={mod.id}
              type="button"
              onClick={() => setActiveModule(mod.id)}
              title={mod.name}
              className="relative w-full py-2 rounded-lg flex flex-col items-center gap-1 transition-colors cursor-pointer"
              style={{
                backgroundColor: isActive ? 'var(--win-bg-card)' : 'transparent',
                color: isActive ? 'var(--win-accent)' : 'var(--win-text-secondary)',
                boxShadow: isActive ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
              }}
            >
              {isActive && (
                <span
                  className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-full"
                  style={{ backgroundColor: 'var(--win-accent)' }}
                />
              )}
              <Icon className="w-[18px] h-[18px]" />
              <span className="text-[10px] font-medium leading-none">{mod.shortName}</span>
              {showLiveTimer && (
                <span
                  className="text-[9px] font-bold tabular-nums px-1 py-0.5 rounded leading-none text-white"
                  style={{ backgroundColor: phase === 'focus' ? '#e95420' : '#059669' }}
                >
                  {formatTimerDisplay(secondsLeft)}
                </span>
              )}
            </button>
          );
        })}

        <div
          className="mt-2 pt-2 w-full border-t flex flex-col items-center"
          style={{ borderColor: 'var(--win-border)' }}
        >
          <div
            title="More daily-life modules will be added here as we expand Radin's App"
            className="w-full py-2 rounded-lg flex flex-col items-center gap-1 opacity-55"
            style={{ color: 'var(--win-text-tertiary)' }}
          >
            <Layers className="w-4 h-4" />
            <span className="text-[9px] font-medium leading-none">Hub</span>
          </div>
        </div>
      </div>

      <div className="w-full px-1.5">
        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          title="Settings & Backup"
          aria-label="Open Settings"
          className="w-full py-2 rounded-lg flex flex-col items-center gap-1 transition-colors hover:bg-[var(--win-bg-hover)] cursor-pointer"
          style={{ color: 'var(--win-text-secondary)' }}
        >
          <Settings className="w-[18px] h-[18px]" />
          <span className="text-[10px] font-medium leading-none">Settings</span>
        </button>
      </div>
    </nav>
  );
}
