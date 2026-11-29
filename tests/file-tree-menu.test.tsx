import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import {
  TaskProjectEditor,
  type ProjectFile,
} from '../src/features/lobby/TaskProjectEditor';
import { newJavaClass } from '../src/features/workspace/javaClassTemplate';
import { loadJavaEditor } from '../src/features/workspace/javaEditorAhead';

// The wizard is drawn without waiting for the code editor: here its code is there from the start.
beforeAll(() => loadJavaEditor());

vi.mock('../src/features/workspace/JavaEditor', () => ({
  JavaEditor: ({ content }: { content?: string }) => (
    <textarea aria-label="Kod" readOnly value={content} />
  ),
}));

const initial: ProjectFile[] = [
  { key: 0, path: 'src/Solution.java', type: 'EDITABLE', content: '' },
  { key: 1, path: 'tests/PublicTests.java', type: 'VISIBLE_TEST', content: '' },
];

function Editor() {
  const [files, setFiles] = useState(initial);
  return (
    <TaskProjectEditor
      files={files}
      onFiles={setFiles}
      disabled={false}
      importing={false}
      setImporting={() => {}}
    />
  );
}

function tree() {
  return within(screen.getByRole('navigation', { name: 'Pliki projektu' }));
}

describe('right-click menu in the file tree', () => {
  it('offers renaming and deleting on a file', () => {
    render(<Editor />);

    fireEvent.contextMenu(
      tree().getByRole('button', { name: 'src/Solution.java' }),
      { clientX: 120, clientY: 80 },
    );

    const menu = screen.getByRole('menu', { name: 'Plik' });
    expect(
      within(menu)
        .getAllByRole('menuitem')
        .map((item) => item.textContent),
    ).toEqual(['Zmień nazwę', 'Usuń plik']);
    expect(within(menu).getAllByRole('menuitem')[0]).toHaveFocus();
  });

  it('renames and deletes from the menu and goes back to the file on Escape', async () => {
    const user = userEvent.setup();
    render(<Editor />);
    const test = tree().getByRole('button', {
      name: 'tests/PublicTests.java (testy publiczne)',
    });

    fireEvent.contextMenu(test, { clientX: 120, clientY: 80 });
    expect(screen.getByRole('menuitem', { name: 'Zmień nazwę' })).toHaveFocus();
    await user.keyboard('{Enter}');
    const path = screen.getByLabelText('Ścieżka') as HTMLInputElement;
    expect(path).toHaveValue('tests/PublicTests.java');
    expect(path.value.slice(path.selectionStart!, path.selectionEnd!)).toBe(
      'PublicTests',
    );

    fireEvent.contextMenu(test, { clientX: 120, clientY: 80 });
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(test).toHaveFocus();

    fireEvent.contextMenu(test, { clientX: 120, clientY: 80 });
    await user.click(screen.getByRole('menuitem', { name: 'Usuń plik' }));
    expect(
      tree().queryByRole('button', { name: /PublicTests/ }),
    ).not.toBeInTheDocument();
    // The neighbour in the tree is opened and focused.
    expect(
      tree().getByRole('button', { name: 'src/Solution.java' }),
    ).toHaveFocus();
    expect(screen.getByLabelText('Ścieżka')).toHaveValue('src/Solution.java');
  });

  it('adds a file in a folder from the folder menu, ready to be named', async () => {
    render(<Editor />);

    fireEvent.contextMenu(tree().getByText('tests'), {
      clientX: 120,
      clientY: 80,
    });
    await userEvent.click(
      screen.getByRole('menuitem', { name: 'Nowy plik w tests' }),
    );

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(
      tree().getByRole('button', { name: 'tests/Nowy.java' }),
    ).toBeVisible();
    const path = screen.getByLabelText('Ścieżka') as HTMLInputElement;
    expect(path).toHaveValue('tests/Nowy.java');
    expect(path).toHaveFocus();
    expect(path.value.slice(path.selectionStart!, path.selectionEnd!)).toBe(
      'Nowy',
    );
  });

  it('creates a Java class from a name, as IntelliJ does', async () => {
    const user = userEvent.setup();
    render(<Editor />);

    fireEvent.contextMenu(tree().getByText('src'), {
      clientX: 120,
      clientY: 80,
    });
    await user.click(screen.getByRole('menuitem', { name: 'Nowa klasa Java' }));
    const dialog = screen.getByRole('dialog', { name: 'Nowa klasa Java' });
    const name = within(dialog).getByRole('textbox', { name: 'Nazwa klasy' });
    expect(name).toHaveFocus();
    await user.type(name, 'Node{ArrowDown}{Enter}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(tree().getByRole('button', { name: 'src/Node.java' })).toBeVisible();
    expect(screen.getByLabelText('Ścieżka')).toHaveValue('src/Node.java');
    expect(screen.getByLabelText('Kod')).toHaveValue(
      'public interface Node {\n}\n',
    );
  });

  it('rejects names Java does not accept and files that exist', async () => {
    const user = userEvent.setup();
    render(<Editor />);

    await user.click(screen.getByRole('button', { name: 'Nowa klasa Java' }));
    const name = screen.getByRole('textbox', { name: 'Nazwa klasy' });
    await user.type(name, 'class{Enter}');
    expect(screen.getByRole('alert')).toHaveTextContent(
      'To nie jest prawidłowa nazwa klasy Java.',
    );
    await user.clear(name);
    await user.type(name, 'Samogłoski{Enter}');
    expect(screen.getByRole('alert')).toHaveTextContent(
      'W nazwie klasy nie używaj polskich znaków: zamiast Samogłoski napisz Samogloski.',
    );
    // The window has one field: Tab does not lead behind it, where Escape would not be heard.
    await user.tab();
    expect(name).toHaveFocus();
    await user.clear(name);
    await user.type(name, 'Solution{Enter}');
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Plik src/Solution.java już istnieje.',
    );
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('new Java class template', () => {
  it('puts a qualified name in package folders and declares the package', () => {
    expect(newJavaClass('src', 'pl.algo.Graph', 'class')).toEqual({
      path: 'src/pl/algo/Graph.java',
      qualifiedName: 'pl.algo.Graph',
      content: 'package pl.algo;\n\npublic class Graph {\n}\n',
      caret: { lineNumber: 3, column: 21 },
    });
    expect(newJavaClass('tests/util', 'Helper', 'record').content).toBe(
      'package util;\n\npublic record Helper() {\n}\n',
    );
    expect(newJavaClass('src', 'Color', 'enum').content).toBe(
      'public enum Color {\n}\n',
    );
    expect(newJavaClass('src', 'Marker', 'annotation').content).toBe(
      'public @interface Marker {\n}\n',
    );
    expect(newJavaClass('src', '1Bad', 'class')).toEqual({
      error: 'To nie jest prawidłowa nazwa klasy Java.',
    });
  });
});
