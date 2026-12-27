import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { inferJavaTests } from '../src/features/lobby/inferJavaTests';
import { JavaTestSettings } from '../src/features/lobby/JavaTestSettings';
import { newTestsFile } from '../src/features/lobby/javaTestClass';
import type { TaskFile } from '../src/features/lobby/lobbyApi';
import { TaskDescriptionFields } from '../src/features/lobby/TaskDescriptionFields';
import { sharedClass } from '../src/features/lobby/sharedClasses';

const solution: TaskFile = {
  path: 'src/Solution.java',
  type: 'EDITABLE',
  content:
    'class Solution { public ListNode reverse(ListNode head) { return head; } }',
};
const tests: TaskFile = {
  path: 'tests/PublicTests.java',
  type: 'VISIBLE_TEST',
  content:
    'import codelobby.testing.Cases; public class PublicTests { public static void main(String[] args) throws Exception { try (var tests = new Cases()) { tests.equal("a", ListNode.of(1), ListNode.of(1)); } } }',
};

function settings(files: TaskFile[], onAddShared = vi.fn()) {
  render(
    <JavaTestSettings
      files={files}
      inference={inferJavaTests(files)}
      selectMethod={vi.fn()}
      layout="flow"
      onEditFiles={vi.fn()}
      onAddShared={onAddShared}
    />,
  );
  return onAddShared;
}

it('offers to add the class the method uses and no file has', async () => {
  const onAddShared = settings([solution, tests]);
  expect(screen.getByRole('alert')).toHaveTextContent(
    'Metoda używa klasy ListNode. Dodaj ją w pliku tylko do odczytu',
  );
  await userEvent.click(
    screen.getByRole('button', { name: 'Dodaj klasę ListNode' }),
  );
  expect(onAddShared).toHaveBeenCalledExactlyOnceWith('ListNode');
});

it('is content once the class is there', () => {
  const made = sharedClass('ListNode')!;
  settings([
    solution,
    { path: made.path, type: 'READ_ONLY', content: made.content },
    tests,
  ]);
  expect(screen.queryByRole('alert')).toBeNull();
  expect(
    screen.queryByRole('button', { name: /^Dodaj klasę/ }),
  ).not.toBeInTheDocument();
});

it('says that the tests are of a whole class', () => {
  settings([
    {
      path: 'src/Kolejka.java',
      type: 'EDITABLE',
      content: 'public class Kolejka { public int ile() { return 0; } }',
    },
    {
      ...tests,
      content: tests.content.replace(
        'tests.equal("a", ListNode.of(1), ListNode.of(1));',
        'tests.calls("a", Arrays.asList(null, 0), List.of("Kolejka", "ile"), List.of(List.of(), List.of()));',
      ),
    },
  ]);
  expect(screen.getByText('cała klasa Kolejka')).toBeVisible();
  expect(screen.queryByRole('alert')).toBeNull();
});

it('starts a new file of tests with an example of the right kind', () => {
  const example = (returnType: string, type: string) =>
    newTestsFile([solution], 'HIDDEN_TEST', {
      methodName: 'f',
      returnType,
      parameters: [{ name: 'x', type }],
    }).content;
  expect(example('ListNode', 'ListNode')).toContain(
    'tests.equal("zmien-mnie", ListNode.of(1, 2, 3), ListNode.of(1, 2, 3));',
  );
  // A void method is judged by its first argument.
  expect(example('void', 'int[]')).toContain(
    'tests.equal("zmien-mnie", new int[]{1}, new int[]{1});',
  );
  expect(example('int', 'Deque<Integer>')).toContain(
    'new ArrayDeque<>(List.of(1))',
  );
});

it('makes an empty class of any other name, and none of a name Java refuses', () => {
  expect(sharedClass('Wezel')?.content).toBe('public class Wezel {\n    \n}\n');
  expect(sharedClass('Węzeł')).toBeUndefined();
});

it('describes a whole class by its name, with no method to fill in', () => {
  render(
    <TaskDescriptionFields
      title="Kolejka"
      description=""
      overview=""
      sections={{ examples: [], parameters: [] }}
      codeHint="dodaj kod"
      wholeClass="kolejki.Kolejka"
      onTitle={vi.fn()}
      onOverview={vi.fn()}
      onSections={vi.fn()}
    />,
  );
  const method = screen.getByRole('region', { name: 'Metoda' });
  expect(method).toHaveTextContent('class Kolejka');
  expect(method).toHaveTextContent('co ma robić każda z nich');
  expect(screen.queryByLabelText('Opis wyniku metody')).toBeNull();
});
