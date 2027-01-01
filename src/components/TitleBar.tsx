import {
  CheckCircle2,
  CloudOff,
  Loader2,
  Maximize2,
  Menu,
  Minimize2,
  Minus,
  Moon,
  Palette,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAppStore } from '../store/useAppStore';

export function TitleBar({ onTogglePanel }: { onTogglePanel?: () => void }) {
  const {
    activeModule,
    searchQuery,
    setSearchQuery,
    saveStatus,
    lastSavedAt,
    resolvedTheme,
    isCustomizeOpen,
    setCustomizeOpen,
    toggleActiveThemeMode,
  } = useAppStore();

  const searchInputRef = useRef<HTMLInputElement>(null);
  const [isMaximized, setIsMaximized] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    let active = true;
    void window.radinApi?.isWindowMaximized?.().then((val) => {
      if (active) setIsMaximized(Boolean(val));
    });
    const unsubscribe = window.radinApi?.onWindowMaximizedChange?.((val) => {
      setIsMaximized(Boolean(val));
    });
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  const handleToggleMaximize = async () => {
    const next = await window.radinApi?.toggleMaximizeWindow?.();
    if (typeof next === 'boolean') {
      setIsMaximized(next);
    }
  };

  const savedTimeText = lastSavedAt
    ? new Date(lastSavedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : null;

  return (
    <header
      onDoubleClick={() => void handleToggleMaximize()}
      className="app-drag h-11 shrink-0 flex items-center justify-between px-3 border-b select-none"
      style={{
        backgroundColor: 'var(--win-bg-layer)',
        borderColor: 'var(--win-border)',
      }}
    >
      {activeModule !== 'habits' && (
        <button type="button" onClick={onTogglePanel} aria-label="Open side panel" className="phone-only app-no-drag p-2">
          <Menu className="w-5 h-5" />
        </button>
      )}
      {/* Left: Brand mark */}
      <div className="desktop-only flex items-center gap-2.5 pl-1 min-w-[180px]">
        <div
          className="w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold shadow-xs"
          style={{
            background: 'var(--win-hero-gradient)',
            color: 'var(--win-accent-contrast)',
          }}
        >
          R
        </div>
        <span className="text-[13px] font-semibold tracking-tight" style={{ color: 'var(--win-text-primary)' }}>
          Radin&apos;s App
        </span>
        <span
          className="text-[10px] font-semibold px-1.5 py-0.5 rounded"
          style={{
            backgroundColor: 'var(--win-accent-soft)',
            color: 'var(--win-accent-text)',
          }}
        >
          Ubuntu
        </span>
      </div>

      {/* Center: Global search (hidden in Focus mode) */}
      {activeModule === 'focus' ? (
        <div className="flex-1" />
      ) : (
        <div className="app-no-drag flex-1 max-w-md mx-4">
          <div
            className="flex items-center gap-2 h-7.5 px-2.5 theme-control border transition-colors"
            style={{
              backgroundColor: 'var(--win-bg-card)',
              borderColor: 'var(--win-border-strong)',
            }}
          >
            <Search className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--win-text-tertiary)' }} />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                activeModule === 'diary'
                  ? 'Search diary entries... (Ctrl+K)'
                  : activeModule === 'music'
                    ? 'Search songs, artists, or folders... (Ctrl+K)'
                    : activeModule === 'habits'
                      ? 'Filter habits... (Ctrl+K)'
                      : 'Search plans, notes, or steps... (Ctrl+K)'
              }
              aria-label={
                activeModule === 'diary'
                  ? 'Search diary entries'
                  : activeModule === 'music'
                    ? 'Search music'
                    : activeModule === 'habits'
                      ? 'Search habits'
                      : 'Search plans'
              }
              className="w-full bg-transparent text-xs outline-none placeholder:text-[var(--win-text-tertiary)]"
              style={{ color: 'var(--win-text-primary)' }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="p-0.5 rounded hover:bg-[var(--win-bg-hover)]"
                style={{ color: 'var(--win-text-secondary)' }}
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Right: Save status + Customize + theme toggle + custom window controls */}
      <div className="app-no-drag flex items-center gap-1.5 pr-0.5">
        <div
          className="flex items-center gap-1.5 text-[11px] px-2 py-1 rounded-md"
          style={{
            backgroundColor: 'var(--win-bg-subtle)',
            color:
              saveStatus === 'error'
                ? '#dc2626'
                : saveStatus === 'saved'
                  ? 'var(--win-text-secondary)'
                  : 'var(--win-accent-text)',
          }}
          title={
            savedTimeText
              ? `All data automatically saved locally at ${savedTimeText}`
              : 'Automatic local save enabled'
          }
        >
          {saveStatus === 'saving' || saveStatus === 'loading' ? (
            <>
              <Loader2 className="w-3 h-3 animate-spin" />
              <span className="desktop-only">Saving...</span>
            </>
          ) : saveStatus === 'error' ? (
            <>
              <CloudOff className="w-3 h-3" />
              <span>Save failed</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
              <span className="desktop-only">Saved{savedTimeText ? ` · ${savedTimeText}` : ''}</span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setCustomizeOpen(!isCustomizeOpen)}
          title="Customize theme, colors, and per-feature styles"
          aria-label="Customize appearance"
          aria-expanded={isCustomizeOpen}
          className="inline-flex items-center gap-1.5 h-7.5 px-2.5 rounded-md border text-[11.5px] font-semibold transition-all cursor-pointer"
          style={{
            backgroundColor: isCustomizeOpen ? 'var(--win-accent)' : 'var(--win-accent-soft)',
            borderColor: isCustomizeOpen ? 'var(--win-accent)' : 'var(--win-border)',
            color: isCustomizeOpen ? 'var(--win-accent-contrast)' : 'var(--win-accent-text)',
          }}
        >
          <Palette className="w-3.5 h-3.5" />
          <span className="desktop-only">Customize</span>
        </button>

        <button
          type="button"
          onClick={toggleActiveThemeMode}
          title={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label="Toggle theme"
          className="w-7.5 h-7.5 rounded-md flex items-center justify-center transition-colors hover:bg-[var(--win-bg-hover)] cursor-pointer"
          style={{ color: 'var(--win-text-secondary)' }}
        >
          {resolvedTheme === 'dark' ? (
            <Sun className="w-3.5 h-3.5" />
          ) : (
            <Moon className="w-3.5 h-3.5" />
          )}
        </button>

        {/* Window control buttons on the right — ordered left-to-right: Minimize, Fullscreen/Maximize, Close */}
        <div
          aria-label="Window controls"
          className="desktop-only flex items-center gap-1.5 pl-2 ml-1 border-l"
          style={{ borderColor: 'var(--win-border)' }}
        >
          <button
            type="button"
            onClick={() => void window.radinApi?.minimizeWindow?.()}
            aria-label="Minimize window"
            title="Minimize"
            className="w-6.5 h-6.5 rounded-full flex items-center justify-center transition-colors hover:bg-[var(--win-bg-hover)] cursor-pointer"
            style={{
              backgroundColor: 'var(--win-bg-subtle)',
              color: 'var(--win-text-primary)',
            }}
          >
            <Minus className="w-3.5 h-3.5 stroke-[2.5]" />
          </button>

          <button
            type="button"
            onClick={() => void handleToggleMaximize()}
            aria-label={isMaximized ? 'Restore window' : 'Maximize window'}
            title={isMaximized ? 'Restore' : 'Fullscreen / Maximize'}
            className="w-6.5 h-6.5 rounded-full flex items-center justify-center transition-colors hover:bg-[var(--win-bg-hover)] cursor-pointer"
            style={{
              backgroundColor: 'var(--win-bg-subtle)',
              color: 'var(--win-text-primary)',
            }}
          >
            {isMaximized ? (
              <Minimize2 className="w-3 h-3 stroke-[2.2]" />
            ) : (
              <Maximize2 className="w-3 h-3 stroke-[2.2]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => void window.radinApi?.closeWindow?.()}
            aria-label="Close window"
            title="Close"
            className="w-6.5 h-6.5 rounded-full flex items-center justify-center transition-transform hover:scale-105 active:scale-95 cursor-pointer"
            style={{
              backgroundColor: 'var(--win-accent)',
              color: 'var(--win-accent-contrast)',
            }}
          >
            <X className="w-3.5 h-3.5 stroke-[2.5]" />
          </button>
        </div>
      </div>
    </header>
  );
}
