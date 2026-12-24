import { ModuleRail } from './components/ModuleRail';
import { SettingsModal } from './components/SettingsModal';
import { TitleBar } from './components/TitleBar';
import { Toast } from './components/Toast';
import { DiaryModule } from './modules/diary/DiaryModule';
import { TodoModule } from './modules/todo/TodoModule';
import { AppStoreProvider, useAppStore } from './store/useAppStore';

function AppShell() {
  const { activeModule, isLoaded } = useAppStore();

  return (
    <div
      className="h-screen w-screen flex flex-col overflow-hidden"
      style={{ backgroundColor: 'var(--win-bg-canvas)' }}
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
        ) : (
          <DiaryModule />
        )}
      </div>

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
