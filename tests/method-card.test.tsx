import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { TaskDescriptionFields } from '../src/features/lobby/TaskDescriptionFields';
import { MethodSignature } from '../src/features/workspace/MethodSignature';
import { TaskDescription } from '../src/features/workspace/TaskDescription';
import { tokenizeJavaValue } from '../src/features/workspace/javaValueTokens';
import {
  formatTaskDescription,
  joinExampleInput,
  parseTaskDescription,
  readMethodSignature,
  splitExampleInput,
  type TaskDescriptionSections,
} from '../src/features/workspace/formatTaskDescription';
import { loadTaskWorkspace } from '../src/features/workspace/taskWorkspaceAhead';

// The wizard is drawn without waiting for the participant's page: here its code is there already.
beforeAll(() => loadTaskWorkspace());

// The preview's editor (Monaco) is not for jsdom: a plain read-only field stands in.
vi.mock('../src/features/workspace/JavaEditor', () => ({
  JavaEditor: ({
    file,
    files,
  }: {
    file?: { path: string };
    files?: { path: string; content: string }[];
  }) =>
    file && (
      <textarea
        aria-label={file.path}
        value={files?.find(({ path }) => path === file.path)?.content}
        readOnly
      />
    ),
}));

const method: TaskDescriptionSections = {
  methodName: 'countVowels',
  returnType: 'int',
  parameters: [
    { id: 1, name: 'text', type: 'String', description: '' },
    { id: 2, name: 'limit', type: 'int', description: '' },
  ],
};

function Fields({
  initial = {},
  editRequired,
}: {
  initial?: TaskDescriptionSections;
  editRequired?: boolean;
}) {
  const [overview, setOverview] = useState('Policz samogłoski.');
  const [sections, setSections] = useState(initial);
  return (
    <MemoryRouter>
      <TaskDescriptionFields
        title="Policz"
        codeHint="uzupełni się z kodu"
        description={formatTaskDescription(overview, sections)}
        overview={overview}
        sections={sections}
        editRequired={editRequired}
        onTitle={() => {}}
        onOverview={setOverview}
        onSections={(patch) =>
          setSections((current) => ({ ...current, ...patch }))
        }
      />
    </MemoryRouter>
  );
}

describe('the method signature in the task description', () => {
  it('is written under "Metoda" and read back when editing', () => {
    const description = formatTaskDescription('Policz.', method);

    expect(description).toContain(
      '## Metoda\n`int countVowels(String text, int limit)`',
    );
    expect(parseTaskDescription(description).sections.methodName).toBe(
      'countVowels',
    );
  });

  it('is left out without a method name', () => {
    expect(
      formatTaskDescription('Policz.', { ...method, methodName: '' }),
    ).not.toContain('## Metoda');
  });

  it('reads generic types with commas', () => {
    expect(
      readMethodSignature('`Map<String, Integer> count(List<String> words)`'),
    ).toEqual({
      returnType: 'Map<String, Integer>',
      name: 'count',
      parameters: [{ type: 'List<String>', name: 'words' }],
    });
  });

  it('is shown to the participant, coloured like the editor', () => {
    render(
      <TaskDescription
        description={formatTaskDescription('Policz.', method)}
      />,
    );

    const heading = screen.getByRole('heading', {
      name: 'Metoda do uzupełnienia',
    });
    const signature = within(heading.closest('section')!).getByText(
      'countVowels',
    );
    expect(signature).toHaveClass('method-signature-name');
    expect(signature.closest('pre')).toHaveTextContent(
      'int countVowels(String text, int limit)',
    );
  });

  it('holds its parameters and what it returns in one card, as in the creator', () => {
    render(
      <TaskDescription
        description={formatTaskDescription('Policz.', {
          ...method,
          output: 'Liczbę samogłosek.',
        })}
      />,
    );

    const card = within(
      screen
        .getByRole('heading', { name: 'Metoda do uzupełnienia' })
        .closest('section')!,
    );
    expect(card.getByText('Sygnatura')).toBeInTheDocument();
    expect(card.getByRole('heading', { name: 'Parametry' })).toBeVisible();
    expect(card.getByRole('cell', { name: 'Parametr 2' })).toBeVisible();
    const returns = within(
      card.getByRole('heading', { name: 'Zwraca' }).closest('section')!,
    );
    expect(returns.getByText('Liczbę samogłosek.')).toBeInTheDocument();
    // No separate sections repeat them.
    expect(
      screen.queryByRole('heading', { name: 'Parametry metody' }),
    ).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Metoda zwraca' })).toBeNull();
  });
});

describe('example input per parameter', () => {
  it('writes several parameters as "name = value" lines and reads them back', () => {
    const input = joinExampleInput(['"ala"', '5'], ['text', 'limit']);

    expect(input).toBe('text = "ala"\nlimit = 5');
    expect(splitExampleInput(input, ['text', 'limit'])).toEqual(['"ala"', '5']);
    // Renamed or reordered parameters keep their values by name.
    expect(splitExampleInput(input, ['limit', 'text'])).toEqual(['5', '"ala"']);
  });

  it('keeps one parameter as the plain value', () => {
    expect(joinExampleInput(['"ala"'], ['text'])).toBe('"ala"');
    expect(splitExampleInput('"ala"', ['text'])).toEqual(['"ala"']);
    expect(splitExampleInput('"ala", 5', ['text', 'limit'])).toEqual([
      '"ala", 5',
      '',
    ]);
  });

  it('reads all parameters written on one line, as task statements do', () => {
    const names = ['capacity', 'ops', 'keys', 'values'];

    expect(
      splitExampleInput(
        'capacity = 2, ops = [1, 1, 0], keys = [1, 2, 1], values = [1, 2, 0]',
        names,
      ),
    ).toEqual(['2', '[1, 1, 0]', '[1, 2, 1]', '[1, 2, 0]']);
    // Semicolons separate as well; a value may continue on the next line.
    expect(
      splitExampleInput('capacity = 2; ops = [1,\n 0]; keys = []', names),
    ).toEqual(['2', '[1,\n 0]', '[]', '']);
  });

  it('never cuts inside brackets, quotes or at a name that is not a parameter', () => {
    expect(
      splitExampleInput('text = "a, limit = 3", limit = 5', ['text', 'limit']),
    ).toEqual(['"a, limit = 3"', '5']);
    expect(
      splitExampleInput("text = 'x', limit = f(a, limit = 1)", [
        'text',
        'limit',
      ]),
    ).toEqual(["'x'", 'f(a, limit = 1)']);
    expect(splitExampleInput('a = 1, x = 2', ['a', 'b'])).toEqual([
      '1, x = 2',
      '',
    ]);
  });

  it('reads parameters declared with their Java type', () => {
    expect(
      splitExampleInput('int capacity = 2\nint[] ops = [1, 0]', [
        'capacity',
        'ops',
      ]),
    ).toEqual(['2', '[1, 0]']);
    expect(
      splitExampleInput('List<String> words = ["a", "b"], int k = 1', [
        'words',
        'k',
      ]),
    ).toEqual(['["a", "b"]', '1']);
  });

  it('gives each parameter its own field in the creator', async () => {
    const user = userEvent.setup();
    render(<Fields initial={method} />);
    await user.click(screen.getByRole('button', { name: 'Dodaj przykład' }));

    await user.type(
      screen.getByRole('textbox', { name: 'Wejście przykładu 1: text' }),
      'ala',
    );
    await user.type(
      screen.getByRole('textbox', { name: 'Wejście przykładu 1: limit' }),
      '5',
    );
    await user.click(screen.getByRole('radio', { name: 'Podgląd uczestnika' }));

    const preview = within(
      screen.getByRole('complementary', { name: 'Podgląd uczestnika' }),
    );
    // The participant reads each parameter with its value.
    const example = within(
      preview.getByRole('heading', { name: 'Przykład 1' }).closest('section')!,
    );
    const input = example.getByText('Wejście').closest('dl')!;
    expect(input).toHaveTextContent('text = ala');
    expect(input).toHaveTextContent('limit = 5');
    // Values in the editor's colours: the number as a number.
    expect(input.querySelector('.java-value-number')).toHaveTextContent('5');
  });
});

describe('types coloured like the editor', () => {
  it('colours only primitive keywords, not their brackets or generics', () => {
    const { container } = render(
      <MethodSignature
        returnType="int[]"
        name="simulate"
        parameters={[
          { type: 'List<int[]>', name: 'ops' },
          { type: 'String', name: 'text' },
        ]}
      />,
    );

    expect(
      [...container.querySelectorAll('.method-signature-keyword')].map(
        (keyword) => keyword.textContent,
      ),
    ).toEqual(['int', 'int']);
    expect(container.textContent).toBe(
      'int[] simulate(List<int[]> ops, String text)',
    );
  });
});

describe('example values coloured like the editor', () => {
  const kinds = (text: string) =>
    tokenizeJavaValue(text).map(({ kind, text }) => kind + ':' + text);

  it('colours numbers, not brackets, commas or the minus sign', () => {
    expect(kinds('[1, -1, 30]')).toEqual([
      'plain:[',
      'number:1',
      'plain:, -',
      'number:1',
      'plain:, ',
      'number:30',
      'plain:]',
    ]);
    expect(kinds('0x1F 1_000L 1.5e3 .5f')).toEqual([
      'number:0x1F',
      'plain: ',
      'number:1_000L',
      'plain: ',
      'number:1.5e3',
      'plain: ',
      'number:.5f',
    ]);
  });

  it('colours strings and chars with their escapes, and keywords', () => {
    expect(kinds('"a\\n", \'x\'')).toEqual([
      'string:"a',
      'escape:\\n',
      'string:"',
      'plain:, ',
      "string:'x'",
    ]);
    expect(kinds('new int[]{1}, true, null, x1')).toEqual([
      'keyword:new',
      'plain: ',
      'keyword:int',
      'plain:[]{',
      'number:1',
      'plain:}, ',
      'keyword:true',
      'plain:, ',
      'keyword:null',
      'plain:, x1',
    ]);
  });
});

describe('switching between the fields and the participant preview', () => {
  it('shows one of them at a time', async () => {
    const user = userEvent.setup();
    render(<Fields />);

    expect(screen.getByRole('radio', { name: 'Edycja' })).toBeChecked();
    expect(
      screen.queryByRole('complementary', { name: 'Podgląd uczestnika' }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'Podgląd uczestnika' }));

    expect(
      screen.getByRole('complementary', { name: 'Podgląd uczestnika' }),
    ).toBeVisible();
    expect(screen.queryByRole('textbox', { name: 'Opis' })).toBeNull();
  });

  it('goes back to the fields when the section has an error', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Fields />);
    await user.click(screen.getByRole('radio', { name: 'Podgląd uczestnika' }));

    rerender(<Fields editRequired />);

    expect(screen.getByRole('radio', { name: 'Edycja' })).toBeChecked();
    expect(screen.getByRole('textbox', { name: 'Opis' })).toBeVisible();
  });
});

describe('code in the description field', () => {
  it('is marked behind the text as it is written', async () => {
    const user = userEvent.setup();
    render(<Fields />);
    const field = screen.getByRole('textbox', { name: 'Opis' });

    await user.clear(field);
    await user.type(field, 'Uzupełnij `countVowels`.');

    const mark = field.parentElement!.querySelector('mark');
    expect(mark).toHaveTextContent('`countVowels`');
  });
});

describe('the method', () => {
  it('shows the method from the code, with only descriptions to write', () => {
    render(<Fields initial={method} />);
    const part = within(screen.getByRole('region', { name: 'Metoda' }));

    expect(part.getByText('countVowels')).toHaveClass('method-signature-name');
    // Each field is called by the parameter it is about.
    expect(
      part.getAllByRole('textbox').map((box) => box.getAttribute('aria-label')),
    ).toEqual([
      'Opis parametru text',
      'Opis parametru limit',
      'Opis wyniku metody',
    ]);
  });

  it('without the code, says it will be filled in from there', () => {
    render(
      <Fields
        initial={{
          parameters: [{ id: 1, name: '', type: '', description: '' }],
        }}
      />,
    );
    const part = within(screen.getByRole('region', { name: 'Metoda' }));

    // The signature's pattern, dimmed, and what will fill it in.
    expect(part.getByText('nazwaMetody')).toBeVisible();
    expect(part.getByText('Uzupełni się z kodu.')).toBeVisible();
  });
});
