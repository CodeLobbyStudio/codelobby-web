import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ParticipantPreview } from '../src/features/lobby/ParticipantPreview';
import { loadTaskWorkspace } from '../src/features/workspace/taskWorkspaceAhead';
import { noPublicTests } from '../src/features/workspace/workspaceNotes';

// The preview is the participant's page: here its code is there from the start.
beforeAll(() => loadTaskWorkspace());

vi.mock('../src/features/workspace/JavaEditor', () => ({
  JavaEditor: ({
    file,
    files,
  }: {
    file?: { path: string; role: string };
    files?: { path: string; content: string }[];
  }) =>
    file && (
      <textarea
        // As the editor's own text input: typing into it is what the preview answers.
        className="inputarea"
        aria-label={file.path}
        value={files?.find(({ path }) => path === file.path)?.content}
        readOnly={file.role === 'READ_ONLY'}
      />
    ),
}));

const file = (path: string, type: 'EDITABLE' | 'READ_ONLY', content: string) =>
  ({ path, type, content }) as const;
const solution = file('src/Solution.java', 'EDITABLE', 'class Solution {}');
const helpers = file('src/Helpers.java', 'READ_ONLY', 'class Helpers {}');
const publicTests = {
  path: 'tests/PublicTests.java',
  type: 'VISIBLE_TEST' as const,
  content: '// publiczne',
};
const hiddenTests = {
  path: 'tests/HiddenTests.java',
  type: 'HIDDEN_TEST' as const,
  content: '// ukryte',
};

function show(props: Partial<ComponentProps<typeof ParticipantPreview>> = {}) {
  render(
    <ParticipantPreview
      title="Policz"
      description="Policz samogłoski."
      files={[hiddenTests, publicTests, helpers, solution]}
      visible
      minutes={30}
      {...props}
    />,
    { wrapper: MemoryRouter },
  );
  return within(
    screen.getByRole('complementary', { name: 'Podgląd uczestnika' }),
  );
}

beforeEach(() => localStorage.clear());

describe('the participant preview', () => {
  it("is the participant's editor with the files the server gives them", async () => {
    const preview = show();

    expect(preview.getByText('Policz samogłoski.')).toBeVisible();
    expect(preview.getByRole('timer')).toHaveTextContent('30:00');
    // The file to fill in is open, the other only to read; no tests, not even the public ones.
    expect(
      preview.getByRole('button', {
        name: 'src/Helpers.java (tylko do odczytu)',
      }),
    ).toBeVisible();
    expect(preview.queryByRole('button', { name: /Tests/ })).toBeNull();
    expect(preview.getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
      'Solution.java',
    ]);
    const code = await preview.findByRole('textbox');
    expect(code).toHaveValue('class Solution {}');
    expect(code).toHaveAttribute('readonly');
  });

  it('says that it is a preview when someone types, runs, hands in or leaves', async () => {
    const user = userEvent.setup();
    const onEditFiles = vi.fn();
    const preview = show({ onEditFiles });
    // The note on the screen; the same words also go to a screen reader's status.
    const note = () =>
      preview.queryByText(/^To tylko podgląd/, { selector: '[data-shown] *' });
    const shown = () => note()?.closest('[data-shown]');

    for (const name of [/Run/, /Oddaj rozwiązanie/, /Wyjdź do lobby/]) {
      await user.click(preview.getByRole('button', { name }));
      expect(note()).toHaveTextContent('Ten przycisk zadziała u uczestnika');
      expect(shown()).toHaveAttribute('data-shown', 'true');
      expect(screen.queryByRole('dialog')).toBeNull();
      await user.keyboard('{Escape}');
      expect(shown()).toHaveAttribute('data-shown', 'false');
    }

    await user.type(await preview.findByRole('textbox'), 'x');
    expect(note()).toHaveTextContent('Kod zmienisz w kroku „Pliki projektu”.');
    await user.click(
      preview.getByRole('button', { name: 'Przejdź do plików' }),
    );
    expect(onEditFiles).toHaveBeenCalledOnce();
  });

  it('folds its panels without changing how the real editor opens', async () => {
    const user = userEvent.setup();
    const preview = show();

    await user.click(
      preview.getByRole('button', { name: 'Ukryj treść zadania' }),
    );
    expect(
      preview.getByRole('button', { name: 'Pokaż treść zadania' }),
    ).toBeVisible();
    expect(localStorage).toHaveLength(0);
  });

  it('tells what the participant will read without public tests', () => {
    const preview = show({ files: [solution, hiddenTests] });

    expect(preview.getByText(noPublicTests)).toBeVisible();
    expect(preview.queryByRole('button', { name: /Run/ })).toBeNull();
  });

  it('has something to say before anything is written', () => {
    const preview = show({ title: ' ', description: '', files: [] });

    expect(
      preview.getByText('Zacznij pisać, aby zobaczyć opis zadania.'),
    ).toBeVisible();
    expect(
      preview.getByText('Tu uczestnik zobaczy kod z kroku „Pliki projektu”.'),
    ).toBeVisible();
    expect(preview.queryByText('Kod zapisany')).toBeNull();
  });

  it('is made only with the first look at it', () => {
    const preview = show({ visible: false });

    expect(preview.queryByText('Policz samogłoski.')).toBeNull();
  });
});
