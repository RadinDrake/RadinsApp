import { useEffect, useState } from 'react';
import { useSync } from './sync/useSync';
import { CustomizationDrawer } from './components/CustomizationDrawer';
import { ModuleRail } from './components/ModuleRail';
import { SettingsModal } from './components/SettingsModal';
import { TitleBar } from './components/TitleBar';
import { Toast } from './components/Toast';
import { DiaryModule } from './modules/diary/DiaryModule';
import { HabitsModule } from './modules/habits/HabitsModule';
import { TodoModule } from './modules/todo/TodoModule';
import { AppStoreProvider, useAppStore } from './store/useAppStore';

function AppShell() {
  const { activeModule, isLoaded, activeModuleTheme } = useAppStore();
  const [panelOpen, setPanelOpen] = useState(false);
  useEffect(() => setPanelOpen(false), [activeModule]);
  useSync();
  const { effectiveConfig, resolvedColorMode } = activeModuleTheme;

  return (
    <div
      data-testid="app-shell"
      data-panel={panelOpen ? 'open' : 'closed'}
      data-active-module={activeModule}
      data-theme-mode={resolvedColorMode}
      data-bg-style={effectiveConfig.backgroundStyle}
      data-card-style={effectiveConfig.cardStyle}
      data-corner-style={effectiveConfig.cornerStyle}
      data-font-style={effectiveConfig.fontStyle}
      className="app-shell h-screen w-screen flex flex-col overflow-hidden"
      style={{
        backgroundColor: 'var(--win-bg-canvas)',
        fontFamily: 'var(--win-font-family)',
      }}
    >
      <TitleBar onTogglePanel={() => setPanelOpen((v) => !v)} />

      <div className="app-body flex-1 flex min-h-0 overflow-hidden">
        <ModuleRail />
        {panelOpen && (
          <button type="button" aria-label="Close panel" className="panel-backdrop" onClick={() => setPanelOpen(false)} />
        )}

        {!isLoaded ? (
          <div
            className="flex-1 flex items-center justify-center text-xs"
            style={{ color: 'var(--win-text-secondary)' }}
          >
            Loading your saved data...
          </div>
        ) : activeModule === 'todo' ? (
          <TodoModule />
        ) : activeModule === 'habits' ? (
          <HabitsModule />
        ) : (
          <DiaryModule />
        )}
      </div>


      <CustomizationDrawer />
      <SettingsModal />
      <Toast />
    </div>
  );
}

export function App() {
  return (
    <AppStoreProvider>
          <AppShell />
    </AppStoreProvider>
  );
}

export default App;
