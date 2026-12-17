import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { toggleInlineCode } from '../src/features/lobby/inlineCode';
import { TaskDescriptionFields } from '../src/features/lobby/TaskDescriptionFields';
import type { TaskDescriptionSections } from '../src/features/workspace/formatTaskDescription';

describe('toggleInlineCode', () => {
  it('marks the selected text and keeps the code selected', () => {
    const text = 'Uzupełnij countVowels w klasie.';
    const start = text.indexOf('countVowels');
    expect(toggleInlineCode(text, start, start + 11)).toEqual({
      value: 'Uzupełnij `countVowels` w klasie.',
      start: start + 1,
      end: start + 12,
    });
  });

  it('removes the mark when the code is selected again', () => {
    const text = 'Uzupełnij `countVowels` w klasie.';
    const start = text.indexOf('countVowels');
    expect(toggleInlineCode(text, start, start + 11)).toEqual({
      value: 'Uzupełnij countVowels w klasie.',
      start: start - 1,
      end: start + 10,
    });
    expect(toggleInlineCode(text, start - 1, start + 12).value).toBe(
      'Uzupełnij countVowels w klasie.',
    );
  });

  it('leaves surrounding spaces outside and marks each line on its own', () => {
    expect(toggleInlineCode('a  foo  b', 1, 7).value).toBe('a  `foo`  b');
    expect(toggleInlineCode('int x\n\nint y', 0, 12).value).toBe(
      '`int x`\n\n`int y`',
    );
  });

  it('marks the word at the caret, and inserts an empty pair where there is none', () => {
    // In a word: the word, with the caret where it was in it, and back.
    expect(toggleInlineCode('metoda countVowels.', 12, 12)).toEqual({
      value: 'metoda `countVowels`.',
      start: 13,
      end: 13,
    });
    expect(toggleInlineCode('metoda `countVowels`.', 13, 13)).toEqual({
      value: 'metoda countVowels.',
      start: 12,
      end: 12,
    });
    // Inside a mark of several words the whole mark goes.
    expect(toggleInlineCode('`int[] a` tu', 7, 7).value).toBe('int[] a tu');
    expect(toggleInlineCode('a  b', 2, 2)).toEqual({
      value: 'a `` b',
      start: 3,
      end: 3,
    });
  });

  it('never leaves a mark inside a mark', () => {
    // Several lines marked before: the marks go.
    const lines = toggleInlineCode('raz\ndwa', 0, 7);
    expect(lines.value).toBe('`raz`\n`dwa`');
    expect(toggleInlineCode(lines.value, lines.start, lines.end).value).toBe(
      'raz\ndwa',
    );
    // A part marked before: one mark around it all.
    expect(toggleInlineCode('ma `raz` i dwa', 0, 14).value).toBe(
      '`ma raz i dwa`',
    );
  });
});

function Fields() {
  const [overview, setOverview] = useState('Zwróć countVowels.');
  const [sections, setSections] = useState<TaskDescriptionSections>({});
  return (
    <TaskDescriptionFields
      title="Samogłoski"
      codeHint="z kodu"
      description={overview}
      overview={overview}
      sections={sections}
      onTitle={() => {}}
      onOverview={setOverview}
      onSections={(patch) =>
        setSections((current) => ({ ...current, ...patch }))
      }
    />
  );
}

describe('marking code in the description', () => {
  it('wraps the selection from the button and unwraps it with Ctrl+E', async () => {
    const user = userEvent.setup();
    render(<Fields />);
    const description = screen.getByRole('textbox', {
      name: 'Opis',
    }) as HTMLTextAreaElement;
    const start = description.value.indexOf('countVowels');
    description.setSelectionRange(start, start + 11);

    await user.click(screen.getByRole('button', { name: /Oznacz jako kod/ }));

    expect(description).toHaveValue('Zwróć `countVowels`.');
    expect(description).toHaveFocus();
    expect([description.selectionStart, description.selectionEnd]).toEqual([
      start + 1,
      start + 12,
    ]);

    fireEvent.keyDown(description, { key: 'e', ctrlKey: true });
    expect(description).toHaveValue('Zwróć countVowels.');
  });

  it('goes in as if typed, only what changes: Ctrl+Z takes it back', async () => {
    const user = userEvent.setup();
    render(<Fields />);
    const description = screen.getByRole('textbox', {
      name: 'Opis',
    }) as HTMLTextAreaElement;
    // As in a browser: the text goes into the field's selection, with its own undo.
    const typed: unknown[] = [];
    document.execCommand = (command, _ui, text = '') => {
      typed.push([command, text]);
      const { selectionStart: from, selectionEnd: to, value } = description;
      fireEvent.change(description, {
        target: { value: value.slice(0, from) + text + value.slice(to) },
      });
      return true;
    };
    try {
      description.setSelectionRange(8, 8);
      await user.click(screen.getByRole('button', { name: /Oznacz jako kod/ }));
    } finally {
      Reflect.deleteProperty(document, 'execCommand');
    }

    expect(typed).toEqual([['insertText', '`countVowels`']]);
    expect(description).toHaveValue('Zwróć `countVowels`.');
    expect(description.selectionStart).toBe(9);
  });
});
