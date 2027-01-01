import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import type { AppData } from '../src/types/app';
import { getTomorrowDateString } from '../src/utils/deadlines';
import * as sounds from '../src/utils/sounds';

describe("Radin's App - Plans & Deadlines integration", () => {
  it('creates a plan with a deadline, persists it, and reloads it across sessions', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);

    const titleInput = await screen.findByLabelText('New plan title');
    await user.type(titleInput, 'Prepare presentation slides');

    // Click Tomorrow quick deadline preset
    await user.click(screen.getByRole('button', { name: 'Tomorrow' }));
    // Mark as important for this plan
    await user.click(screen.getByLabelText('Toggle important'));

    // Save the plan
    await user.click(screen.getByRole('button', { name: 'Save Plan' }));

    expect(await screen.findByText('Prepare presentation slides')).toBeInTheDocument();
    expect(screen.getAllByText(/Tomorrow/).length).toBeGreaterThan(0);

    // Creating a second plan should not inherit Important from the first one
    await user.type(screen.getByLabelText('New plan title'), 'Normal follow-up');
    await user.click(screen.getByRole('button', { name: 'Today' }));
    await user.click(screen.getByRole('button', { name: 'Save Plan' }));

    // Verify persistence in storage across unmount / remount
    unmount();
    render(<App />);

    expect(await screen.findByText('Prepare presentation slides')).toBeInTheDocument();
    const persisted = JSON.parse(window.localStorage.getItem('radins-app-data-v1') ?? '{}');
    const first = persisted.todo.tasks.find((t: { title: string }) => t.title === 'Prepare presentation slides');
    const second = persisted.todo.tasks.find((t: { title: string }) => t.title === 'Normal follow-up');
    expect(first.important).toBe(true);
    expect(first.deadline).toBe(getTomorrowDateString());
    expect(second.important).toBe(false);
  });

  it('supports opening plan details, adding checklist steps, and completing tasks with silly pop sound', async () => {
    const user = userEvent.setup();
    const popSpy = vi.spyOn(sounds, 'playTaskCompleteSound').mockImplementation(() => {});
    const stepPopSpy = vi.spyOn(sounds, 'playStepCompleteSound').mockImplementation(() => {});

    render(<App />);

    // Verify right-side window controls order: Minimize, Maximize, Close
    const controls = screen.getByLabelText('Window controls');
    const controlButtons = within(controls).getAllByRole('button');
    expect(controlButtons.map((b) => b.getAttribute('aria-label'))).toEqual([
      'Minimize window',
      'Maximize window',
      'Close window',
    ]);

    const titleInput = await screen.findByLabelText('New plan title');
    await user.type(titleInput, 'Ship version 1');
    await user.click(screen.getByRole('button', { name: 'Today' }));
    await user.click(screen.getByRole('button', { name: 'Save Plan' }));

    // Open detail drawer by clicking the plan
    await user.click(await screen.findByText('Ship version 1'));
    expect(await screen.findByText('Plan Details')).toBeInTheDocument();

    // Add a checklist step
    const stepInput = screen.getByLabelText('Add checklist step');
    await user.type(stepInput, 'Test on Ubuntu{enter}');

    expect(await screen.findByText('Test on Ubuntu')).toBeInTheDocument();
    expect(screen.getByText('0 of 1')).toBeInTheDocument();

    // Check off the step
    await user.click(screen.getByLabelText('Toggle step "Test on Ubuntu"'));
    await waitFor(() => {
      expect(screen.getByText('1 of 1')).toBeInTheDocument();
    });
    expect(stepPopSpy).toHaveBeenCalledTimes(1);

    // Mark the main plan completed — triggers silly pop sound!
    await user.click(screen.getByLabelText('Complete "Ship version 1"'));
    expect(await screen.findByText('Completed (1)')).toBeInTheDocument();
    expect(popSpy).toHaveBeenCalledTimes(1);

    popSpy.mockRestore();
    stepPopSpy.mockRestore();
  });

  it('allows creating a custom list and searching across plans', async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByLabelText('New plan title');

    // Create a new list
    await user.click(screen.getByLabelText('Create new list'));
    const listInput = screen.getByPlaceholderText('List name (e.g. University)');
    await user.type(listInput, 'Fitness{enter}');

    expect(await screen.findByRole('heading', { name: 'Fitness' })).toBeInTheDocument();

    // Add a plan inside Fitness
    const titleInput = screen.getByLabelText('New plan title');
    await user.type(titleInput, 'Run 5km{enter}');
    expect(await screen.findByText('Run 5km')).toBeInTheDocument();

    // Search globally
    const searchInput = screen.getByLabelText('Search plans');
    await user.type(searchInput, 'Run 5km');
    expect(await screen.findByText('Run 5km')).toBeInTheDocument();
  });

  it('switches to Diary module, saves on Enter (Shift+Enter for newline), saves Lesson of the day, and appends on return', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);

    await screen.findByLabelText('New plan title');

    // Switch to Diary section in left module rail
    await user.click(screen.getByRole('button', { name: 'Diary' }));

    // Verify removed elements are absent: no Mood, no day title, no empty-state explanation box, no word count
    expect(screen.queryByText('Mood:')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Diary day title')).not.toBeInTheDocument();
    expect(screen.queryByText(/Your diary for today is ready/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/\bwords?\b/i)).not.toBeInTheDocument();

    // Shift+Enter inserts a newline without submitting; Enter alone saves!
    const writer = await screen.findByLabelText('Write diary addition');
    await user.type(writer, 'Line one{Shift>}{Enter}{/Shift}Line two{Enter}');

    const savedCard1 = await screen.findByLabelText('Saved diary text');
    expect(within(savedCard1).getByText(/Line one/)).toBeInTheDocument();
    expect(within(savedCard1).getByText(/Line two/)).toBeInTheDocument();

    // Save Lesson of the day using Enter
    const lessonInput = screen.getByLabelText('Lesson of the day');
    await user.type(lessonInput, 'Focus on one step at a time.{Enter}');

    // Simulate closing the app and coming back later
    unmount();
    render(<App />);

    await screen.findByLabelText('New plan title');
    await user.click(screen.getByRole('button', { name: 'Diary' }));

    // Earlier text & Lesson of the day persisted
    const savedCard2 = await screen.findByLabelText('Saved diary text');
    expect(within(savedCard2).getByText(/Line one/)).toBeInTheDocument();
    expect(screen.getByLabelText('Lesson of the day')).toHaveValue('Focus on one step at a time.');

    // Write a second part — Enter appends onto earlier text
    const returnWriter = screen.getByLabelText('Write diary addition');
    await user.type(returnWriter, 'Had a great afternoon walk.{Enter}');

    expect(within(savedCard2).getByText(/Line one/)).toBeInTheDocument();
    expect(await within(savedCard2).findByText('Had a great afternoon walk.')).toBeInTheDocument();

    const persisted = JSON.parse(window.localStorage.getItem('radins-app-data-v1') ?? '{}');
    expect(persisted.diary.entries).toHaveLength(1);
    expect(persisted.diary.entries[0].content).toContain('Line one\nLine two');
    expect(persisted.diary.entries[0].content).toContain('Had a great afternoon walk.');
    expect(persisted.diary.entries[0].lessonOfTheDay).toBe('Focus on one step at a time.');
    expect(persisted.diary.entries[0].additionsCount).toBe(2);
  });

  it.skip('loads offline music from music folder, controls playback via bottom bar, and restores last song paused on restart', async () => {
    const user = userEvent.setup();
    let storedData: AppData | null = null;

    // Mock HTMLMediaElement play/pause in jsdom
    vi.spyOn(window.HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.resolve());
    vi.spyOn(window.HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    vi.spyOn(window.HTMLMediaElement.prototype, 'load').mockImplementation(() => {});

    const mockTracks = [
      {
        id: 'Daft Punk - Instant Crush.mp3',
        title: 'Instant Crush',
        artist: 'Daft Punk',
        folder: '',
        fileName: 'Daft Punk - Instant Crush.mp3',
        extension: 'MP3',
        fileSize: 4_200_000,
        modifiedAt: '2026-12-24T00:00:00.000Z',
        url: 'radin-media://track/Daft%20Punk%20-%20Instant%20Crush.mp3',
      },
      {
        id: 'Chill/Night Drive.wav',
        title: 'Night Drive',
        artist: 'Local Library',
        folder: 'Chill',
        fileName: 'Night Drive.wav',
        extension: 'WAV',
        fileSize: 8_400_000,
        modifiedAt: '2026-12-24T00:00:00.000Z',
        url: 'radin-media://track/Chill%2FNight%20Drive.wav',
      },
    ];

    window.radinApi = {
      loadData: vi.fn(async () => storedData),
      saveData: vi.fn(async (next: AppData) => {
        storedData = next;
        return { savedAt: new Date().toISOString() };
      }),
      getStorageInfo: vi.fn(async () => ({
        isDesktop: true,
        filePath: '/home/radin/.config/RadinsApp/radins-app-data.json',
        directory: '/home/radin/.config/RadinsApp',
      })),
      openDataFolder: vi.fn(async () => {}),
      exportBackup: vi.fn(async () => ({ canceled: true })),
      importBackup: vi.fn(async () => ({ canceled: true })),
      setTitleBarTheme: vi.fn(async () => {}),
      showNotification: vi.fn(async () => {}),
      scanMusic: vi.fn(async () => ({
        folderPath: '/home/radin/RadinsApp/music',
        tracks: mockTracks,
      })),
      openMusicFolder: vi.fn(async () => {}),
      platform: 'linux',
    };

    const { unmount } = render(<App />);

    // Open Music section
    await screen.findByLabelText('New plan title');
    await user.click(screen.getByRole('button', { name: 'Music' }));

    const musicMain = await screen.findByRole('main');
    expect(await within(musicMain).findByText('Instant Crush')).toBeInTheDocument();
    expect(within(musicMain).getByText('Night Drive')).toBeInTheDocument();

    // Play the second song
    await user.click(within(musicMain).getByText('Night Drive'));
    const playerBar = screen.getByLabelText('Music player bar');
    expect(within(playerBar).getByText('Night Drive')).toBeInTheDocument();
    expect(within(playerBar).getByLabelText('Pause music')).toBeInTheDocument();

    // Toggle Shuffle ON in bottom bar
    const shuffleBtn = within(playerBar).getByLabelText('Toggle shuffle');
    await user.click(shuffleBtn);
    expect(shuffleBtn).toHaveAttribute('aria-pressed', 'true');

    // Switch back to Plans — bottom player bar still shows Night Drive!
    await user.click(screen.getByRole('button', { name: 'Plans' }));
    expect(within(screen.getByLabelText('Music player bar')).getByText('Night Drive')).toBeInTheDocument();

    await waitFor(() => {
      expect(storedData?.music.lastTrackId).toBe('Chill/Night Drive.wav');
      expect(storedData?.music.shuffle).toBe(true);
    });

    // Simulate restarting the app — last song must load back ON PAUSE!
    unmount();
    render(<App />);

    const restartedBar = await screen.findByLabelText('Music player bar');
    expect(await within(restartedBar).findByText('Night Drive')).toBeInTheDocument();
    expect(within(restartedBar).getByLabelText('Play music')).toBeInTheDocument();
    expect(within(restartedBar).getByLabelText('Toggle shuffle')).toHaveAttribute('aria-pressed', 'true');
  });

  it.skip('runs Focus mode with Pomodoro presets, finishes early via Done, records session, and checks off linked task in Plans', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Create a plan first
    const titleInput = await screen.findByLabelText('New plan title');
    await user.type(titleInput, 'Study algorithms');
    await user.click(screen.getByRole('button', { name: 'Today' }));
    await user.click(screen.getByRole('button', { name: 'Save Plan' }));
    expect(await screen.findByText('Study algorithms')).toBeInTheDocument();

    // Switch to Focus Mode
    await user.click(screen.getByRole('button', { name: 'Focus' }));
    expect(screen.getByTestId('focus-timer-display')).toHaveTextContent('25:00');
    // Search bar is intentionally hidden in Focus mode
    expect(screen.queryByPlaceholderText(/Search/i)).not.toBeInTheDocument();
    // Offline music player bar remains accessible without leaving Focus
    expect(screen.getByLabelText('Music player bar')).toBeInTheDocument();

    // Switch to 50 / 10 preset and Custom preset
    await user.click(screen.getByRole('button', { name: '50 / 10' }));
    expect(screen.getByTestId('focus-timer-display')).toHaveTextContent('50:00');

    await user.click(screen.getByRole('button', { name: 'Custom' }));
    const customFocusInput = screen.getByLabelText('Custom focus minutes');
    await user.clear(customFocusInput);
    await user.type(customFocusInput, '15');
    expect(screen.getByTestId('focus-timer-display')).toHaveTextContent('15:00');

    // Select the task from Plans
    const taskSelect = screen.getByLabelText('Select task from Plans');
    const option = within(taskSelect).getByRole('option', { name: /Study algorithms/ });
    await user.selectOptions(taskSelect, (option as HTMLOptionElement).value);

    // Start and then click Done early
    await user.click(screen.getByRole('button', { name: 'Start' }));
    await user.click(screen.getByRole('button', { name: 'Done' }));

    // Prompt asks whether task was completed and session is recorded
    const dialog = await screen.findByRole('dialog', { name: 'Focus session finished' });
    expect(within(dialog).getByText(/Did you complete/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/Study algorithms/)).toBeInTheDocument();

    // Confirm task completion
    await user.click(within(dialog).getByRole('button', { name: 'Yes, Completed' }));

    // Verify session was automatically recorded in history sidebar
    const historySidebar = screen.getByLabelText('Focus stats and history');
    expect(await within(historySidebar).findByText('Study algorithms')).toBeInTheDocument();
    expect(within(historySidebar).getByText('Task done')).toBeInTheDocument();
    expect(within(historySidebar).getByText('1 session')).toBeInTheDocument();

    // Switch back to Plans — "Study algorithms" is now checked off under Completed!
    await user.click(screen.getByRole('button', { name: 'Plans' }));
    expect(await screen.findByText('Completed (1)')).toBeInTheDocument();
  });

  it('tracks daily and weekly habits with flexible schedules, streaks, heatmap, stats, and persistence', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);

    // Wait for initial load then navigate to Habits
    await screen.findByLabelText('New plan title');
    await user.click(screen.getByRole('button', { name: 'Habits' }));

    expect(await screen.findByText('Habit Tracker')).toBeInTheDocument();
    expect(screen.getByLabelText('Habit completion calendar heatmap')).toBeInTheDocument();

    // Add a daily habit
    await user.click(screen.getByRole('button', { name: 'New Habit' }));
    await user.type(screen.getByLabelText('Habit name'), 'Read 10 pages');
    await user.click(screen.getByRole('button', { name: 'Add Habit' }));
    const main = screen.getByRole('main');
    expect(await within(main).findByText('Read 10 pages')).toBeInTheDocument();

    // Add a flexible weekly habit (3 times per week)
    await user.click(screen.getByRole('button', { name: 'New Habit' }));
    await user.type(screen.getByLabelText('Habit name'), 'Go to the gym');
    await user.click(screen.getByRole('button', { name: 'Times / week' }));
    await user.click(screen.getByLabelText('3 times per week'));
    await user.click(screen.getByRole('button', { name: 'Add Habit' }));
    expect(await within(main).findByText('Go to the gym')).toBeInTheDocument();
    expect(within(main).getByText('3× / week')).toBeInTheDocument();

    // Check off both habits for today
    await user.click(screen.getByLabelText('Check off "Read 10 pages" for today'));
    await user.click(screen.getByLabelText('Check off "Go to the gym" for today'));

    expect(screen.getByTestId('habits-stat-today')).toHaveTextContent('2 / 2');
    expect(screen.getByTestId('habits-stat-total')).toHaveTextContent('2');
    expect(screen.getByTestId('habits-stat-streak')).toHaveTextContent('1d');
    expect(within(main).getByText('1/3 this week')).toBeInTheDocument();

    // Filter to Weekly tab
    await user.click(screen.getByRole('button', { name: 'weekly' }));
    expect(within(main).queryByText('Read 10 pages')).not.toBeInTheDocument();
    expect(within(main).getByText('Go to the gym')).toBeInTheDocument();

    // Verify reload retains habits and check-ins
    unmount();
    render(<App />);
    await screen.findByLabelText('New plan title');
    await user.click(screen.getByRole('button', { name: 'Habits' }));
    const reloadedMain = screen.getByRole('main');
    expect(await within(reloadedMain).findByText('Read 10 pages')).toBeInTheDocument();
    expect(screen.getByTestId('habits-stat-total')).toHaveTextContent('2');
  });

  it.skip('supports independent per-feature customization, global defaults, reset, and persistence across reloads', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);

    await screen.findByLabelText('New plan title');

    // Open Customize drawer from TitleBar — defaults to active feature (Plans)
    await user.click(screen.getByRole('button', { name: 'Customize appearance' }));
    const drawer = await screen.findByRole('dialog', { name: 'Customize appearance' });
    expect(within(drawer).getByRole('tab', { name: 'Plans' })).toHaveAttribute(
      'aria-selected',
      'true',
    );

    // Customize Plans with Lavender Studio preset + Frosted Glass + Mono font
    await user.click(within(drawer).getByRole('button', { name: /Lavender Studio/i }));
    await user.click(within(drawer).getByRole('button', { name: /Frosted Glass/i }));
    await user.click(within(drawer).getByRole('button', { name: /Aa\s*Mono/i }));

    const shell = screen.getByTestId('app-shell');
    expect(shell).toHaveAttribute('data-active-module', 'todo');
    expect(shell).toHaveAttribute('data-card-style', 'glass');
    expect(shell).toHaveAttribute('data-font-style', 'mono');
    expect(document.documentElement.style.getPropertyValue('--win-accent')).toBe('#7c3aed');

    // Switch to Focus tab inside drawer -> switches workspace to Focus, applies Midnight Neon (Dark)
    await user.click(within(drawer).getByRole('tab', { name: 'Focus' }));
    expect(shell).toHaveAttribute('data-active-module', 'focus');
    // Search bar stays hidden in Focus Mode even with Customize open
    expect(screen.queryByPlaceholderText(/Search/i)).not.toBeInTheDocument();
    expect(screen.getByLabelText('Music player bar')).toBeInTheDocument();

    await user.click(within(drawer).getByRole('button', { name: /Midnight Neon/i }));
    expect(shell).toHaveAttribute('data-theme-mode', 'dark');
    expect(document.documentElement.style.getPropertyValue('--win-accent')).toBe('#8b5cf6');

    // Switch to Diary tab -> Diary remains untouched with its own Rose Paper (Editorial Serif) theme!
    await user.click(within(drawer).getByRole('tab', { name: 'Diary' }));
    expect(shell).toHaveAttribute('data-active-module', 'diary');
    expect(shell).toHaveAttribute('data-font-style', 'serif');
    expect(document.documentElement.style.getPropertyValue('--win-accent')).toBe('#e11d48');

    // Switch back to Plans -> Plans retained Lavender Studio + Frosted Glass + Mono
    await user.click(within(drawer).getByRole('tab', { name: 'Plans' }));
    expect(shell).toHaveAttribute('data-card-style', 'glass');
    expect(shell).toHaveAttribute('data-font-style', 'mono');
    expect(document.documentElement.style.getPropertyValue('--win-accent')).toBe('#7c3aed');

    // Close drawer, reload app, and confirm all independent per-feature themes persisted
    await user.click(within(drawer).getByRole('button', { name: 'Close customization panel' }));
    unmount();
    render(<App />);
    await screen.findByLabelText('New plan title');

    const reloadedShell = screen.getByTestId('app-shell');
    expect(reloadedShell).toHaveAttribute('data-card-style', 'glass');
    expect(reloadedShell).toHaveAttribute('data-font-style', 'mono');
    expect(document.documentElement.style.getPropertyValue('--win-accent')).toBe('#7c3aed');

    // Focus kept Midnight Neon Dark after reload
    await user.click(screen.getByRole('button', { name: 'Focus' }));
    expect(reloadedShell).toHaveAttribute('data-theme-mode', 'dark');
    expect(document.documentElement.style.getPropertyValue('--win-accent')).toBe('#8b5cf6');

    // Open Customization from Settings modal & reset Focus back to default
    await user.click(screen.getByRole('button', { name: 'Open Settings' }));
    const settingsDialog = await screen.findByRole('dialog', { name: 'Settings' });
    await user.click(within(settingsDialog).getByRole('button', { name: 'Customize' }));

    const reopenedDrawer = await screen.findByRole('dialog', { name: 'Customize appearance' });
    await user.click(within(reopenedDrawer).getByRole('button', { name: 'Reset Focus' }));
    expect(document.documentElement.style.getPropertyValue('--win-accent')).toBe('#0284c7');

    // Verify Plans was NOT reset when Focus was reset
    await user.click(within(reopenedDrawer).getByRole('tab', { name: 'Plans' }));
    expect(document.documentElement.style.getPropertyValue('--win-accent')).toBe('#7c3aed');
  });

  it.skip('does not leak per-module Dark mode into other modules when Electron setTitleBarTheme echoes prefers-color-scheme', async () => {
    const user = userEvent.setup();
    const listeners: Array<(e: MediaQueryListEvent) => void> = [];
    const originalMatchMedia = window.matchMedia;

    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: (_event: string, cb: (e: MediaQueryListEvent) => void) => {
        listeners.push(cb);
      },
      removeEventListener: (_event: string, cb: (e: MediaQueryListEvent) => void) => {
        const idx = listeners.indexOf(cb);
        if (idx >= 0) listeners.splice(idx, 1);
      },
      dispatchEvent: vi.fn(),
    }));

    let storedData: AppData | null = null;
    window.radinApi = {
      loadData: vi.fn(async () => storedData),
      saveData: vi.fn(async (next: AppData) => {
        storedData = next;
        return { savedAt: new Date().toISOString() };
      }),
      getStorageInfo: vi.fn(async () => ({
        isDesktop: true,
        filePath: '/home/radin/.config/RadinsApp/radins-app-data.json',
        directory: '/home/radin/.config/RadinsApp',
      })),
      openDataFolder: vi.fn(async () => {}),
      exportBackup: vi.fn(async () => ({ canceled: true })),
      importBackup: vi.fn(async () => ({ canceled: true })),
      setTitleBarTheme: vi.fn(async (isDark: boolean) => {
        // Simulate Electron setting nativeTheme.themeSource, which echoes prefers-color-scheme
        for (const cb of [...listeners]) {
          cb({ matches: isDark } as MediaQueryListEvent);
        }
      }),
      showNotification: vi.fn(async () => {}),
      scanMusic: vi.fn(async () => ({ folderPath: '/home/radin/RadinsApp/music', tracks: [] })),
      openMusicFolder: vi.fn(async () => {}),
      platform: 'linux',
    };

    try {
      render(<App />);
      await screen.findByLabelText('New plan title');

      const shell = screen.getByTestId('app-shell');
      expect(shell).toHaveAttribute('data-theme-mode', 'light');

      // Open Customize, switch to Focus, and apply Midnight Neon (Dark)
      await user.click(screen.getByRole('button', { name: 'Customize appearance' }));
      const drawer = await screen.findByRole('dialog', { name: 'Customize appearance' });
      await user.click(within(drawer).getByRole('tab', { name: 'Focus' }));
      await user.click(within(drawer).getByRole('button', { name: /Midnight Neon/i }));
      expect(shell).toHaveAttribute('data-theme-mode', 'dark');

      // Switch to Diary (still Color Mode = Global / System) -> MUST stay Light, not leak Dark!
      await user.click(within(drawer).getByRole('tab', { name: 'Diary' }));
      expect(shell).toHaveAttribute('data-active-module', 'diary');
      expect(shell).toHaveAttribute('data-theme-mode', 'light');
      expect(document.documentElement.classList.contains('dark')).toBe(false);
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });
});
