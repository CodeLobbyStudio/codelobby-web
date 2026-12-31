import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { continueList, toggleList } from '../src/features/lobby/inlineCode';
import { TaskDescriptionFields } from '../src/features/lobby/TaskDescriptionFields';
import {
  descriptionPanelWidth,
  exampleLines,
  readTextBlocks,
  splitCode,
  valuePieces,
} from '../src/features/workspace/documentLayout';
import {
  formatTaskDescription,
  type TaskDescriptionSections,
} from '../src/features/workspace/formatTaskDescription';
import { TaskDescription } from '../src/features/workspace/TaskDescription';
import { loadTaskWorkspace } from '../src/features/workspace/taskWorkspaceAhead';
import { WorkspacePanels } from '../src/features/workspace/WorkspacePanels';

// The preview is the participant's page: here its code is there already, without Monaco.
vi.mock('../src/features/workspace/JavaEditor', () => ({
  JavaEditor: () => null,
}));
beforeAll(() => loadTaskWorkspace());

const names = ['capacity', 'ops', 'values'];

const sections: TaskDescriptionSections = {
  methodName: 'simulate',
  returnType: 'int[]',
  output: 'Wyniki operacji `get`.',
  parameters: [
    { id: 1, name: 'capacity', type: 'int', description: 'Pojemność.' },
    { id: 2, name: 'ops', type: 'int[]', description: '`1` to `put`.' },
    { id: 3, name: 'values', type: 'int[]', description: '' },
  ],
  examples: [
    {
      id: 1,
      input: 'capacity = 2, ops = [1, 1, 0], values = [10, 5, 0]',
      output: '[10]',
      explanation: 'Potem put(3) usuwa klucz 2.',
    },
  ],
  constraints: [{ id: 1, text: '1 ≤ capacity' }],
};

describe('the text of a description', () => {
  it('keeps paragraphs and turns lines with a dash into a list', () => {
    expect(
      readTextBlocks(
        'Zrób to.\nI tamto.\n\nZasady:\n- pierwsza\n  dalej\n\n- druga\nKoniec.',
      ),
    ).toEqual([
      { kind: 'text', text: 'Zrób to.\nI tamto.' },
      { kind: 'text', text: 'Zasady:' },
      { kind: 'list', items: ['pierwsza dalej', 'druga'] },
      { kind: 'text', text: 'Koniec.' },
    ]);
    // A negative number is not a list.
    expect(readTextBlocks('-1 oznacza brak.')).toEqual([
      { kind: 'text', text: '-1 oznacza brak.' },
    ]);
  });

  it('keeps the indents, and makes one piece of code of lines marked as code', () => {
    expect(readTextBlocks('Popraw:\n\n  a   b\n\tc')).toEqual([
      { kind: 'text', text: 'Popraw:' },
      { kind: 'text', text: '  a   b\n\tc' },
    ]);
    expect(
      readTextBlocks(
        'Popraw:\n\n`for (;;) {`\n  `if (a)`\n\n`  - b;`\n`}`\n\n`jeden`',
      ),
    ).toEqual([
      { kind: 'text', text: 'Popraw:' },
      { kind: 'code', text: 'for (;;) {\n  if (a)\n\n  - b;\n}\n\njeden' },
    ]);
    // As Markdown has it; without its end it is not a piece of code.
    expect(
      readTextBlocks('Kod:\n```java\nint a;\n\n  - b;\n```\nDalej'),
    ).toEqual([
      { kind: 'text', text: 'Kod:' },
      { kind: 'code', text: 'int a;\n\n  - b;' },
      { kind: 'text', text: 'Dalej' },
    ]);
    expect(readTextBlocks('```java\nint a;')).toEqual([
      { kind: 'text', text: '```java\nint a;' },
    ]);
    // One line of code is still a word of the text.
    expect(readTextBlocks('`put(1)`')).toEqual([
      { kind: 'text', text: '`put(1)`' },
    ]);
  });

  it('shows marked code and plain calls as code, but not words in brackets', () => {
    const code = (text: string) =>
      splitCode(text, names).filter((_, index) => index % 2);
    expect(code('Potem `ops[i]`, put(3, "a") i get(capacity).')).toEqual([
      'ops[i]',
      'put(3, "a")',
      'get(capacity)',
    ]);
    expect(code('Podaj klucz(e) w czasie O(1) albo f(x + y).')).toEqual([]);
    expect(splitCode('a `b` c(1) d').join('')).toBe('a b c(1) d');
  });
});

describe('an example of a task', () => {
  it('gives each parameter a line, with lists of the same length aligned', () => {
    const { lines, hang, longest } = exampleLines(
      'capacity = 2\nops = [1,1,0]\nvalues = [10, 5, 0]',
      names,
    );
    expect(
      lines.map(
        ({ name, pad, value }) => name + ' '.repeat(pad) + ' = ' + value,
      ),
    ).toEqual([
      'capacity = 2',
      'ops      = [ 1, 1, 0]',
      'values   = [10, 5, 0]',
    ]);
    expect(hang).toBe(11);
    expect(longest).toBe(21);
    expect(lines.map(({ together }) => together)).toEqual([false, true, true]);
  });

  it('leaves texts, other values and lists of other lengths as they are', () => {
    const values = (input: string, of: string[]) =>
      exampleLines(input, of).lines.map(({ value }) => value);
    expect(values('"a,b  c"', ['text'])).toEqual(['"a,b  c"']);
    expect(values('a = [100, 2]\nb = [1, 2, 3]', ['a', 'b'])).toEqual([
      '[100, 2]',
      '[1, 2, 3]',
    ]);
    expect(values('Map.of("a", 1)', [])).toEqual(['Map.of("a", 1)']);
  });

  it('writes a table of numbers in rows and keeps pairs whole in a line', () => {
    expect(valuePieces('[[1,20,3],[400,5,6]]')).toEqual({
      rows: true,
      pieces: ['[[  1, 20, 3],', ' [400,  5, 6]]'],
    });
    expect(valuePieces('[[1, 3], [2, 6]]')).toEqual({
      rows: false,
      pieces: ['[[1, 3],', '[2, 6]]'],
    });
    for (const value of ['[]', '[[]]', '[1, 2]', '"[[a],[b]]"', '{"a": [1]}'])
      expect(valuePieces(value)).toEqual({ rows: false, pieces: [value] });
  });
});

it('shows the description, the method and the examples as a document', () => {
  render(
    <TaskDescription
      variant="document"
      description={formatTaskDescription(
        'Zasymuluj pamięć.\n\n- `put` zapisuje.\n- `get` czyta.',
        sections,
      )}
    />,
  );
  const part = (name: string) =>
    screen.getByRole('heading', { name }).closest('section')!;
  expect(screen.getAllByRole('list')[0]).toHaveTextContent(
    'put zapisuje.get czyta.',
  );
  const method = part('Metoda do uzupełnienia');
  expect(method.querySelector('pre')).toHaveTextContent(
    'int[] simulate(int capacity, int[] ops, int[] values)',
  );
  // Types are in the signature; a parameter nobody described is not listed again.
  expect(
    within(method)
      .getAllByRole('term')
      .map((term) => term.textContent),
  ).toEqual(['capacity', 'ops', 'Wynik']);
  const example = part('Przykład 1');
  expect(
    [...example.querySelectorAll('pre')].map((line) => line.textContent),
  ).toEqual([
    'capacity = 2',
    'ops = [ 1, 1, 0]',
    'values = [10, 5, 0]',
    '[10]',
  ]);
  expect(within(example).getByText('put(3)').tagName).toBe('CODE');
  expect(part('Ograniczenia')).toHaveTextContent('1 ≤ capacity');
});

it('gives every line of a constraint a bullet of its own', () => {
  render(
    <TaskDescription
      variant="document"
      description={formatTaskDescription('Opis.', {
        constraints: [{ id: 1, text: '1 ≤ n ≤ 100\n• liczby bez powtórzeń' }],
      })}
    />,
  );

  const list = screen
    .getByRole('heading', { name: 'Ograniczenia' })
    .parentElement!.querySelector('ul')!;
  expect([...list.children].map((item) => item.textContent)).toEqual([
    '1 ≤ n ≤ 100',
    'liczby bez powtórzeń',
  ]);
});

it('still shows what older tasks say the method returns', () => {
  render(
    <TaskDescription
      variant="document"
      description={'Policz.\n\n## Zwraca\nSumę liczb.\n\n## Wynik\nLiczba.'}
    />,
  );
  expect(screen.getByText('Sumę liczb.')).toBeInTheDocument();
  expect(screen.getByText('Liczba.')).toBeInTheDocument();
});

describe('the width of the description', () => {
  const width = (input: string) =>
    descriptionPanelWidth(
      formatTaskDescription('Policz.', {
        ...sections,
        examples: [{ id: 1, input, output: '1', explanation: '' }],
      }),
    );

  it('is the usual one, wider for long examples, and never too wide', () => {
    expect(descriptionPanelWidth('Policz.')).toBe(29);
    expect(width('capacity = 2\nops = [1, 2]\nvalues = [1, 2]')).toBe(29);
    const long = width('capacity = "' + 'a'.repeat(44) + '"');
    expect(long).toBeGreaterThan(29);
    expect(long).toBeLessThan(38);
    expect(width('capacity = "' + 'a'.repeat(300) + '"')).toBe(38);
  });

  it('comes back after hiding and showing, a double click and another task', () => {
    const panels = (task: string, collapsed = false) => (
      <WorkspacePanels
        brief={<section />}
        editor={<div />}
        bestWidth={31.5}
        task={task}
        collapsed={collapsed}
      />
    );
    const { container, rerender } = render(panels('a'));
    const grid = container.querySelector<HTMLElement>('.workspace-ide-layout')!;
    const border = screen.getByRole('separator', {
      name: 'Szerokość opisu zadania',
    });
    const dragged = () => grid.style.getPropertyValue('--workspace-brief-size');
    const widen = () => {
      fireEvent.keyDown(border, { key: 'End' });
      expect(dragged()).toBe('50%');
      expect(border).toHaveAttribute('aria-valuenow', '50');
    };
    expect(grid.style.getPropertyValue('--task-description-panel')).toBe(
      '31.5rem',
    );
    expect(dragged()).toBe('');

    widen();
    rerender(panels('a', true));
    rerender(panels('a'));
    expect(dragged()).toBe('');

    widen();
    fireEvent.doubleClick(border);
    expect(dragged()).toBe('');

    widen();
    rerender(panels('b'));
    expect(dragged()).toBe('');
  });
});

describe('lists in the description field', () => {
  it('marks the selected lines and unmarks them again', () => {
    const text = 'Zasady:\nraz\n\ndwa';
    const list = toggleList(text, 8, text.length);
    expect(list).toEqual({
      value: 'Zasady:\n- raz\n\n- dwa',
      start: 8,
      end: 20,
    });
    expect(toggleList(list.value, list.start, list.end).value).toBe(text);
    expect(toggleList('', 0, 0)).toEqual({ value: '- ', start: 2, end: 2 });
    // A selection that ends at the start of a line does not take that line.
    expect(toggleList('raz\ndwa', 0, 4).value).toBe('- raz\ndwa');
    // Signs of a list pasted from elsewhere are replaced, not kept beside ours.
    expect(toggleList('•  raz\n* dwa', 0, 12).value).toBe('- raz\n- dwa');
  });

  it('goes on with Enter and ends on an empty item', () => {
    expect(continueList('- raz', 5)).toEqual({ from: 5, insert: '\n- ' });
    expect(continueList('- raz\n- ', 8)).toEqual({ from: 6, insert: '' });
    expect(continueList('raz', 3)).toBeUndefined();
    expect(continueList('- raz', 1)).toBeUndefined();
  });

  it('works from the button and the keyboard, and shows in the preview', async () => {
    function Fields() {
      const [overview, setOverview] = useState('Zrób to.');
      return (
        <TaskDescriptionFields
          title="Zadanie"
          description={overview}
          overview={overview}
          sections={{}}
          codeHint="z kodu"
          onTitle={() => {}}
          onOverview={setOverview}
          onSections={() => {}}
        />
      );
    }
    const user = userEvent.setup();
    render(<Fields />, { wrapper: MemoryRouter });
    const field = screen.getByRole('textbox', { name: 'Opis' });
    await user.click(field);
    await user.keyboard('{Enter}pierwsza');
    await user.click(screen.getByRole('button', { name: 'Lista punktów' }));
    expect(field).toHaveValue('Zrób to.\n- pierwsza');
    await user.keyboard('{Enter}druga{Enter}{Enter}');
    expect(field).toHaveValue('Zrób to.\n- pierwsza\n- druga\n');
    await user.click(screen.getByRole('radio', { name: 'Podgląd uczestnika' }));
    const preview = within(
      screen.getByRole('complementary', { name: 'Podgląd uczestnika' }),
    );
    const text = within(preview.getByRole('region', { name: 'Treść zadania' }));
    expect(
      text.getAllByRole('listitem').map((item) => item.textContent),
    ).toEqual(['pierwsza', 'druga']);
  });
});
