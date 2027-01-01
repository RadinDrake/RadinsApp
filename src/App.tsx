import { useSync } from './sync/useSync';
import { CustomizationDrawer } from './components/CustomizationDrawer';
import { FocusCompletionModal } from './components/FocusCompletionModal';
import { ModuleRail } from './components/ModuleRail';
import { MusicPlayerBar } from './components/MusicPlayerBar';
import { SettingsModal } from './components/SettingsModal';
import { TitleBar } from './components/TitleBar';
import { Toast } from './components/Toast';
import { DiaryModule } from './modules/diary/DiaryModule';
import { FocusModule } from './modules/focus/FocusModule';
import { HabitsModule } from './modules/habits/HabitsModule';
import { MusicModule } from './modules/music/MusicModule';
import { TodoModule } from './modules/todo/TodoModule';
import { AppStoreProvider, useAppStore } from './store/useAppStore';
import { FocusTimerProvider } from './store/useFocusTimer';
import { MusicPlayerProvider } from './store/useMusicPlayer';

function AppShell() {
  const { activeModule, isLoaded, activeModuleTheme } = useAppStore();
  useSync();
  const { effectiveConfig, resolvedColorMode } = activeModuleTheme;

  return (
    <div
      data-testid="app-shell"
      data-active-module={activeModule}
      data-theme-mode={resolvedColorMode}
      data-bg-style={effectiveConfig.backgroundStyle}
      data-card-style={effectiveConfig.cardStyle}
      data-corner-style={effectiveConfig.cornerStyle}
      data-font-style={effectiveConfig.fontStyle}
      className="h-screen w-screen flex flex-col overflow-hidden"
      style={{
        backgroundColor: 'var(--win-bg-canvas)',
        fontFamily: 'var(--win-font-family)',
      }}
    >
      <TitleBar />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        <ModuleRail />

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
        ) : activeModule === 'focus' ? (
          <FocusModule />
        ) : activeModule === 'diary' ? (
          <DiaryModule />
        ) : (
          <MusicModule />
        )}
      </div>

      <MusicPlayerBar />

      <CustomizationDrawer />
      <FocusCompletionModal />
      <SettingsModal />
      <Toast />
    </div>
  );
}

export function App() {
  return (
    <AppStoreProvider>
      <MusicPlayerProvider>
        <FocusTimerProvider>
          <AppShell />
        </FocusTimerProvider>
      </MusicPlayerProvider>
    </AppStoreProvider>
  );
}

export default App;
