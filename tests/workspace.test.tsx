import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { useState } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { session } from '../src/features/auth/session';
import PracticeWorkspacePage from '../src/features/workspace/PracticeWorkspacePage';
import { RunResults, RunStatus } from '../src/features/workspace/RunResults';
import { polish } from '../src/features/workspace/runTypes';
import { practiceWorkspace } from './fixtures/practiceWorkspace';

vi.mock('../src/features/workspace/JavaEditor', () => ({
  JavaEditor: ({
    file,
    files,
    onChange,
    focusOnOpen,
  }: {
    file?: (typeof practiceWorkspace.files)[number] & { role: string };
    files: { path: string; content: string }[];
    onChange: (path: string, content: string) => void;
    focusOnOpen?: boolean;
  }) => {
    const [buffers, setBuffers] = useState<Record<string, string>>({});
    return (
      file && (
        <textarea
          aria-label={file.path}
          value={
            buffers[file.path] ??
            files.find(({ path }) => path === file.path)?.content
          }
          readOnly={file.role === 'READ_ONLY'}
          data-caret-waits={focusOnOpen || undefined}
          onChange={(event) => {
            const content = event.target.value;
            setBuffers((previous) => ({ ...previous, [file.path]: content }));
            onChange(file.path, content);
          }}
        />
      )
    );
  },
}));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  sessionStorage.clear();
  localStorage.clear();
});

const tests = practiceWorkspace.publicTests.map(({ testId, title }) => ({
  id: testId,
  title,
}));

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status });

const accepted = {
  taskVersionId: practiceWorkspace.taskVersionId,
  result: {
    status: 'ACCEPTED',
    passedTests: 2,
    totalTests: 2,
    testResults: tests.map(({ id }) => ({ testId: id, status: 'ACCEPTED' })),
  },
};

async function openPractice(
  fetch = vi.fn().mockResolvedValueOnce(json(practiceWorkspace)),
) {
  vi.spyOn(session, 'getAccessToken').mockReturnValue('participant-token');
  vi.stubGlobal('fetch', fetch);
  render(
    <MemoryRouter>
      <PracticeWorkspacePage />
    </MemoryRouter>,
  );
  await screen.findByRole('textbox', { name: 'src/Solution.java' });
}

it('sends a real practice Run with the authenticated editable snapshot and marks subsequent edits', async () => {
  let respond!: (response: Response) => void;
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(json(practiceWorkspace))
    .mockReturnValueOnce(
      new Promise<Response>((resolve) => {
        respond = resolve;
      }),
    );
  await openPractice(fetch);

  expect(fetch).toHaveBeenCalledWith(
    '/api/tasks/practice/sum/workspace',
    expect.objectContaining({
      method: 'GET',
      headers: expect.objectContaining({
        Authorization: 'Bearer participant-token',
      }),
    }),
  );
  // The Run panel opens with the first Run, like a tool window in IntelliJ.
  expect(screen.queryByRole('region', { name: 'Run' })).not.toBeInTheDocument();
  fireEvent.change(screen.getByRole('textbox'), {
    target: { value: 'solution' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'src/Accumulator.java' }));
  fireEvent.change(screen.getByRole('textbox'), {
    target: { value: 'helper change' },
  });
  fireEvent.keyDown(screen.getByRole('textbox'), {
    key: 'Enter',
    ctrlKey: true,
  });

  const pending = screen.getByRole('button', { name: 'Uruchamianie testów…' });
  expect(screen.getByRole('region', { name: 'Run' })).toBeVisible();
  // Not locked for good: a locked button would lose the focus. A press does nothing, though.
  expect(pending).toHaveAttribute('aria-disabled', 'true');
  expect(pending).toBeEnabled();
  fireEvent.click(pending);
  fireEvent.change(screen.getByRole('textbox'), {
    target: { value: 'new helper' },
  });
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(fetch).toHaveBeenLastCalledWith(
    '/api/tasks/practice/sum/run',
    expect.objectContaining({
      method: 'POST',
      headers: expect.objectContaining({
        Authorization: 'Bearer participant-token',
      }),
      body: JSON.stringify({
        taskVersionId: practiceWorkspace.taskVersionId,
        files: [
          { path: 'src/Solution.java', content: 'solution' },
          { path: 'src/Accumulator.java', content: 'helper change' },
        ],
        language: 'JAVA',
      }),
    }),
  );

  respond(json(accepted));
  expect(await screen.findByText('2 testy zaliczone')).toBeVisible();
  expect(
    screen.getByText('Wynik dotyczy poprzedniej treści plików.'),
  ).toBeVisible();
  expect(screen.getByRole('button', { name: 'Run' })).toBeEnabled();
});

it('leaves Ctrl+Shift+Enter to the code', async () => {
  const fetch = vi.fn().mockResolvedValueOnce(json(practiceWorkspace));
  await openPractice(fetch);
  fireEvent.keyDown(screen.getByRole('textbox'), {
    key: 'Enter',
    ctrlKey: true,
    shiftKey: true,
  });
  expect(screen.queryByRole('region', { name: 'Run' })).toBeNull();
  expect(fetch).toHaveBeenCalledTimes(1);
});

it('waits for its turn when the run stopped before is still going on the server', async () => {
  const busy = () =>
    new Response(JSON.stringify({ code: 'RATE_LIMIT_EXCEEDED' }), {
      status: 429,
      headers: { 'Retry-After': '1' },
    });
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(json(practiceWorkspace))
    .mockReturnValueOnce(new Promise<Response>(() => {}))
    .mockResolvedValueOnce(busy())
    .mockResolvedValueOnce(json(accepted));
  await openPractice(fetch);
  fireEvent.click(screen.getByRole('button', { name: 'Run' }));
  // Stopped: the keyboard goes on from the console, the button being locked now.
  fireEvent.click(screen.getByRole('button', { name: 'Zatrzymaj' }));
  expect(await screen.findByText('Proces zatrzymany')).toBeVisible();
  expect(document.activeElement).toHaveAttribute(
    'id',
    'workspace-results-panel',
  );

  fireEvent.click(screen.getByRole('button', { name: 'Run' }));
  expect(
    await screen.findByText('2 testy zaliczone', undefined, { timeout: 4000 }),
  ).toBeVisible();
  expect(screen.queryByRole('alert')).toBeNull();
  expect(fetch).toHaveBeenCalledTimes(4);
}, 10_000);

it('ends a run whose tab is closed, and opens its menu once and closes it', async () => {
  let signal: AbortSignal | undefined;
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(json(practiceWorkspace))
    .mockImplementationOnce((_path: string, init: RequestInit) => {
      signal = init.signal ?? undefined;
      return new Promise<Response>(() => {});
    });
  await openPractice(fetch);
  fireEvent.click(screen.getByRole('button', { name: 'Run' }));

  const options = await screen.findByRole('button', {
    name: 'Opcje panelu Run',
  });
  fireEvent.pointerDown(options);
  fireEvent.click(options);
  expect(screen.getByRole('menu', { name: 'Opcje panelu Run' })).toBeVisible();
  fireEvent.pointerDown(options);
  fireEvent.click(options);
  expect(screen.queryByRole('menu')).toBeNull();
  // A choice made gives the keyboard back to the button.
  fireEvent.click(options);
  fireEvent.click(
    screen.getByRole('menuitem', { name: 'Nie zawijaj wierszy' }),
  );
  expect(options).toHaveFocus();

  expect(signal?.aborted).toBe(false);
  fireEvent.click(screen.getByRole('button', { name: 'Zamknij panel Run' }));
  expect(signal?.aborted).toBe(true);
  expect(screen.getByRole('button', { name: 'Run' })).toBeEnabled();
});

it('hides the Run panel to a small button that brings the same results back', async () => {
  await openPractice(
    vi
      .fn()
      .mockResolvedValueOnce(json(practiceWorkspace))
      .mockResolvedValueOnce(json(accepted)),
  );
  expect(
    screen.queryByRole('button', { name: 'Pokaż panel Run' }),
  ).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Run' }));
  const line = await screen.findByText('Proces zakończony kodem wyjścia 0');
  expect(line).toBeVisible();

  fireEvent.click(screen.getByRole('button', { name: 'Ukryj panel Run' }));
  expect(line).not.toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Pokaż panel Run' }));
  expect(line).toBeVisible();
  expect(
    screen.queryByRole('button', { name: 'Pokaż panel Run' }),
  ).not.toBeInTheDocument();

  // Closed, it leaves nothing behind until the next Run.
  fireEvent.click(screen.getByRole('button', { name: 'Zamknij panel Run' }));
  expect(line).not.toBeVisible();
  expect(
    screen.queryByRole('button', { name: 'Pokaż panel Run' }),
  ).not.toBeInTheDocument();
});

it('allows the participant to retry after the Runner is unavailable', async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(json(practiceWorkspace))
    .mockResolvedValueOnce(json({ code: 'RUNNER_UNAVAILABLE' }, 503))
    .mockResolvedValueOnce(json(accepted));
  await openPractice(fetch);
  fireEvent.click(screen.getByRole('button', { name: 'Run' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Serwer testów jest chwilowo niedostępny.',
  );
  fireEvent.click(screen.getByRole('button', { name: 'Run' }));
  expect(await screen.findByText('2 testy zaliczone')).toBeVisible();
  await waitFor(() =>
    expect(screen.queryByRole('alert')).not.toBeInTheDocument(),
  );
});

it('preserves both editable buffers while opening and leaving a read-only file', async () => {
  await openPractice();
  // A task opened to be solved: the editor is told to keep the caret waiting in the code.
  expect(screen.getByRole('textbox')).toHaveAttribute('data-caret-waits');
  fireEvent.change(screen.getByRole('textbox'), {
    target: { value: 'updated solution' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'src/Accumulator.java' }));
  fireEvent.change(screen.getByRole('textbox'), {
    target: { value: 'updated helper' },
  });
  fireEvent.click(screen.getByRole('button', { name: /Example\.java/ }));
  expect(screen.getByRole('textbox')).toHaveAttribute('readonly');
  fireEvent.click(screen.getByRole('tab', { name: 'Solution.java' }));
  expect(screen.getByRole('textbox')).toHaveValue('updated solution');
  fireEvent.click(screen.getByRole('tab', { name: 'Accumulator.java' }));
  expect(screen.getByRole('textbox')).toHaveValue('updated helper');
});

it('hides the task description and the project panel and remembers it', async () => {
  await openPractice();
  fireEvent.click(screen.getByRole('button', { name: 'Ukryj treść zadania' }));
  const brief = screen.getByRole('region', { name: 'Treść zadania' });
  expect(brief).toHaveAttribute('data-collapsed');
  expect(
    screen.queryByRole('heading', { name: 'Treść zadania' }),
  ).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Ukryj panel Projekt' }));
  expect(
    screen.queryByRole('navigation', { name: 'Pliki projektu' }),
  ).not.toBeInTheDocument();
  // The code stays where it was.
  expect(
    screen.getByRole('textbox', { name: 'src/Solution.java' }),
  ).toBeInTheDocument();
  expect(
    JSON.parse(localStorage.getItem('codelobby.workspace.layout')!),
  ).toEqual(
    expect.objectContaining({ briefCollapsed: true, treeCollapsed: true }),
  );

  // The small squares in the corners show them again.
  fireEvent.click(screen.getByRole('button', { name: 'Pokaż panel Projekt' }));
  fireEvent.click(screen.getByRole('button', { name: 'Pokaż treść zadania' }));
  expect(
    screen.getByRole('navigation', { name: 'Pliki projektu' }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole('heading', { name: 'Treść zadania' }),
  ).toBeInTheDocument();
});

it('resizes the project panel from its edge and keeps the width', async () => {
  await openPractice();
  const edge = screen.getByRole('separator', {
    name: 'Szerokość panelu Projekt',
  });
  fireEvent.keyDown(edge, { key: 'End' });
  expect(
    JSON.parse(localStorage.getItem('codelobby.workspace.layout')!),
  ).toEqual(expect.objectContaining({ treeWidth: 400 }));
  expect(
    screen
      .getByRole('region', { name: 'Edytor zadania' })
      .style.getPropertyValue('--workspace-tree-width'),
  ).toBe('min(400px, 50%)');
  // A double click brings back the default width.
  fireEvent.doubleClick(edge);
  expect(
    screen
      .getByRole('region', { name: 'Edytor zadania' })
      .style.getPropertyValue('--workspace-tree-width'),
  ).toBe('');
});

it('maps case names by ID and displays numeric zero while omitting null diagnostics', () => {
  render(
    <RunResults
      tests={tests}
      stale={false}
      outcome={{
        kind: 'result',
        result: {
          status: 'WRONG_ANSWER',
          passedTests: 0,
          totalTests: 2,
          compileOutput: null,
          testResults: [
            {
              testId: 'empty',
              status: 'WRONG_ANSWER',
              input: null,
              expectedOutput: 0,
              actualOutput: 2,
            },
            {
              testId: 'positive',
              status: 'NOT_RUN',
              input: null,
              expectedOutput: null,
              actualOutput: null,
            },
          ],
        },
      }}
    />,
  );
  const wrongTest = screen.getByText('Pusta tablica').closest('p')!;
  const skippedTest = screen.getByText('Liczby dodatnie').closest('p')!;
  expect(within(wrongTest).getByText('Błąd')).toBeVisible();
  expect(within(skippedTest).getByText('Nie uruchomiono')).toBeVisible();
  // ↑ and ↓ step through the failed tests; a test that did not run is no problem.
  expect(wrongTest).toHaveAttribute('data-problem');
  expect(skippedTest).not.toHaveAttribute('data-problem');
  // Printed like IntelliJ's console: "Expected :…" over "Actual   :…" under the test.
  expect(screen.getByText('0', { exact: true })).toBeVisible();
  expect(screen.getByText(/^Oczekiwano/).closest('p')).toHaveTextContent(
    'Oczekiwano :0',
  );
  expect(screen.getByText(/^Otrzymano/).closest('p')).toHaveTextContent(
    'Otrzymano :2',
  );
  expect(screen.queryByText(/Wejście/)).not.toBeInTheDocument();
  expect(screen.getByText('Proces zakończony kodem wyjścia 1')).toBeVisible();
  // A test that did not run needs no more words under it.
  expect(screen.queryByText(/Szczegóły diagnostyczne/)).toBeNull();
});

it('shows what the compiler said, and what the program printed and threw', () => {
  const show = (
    status: string,
    compileOutput: string | null,
    test: object = {},
  ) =>
    render(
      <RunResults
        tests={tests}
        stale={false}
        outcome={{
          kind: 'result',
          result: {
            status,
            passedTests: 0,
            totalTests: 1,
            compileOutput,
            testResults: [
              {
                testId: 'empty',
                status: compileOutput ? 'NOT_RUN' : status,
                input: null,
                expectedOutput: null,
                actualOutput: null,
                ...test,
              },
            ],
          },
        }}
      />,
    );

  const refused = show(
    'COMPILATION_ERROR',
    'src/Solution.java:3: error: missing return statement',
  );
  expect(screen.getByText(/missing return statement/)).toBeVisible();
  refused.unmount();

  const thrown = show('RUNTIME_ERROR', null, {
    stdout: 'n = 5',
    stderr: 'java.lang.ArithmeticException: / by zero',
  });
  expect(screen.getByText('n = 5')).toBeVisible();
  expect(screen.getByText(/ArithmeticException/)).toHaveClass(
    'run-line--error',
  );
  expect(screen.queryByText(/Szczegóły diagnostyczne/)).toBeNull();
  thrown.unmount();

  show('RUNTIME_ERROR', null);
  expect(
    screen.getByText('Szczegóły diagnostyczne są niedostępne.'),
  ).toBeVisible();
});

it.each([
  ['ACCEPTED', 2, '2 testy zaliczone'],
  ['WRONG_ANSWER', 1, '1 test niezaliczony, 1 zaliczony'],
  ['COMPILATION_ERROR', 0, 'Błąd kompilacji'],
  ['TIME_LIMIT_EXCEEDED', 0, 'Przekroczony limit czasu'],
] as const)(
  'shows the %s result in the status line',
  (status, passedTests, state) => {
    const { container } = render(
      <RunStatus status={status} passed={passedTests} total={2} />,
    );
    expect(container).toHaveTextContent(state);
    expect(container).toHaveTextContent('2 testy łącznie');
  },
);

it.each([
  ['TIME_LIMIT_EXCEEDED', 'Limit to 4 s na wszystkie testy razem.'],
  ['TIME_LIMIT_EXCEEDED', 'Limit to 8 s na wszystkie testy razem.', 8000],
  ['MEMORY_LIMIT_EXCEEDED', 'Limit to 128 MB pamięci.'],
  ['RUNTIME_ERROR', undefined],
])(
  'says which limit a run went over, if it did (%s)',
  (status, words, limit?: number) => {
    render(
      <RunResults
        cpuLimitMs={limit}
        tests={[{ id: 'a', title: 'a' }]}
        stale={false}
        outcome={{
          kind: 'result',
          result: {
            status,
            passedTests: 0,
            totalTests: 1,
            compileOutput: null,
            testResults: [
              {
                testId: 'a',
                status,
                input: null,
                expectedOutput: null,
                actualOutput: null,
              },
            ],
          },
        }}
      />,
    );
    if (words) expect(screen.getByText(words)).toBeVisible();
    else expect(screen.queryByText(/^Limit to/)).toBeNull();
  },
);

it('counts tests in Polish', () => {
  expect(
    [1, 2, 4, 5, 12, 22, 25].map((count) =>
      polish(count, 'test', 'testy', 'testów'),
    ),
  ).toEqual(['test', 'testy', 'testy', 'testów', 'testów', 'testy', 'testów']);
});

it.each([true, false])(
  'only suggests retry when marked retryable (%s)',
  (retryable) => {
    render(
      <RunResults
        outcome={{
          kind: 'error',
          code: 'TEST_ERROR',
          message: 'Nie udało się uruchomić testów.',
          retryable,
        }}
        tests={tests}
        stale={false}
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Nie udało się uruchomić testów.',
    );
    const retry = screen.queryByText('Możesz ponowić próbę ręcznie.');
    if (retryable) expect(retry).toBeVisible();
    else expect(retry).not.toBeInTheDocument();
  },
);
