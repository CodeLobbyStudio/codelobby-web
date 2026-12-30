import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { TaskWorkspace } from '../src/features/workspace/TaskWorkspace';

vi.mock('../src/features/workspace/JavaEditor', () => ({
  JavaEditor: ({ file, keys }: { file?: { path: string }; keys?: boolean }) => (
    <div data-testid="code" data-keys={keys}>
      {file?.path}
    </div>
  ),
}));

/** The phone of these tests: `narrow` says whether it is one, and turning it tells the page. */
let narrow = true;
let told: (() => void)[] = [];

beforeEach(() => {
  narrow = true;
  told = [];
  localStorage.clear();
  vi.stubGlobal('matchMedia', (query: string) => ({
    get matches() {
      return narrow && query.includes('44rem');
    },
    addEventListener: (_: string, listener: () => void) => told.push(listener),
    removeEventListener: () => undefined,
  }));
});
afterEach(() => vi.unstubAllGlobals());

const files = [
  {
    path: 'src/Node.java',
    role: 'READ_ONLY' as const,
    content: 'class Node {}',
  },
  {
    path: 'src/Solution.java',
    role: 'EDITABLE' as const,
    content: 'class Solution {}',
  },
];

function show(props: Partial<Parameters<typeof TaskWorkspace>[0]> = {}) {
  const page = (more: typeof props) => (
    <MemoryRouter>
      <TaskWorkspace
        title="Odwróć listę"
        description="Napisz metodę."
        files={files}
        onEdit={() => undefined}
        exit={{ to: '/lobbies/1', label: 'Lobby' }}
        results={<p>Dwa testy zaliczone</p>}
        {...props}
        {...more}
      />
    </MemoryRouter>
  );
  const { container, rerender } = render(page({}));
  return {
    page: container.querySelector<HTMLElement>('.workspace-ide')!,
    again: (more: typeof props) => rerender(page(more)),
  };
}

const views = () => within(screen.getByRole('group', { name: 'Widok' }));

it('gives a phone the task first, and the code and the result a tap away', async () => {
  const onRun = vi.fn();
  const { page } = show({ onRun });

  expect(page).toHaveAttribute('data-view', 'brief');
  // The code is made and kept from the start: picking it only shows it.
  expect(screen.getByTestId('code')).toHaveTextContent('src/Solution.java');

  await userEvent.click(views().getByRole('button', { name: 'Kod' }));
  expect(page).toHaveAttribute('data-view', 'code');
  expect(screen.getByTestId('code')).toHaveAttribute('data-keys', 'true');

  await userEvent.click(views().getByRole('button', { name: 'Wynik' }));
  await userEvent.click(screen.getByRole('button', { name: 'Uruchom testy' }));
  expect(onRun).toHaveBeenCalledTimes(1);
  expect(screen.getByText('Dwa testy zaliczone')).toBeInTheDocument();
});

it('goes to the result as the code is run', async () => {
  const { page } = show({ onRun: vi.fn() });
  await userEvent.click(views().getByRole('button', { name: 'Kod' }));
  await userEvent.click(screen.getByRole('button', { name: 'Run' }));
  expect(page).toHaveAttribute('data-view', 'run');
  expect(views().getByRole('button', { name: 'Wynik' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

it('has every file open in a row, the one to be written in first, and none to be closed', async () => {
  show();
  const row = within(screen.getByRole('tablist', { name: 'Otwarte pliki' }));
  expect(row.getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
    'Solution.java',
    'Node.java',
  ]);
  expect(screen.queryByRole('button', { name: /Zamknij/ })).toBeNull();
  await userEvent.click(row.getByRole('tab', { name: 'Node.java' }));
  expect(screen.getByTestId('code')).toHaveTextContent('src/Node.java');
  // Only to be read: no keys for writing.
  expect(screen.getByTestId('code')).toHaveAttribute('data-keys', 'false');
});

it('opens a solution on its code, with the grade a tap away', async () => {
  const { page } = show({
    review: { person: <span>Anna</span>, submitted: null },
    resultsFixed: { title: 'Ocena' },
    runStatus: <span>Zaliczone 9 z 15</span>,
  });
  expect(page).toHaveAttribute('data-view', 'code');
  await userEvent.click(views().getByRole('button', { name: 'Ocena' }));
  expect(page).toHaveAttribute('data-view', 'run');
  expect(screen.getByText('Zaliczone 9 z 15')).toBeInTheDocument();
  expect(screen.getByText('Dwa testy zaliczone')).toBeInTheDocument();
});

it('keeps the same code as the window grows into a computer’s and back', () => {
  const { page } = show();
  const code = screen.getByTestId('code');
  narrow = false;
  act(() => told.forEach((tell) => tell()));
  expect(page).not.toHaveAttribute('data-view');
  expect(screen.queryByRole('group', { name: 'Widok' })).toBeNull();
  expect(screen.getByLabelText('Ukryj panel Projekt')).toBeInTheDocument();
  expect(screen.getByTestId('code')).toBe(code);
  narrow = true;
  act(() => told.forEach((tell) => tell()));
  expect(page).toHaveAttribute('data-view', 'brief');
  expect(screen.getByTestId('code')).toBe(code);
});
