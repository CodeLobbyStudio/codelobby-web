import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import {
  TaskProjectEditor,
  type ProjectFile,
} from '../src/features/lobby/TaskProjectEditor';
import { loadJavaEditor } from '../src/features/workspace/javaEditorAhead';

// The wizard is drawn without waiting for the code editor: here its code is there from the start.
beforeAll(() => loadJavaEditor());

vi.mock('../src/features/workspace/JavaEditor', () => ({
  JavaEditor: ({
    file,
    files,
    onChange,
  }: {
    file?: { path: string };
    files?: { path: string; content: string }[];
    onChange: (path: string, content: string) => void;
  }) =>
    file && (
      <textarea
        aria-label={file.path}
        value={files?.find(({ path }) => path === file.path)?.content}
        onChange={(event) => onChange(file.path, event.target.value)}
      />
    ),
}));

const project: ProjectFile[] = [
  { key: 0, path: 'src/Solution.java', type: 'EDITABLE', content: 'solution' },
  { key: 1, path: 'src/Helpers.java', type: 'READ_ONLY', content: 'helpers' },
  {
    key: 2,
    path: 'tests/PublicTests.java',
    type: 'VISIBLE_TEST',
    content: 'tests',
  },
];

function Step({ initial = project }: { initial?: ProjectFile[] }) {
  const [files, setFiles] = useState(initial);
  const [importing, setImporting] = useState(false);
  return (
    <TaskProjectEditor
      files={files}
      onFiles={setFiles}
      disabled={false}
      importing={importing}
      setImporting={setImporting}
      layout="flow"
    />
  );
}

const tree = () =>
  within(screen.getByRole('navigation', { name: 'Pliki projektu' }));
const tabs = () => screen.queryAllByRole('tab').map((tab) => tab.textContent);
const inTree = (name: RegExp) => tree().getByRole('button', { name });

describe('the project window of the step „Pliki”', () => {
  it('opens files as tabs, as the participant’s editor does', async () => {
    const user = userEvent.setup();
    render(<Step />);
    expect(tabs()).toEqual(['Solution.java']);

    await user.click(inTree(/Helpers/));
    await user.click(inTree(/PublicTests/));
    expect(tabs()).toEqual([
      'Solution.java',
      'Helpers.java',
      'PublicTests.java',
    ]);
    expect(
      screen.getByRole('textbox', { name: 'tests/PublicTests.java' }),
    ).toHaveValue('tests');

    // A file already open comes back in its own tab; the arrows go along the tabs.
    await user.click(screen.getByRole('tab', { name: 'Helpers.java' }));
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('tab', { name: 'Solution.java' })).toHaveFocus();
    expect(
      screen.getByRole('textbox', { name: 'src/Solution.java' }),
    ).toHaveValue('solution');
    expect(tabs()).toHaveLength(3);
  });

  it('closes tabs without deleting files, down to none', async () => {
    const user = userEvent.setup();
    render(<Step />);
    await user.click(inTree(/Helpers/));
    await user.click(
      screen.getByRole('button', { name: 'Zamknij src/Helpers.java' }),
    );
    expect(tabs()).toEqual(['Solution.java']);
    await user.click(
      screen.getByRole('button', { name: 'Zamknij src/Solution.java' }),
    );
    expect(tabs()).toEqual([]);
    expect(screen.getByText('Wybierz plik w drzewie projektu.')).toBeVisible();
    expect(inTree(/Helpers/)).toBeVisible();
    await user.click(inTree(/Solution/));
    expect(tabs()).toEqual(['Solution.java']);
  });

  it('keeps what is written in each file', async () => {
    const user = userEvent.setup();
    render(<Step />);
    await user.type(
      screen.getByRole('textbox', { name: 'src/Solution.java' }),
      ' 1',
    );
    await user.click(inTree(/Helpers/));
    await user.type(
      screen.getByRole('textbox', { name: 'src/Helpers.java' }),
      ' 2',
    );
    await user.click(screen.getByRole('tab', { name: 'Solution.java' }));
    expect(
      screen.getByRole('textbox', { name: 'src/Solution.java' }),
    ).toHaveValue('solution 1');
  });

  it('says what each role means and starts at the current one', async () => {
    const user = userEvent.setup();
    render(<Step />);
    await user.click(inTree(/Helpers/));
    const role = screen.getByRole('button', {
      name: 'Rola pliku: Tylko do odczytu',
    });
    await user.click(role);
    const current = screen.getByRole('menuitemradio', {
      name: 'Tylko do odczytu',
    });
    expect(current).toBeChecked();
    expect(current).toHaveFocus();
    expect(current).toHaveAccessibleDescription(
      'Uczestnik widzi ten plik, ale nie może go zmienić.',
    );
    // The button closes its own menu.
    await user.click(role);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    await user.click(role);
    await user.click(
      screen.getByRole('menuitemradio', { name: 'Testy ukryte' }),
    );
    expect(inTree(/Helpers\.java \(testy ukryte\)/)).toHaveTextContent(
      'ukryte',
    );
  });

  it('renames in the place of the tabs, and only to a path that can be saved', async () => {
    const user = userEvent.setup();
    render(<Step />);
    await user.click(screen.getByRole('button', { name: 'Opcje pliku' }));
    await user.click(
      screen.getByRole('menuitem', { name: /Zmień nazwę lub katalog/ }),
    );
    const path = screen.getByRole('textbox', { name: 'Ścieżka pliku' });
    expect(path).toHaveFocus();
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();

    fireEvent.change(path, { target: { value: 'src/Helpers.java' } });
    await user.keyboard('{Enter}');
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Plik o tej ścieżce już jest w projekcie.',
    );
    fireEvent.change(path, { target: { value: 'src/demo/Main.java' } });
    await user.keyboard('{Enter}');
    expect(tabs()).toEqual(['Main.java']);
    expect(tree().getByText('demo')).toBeVisible();
    expect(
      screen.getByRole('textbox', { name: 'src/demo/Main.java' }),
    ).toHaveValue('solution');
  });

  it('adds a file from „Dodaj” and deletes the open one from its menu', async () => {
    const user = userEvent.setup();
    render(<Step />);
    await user.click(screen.getByRole('button', { name: 'Dodaj' }));
    expect(
      screen.getAllByRole('menuitem').map((item) => item.textContent),
    ).toEqual(['Nowa klasa Java', 'Nowy plik', 'Importuj pliki .java']);
    await user.click(screen.getByRole('menuitem', { name: 'Nowy plik' }));
    expect(screen.getByRole('textbox', { name: 'Ścieżka pliku' })).toHaveValue(
      'src/Nowy.java',
    );
    await user.keyboard('{Escape}');
    expect(tabs()).toEqual(['Solution.java', 'Nowy.java']);

    await user.click(screen.getByRole('button', { name: 'Opcje pliku' }));
    await user.click(screen.getByRole('menuitem', { name: 'Usuń plik' }));
    expect(tabs()).toEqual(['Solution.java']);
    expect(tree().queryByRole('button', { name: /Nowy/ })).toBeNull();
  });

  it('brings a removed file back in its place, until the files change', async () => {
    const user = userEvent.setup();
    render(<Step />);
    const remove = async () => {
      await user.click(screen.getByRole('button', { name: 'Opcje pliku' }));
      await user.click(screen.getByRole('menuitem', { name: 'Usuń plik' }));
    };
    await remove();
    expect(tree().queryByRole('button', { name: /Solution/ })).toBeNull();
    expect(screen.getByText(/^Usunięto Solution\.java\./)).toHaveAttribute(
      'role',
      'status',
    );
    await user.click(screen.getByRole('button', { name: 'Cofnij' }));
    expect(inTree(/Solution/)).toHaveAttribute('aria-current', 'true');
    expect(
      screen.getByRole('textbox', { name: 'src/Solution.java' }),
    ).toHaveValue('solution');
    expect(screen.queryByText(/^Usunięto/)).toBeNull();

    await remove();
    await user.click(screen.getByRole('button', { name: 'Dodaj' }));
    await user.click(screen.getByRole('menuitem', { name: 'Nowy plik' }));
    expect(screen.queryByText(/^Usunięto/)).toBeNull();
  });

  it('starts with a place for files while there are none', async () => {
    const user = userEvent.setup();
    render(<Step initial={[]} />);
    expect(
      screen.getByRole('group', { name: 'Import plików Java' }),
    ).toBeVisible();
    expect(
      screen.queryByRole('group', { name: 'Projekt zadania' }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Pusty plik' }));
    expect(
      screen.getByRole('group', { name: 'Projekt zadania' }),
    ).toBeVisible();
  });
});
