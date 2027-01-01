import { SyncSection } from '../sync/SyncSection';
import {
  Download,
  FolderOpen,
  HardDrive,
  Monitor,
  Moon,
  Palette,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { APP_MODULES } from '../modules/registry';
import { useAppStore } from '../store/useAppStore';
import type { ThemePreference } from '../types/app';
import type { SortOption } from '../types/todo';
import { getEffectiveModuleStyle } from '../utils/themeEngine';

export function SettingsModal() {
  const {
    data,
    isSettingsOpen,
    setSettingsOpen,
    setCustomizeOpen,
    storageInfo,
    updateSettings,
    replaceAllData,
    showToast,
  } = useAppStore();

  const [backupMessage, setBackupMessage] = useState<string | null>(null);

  if (!isSettingsOpen) return null;

  const handleExport = async () => {
    setBackupMessage(null);
    if (window.radinApi) {
      const res = await window.radinApi.exportBackup(data);
      if (!res.canceled && res.filePath) {
        setBackupMessage(`Backup exported to ${res.filePath}`);
        showToast('Backup exported successfully');
      }
      return;
    }

    // Browser fallback download
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `radins-app-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup downloaded');
  };

  const handleImport = async () => {
    setBackupMessage(null);
    if (window.radinApi) {
      const res = await window.radinApi.importBackup();
      if (res.canceled) return;
      if (res.error) {
        setBackupMessage(res.error);
        return;
      }
      if (res.data) {
        replaceAllData(res.data);
        setBackupMessage('Backup imported and saved.');
      }
      return;
    }

    // Browser fallback file picker
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        if (parsed?.schemaVersion === 1 && parsed?.todo?.tasks && parsed?.todo?.lists) {
          replaceAllData(parsed);
          setBackupMessage('Backup imported and saved.');
        } else {
          setBackupMessage('Selected file is not a valid backup.');
        }
      } catch {
        setBackupMessage('Could not read the selected file.');
      }
    };
    input.click();
  };

  const themes: { id: ThemePreference; label: string; icon: typeof Sun }[] = [
    { id: 'system', label: 'Ubuntu Default', icon: Monitor },
    { id: 'light', label: 'Light', icon: Sun },
    { id: 'dark', label: 'Dark', icon: Moon },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-4"
      onClick={() => setSettingsOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Settings"
        className="w-full max-w-lg rounded-xl border shadow-2xl overflow-hidden"
        style={{
          backgroundColor: 'var(--win-bg-layer)',
          borderColor: 'var(--win-border-strong)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between px-5 py-3.5 border-b"
          style={{ borderColor: 'var(--win-border)' }}
        >
          <h2 className="text-base font-semibold" style={{ color: 'var(--win-text-primary)' }}>
            Settings &amp; Local Storage
          </h2>
          <button
            type="button"
            onClick={() => setSettingsOpen(false)}
            aria-label="Close settings"
            className="p-1.5 rounded-md hover:bg-[var(--win-bg-hover)] cursor-pointer"
            style={{ color: 'var(--win-text-secondary)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Appearance */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--win-text-secondary)' }}>
              Appearance
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {themes.map((t) => {
                const Icon = t.icon;
                const active = data.settings.theme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => updateSettings({ theme: t.id })}
                    className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--win-accent-soft)' : 'var(--win-bg-card)',
                      borderColor: active ? 'var(--win-accent)' : 'var(--win-border-strong)',
                      color: active ? 'var(--win-accent-text)' : 'var(--win-text-primary)',
                    }}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Per-Feature Customization launcher */}
            <div
              className="flex items-center justify-between gap-3 px-3.5 py-3 rounded-lg border"
              style={{
                backgroundColor: 'var(--win-bg-card)',
                borderColor: 'var(--win-border)',
              }}
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--win-text-primary)' }}>
                  <Palette className="w-3.5 h-3.5" style={{ color: 'var(--win-accent-text)' }} />
                  <span>Per-Feature Themes &amp; Colors</span>
                </div>
                <div className="text-[11px] mt-0.5" style={{ color: 'var(--win-text-secondary)' }}>
                  Give Plans, Habits, Focus, Diary, and Music their own colors, backgrounds, cards, and fonts.
                </div>
                <div className="flex items-center gap-1.5 mt-2">
                  {APP_MODULES.map((mod) => {
                    const eff = getEffectiveModuleStyle(data.customization, mod.id);
                    return (
                      <span
                        key={mod.id}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium border"
                        style={{
                          borderColor: 'var(--win-border)',
                          color: 'var(--win-text-secondary)',
                        }}
                      >
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: eff.config.accentColor }}
                        />
                        <span>{mod.shortName}</span>
                      </span>
                    );
                  })}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(false);
                  setCustomizeOpen(true);
                }}
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--win-accent)',
                  color: 'var(--win-accent-contrast)',
                }}
              >
                <Palette className="w-3.5 h-3.5" />
                <span>Customize</span>
              </button>
            </div>
          </section>

          {/* Planner preferences */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--win-text-secondary)' }}>
              Plans &amp; Deadlines
            </h3>

            <div
              className="flex items-center justify-between px-3.5 py-2.5 rounded-lg border"
              style={{
                backgroundColor: 'var(--win-bg-card)',
                borderColor: 'var(--win-border)',
              }}
            >
              <div>
                <div className="text-xs font-medium" style={{ color: 'var(--win-text-primary)' }}>
                  Default plan sorting
                </div>
                <div className="text-[11px]" style={{ color: 'var(--win-text-secondary)' }}>
                  Choose how plans are ordered by default
                </div>
              </div>
              <select
                value={data.settings.defaultSort}
                onChange={(e) => updateSettings({ defaultSort: e.target.value as SortOption })}
                className="text-xs px-2.5 py-1.5 rounded-md border outline-none"
                style={{
                  backgroundColor: 'var(--win-bg-layer)',
                  borderColor: 'var(--win-border-strong)',
                  color: 'var(--win-text-primary)',
                }}
              >
                <option value="deadline">Deadline (Earliest)</option>
                <option value="important">Important First</option>
                <option value="created">Newest First</option>
                <option value="alphabetical">A to Z</option>
              </select>
            </div>

            <label
              className="flex items-center justify-between px-3.5 py-2.5 rounded-lg border cursor-pointer"
              style={{
                backgroundColor: 'var(--win-bg-card)',
                borderColor: 'var(--win-border)',
              }}
            >
              <div>
                <div className="text-xs font-medium" style={{ color: 'var(--win-text-primary)' }}>
                  Desktop deadline notifications
                </div>
                <div className="text-[11px]" style={{ color: 'var(--win-text-secondary)' }}>
                  Notify 15 minutes before a timed deadline arrives
                </div>
              </div>
              <input
                type="checkbox"
                checked={data.settings.deadlineNotifications}
                onChange={(e) => updateSettings({ deadlineNotifications: e.target.checked })}
                className="w-4 h-4"
                style={{ accentColor: 'var(--win-accent)' }}
              />
            </label>
          </section>

          <SyncSection />

          {/* Local Persistence & Backup */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--win-text-secondary)' }}>
              Saved Data &amp; Backups
            </h3>

            <div
              className="p-3.5 rounded-lg border space-y-3"
              style={{
                backgroundColor: 'var(--win-bg-card)',
                borderColor: 'var(--win-border)',
              }}
            >
              <div className="flex items-start gap-2.5">
                <HardDrive className="w-4 h-4 mt-0.5 shrink-0" style={{ color: 'var(--win-accent-text)' }} />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-medium" style={{ color: 'var(--win-text-primary)' }}>
                    Automatic local save is active
                  </div>
                  <div
                    className="text-[11px] font-mono break-all mt-0.5"
                    style={{ color: 'var(--win-text-secondary)' }}
                  >
                    {storageInfo?.filePath ?? 'Loading...'}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {storageInfo?.isDesktop && (
                  <button
                    type="button"
                    onClick={() => void window.radinApi?.openDataFolder()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-medium transition-colors hover:bg-[var(--win-bg-hover)] cursor-pointer"
                    style={{
                      borderColor: 'var(--win-border-strong)',
                      color: 'var(--win-text-primary)',
                    }}
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    <span>Open Folder</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => void handleExport()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-medium transition-colors hover:bg-[var(--win-bg-hover)] cursor-pointer"
                  style={{
                    borderColor: 'var(--win-border-strong)',
                    color: 'var(--win-text-primary)',
                  }}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Backup</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleImport()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-medium transition-colors hover:bg-[var(--win-bg-hover)] cursor-pointer"
                  style={{
                    borderColor: 'var(--win-border-strong)',
                    color: 'var(--win-text-primary)',
                  }}
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Import Backup</span>
                </button>
              </div>

              {backupMessage && (
                <p className="text-[11px]" style={{ color: 'var(--win-accent-text)' }}>
                  {backupMessage}
                </p>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
