import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '../src/App';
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
});
