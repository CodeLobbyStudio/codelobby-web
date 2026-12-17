import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Workspace } from '../src/features/lobby/lobbyApi';
import { RunWorkspacePage } from '../src/features/workspace/RunWorkspacePage';
import type { RunSnapshot } from '../src/features/workspace/runTypes';
import { ApiError } from '../src/shared/api/http';

vi.mock('../src/features/auth/session', async (original) => ({
  ...(await original<object>()),
  useSession: () => ({ status: 'authenticated', user: { id: 7 } }),
}));

vi.mock('../src/features/workspace/JavaEditor', () => ({
  JavaEditor: ({
    file,
    files,
    onChange,
  }: {
    file?: { path: string };
    files: { path: string; content: string }[];
    onChange: (path: string, content: string) => void;
  }) =>
    file && (
      <textarea
        aria-label={file.path}
        defaultValue={files.find(({ path }) => path === file.path)?.content}
        onChange={(event) => onChange(file.path, event.target.value)}
      />
    ),
}));

const path = 'src/Solution.java';
/** The words on the page, not the same ones kept for screen readers. */
const seen = { ignore: '.sr-only' };
/** What a screen reader is told about the saving. */
const heard = () =>
  document.querySelector('.workspace-code-side > .sr-only[role="status"]')
    ?.textContent;

/** The server's side of a task: one text, its version, and the refusal of a save made from another. */
function server(text = 'start', revision = 0) {
  const state = {
    text,
    revision,
    /** What the next saves meet: the answer lost on the way back, or no connection at all. */
    trouble: [] as ('answer lost' | 'offline' | 'no answer yet')[],
    saves: 0,
  };
  const task = (): Workspace => ({
    taskVersionId: 'v1',
    title: 'Zadanie',
    description: 'Treść',
    files: [{ path, role: 'EDITABLE', content: state.text }],
    canSubmit: true,
    canRun: false,
    draftRevision: state.revision,
    tests: [],
  });
  return {
    state,
    load: vi.fn(async () => task()),
    save: vi.fn(async (snapshot: RunSnapshot, from: number) => {
      state.saves++;
      const trouble = state.trouble.shift();
      if (trouble === 'offline') throw new ApiError('NETWORK_ERROR');
      if (from !== state.revision)
        throw new ApiError('DRAFT_VERSION_MISMATCH', 409);
      state.text = snapshot.files[0]!.content;
      state.revision++;
      if (trouble === 'answer lost') throw new ApiError('NETWORK_ERROR');
      if (trouble === 'no answer yet') return new Promise<number>(() => {});
      return state.revision;
    }),
    submit: vi.fn(async () => undefined),
  };
}

function open(backend: ReturnType<typeof server>) {
  return render(
    <MemoryRouter>
      <RunWorkspacePage
        scope={[17, 8]}
        load={backend.load}
        execute={vi.fn()}
        submit={backend.submit}
        saveDraft={backend.save}
        reread={backend.load}
        exit={{ to: '/lobbies/17', label: 'Wyjdź do lobby', confirm: true }}
      />
    </MemoryRouter>,
  );
}

async function write(text: string) {
  const code = await screen.findByRole<HTMLTextAreaElement>('textbox', {
    name: path,
  });
  fireEvent.change(code, { target: { value: text } });
}

const code = () =>
  screen.findByRole<HTMLTextAreaElement>('textbox', { name: path });

beforeEach(() => sessionStorage.clear());
afterEach(() => vi.restoreAllMocks());

it('goes on saving by itself after the answer to one save was lost', async () => {
  const backend = server();
  backend.state.trouble = ['answer lost'];
  open(backend);

  await write('first');
  await waitFor(() => expect(backend.state.text).toBe('first'));
  await write('first and more');

  // The refusal that follows is of our own save: no question, and the rest is stored too.
  await waitFor(() => expect(backend.state.text).toBe('first and more'), {
    timeout: 5000,
  });
  expect(await screen.findByText('Kod zapisany')).toBeInTheDocument();
  expect(screen.queryByText(/inną wersję tego kodu/)).toBeNull();
}, 10_000);

it('asks which text stays when another window saved a different one', async () => {
  const backend = server();
  open(backend);
  await code();
  backend.state.text = 'from the other window';
  backend.state.revision = 3;

  await write('mine');

  expect(
    await screen.findByText(/W innym oknie zapisano inną wersję tego kodu/),
  ).toBeVisible();
  expect(screen.getByText('Kod się nie zapisuje', seen)).toBeInTheDocument();
  // Neither is written over before the answer.
  expect(backend.state.text).toBe('from the other window');

  await userEvent.click(
    screen.getByRole('button', { name: 'Zostaw tę z tego okna' }),
  );
  await waitFor(() => expect(backend.state.text).toBe('mine'));
  expect(screen.queryByText(/inną wersję tego kodu/)).toBeNull();
  expect(await code()).toHaveValue('mine');
}, 10_000);

it('takes the text of the other window when that one is chosen', async () => {
  const backend = server();
  open(backend);
  await code();
  backend.state.text = 'from the other window';
  backend.state.revision = 3;
  await write('mine');

  await userEvent.click(
    await screen.findByRole('button', { name: 'Wczytaj tamtą' }),
  );

  expect(await code()).toHaveValue('from the other window');
  expect(screen.queryByText(/inną wersję tego kodu/)).toBeNull();
  // And it can be written in: saved from the version just taken.
  await write('from the other window, changed');
  await waitFor(() =>
    expect(backend.state.text).toBe('from the other window, changed'),
  );
}, 10_000);

it('brings back what was typed and never saved when the page is loaded again', async () => {
  const backend = server('start', 2);
  backend.state.trouble = Array.from({ length: 20 }, () => 'offline' as const);
  open(backend);
  await write('typed without a connection');
  expect(
    await screen.findByText('Problem z zapisem. Ponawiamy.', seen),
  ).toBeInTheDocument();
  expect(backend.state.text).toBe('start');

  cleanup();
  backend.state.trouble = [];
  open(backend);

  expect(await code()).toHaveValue('typed without a connection');
  await waitFor(() =>
    expect(backend.state.text).toBe('typed without a connection'),
  );
  // Safe on the server: nothing is left in the tab.
  await waitFor(() => expect(sessionStorage).toHaveLength(0));
}, 10_000);

it('knows its own save again after the page is loaded anew', async () => {
  const backend = server('start', 2);
  backend.state.trouble = [
    'answer lost',
    ...Array.from({ length: 20 }, () => 'offline' as const),
  ];
  open(backend);
  await write('stored, answer lost');
  await waitFor(() => expect(backend.state.text).toBe('stored, answer lost'));
  await write('stored, answer lost, and more');
  await new Promise((go) => setTimeout(go, 500));

  cleanup();
  backend.state.trouble = [];
  open(backend);

  expect(await code()).toHaveValue('stored, answer lost, and more');
  expect(screen.queryByText(/inną wersję tego kodu/)).toBeNull();
  await waitFor(() =>
    expect(backend.state.text).toBe('stored, answer lost, and more'),
  );
}, 10_000);

it('says that the task is handed in already, and stops saving', async () => {
  const backend = server();
  backend.save.mockRejectedValue(new ApiError('TASK_ALREADY_SUBMITTED', 409));
  open(backend);
  await write('too late');

  expect(
    await screen.findByText('Rozwiązanie jest już oddane', seen),
  ).toBeInTheDocument();
  await new Promise((go) => setTimeout(go, 600));
  expect(backend.save).toHaveBeenCalledOnce();
}, 10_000);

/** Another window wrote and saved its own text. */
function otherWindow(backend: ReturnType<typeof server>, text: string) {
  backend.state.text = text;
  backend.state.revision += 3;
}

it('asks again, however often the page is loaded, until the question is answered', async () => {
  const backend = server();
  backend.state.trouble = Array.from({ length: 20 }, () => 'offline' as const);
  open(backend);
  await write('mine');
  await screen.findByText('Problem z zapisem. Ponawiamy.', seen);
  cleanup();
  backend.state.trouble = [];
  otherWindow(backend, 'newer, from the other window');

  for (let time = 0; time < 3; time++) {
    open(backend);
    expect(
      await screen.findByText(/W innym oknie zapisano inną wersję tego kodu/),
    ).toBeVisible();
    expect(await code()).toHaveValue('mine');
    await new Promise((go) => setTimeout(go, 700));
    cleanup();
  }
  // Never saved over without an answer.
  expect(backend.state.text).toBe('newer, from the other window');
}, 10_000);

it('knows a save that was still on its way when the page was loaded again', async () => {
  const backend = server();
  backend.state.trouble = ['no answer yet'];
  open(backend);
  await write('first');
  await waitFor(() => expect(backend.state.text).toBe('first'));
  await write('first and more');
  cleanup();

  open(backend);
  expect(await code()).toHaveValue('first and more');
  expect(screen.queryByText(/inną wersję tego kodu/)).toBeNull();
  await waitFor(() => expect(backend.state.text).toBe('first and more'));
}, 10_000);

it('takes the other text as it is when it is chosen, not as it was when asked', async () => {
  const backend = server();
  open(backend);
  await code();
  otherWindow(backend, 'other');
  await write('mine');
  await screen.findByRole('button', { name: 'Wczytaj tamtą' });
  // The other window goes on meanwhile.
  otherWindow(backend, 'other, ten minutes later');

  await userEvent.click(screen.getByRole('button', { name: 'Wczytaj tamtą' }));

  await waitFor(async () =>
    expect(await code()).toHaveValue('other, ten minutes later'),
  );
}, 10_000);

it('keeps the question when the other text cannot be read', async () => {
  const backend = server();
  open(backend);
  await code();
  otherWindow(backend, 'other');
  await write('mine');
  const take = await screen.findByRole('button', { name: 'Wczytaj tamtą' });
  backend.load.mockRejectedValueOnce(new ApiError('NETWORK_ERROR'));
  await userEvent.click(take);

  expect(
    await screen.findByText(/Nie można połączyć się z serwerem/),
  ).toBeInTheDocument();
  expect(await code()).toHaveValue('mine');
  expect(screen.getByRole('button', { name: 'Wczytaj tamtą' })).toBeEnabled();
}, 10_000);

it('asks before an old text is handed in over a newer one', async () => {
  const backend = server();
  open(backend);
  await code();
  otherWindow(backend, 'newer');

  await userEvent.click(
    await screen.findByRole('button', { name: /Oddaj rozwiązanie/ }),
  );
  await userEvent.click(
    within(
      screen.getByRole('dialog', { name: 'Oddać rozwiązanie?' }),
    ).getByRole('button', { name: 'Oddaj rozwiązanie' }),
  );

  expect(
    await screen.findByText(/Wróć do edytora i wybierz, która zostaje/),
  ).toBeInTheDocument();
  expect(backend.submit).not.toHaveBeenCalled();
  expect(
    screen.getByRole('button', { name: 'Zostaw tę z tego okna', hidden: true }),
  ).toBeInTheDocument();
}, 10_000);

it('says that the code is too large, and saves again once it is not', async () => {
  const backend = server();
  const save = backend.save.getMockImplementation()!;
  backend.save.mockImplementation(async (snapshot, from) => {
    if (snapshot.files[0]!.content.length > 256 * 1024)
      throw new ApiError('INVALID_REQUEST_BODY', 400);
    return save(snapshot, from);
  });
  open(backend);
  expect(await screen.findByText('Kod zapisany')).toBeInTheDocument();
  expect(heard()).toBe('');
  await write('x'.repeat(256 * 1024 + 1));
  expect(
    await screen.findByText(
      'Plik ma ponad 256 KiB: kod się nie zapisuje',
      seen,
    ),
  ).toBeInTheDocument();
  expect(heard()).toBe('Plik ma ponad 256 KiB: kod się nie zapisuje');
  await new Promise((go) => setTimeout(go, 3300));
  // Not sent over and over: only another text can be saved.
  expect(backend.save).toHaveBeenCalledOnce();

  await write('short');
  await waitFor(() => expect(backend.state.text).toBe('short'));
  expect(await screen.findByText('Kod zapisany')).toBeInTheDocument();
}, 10_000);

it('keeps the last words also when the page is left without a link', async () => {
  const backend = server();
  open(backend);
  await write('typed a moment before going back');
  cleanup();
  await waitFor(() =>
    expect(backend.state.text).toBe('typed a moment before going back'),
  );
  expect(sessionStorage).toHaveLength(0);
}, 10_000);

const wait = (ms: number) => new Promise((go) => setTimeout(go, ms));
/** Whether the browser would ask before the tab is closed. */
const asksBeforeClosing = () =>
  !window.dispatchEvent(new Event('beforeunload', { cancelable: true }));

it('saves the old text again when the change after it was undone and its answer lost', async () => {
  const backend = server();
  backend.state.trouble = ['answer lost'];
  open(backend);
  await write('a change');
  await waitFor(() => expect(backend.state.text).toBe('a change'));
  await write('start');

  await waitFor(() => expect(backend.state.text).toBe('start'), {
    timeout: 5000,
  });
  expect(await screen.findByText('Kod zapisany')).toBeInTheDocument();
  expect(screen.queryByText(/inną wersję tego kodu/)).toBeNull();
}, 10_000);

it('saves the undone change also when the page was loaded again meanwhile', async () => {
  const backend = server();
  backend.state.trouble = ['no answer yet'];
  open(backend);
  await write('a change');
  await waitFor(() => expect(backend.state.text).toBe('a change'));
  await write('start');
  cleanup();

  open(backend);
  expect(await code()).toHaveValue('start');
  await waitFor(() => expect(backend.state.text).toBe('start'));
  expect(screen.queryByText(/inną wersję tego kodu/)).toBeNull();
}, 10_000);

it('has no trouble left once a text that was too large is undone', async () => {
  const backend = server();
  backend.save.mockRejectedValueOnce(new ApiError('VALIDATION_ERROR', 400));
  open(backend);
  await write('x'.repeat(256 * 1024 + 1));
  await screen.findByText('Plik ma ponad 256 KiB: kod się nie zapisuje', seen);
  await write('start');

  expect(await screen.findByText('Kod zapisany')).toBeInTheDocument();
  await wait(600);
  expect(backend.save).toHaveBeenCalledOnce();
  expect(sessionStorage).toHaveLength(0);
}, 10_000);

it('tries again while the person types on, not only once they stop', async () => {
  const backend = server();
  backend.state.trouble = ['offline'];
  open(backend);
  await write('text 0');
  await screen.findByText('Problem z zapisem. Ponawiamy.', seen);
  // Never a pause as long as the wait after a failure.
  for (let time = 1; time <= 8 && backend.state.text === 'start'; time++) {
    await write(`text ${time}`);
    await wait(500);
  }
  expect(backend.state.text).toMatch(/^text \d$/);
}, 10_000);

it('does not say that the code is saved when somebody leaves before it is', async () => {
  const backend = server();
  let answer = () => {};
  backend.save.mockImplementationOnce(async (snapshot) => {
    await new Promise<void>((go) => {
      answer = go;
    });
    backend.state.text = snapshot.files[0]!.content;
    return ++backend.state.revision;
  });
  open(backend);
  await write('on its way');
  await waitFor(() => expect(backend.save).toHaveBeenCalledOnce());
  await userEvent.click(screen.getByRole('button', { name: /Wyjdź do lobby/ }));

  expect(
    screen.getByText(/Ostatnie zmiany nie są jeszcze zapisane na serwerze/),
  ).toBeInTheDocument();
  answer();
  expect(
    await screen.findByText(/Kod zostaje zapisany, więc możesz tu wrócić/),
  ).toBeInTheDocument();
}, 10_000);

it('tries once more on leaving when the save on its way fails', async () => {
  const backend = server();
  let fail = () => {};
  backend.save.mockImplementationOnce(
    () =>
      new Promise((_, refuse) => {
        fail = () => refuse(new ApiError('NETWORK_ERROR'));
      }),
  );
  open(backend);
  await write('first');
  await waitFor(() => expect(backend.save).toHaveBeenCalledOnce());
  await write('first and the last words');
  cleanup();
  fail();

  await waitFor(() =>
    expect(backend.state.text).toBe('first and the last words'),
  );
  await waitFor(() => expect(sessionStorage).toHaveLength(0));
}, 10_000);

it('has the browser ask before the tab is closed only when text would be lost', async () => {
  const backend = server();
  open(backend);
  await code();
  expect(asksBeforeClosing()).toBe(false);
  backend.state.trouble = ['offline'];
  await write('not saved');
  await screen.findByText('Problem z zapisem. Ponawiamy.', seen);
  // The page listens from just after the words are shown.
  await waitFor(() => expect(asksBeforeClosing()).toBe(true));

  await waitFor(() => expect(backend.state.text).toBe('not saved'), {
    timeout: 5000,
  });
  await screen.findByText('Kod zapisany');
  expect(asksBeforeClosing()).toBe(false);

  otherWindow(backend, 'other');
  await write('mine');
  await screen.findByRole('button', { name: 'Wczytaj tamtą' });
  expect(asksBeforeClosing()).toBe(true);
}, 10_000);

it('takes a late answer from before the last save for no news', async () => {
  const backend = server();
  open(backend);
  await code();
  // Asked before the hand-in, answered with what was there before the save that came between.
  const old = await backend.load();
  backend.load.mockImplementationOnce(async () => {
    await waitFor(() => expect(backend.state.text).toBe('mine'));
    await screen.findByText('Kod zapisany');
    return old;
  });
  await write('mine');
  await userEvent.click(
    screen.getByRole('button', { name: /Oddaj rozwiązanie/ }),
  );
  await userEvent.click(
    within(
      screen.getByRole('dialog', { name: 'Oddać rozwiązanie?' }),
    ).getByRole('button', { name: 'Oddaj rozwiązanie' }),
  );

  await waitFor(() => expect(backend.submit).toHaveBeenCalledOnce());
  expect(screen.queryByText(/inną wersję tego kodu/)).toBeNull();
}, 10_000);

it('does not ask when the task was read before the last save of the same tab', async () => {
  const backend = server();
  const old = await backend.load();
  backend.state.trouble = [undefined, 'offline', 'offline'] as never;
  open(backend);
  await write('saved');
  await screen.findByText('Kod zapisany');
  await write('saved, and more');
  await screen.findByText('Problem z zapisem. Ponawiamy.', seen);
  cleanup();
  await wait(50);

  backend.load.mockResolvedValueOnce(old);
  open(backend);
  expect(await code()).toHaveValue('saved, and more');
  await waitFor(() => expect(backend.state.text).toBe('saved, and more'));
  expect(screen.queryByText(/inną wersję tego kodu/)).toBeNull();
}, 10_000);

it('says what went wrong with a hand-in only until the question is asked anew', async () => {
  const backend = server();
  backend.submit.mockRejectedValueOnce(new ApiError('NETWORK_ERROR'));
  open(backend);
  await code();
  const handIn = screen.getByRole('button', { name: /Oddaj rozwiązanie/ });
  await userEvent.click(handIn);
  const dialog = screen.getByRole('dialog', { name: 'Oddać rozwiązanie?' });
  await userEvent.click(
    within(dialog).getByRole('button', { name: 'Oddaj rozwiązanie' }),
  );
  expect(await within(dialog).findByRole('alert')).toHaveTextContent(
    /Nie można połączyć się z serwerem/,
  );
  await userEvent.click(
    within(dialog).getByRole('button', { name: 'Wróć do edytora' }),
  );
  await userEvent.click(handIn);
  expect(within(dialog).queryByRole('alert')).toBeNull();
}, 10_000);

it('hands in once the run before it has let go of the server', async () => {
  const backend = server();
  backend.submit.mockRejectedValueOnce(
    new ApiError('RATE_LIMIT_EXCEEDED', 429, undefined, 1000),
  );
  open(backend);
  await code();
  await userEvent.click(
    screen.getByRole('button', { name: /Oddaj rozwiązanie/ }),
  );
  const dialog = screen.getByRole('dialog', { name: 'Oddać rozwiązanie?' });
  await userEvent.click(
    within(dialog).getByRole('button', { name: 'Oddaj rozwiązanie' }),
  );
  await waitFor(() => expect(backend.submit).toHaveBeenCalledTimes(2), {
    timeout: 4000,
  });
  expect(screen.queryByText(/Za dużo prób/)).toBeNull();
}, 10_000);
