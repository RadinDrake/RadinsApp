import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import type { AppData } from '../src/types/app';
import { getTomorrowDateString } from '../src/utils/deadlines';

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

  it('supports opening plan details, adding checklist steps, and completing tasks', async () => {
    const user = userEvent.setup();
    render(<App />);

    const titleInput = await screen.findByLabelText('New plan title');
    await user.type(titleInput, 'Ship version 1');
    await user.click(screen.getByRole('button', { name: 'Today' }));
    await user.click(screen.getByRole('button', { name: 'Save Plan' }));

    // Open detail drawer by clicking the plan
    await user.click(await screen.findByText('Ship version 1'));
    expect(await screen.findByText('Plan Details')).toBeInTheDocument();

    // Add a checklist step
    const stepInput = screen.getByLabelText('Add checklist step');
    await user.type(stepInput, 'Test on Windows 11{enter}');

    expect(await screen.findByText('Test on Windows 11')).toBeInTheDocument();
    expect(screen.getByText('0 of 1')).toBeInTheDocument();

    // Check off the step
    await user.click(screen.getByLabelText('Toggle step "Test on Windows 11"'));
    await waitFor(() => {
      expect(screen.getByText('1 of 1')).toBeInTheDocument();
    });

    // Mark the main plan completed
    await user.click(screen.getByLabelText('Complete "Ship version 1"'));
    expect(await screen.findByText('Completed (1)')).toBeInTheDocument();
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

  it('switches to Diary module, saves an entry, and appends new writing on return across sessions', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);

    await screen.findByLabelText('New plan title');

    // Switch to Diary section in left module rail
    await user.click(screen.getByRole('button', { name: 'Diary' }));

    const writer = await screen.findByLabelText('Write diary addition');
    await user.type(writer, 'Woke up early and planned my day.');
    await user.click(screen.getByRole('button', { name: 'Save Entry' }));

    const savedCard1 = screen.getByLabelText('Saved diary text');
    expect(await within(savedCard1).findByText('Woke up early and planned my day.')).toBeInTheDocument();

    // Simulate closing the app and coming back later
    unmount();
    render(<App />);

    await screen.findByLabelText('New plan title');
    await user.click(screen.getByRole('button', { name: 'Diary' }));

    // Earlier text is still there
    const savedCard2 = screen.getByLabelText('Saved diary text');
    expect(await within(savedCard2).findByText('Woke up early and planned my day.')).toBeInTheDocument();

    // Write a second part — it should append onto the earlier text
    const returnWriter = screen.getByLabelText('Write diary addition');
    await user.type(returnWriter, 'Had a great afternoon walk.');
    await user.click(screen.getByRole('button', { name: 'Add to Diary' }));

    expect(within(savedCard2).getByText('Woke up early and planned my day.')).toBeInTheDocument();
    expect(await within(savedCard2).findByText('Had a great afternoon walk.')).toBeInTheDocument();

    const persisted = JSON.parse(window.localStorage.getItem('radins-app-data-v1') ?? '{}');
    expect(persisted.diary.entries).toHaveLength(1);
    expect(persisted.diary.entries[0].content).toContain('Woke up early and planned my day.');
    expect(persisted.diary.entries[0].content).toContain('Had a great afternoon walk.');
    expect(persisted.diary.entries[0].additionsCount).toBe(2);
  });

  it('loads offline music from music folder, controls playback via bottom bar, and restores last song paused on restart', async () => {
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
});
