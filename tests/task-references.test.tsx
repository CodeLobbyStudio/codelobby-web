import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { session } from '../src/features/auth/session';
import CreateLobbyPage from '../src/features/lobby/CreateLobbyPage';
import {
  defaultReferenceDrafts,
  isReferenceFilled,
  referenceDrafts,
  referencesForSave,
  type ReferenceDraft,
} from '../src/features/lobby/referenceDrafts';
import { referenceTitle } from '../src/features/lobby/lobbyApi';
import type { ProjectFile } from '../src/features/lobby/TaskProjectEditor';
import { TaskReferences } from '../src/features/lobby/TaskReferences';
import { loadJavaEditor } from '../src/features/workspace/javaEditorAhead';

// The wizard is drawn without waiting for the code editor: here its code is there from the start.
beforeAll(() => loadJavaEditor());

vi.mock('../src/features/workspace/JavaEditor', () => ({
  JavaEditor: ({
    file,
    files,
    content,
    onChange,
  }: {
    file?: { path: string };
    files?: { path: string; content: string }[];
    content?: string;
    onChange: (path: string, content: string) => void;
  }) =>
    file && (
      <textarea
        aria-label={file.path}
        value={
          files?.find(({ path }) => path === file.path)?.content ?? content
        }
        onChange={(event) => onChange(file.path, event.target.value)}
      />
    ),
}));

const files: ProjectFile[] = [
  { key: 3, path: 'src/Solution.java', type: 'EDITABLE', content: 'starter' },
  { key: 4, path: 'src/Helpers.java', type: 'READ_ONLY', content: 'helper' },
];

/** A task's three references as an author may have them: slow, medium (the anchor), fast. */
const three = (): ReferenceDraft[] => [
  { id: 0, label: 'Słaby', anchor: false, files: {} },
  { id: 1, label: 'Średni', anchor: true, files: {} },
  { id: 2, label: 'Szybki', anchor: false, files: {} },
];

describe('reference drafts', () => {
  it('starts with none: references are optional and added on request', () => {
    expect(defaultReferenceDrafts()).toEqual([]);
    expect(referenceDrafts([], files)).toEqual([]);
    expect(referencesForSave([], files)).toEqual({ references: [] });
  });

  it('saves only filled references, each with every editable file', () => {
    const [slow, medium, good] = three();
    expect(isReferenceFilled(slow!, files)).toBe(false);
    expect(
      isReferenceFilled({ ...slow!, files: { 3: 'starter' } }, files),
    ).toBe(false);

    expect(referencesForSave([slow!, medium!, good!], files)).toEqual({
      references: [],
    });
    expect(
      referencesForSave(
        [
          { ...slow!, files: { 3: 'slow' } },
          { ...medium!, label: ' ', files: { 3: 'medium' } },
          good!,
        ],
        files,
      ),
    ).toEqual({
      references: [
        {
          label: 'Słaby',
          anchor: false,
          files: [{ path: 'src/Solution.java', content: 'slow' }],
        },
        {
          label: 'Wzorzec 2',
          anchor: true,
          files: [{ path: 'src/Solution.java', content: 'medium' }],
        },
      ],
    });
  });

  it('asks for the anchor when only other references are filled', () => {
    const [slow, medium] = three();
    expect(
      referencesForSave([{ ...slow!, files: { 3: 'slow' } }, medium!], files),
    ).toEqual({
      error:
        'Uzupełnij „Wzorzec 2 · Średni”, który jest punktem odniesienia, albo oznacz tak inny wzorzec.',
    });
  });

  it('numbers an unnamed reference among the saved ones, and anew after it is read back', () => {
    const [empty, written] = three();
    // The empty first row is left out: the only saved one is „Wzorzec 1”, not „Wzorzec 2”.
    expect(
      referencesForSave(
        [empty!, { ...written!, label: '', files: { 3: 'code' } }],
        files,
      ),
    ).toEqual({
      references: [
        {
          label: 'Wzorzec 1',
          anchor: true,
          files: [{ path: 'src/Solution.java', content: 'code' }],
        },
      ],
    });
    // Read back, the number is not a name the author typed.
    expect(
      referenceDrafts(
        [
          { label: 'Wolny', anchor: false, files: [] },
          { label: 'Wzorzec 2', anchor: true, files: [] },
        ],
        files,
      ).map(({ label }) => label),
    ).toEqual(['Wolny', '']);
    // And results say it as it is, not „Wzorzec „Wzorzec 1””.
    expect(referenceTitle('Wzorzec 1')).toBe('Wzorzec 1');
    expect(referenceTitle('Binarnie')).toBe('Wzorzec „Binarnie”');
  });

  it('reads saved references back onto the project files', () => {
    expect(
      referenceDrafts(
        [
          {
            label: 'Jedyny',
            anchor: true,
            files: [{ path: 'src/Solution.java', content: 'only' }],
          },
        ],
        files,
      ),
    ).toEqual([{ id: 0, label: 'Jedyny', anchor: true, files: { 3: 'only' } }]);
  });

  it('follows the starter code in the files a saved reference did not change', () => {
    const two: ProjectFile[] = [
      ...files,
      { key: 5, path: 'src/Node.java', type: 'EDITABLE', content: 'node' },
    ];
    const [draft] = referenceDrafts(
      [
        {
          label: 'Jedyny',
          anchor: true,
          files: [
            { path: 'src/Solution.java', content: 'only' },
            { path: 'src/Node.java', content: 'node' },
          ],
        },
      ],
      two,
    );
    const corrected = two.map((file) =>
      file.key === 5 ? { ...file, content: 'node, corrected' } : file,
    );
    expect(referencesForSave([draft!], corrected)).toMatchObject({
      references: [
        {
          files: [
            { path: 'src/Solution.java', content: 'only' },
            { path: 'src/Node.java', content: 'node, corrected' },
          ],
        },
      ],
    });
  });
});

describe('references in the task creator', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  async function renderCreator(example = true) {
    vi.spyOn(session, 'getAccessToken').mockReturnValue('author-token');
    const fetch = vi.fn(
      async () =>
        new Response(JSON.stringify({ id: 9 }), {
          status: 201,
          headers: { 'Content-Type': 'application/json' },
        }),
    );
    vi.stubGlobal('fetch', fetch);
    render(
      <MemoryRouter>
        <CreateLobbyPage mode="task" example={example} />
      </MemoryRouter>,
    );
    const user = userEvent.setup();
    await openStep(user, 'Testy i ranking');
    return { user, fetch };
  }

  /** „Nowe zadanie” is the wizard: a step opens from the step bar, by its name. */
  async function openStep(
    user: ReturnType<typeof userEvent.setup>,
    name: string,
  ) {
    await user.click(
      screen.getByRole('button', { name: new RegExp(`^Krok \\d+: ${name}`) }),
    );
  }

  /** The last step's button: the task is saved. */
  async function save(user: ReturnType<typeof userEvent.setup>) {
    await openStep(user, 'Przegląd');
    await user.click(screen.getByRole('button', { name: 'Utwórz zadanie' }));
  }

  function reference(number: number) {
    const toggle = screen.getByRole('button', {
      name: new RegExp(`^Wzorzec ${number}[ ,]`),
    });
    return { toggle, item: toggle.closest<HTMLElement>('[role="listitem"]')! };
  }

  /** „Dodaj wzorzec”: the new row comes in first, then opens. */
  async function add(user: ReturnType<typeof userEvent.setup>, number: number) {
    await user.click(screen.getByRole('button', { name: 'Dodaj wzorzec' }));
    await waitFor(() =>
      expect(reference(number).toggle).toHaveAttribute('aria-expanded', 'true'),
    );
  }

  const references = () =>
    screen.getByRole('region', { name: /^Wzorce do rankingu szybkości/ });

  it('shows no reference until one is added, the first being the anchor', async () => {
    const { user, fetch } = await renderCreator();

    // Optional: a line on what they are for and the button, no empty rows to fill in.
    expect(
      within(references()).getByText(/Bez wzorca ranking pominie to zadanie/),
    ).toBeVisible();
    expect(screen.queryByRole('button', { name: /^Wzorzec \d/ })).toBeNull();
    expect(screen.getByRole('button', { name: 'Dodaj wzorzec' })).toBeEnabled();

    await add(user, 1);
    await user.type(
      screen.getByRole('textbox', { name: 'Nazwa wzorca 1' }),
      'Średni',
    );
    // Its editor comes once the opening is over.
    const editor = await within(reference(1).item).findByRole('textbox', {
      name: 'src/Solution.java',
    });
    await user.clear(editor);
    await user.type(editor, 'class Solution {{}');
    expect(reference(1).toggle).toHaveAccessibleName(/uzupełniony$/);
    // The only one is the anchor anyway: nothing to choose, so nothing says it.
    expect(reference(1).toggle).not.toHaveAccessibleName(/punkt odniesienia/);
    expect(
      screen.queryByRole('button', { name: /unkt odniesienia/ }),
    ).toBeNull();

    await add(user, 2);
    expect(reference(2).toggle).toHaveAccessibleName(/pusty$/);
    expect(reference(1).toggle).toHaveAccessibleName(/punkt odniesienia/);
    // The second one can be made the anchor; the first says it is.
    expect(
      screen.getByRole('button', { name: 'Ustaw jako punkt odniesienia' }),
    ).toBeEnabled();

    await save(user);

    const body = JSON.parse(
      (fetch.mock.calls as unknown as [string, RequestInit][])[0]![1]
        .body as string,
    );
    expect(body.languages[0].javaReferences).toEqual([
      {
        label: 'Średni',
        anchor: true,
        files: [{ path: 'src/Solution.java', content: 'class Solution {}' }],
      },
    ]);
  });

  it('asks for the anchor under the references and keeps at most three', async () => {
    const { user, fetch } = await renderCreator();

    // The first one (the anchor) stays empty, the second one is written.
    await add(user, 1);
    await add(user, 2);
    const editor = await within(reference(2).item).findByRole('textbox', {
      name: 'src/Solution.java',
    });
    await user.type(editor, ' // wolny');
    // Saving goes back to this step and says what is missing.
    await save(user);

    expect(fetch).not.toHaveBeenCalled();
    expect(
      screen.getByRole('heading', { name: 'Sprawdź testy i ranking' }),
    ).toBeInTheDocument();
    // Once, where the references are (not also above the step), and it has the focus.
    const problem = screen.getByText(
      'Uzupełnij „Wzorzec 1”, który jest punktem odniesienia, albo oznacz tak inny wzorzec.',
    );
    expect(references()).toContainElement(problem);
    expect(problem.closest('[role="alert"]')).toHaveFocus();

    // Three is the limit: nothing more to add.
    expect(screen.getByRole('button', { name: 'Dodaj wzorzec' })).toBeEnabled();
    await add(user, 3);
    expect(
      screen.getByRole('button', { name: 'Dodaj wzorzec' }),
    ).toBeDisabled();
    expect(screen.getByText('Najwyżej 3 wzorce.')).toBeVisible();
    expect(
      screen.getAllByRole('button', { name: /^Usuń wzorzec/ }),
    ).toHaveLength(3);
  });

  it('opens a reference added after another one was removed', async () => {
    const { user } = await renderCreator();

    await add(user, 1);
    const firstId = reference(1).item.dataset.motionId;
    await user.click(screen.getByRole('button', { name: 'Usuń wzorzec 1' }));
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: /^Wzorzec 1/ })).toBeNull(),
    );

    // A fresh id: what is kept per id (open, motion) is not taken from the removed one,
    // so the new one unfolds and is scrolled to like the first.
    await add(user, 1);
    expect(reference(1).item.dataset.motionId).not.toBe(firstId);
    expect(
      screen.getByRole('textbox', { name: 'Nazwa wzorca 1' }),
    ).toBeVisible();
  });

  it('brings a removed reference back with its name, and none that was empty', async () => {
    const { user } = await renderCreator();

    await add(user, 1);
    await user.click(screen.getByRole('button', { name: 'Usuń wzorzec 1' }));
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: /^Wzorzec 1/ })).toBeNull(),
    );
    // Nothing was lost with it.
    expect(screen.queryByRole('button', { name: 'Cofnij' })).toBeNull();

    await add(user, 1);
    await user.type(
      screen.getByRole('textbox', { name: 'Nazwa wzorca 1' }),
      'Wolny',
    );
    await user.click(screen.getByRole('button', { name: 'Usuń wzorzec 1' }));
    expect(await screen.findByText(/Usunięto wzorzec „Wolny”/)).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Cofnij' }));

    expect(reference(1).toggle).toHaveAccessibleName(/^Wzorzec 1 · Wolny/);
    expect(screen.queryByText(/Usunięto wzorzec/)).toBeNull();
  });

  it('brings the anchor back to its place with its code, and keeps the focus', async () => {
    const { user } = await renderCreator();

    await add(user, 1);
    await user.type(
      screen.getByRole('textbox', { name: 'Nazwa wzorca 1' }),
      'Wolny',
    );
    const editor = await within(reference(1).item).findByRole('textbox', {
      name: 'src/Solution.java',
    });
    await user.type(editor, ' // wolny');
    await add(user, 2);

    await user.click(screen.getByRole('button', { name: 'Usuń wzorzec 1' }));
    // The other one is the only one now; the focus went on to its row, not nowhere.
    await waitFor(() =>
      expect(
        screen.getAllByRole('button', { name: /^Wzorzec \d/ }),
      ).toHaveLength(1),
    );
    expect(reference(1).toggle).toHaveFocus();

    await user.click(await screen.findByRole('button', { name: 'Cofnij' }));

    // Back in the first place, the anchor again, with what was written in it.
    expect(reference(1).toggle).toHaveAccessibleName(
      'Wzorzec 1 · Wolny, punkt odniesienia, uzupełniony',
    );
    expect(reference(2).toggle).toHaveAccessibleName('Wzorzec 2, pusty');
    expect(reference(1).toggle).toHaveFocus();
    await user.click(reference(1).toggle);
    expect(
      (
        (await within(reference(1).item).findByRole('textbox', {
          name: 'src/Solution.java',
        })) as HTMLTextAreaElement
      ).value,
    ).toMatch(/ \/\/ wolny$/);
  });

  it('answers „Dalej” in the row whose problem was there already', async () => {
    const { user } = await renderCreator();

    // A second method in the file to fill in: which one the participant writes has to be chosen.
    await openStep(user, 'Pliki projektu');
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'src/Solution.java' }),
      {
        target: {
          value:
            'public class Solution {\n  public static int countVowels(String text) { return 0; }\n  public static int other(String text) { return 1; }\n}\n',
        },
      },
    );
    await openStep(user, 'Testy i ranking');
    const checks = within(
      screen.getByRole('region', { name: 'Sprawdzanie rozwiązań' }),
    );
    expect(
      checks.getByRole('combobox', { name: 'Metoda uczestnika' }),
    ).toBeVisible();
    const problem = checks.getByRole('alert');
    expect(problem).toHaveTextContent('Wybierz metodę uczestnika z listy.');
    expect(problem).not.toHaveFocus();

    await user.click(screen.getByRole('button', { name: /^Dalej/ }));

    // Still this step; the same sentence, once, and now it has the focus.
    expect(
      screen.getByRole('heading', { name: 'Sprawdź testy i ranking' }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(checks.getByRole('alert')).toHaveFocus();
  });

  it('says what checks the solutions, and where to add what is missing', async () => {
    const { user } = await renderCreator(false);
    const checks = within(
      screen.getByRole('region', { name: 'Sprawdzanie rozwiązań' }),
    );

    // An empty task: each row has its own way to the files; nothing is an error yet.
    expect(
      checks.getByRole('button', { name: 'Dodaj testy publiczne' }),
    ).toBeVisible();
    expect(
      checks.getByRole('button', { name: 'Dodaj testy ukryte' }),
    ).toBeVisible();
    expect(
      checks.getByText(/Potrzebny jest co najmniej jeden plik z testami/),
    ).toBeVisible();
    expect(screen.queryByRole('alert')).toBeNull();

    // „Dalej” says it once, in the list (not also above the step).
    await user.click(screen.getByRole('button', { name: /^Dalej/ }));
    const problem = await screen.findByRole('alert');
    expect(problem).toHaveTextContent(
      'Dodaj plik z testami publicznymi lub ukrytymi.',
    );
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(problem).toHaveFocus();

    await user.click(
      checks.getByRole('button', { name: 'Dodaj testy publiczne' }),
    );
    // The file is made and opened there, with the shape of a test already in it.
    expect(
      screen.getByRole('heading', { name: 'Dodaj pliki projektu' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /^tests\/PublicTests\.java/ }),
    ).toBeInTheDocument();
  });
});

describe('the window a reference is written in', () => {
  const project: ProjectFile[] = [
    { key: 0, path: 'src/Solution.java', type: 'EDITABLE', content: 'start' },
    { key: 1, path: 'src/Shape.java', type: 'EDITABLE', content: 'shape' },
    { key: 2, path: 'src/Helpers.java', type: 'READ_ONLY', content: 'helper' },
  ];

  function Step() {
    const [drafts, setDrafts] = useState(three);
    return (
      <TaskReferences
        files={project}
        drafts={drafts}
        onDrafts={setDrafts}
        disabled={false}
        layout="flow"
      />
    );
  }

  async function openReference(number: number) {
    const user = userEvent.setup();
    render(<Step />);
    await user.click(
      screen.getByRole('button', { name: new RegExp(`^Wzorzec ${number} `) }),
    );
    const files = screen.getByRole('group', {
      name: `Pliki wzorca ${number}`,
    });
    // The code editor comes once the opening is over.
    await within(files).findByRole('textbox');
    return { user, files: within(files), place: files };
  }

  const code = (files: ReturnType<typeof within>) =>
    files.getByRole('textbox') as HTMLTextAreaElement;
  const drop = (place: HTMLElement, sources: File[]) =>
    fireEvent.drop(place, {
      dataTransfer: { files: sources, types: ['Files'] },
    });

  it('has the editable files in the tree and opens them as tabs', async () => {
    const { user, files } = await openReference(1);
    expect(files.getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
      'Solution.java',
    ]);
    expect(files.queryByRole('button', { name: /Helpers/ })).toBeNull();

    await user.click(files.getByRole('button', { name: 'src/Shape.java' }));
    expect(files.getAllByRole('tab')).toHaveLength(2);
    expect(code(files)).toHaveValue('shape');
    await user.type(code(files), ' 1');

    await user.click(files.getByRole('tab', { name: 'Solution.java' }));
    expect(code(files)).toHaveValue('start');
    await user.click(files.getByRole('tab', { name: 'Shape.java' }));
    expect(code(files)).toHaveValue('shape 1');
  });

  it('opens on a file also after every tab was closed', async () => {
    const { user, files } = await openReference(1);
    await user.click(
      files.getByRole('button', { name: 'Zamknij src/Solution.java' }),
    );
    expect(files.getByText('Wybierz plik w drzewie projektu.')).toBeVisible();
    expect(files.getByRole('button', { name: 'src/Shape.java' })).toHaveFocus();

    await user.click(screen.getByRole('button', { name: /^Wzorzec 2 / }));
    expect(
      within(screen.getByRole('group', { name: 'Pliki wzorca 2' })).getByRole(
        'tab',
        { name: 'Solution.java' },
      ),
    ).toHaveAttribute('aria-selected', 'true');
  });

  it('takes files dropped on the code itself and brings the starter code back', async () => {
    const { user, files } = await openReference(1);
    const restore = files.getByRole('button', {
      name: 'Przywróć kod startowy',
    });
    expect(restore).toBeDisabled();

    // The editor is put in the window through a portal: the drop on it has to count too.
    drop(code(files), [
      new File(['class Shape {}'], 'Shape.java'),
      new File(['x'], 'Obcy.java'),
    ]);
    expect(await screen.findByText('Wczytano: Shape.java.')).toBeVisible();
    expect(screen.getByText(/^Pominięto: Obcy\.java/)).toBeVisible();
    // What was read is what shows.
    expect(code(files)).toHaveValue('class Shape {}');
    expect(
      screen.getByRole('button', { name: /^Wzorzec 1 .*uzupełniony$/ }),
    ).toBeVisible();

    await user.click(restore);
    expect(code(files)).toHaveValue('shape');
    expect(restore).toBeDisabled();
    expect(
      screen.getByRole('button', { name: /^Wzorzec 1 .*pusty$/ }),
    ).toBeVisible();
  });

  it('brings back the starter code of the open file alone', async () => {
    const { user, files } = await openReference(1);
    await user.type(code(files), ' one');
    await user.click(files.getByRole('button', { name: 'src/Shape.java' }));
    await user.type(code(files), ' two');
    await user.click(
      files.getByRole('button', { name: 'Przywróć kod startowy' }),
    );
    expect(code(files)).toHaveValue('shape');
    await user.click(files.getByRole('tab', { name: 'Solution.java' }));
    expect(code(files)).toHaveValue('start one');
  });

  it('says where the files go while they are over the window', async () => {
    const { files, place } = await openReference(1);
    const dataTransfer = { files: [], types: ['Files'] };
    fireEvent.dragEnter(code(files), { dataTransfer });
    expect(files.getByText('Upuść pliki tutaj')).toBeVisible();
    fireEvent.dragLeave(place, { dataTransfer });
    await waitFor(() =>
      expect(files.queryByText('Upuść pliki tutaj')).toBeNull(),
    );
  });
});
