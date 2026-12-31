import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import CreateLobbyPage from '../src/features/lobby/CreateLobbyPage';
import { TaskDescription } from '../src/features/workspace/TaskDescription';
import { javaMethodParameters } from '../src/features/lobby/inferJavaTests';
import { mergeCodeParameters } from '../src/features/lobby/taskParameters';
import {
  formatTaskDescription,
  parseTaskDescription,
  readTaskParameters,
  readTaskReturn,
} from '../src/features/workspace/formatTaskDescription';
import { loadJavaEditor } from '../src/features/workspace/javaEditorAhead';

// The wizard is drawn without waiting for the code editor: here its code is there from the start.
beforeAll(() => loadJavaEditor());

vi.mock('../src/features/workspace/JavaEditor', () => ({
  JavaEditor: ({
    file,
    content,
    onChange,
  }: {
    file?: { path: string };
    content?: string;
    onChange: (path: string, content: string) => void;
  }) =>
    file && (
      <textarea
        aria-label={file.path}
        value={content}
        onChange={(event) => onChange(file.path, event.target.value)}
      />
    ),
}));

describe('parameters in the task description', () => {
  it('saves a list with notes and reads it back the same', () => {
    const description = formatTaskDescription('Policz.', {
      parameters: [
        {
          id: 1,
          name: 'text',
          type: 'String',
          description: 'Napis.\nMoże być pusty.',
        },
        { id: 2, name: 'limit', type: '', description: '' },
      ],
      input: 'Wszystkie wartości są poprawne.',
    });

    expect(description).toBe(
      'Policz.\n\n## Parametry\n- `text` (String): Napis.\n  Może być pusty.\n- `limit`\n\nWszystkie wartości są poprawne.',
    );
    const parsed = parseTaskDescription(description);
    expect(parsed.sections.parameters).toMatchObject([
      { name: 'text', type: 'String', description: 'Napis.\nMoże być pusty.' },
      { name: 'limit', type: '', description: '' },
    ]);
    expect(parsed.sections.input).toBe('Wszystkie wartości są poprawne.');
    expect(formatTaskDescription(parsed.overview, parsed.sections)).toBe(
      description,
    );
  });

  it('keeps every parameter when a description has an empty line in it', () => {
    const parameters = [
      {
        id: 1,
        name: 'text',
        type: 'String',
        description: 'Napis.\n\nMoże być pusty.',
      },
      { id: 2, name: 'k', type: 'int', description: 'Ile liter.' },
    ];

    const saved = formatTaskDescription('Opis.', { parameters });

    expect(parseTaskDescription(saved).sections.parameters).toEqual(
      parameters.map((parameter) => ({
        ...parameter,
        id: expect.any(Number),
      })),
    );
  });

  it('keeps notes written as a list apart from the parameters', () => {
    const parameters = [
      { id: 1, name: 'text', type: 'String', description: 'Napis.' },
    ];
    const input = '- text: male litery\n- moze byc pusty';

    const { sections } = parseTaskDescription(
      formatTaskDescription('Opis.', { parameters, input }),
    );

    expect(sections.parameters).toHaveLength(1);
    expect(sections.input).toBe(input);
  });

  it('keeps plain text under the old heading as notes', () => {
    expect(readTaskParameters('Zwykły opis.')).toEqual({
      parameters: [],
      rest: 'Zwykły opis.',
    });
    expect(
      parseTaskDescription('Opis.\n\n## Dane wejściowe\n- punkt').sections,
    ).toEqual({ input: '- punkt' });
  });
});

describe('parameters from code', () => {
  const source = (code: string) => [
    { path: 'src/S.java', type: 'EDITABLE' as const, content: code },
  ];

  it('reads names and types of the participant method', () => {
    expect(
      javaMethodParameters(
        source(
          'public class S { public static int count(String text, int[] values, long... rest) { return 0; } }',
        ),
      ),
    ).toMatchObject({
      parameters: [
        { name: 'text', type: 'String' },
        { name: 'values', type: 'int[]' },
        { name: 'rest', type: 'long[]' },
      ],
    });
  });

  it('reads nested collections whole, with what comes after them', () => {
    expect(
      javaMethodParameters(
        source(
          'import java.util.*; public class S { public static List<List<Integer>> group(Map<String, List<Integer>> byName, List<List<Integer>> grid, int k) { return null; } }',
        ),
      ),
    ).toMatchObject({
      returnType: 'List<List<Integer>>',
      // The server compares the method by its types without what is inside them.
      method: { parameterTypes: ['Map', 'List', 'int'] },
      parameters: [
        { name: 'byName', type: 'Map<String, List<Integer>>' },
        { name: 'grid', type: 'List<List<Integer>>' },
        { name: 'k', type: 'int' },
      ],
    });
  });

  it('says what is missing before there is one method to use', () => {
    expect(javaMethodParameters([])).toEqual({ missing: 'file' });
    expect(
      javaMethodParameters(
        source(
          'public class S { public static int a(int x) { return x; } public static int b(int y) { return y; } }',
        ),
      ),
    ).toEqual({ missing: 'choice' });
  });

  it('keeps what the author wrote for parameters that stay', () => {
    expect(
      mergeCodeParameters(
        [{ id: 4, name: 'text', type: 'String', description: 'Napis.' }],
        [
          { name: 'text', type: 'CharSequence' },
          { name: 'limit', type: 'int' },
        ],
      ),
    ).toEqual([
      { id: 4, name: 'text', type: 'CharSequence', description: 'Napis.' },
      { id: 5, name: 'limit', type: 'int', description: '' },
    ]);
  });

  it('keeps the description of a parameter that got another name', () => {
    expect(
      mergeCodeParameters(
        [
          { id: 1, name: 'text', type: 'String', description: 'Napis.' },
          { id: 2, name: 'limit', type: 'int', description: 'Ile liter.' },
        ],
        [
          { name: 'word', type: 'String' },
          { name: 'limit', type: 'int' },
        ],
      ),
    ).toEqual([
      { id: 1, name: 'word', type: 'String', description: 'Napis.' },
      { id: 2, name: 'limit', type: 'int', description: 'Ile liter.' },
    ]);
  });

  it('fills parameters added without a name instead of replacing them', () => {
    expect(
      mergeCodeParameters(
        [
          { id: 1, name: 'limit', type: '', description: 'Ile liter.' },
          { id: 2, name: '', type: '', description: 'Napis.' },
        ],
        [
          { name: 'text', type: 'String' },
          { name: 'limit', type: 'int' },
        ],
      ),
    ).toEqual([
      { id: 2, name: 'text', type: 'String', description: 'Napis.' },
      { id: 1, name: 'limit', type: 'int', description: 'Ile liter.' },
    ]);
  });
});

describe('Zwraca with the return type', () => {
  it('saves the type with the description and reads both back', () => {
    const description = formatTaskDescription('Policz.', {
      returnType: 'int',
      output: 'Liczbę samogłosek.\nZero dla pustego napisu.',
    });

    expect(description).toBe(
      'Policz.\n\n## Zwraca\n- `int`: Liczbę samogłosek.\n  Zero dla pustego napisu.',
    );
    const parsed = parseTaskDescription(description);
    expect(parsed.sections).toMatchObject({
      returnType: 'int',
      output: 'Liczbę samogłosek.\nZero dla pustego napisu.',
    });
    expect(formatTaskDescription(parsed.overview, parsed.sections)).toBe(
      description,
    );
  });

  it('reads plain text from older tasks as the description', () => {
    expect(readTaskReturn('Liczbę samogłosek.')).toEqual({
      type: '',
      description: 'Liczbę samogłosek.',
    });
    expect(readTaskReturn('- `a`\n- `b`')).toEqual({
      type: '',
      description: '- `a`\n- `b`',
    });
  });
});

describe('participant view of the method', () => {
  it('numbers the parameters and examples and shows the return type', () => {
    render(
      <TaskDescription
        description={formatTaskDescription('Policz samogłoski.', {
          parameters: [
            { id: 1, name: 'text', type: 'String', description: 'Napis.' },
            { id: 2, name: 'limit', type: 'int', description: '' },
          ],
          returnType: 'int',
          output: 'Liczbę samogłosek.',
          examples: [{ id: 1, input: '"ala"', output: '2', explanation: '' }],
        })}
      />,
    );

    expect(
      screen.getByRole('heading', { name: 'Parametry metody' }),
    ).toBeVisible();
    // One row a parameter: its number, name, type and what it means.
    const table = within(screen.getByRole('table', { name: 'Parametry' }));
    expect(
      table.getAllByRole('columnheader').map((header) => header.textContent),
    ).toEqual(['#Numer', 'Nazwa', 'Typ', 'Opis']);
    const second = within(table.getAllByRole('row')[2]);
    expect(second.getByRole('cell', { name: 'Parametr 2' })).toHaveTextContent(
      '2',
    );
    expect(
      second
        .getAllByRole('cell')
        .slice(1)
        .map((cell) => cell.textContent),
    ).toEqual(['limit', 'int', '—']);

    const returns = screen.getByRole('heading', { name: 'Metoda zwraca' });
    const section = within(returns.closest('section')!);
    expect(
      section.getAllByRole('term').map((term) => term.textContent),
    ).toEqual(['Typ', 'Opis']);
    expect(section.getAllByRole('definition')[0]).toHaveTextContent('int');

    expect(screen.getByRole('heading', { name: 'Przykłady' })).toBeVisible();
    expect(screen.getByRole('cell', { name: 'Przykład 1' })).toBeVisible();
  });
});

describe('Parametry in the task creator', () => {
  /** „Nowe zadanie” in the profile: the wizard, opened at the step named. */
  async function renderCreator(example = false) {
    render(
      <MemoryRouter>
        <CreateLobbyPage mode="task" example={example} />
      </MemoryRouter>,
    );
    const user = userEvent.setup();
    await openStep(user, 'Treść zadania');
    return user;
  }

  async function openStep(
    user: ReturnType<typeof userEvent.setup>,
    name: string,
  ) {
    await user.click(
      screen.getByRole('button', { name: new RegExp(`^Krok \\d+: ${name}`) }),
    );
  }

  /** The method's section: its signature (a line of code) and the parameters' terms. */
  function method() {
    const section = screen.getByRole('region', { name: 'Metoda' });
    const card = within(section);
    const signature = section.querySelector('.wizard-signature')!;
    const terms = () =>
      [...section.querySelectorAll('.wizard-param-term code')].map(
        (term) => term.textContent,
      );
    return { section, card, signature, terms };
  }

  it('takes the method from the code: only the descriptions are written', async () => {
    await renderCreator(true);
    const { card, signature, terms } = method();

    expect(signature).toHaveTextContent('int countVowels(String text)');
    expect(signature).not.toHaveAttribute('data-pending');
    expect(terms()).toEqual(['String text', 'int']);
    // Nothing from the code can be edited here, nor added or removed.
    expect(
      card.getAllByRole('textbox').map((box) => box.getAttribute('aria-label')),
    ).toEqual(['Opis parametru text', 'Opis wyniku metody']);
    expect(card.queryByRole('button')).not.toBeInTheDocument();
  });

  it("leaves nothing of the example's own words under another method", async () => {
    const user = await renderCreator(true);
    const input = () => screen.getByLabelText(/^Wejście przykładu 1/);
    expect(input()).toHaveValue('"codelobby"');

    await openStep(user, 'Pliki projektu');
    await user.upload(
      screen.getByLabelText('Pliki Java do importu'),
      new File(
        [
          'public class Solution { public static int sum(int[] values) { return 0; } }',
        ],
        'Solution.java',
      ),
    );
    await openStep(user, 'Treść zadania');

    await waitFor(() =>
      expect(method().signature).toHaveTextContent('int sum(int[] values)'),
    );
    expect(input()).toHaveValue('');
    expect(screen.getByLabelText('Opis parametru values')).toHaveValue('');
    expect(screen.getByLabelText('Opis wyniku metody')).toHaveValue('');
    // A task about a sum is not called „Policz małe samogłoski”.
    expect(screen.getByLabelText('Tytuł')).toHaveValue('');
    expect(screen.getByRole('textbox', { name: 'Opis' })).toHaveValue('');
  });

  it("keeps a title of one's own under another method", async () => {
    const user = await renderCreator(true);
    await user.clear(screen.getByLabelText('Tytuł'));
    await user.type(screen.getByLabelText('Tytuł'), 'Suma');
    await openStep(user, 'Pliki projektu');
    await user.upload(
      screen.getByLabelText('Pliki Java do importu'),
      new File(
        [
          'public class Solution { public static int sum(int[] values) { return 0; } }',
        ],
        'Solution.java',
      ),
    );
    await openStep(user, 'Treść zadania');
    await waitFor(() =>
      expect(method().signature).toHaveTextContent('int sum(int[] values)'),
    );
    expect(screen.getByLabelText('Tytuł')).toHaveValue('Suma');
    expect(screen.getByRole('textbox', { name: 'Opis' })).toHaveValue('');
  });

  it('keeps the words of each method while another one of the file is tried', async () => {
    const user = await renderCreator();
    await openStep(user, 'Pliki projektu');
    await user.upload(screen.getByLabelText('Pliki Java do importu'), [
      new File(
        [
          'public class Solution { public static int dodaj(int a, int b) { return 0; } public static boolean pierwsza(int n) { return true; } }',
        ],
        'Solution.java',
      ),
      new File(
        [
          'public class PublicTests { public static void main(String[] args) {} }',
        ],
        'PublicTests.java',
      ),
    ]);
    const pick = async (name: RegExp) => {
      await openStep(user, 'Testy i ranking');
      const choice =
        screen.getByLabelText<HTMLSelectElement>(/Metoda uczestnika/);
      await user.selectOptions(
        choice,
        [...choice.options].find(({ text }) => name.test(text))!,
      );
      await openStep(user, 'Treść zadania');
    };
    await pick(/dodaj/);
    await user.type(
      screen.getByLabelText('Opis parametru a'),
      'pierwszy składnik',
    );
    await user.type(screen.getByLabelText('Opis parametru b'), 'drugi');
    await user.type(screen.getByLabelText('Opis wyniku metody'), 'suma');

    await pick(/pierwsza/);
    expect(screen.getByLabelText('Opis parametru n')).toHaveValue('');
    expect(screen.getByLabelText('Opis wyniku metody')).toHaveValue('');
    await user.type(screen.getByLabelText('Opis parametru n'), 'liczba');

    await pick(/dodaj/);
    expect(screen.getByLabelText('Opis parametru a')).toHaveValue(
      'pierwszy składnik',
    );
    expect(screen.getByLabelText('Opis parametru b')).toHaveValue('drugi');
    expect(screen.getByLabelText('Opis wyniku metody')).toHaveValue('suma');
    await pick(/pierwsza/);
    expect(screen.getByLabelText('Opis parametru n')).toHaveValue('liczba');
  });

  it("keeps the example's words beside a helper, and has them back with its method", async () => {
    const user = await renderCreator(true);
    const input = () => screen.getByLabelText(/^Wejście przykładu 1/);
    const code = (methods: string) =>
      user.upload(
        screen.getByLabelText('Pliki Java do importu'),
        new File(
          ['public class Solution { ' + methods + ' }'],
          'Solution.java',
        ),
      );
    const own = 'public static int countVowels(String text) { return 0; }';

    // Two methods to choose from: not another method yet.
    await openStep(user, 'Pliki projektu');
    await code(
      own + ' public static boolean isVowel(char c) { return false; }',
    );
    await openStep(user, 'Treść zadania');
    expect(input()).toHaveValue('"codelobby"');

    // Left in the middle of typing, it was another method for a moment.
    await openStep(user, 'Pliki projektu');
    await code('public static int count(String text) { return 0; }');
    await openStep(user, 'Treść zadania');
    expect(input()).toHaveValue('');
    expect(screen.getByLabelText('Tytuł')).toHaveValue('');
    await openStep(user, 'Pliki projektu');
    await code(own);
    await openStep(user, 'Treść zadania');
    expect(screen.getByLabelText('Tytuł')).toHaveValue(
      'Policz małe samogłoski',
    );
    expect(input()).toHaveValue('"codelobby"');
    expect(screen.getByLabelText('Opis parametru text')).toHaveValue(
      'Dowolny napis, może być pusty.',
    );
  });

  it('says what an example lacks only after „Dalej”, not while the next one is written', async () => {
    const user = await renderCreator(true);
    const output = (number: number) =>
      screen.getByLabelText('Wynik przykładu ' + number);
    await user.clear(output(1));
    await user.click(screen.getByRole('button', { name: /^Dalej/ }));
    expect(
      screen.getByText('Dopisz wynik przykładu 1 albo usuń ten przykład.'),
    ).toBeVisible();
    await user.type(output(1), '3');
    expect(screen.queryByText(/^Dopisz wynik/)).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Dodaj przykład' }));
    await user.type(screen.getByLabelText(/^Wejście przykładu 2/), '"a');

    expect(screen.queryByText(/^Dopisz wynik/)).toBeNull();
  });

  it('says what the code will fill in, and fills it once the method is there', async () => {
    const user = await renderCreator();
    const { section, signature } = method();

    // Only a sample of a signature, quieter, and where it will come from.
    expect(signature).toHaveAttribute('data-pending');
    expect(section).toHaveTextContent(
      'Dodaj kod w kroku „Pliki projektu”: sygnatura weźmie się z niego.',
    );
    // A description written before the code stays with its parameter.
    await user.type(screen.getByLabelText('Opis parametru 1'), 'Liczba.');

    await openStep(user, 'Pliki projektu');
    await user.upload(
      screen.getByLabelText('Pliki Java do importu'),
      new File(
        [
          'public class Solution { public static int solve(int value) { return value; } }',
        ],
        'Solution.java',
      ),
    );
    await openStep(user, 'Treść zadania');

    await waitFor(() =>
      expect(method().signature).toHaveTextContent('int solve(int value)'),
    );
    expect(method().terms()).toEqual(['int value', 'int']);
    expect(screen.getByLabelText('Opis parametru value')).toHaveValue(
      'Liczba.',
    );
  });
});
