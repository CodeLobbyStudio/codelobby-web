import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TaskDescriptionFields } from '../src/features/lobby/TaskDescriptionFields';
import type { TaskDescriptionSections } from '../src/features/workspace/formatTaskDescription';

type FakeAnimation = {
  element: Element;
  keyframes: Keyframe[];
  finish: () => void;
};

const originalAnimate = HTMLElement.prototype.animate;
let animations: FakeAnimation[] = [];

beforeEach(() => {
  animations = [];
  HTMLElement.prototype.animate = function (keyframes) {
    const listeners: Record<string, (() => void)[]> = {};
    animations.push({
      element: this,
      keyframes: keyframes as Keyframe[],
      finish: () => listeners.finish?.forEach((listener) => listener()),
    });
    return {
      addEventListener: (type: string, listener: () => void) => {
        (listeners[type] ??= []).push(listener);
      },
      cancel: () => {},
    } as unknown as Animation;
  };
});

afterEach(() => {
  vi.restoreAllMocks();
  HTMLElement.prototype.animate = originalAnimate;
});

function Fields({ initial }: { initial: TaskDescriptionSections }) {
  const [sections, setSections] = useState(initial);
  return (
    <TaskDescriptionFields
      title="Policz"
      codeHint="z kodu"
      description=""
      overview="Opis."
      sections={sections}
      onTitle={() => {}}
      onOverview={() => {}}
      onSections={(patch) =>
        setSections((current) => ({ ...current, ...patch }))
      }
    />
  );
}

const firstExample = { id: -1, input: '"ala"', output: '2', explanation: '' };

describe('adding and removing examples and constraints', () => {
  it('fades in only items added after the page opens', async () => {
    const user = userEvent.setup();
    render(<Fields initial={{ examples: [firstExample] }} />);

    expect(animations).toHaveLength(0);

    await user.click(screen.getByRole('button', { name: 'Dodaj przykład' }));
    await user.click(
      screen.getByRole('button', { name: 'Dodaj ograniczenie' }),
    );

    expect(animations).toHaveLength(2);
    for (const { keyframes } of animations) {
      expect(keyframes[0]).toMatchObject({ opacity: 0 });
      expect(keyframes[0]).not.toHaveProperty('height');
      expect(keyframes[1]).toMatchObject({ opacity: 1 });
    }
    expect(
      animations[0].element.contains(
        screen.getByRole('textbox', { name: 'Wejście przykładu 2' }),
      ),
    ).toBe(true);
  });

  it('slides what is below a new example down into place', async () => {
    // jsdom has no layout: put the next card below however many examples there are.
    const below = '[aria-labelledby="create-constraints-title"]';
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: HTMLElement) {
        const examples = document.querySelectorAll(
          '[aria-labelledby="create-examples-title"] .wizard-example',
        ).length;
        return { top: this.matches(below) ? examples * 100 : 0 } as DOMRect;
      },
    );
    const user = userEvent.setup();
    render(<Fields initial={{ examples: [firstExample] }} />);
    const next = document.querySelector(below);

    await user.click(screen.getByRole('button', { name: 'Dodaj przykład' }));

    const move = animations.find(({ element }) => element === next);
    expect(move?.keyframes).toEqual([
      { transform: 'translateY(-100px)' },
      { transform: 'none' },
    ]);
  });

  it('fades an item out before removing it and keeps edits made meanwhile', async () => {
    const user = userEvent.setup();
    render(
      <Fields
        initial={{
          examples: [firstExample, { ...firstExample, id: -2, input: '' }],
        }}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Usuń przykład 1' }));

    expect(animations[0].keyframes.at(-1)).toMatchObject({ opacity: 0 });
    // Still there while it fades out; the one after it has its new number already.
    const inputs = () =>
      screen.getAllByRole('textbox', { name: 'Wejście przykładu 1' });
    expect(
      inputs().map((field) => (field as HTMLTextAreaElement).value),
    ).toEqual(['"ala"', '']);

    await user.type(inputs()[1], '"ola"');
    act(() => animations[0].finish());

    expect(inputs()).toHaveLength(1);
    expect(inputs()[0]).toHaveValue('"ola"');
  });

  it('brings back what was removed, in its place, and moves the focus', async () => {
    const user = userEvent.setup();
    render(
      <Fields
        initial={{
          examples: [
            firstExample,
            { ...firstExample, id: -2, input: '"ola"' },
            { ...firstExample, id: -3, input: '"ela"' },
          ],
        }}
      />,
    );
    const inputs = () =>
      screen
        .getAllByRole('textbox', { name: /^Wejście przykładu/ })
        .map((field) => (field as HTMLTextAreaElement).value);

    await user.click(screen.getByRole('button', { name: 'Usuń przykład 2' }));
    act(() => animations[0].finish());
    // In a browser what folds cannot hold the focus; the one in its place gets it.
    expect(inputs()).toEqual(['"ala"', '"ela"']);
    expect(screen.getByRole('group', { name: 'Przykład 2' })).toHaveFocus();
    expect(screen.getByText('Usunięto przykład 2.')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Cofnij' }));
    expect(inputs()).toEqual(['"ala"', '"ola"', '"ela"']);
    expect(screen.getByRole('group', { name: 'Przykład 2' })).toHaveFocus();
    expect(screen.queryByText(/^Usunięto/)).toBeNull();
  });

  it('just removes an empty one, and the last one gives the focus to the button', async () => {
    const user = userEvent.setup();
    render(<Fields initial={{ constraints: [{ id: 1, text: ' ' }] }} />);

    await user.click(
      screen.getByRole('button', { name: 'Usuń ograniczenie 1' }),
    );
    act(() => animations[0].finish());

    expect(screen.queryByText(/^Usunięto/)).toBeNull();
    expect(
      screen.getByRole('button', { name: 'Dodaj ograniczenie' }),
    ).toHaveFocus();
  });

  it('never gives a new item the number of one that is there already', async () => {
    const user = userEvent.setup();
    // As after coming back to the step, or loading the page again: the items were made before.
    render(
      <Fields
        initial={{
          examples: [{ ...firstExample, id: 1 }],
          constraints: [{ id: 1, text: 'n ≥ 1' }],
        }}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Dodaj przykład' }));
    await user.keyboard('"nowy"');
    await user.click(
      screen.getByRole('button', { name: 'Dodaj ograniczenie' }),
    );
    await user.keyboard('n ≤ 9');

    expect(
      screen.getByRole('textbox', { name: 'Wejście przykładu 1' }),
    ).toHaveValue('"ala"');
    expect(
      screen.getByRole('textbox', { name: 'Wejście przykładu 2' }),
    ).toHaveValue('"nowy"');
    expect(screen.getByRole('textbox', { name: 'Ograniczenie 1' })).toHaveValue(
      'n ≥ 1',
    );
    expect(screen.getByRole('textbox', { name: 'Ograniczenie 2' })).toHaveValue(
      'n ≤ 9',
    );
  });

  it('splits constraints at line breaks: Enter goes on, a pasted list is taken apart', async () => {
    const user = userEvent.setup();
    render(<Fields initial={{ constraints: [{ id: 1, text: '' }] }} />);
    const texts = () =>
      screen
        .getAllByRole('textbox', { name: /^Ograniczenie/ })
        .map((field) => (field as HTMLTextAreaElement).value);

    await user.click(screen.getByRole('textbox', { name: 'Ograniczenie 1' }));
    // Only the signs of a list pasted, with nothing after them: nothing to write down.
    await user.paste('- \n- ');
    expect(texts()).toEqual(['']);
    // Nothing written: Enter has nothing to go on from.
    await user.keyboard('{Enter}');
    expect(texts()).toEqual(['']);
    await user.keyboard('raz{Enter}');
    expect(texts()).toEqual(['raz', '']);
    expect(
      screen.getByRole('textbox', { name: 'Ograniczenie 2' }),
    ).toHaveFocus();

    await user.paste('- dwa\n•  trzy\n\n* cztery\n');
    expect(texts()).toEqual(['raz', 'dwa', 'trzy', 'cztery']);
    const last = screen.getByRole<HTMLTextAreaElement>('textbox', {
      name: 'Ograniczenie 4',
    });
    expect(last).toHaveFocus();

    // In the middle of one: cut there, the caret at the start of the rest.
    last.setSelectionRange(3, 3);
    await user.keyboard('{Enter}');
    expect(texts()).toEqual(['raz', 'dwa', 'trzy', 'czt', 'ery']);
    const rest = screen.getByRole<HTMLTextAreaElement>('textbox', {
      name: 'Ograniczenie 5',
    });
    expect(rest).toHaveFocus();
    expect(rest.selectionStart).toBe(0);
  });

  it('fades constraints in and folds them away like examples', async () => {
    const user = userEvent.setup();
    render(<Fields initial={{ constraints: [{ id: -1, text: 'n ≥ 1' }] }} />);

    await user.click(
      screen.getByRole('button', { name: 'Dodaj ograniczenie' }),
    );

    const added = screen.getByRole('textbox', { name: 'Ograniczenie 2' });
    expect(animations).toHaveLength(1);
    expect(animations[0].element.contains(added)).toBe(true);
    expect(animations[0].keyframes[0]).toMatchObject({ opacity: 0 });
    expect(added).toHaveFocus();

    animations = [];
    await user.click(
      screen.getByRole('button', { name: 'Usuń ograniczenie 1' }),
    );

    // The item and what is in it: nothing else moves here (jsdom has no layout).
    for (const { element, keyframes } of animations) {
      expect(animations[0].element.contains(element)).toBe(true);
      expect(keyframes.at(-1)).toMatchObject({ opacity: 0 });
    }
    // Still there while it folds away; the one after it has its new number already.
    expect(
      screen.getAllByRole('textbox', { name: 'Ograniczenie 1' }),
    ).toHaveLength(2);
    act(() => animations[0].finish());

    expect(screen.getAllByRole('textbox', { name: /^Ograniczenie/ })).toEqual([
      screen.getByRole('textbox', { name: 'Ograniczenie 1' }),
    ]);
    expect(screen.getByRole('textbox', { name: 'Ograniczenie 1' })).toHaveValue(
      '',
    );
  });

  it('moves the bottom of the card frame along with its list', async () => {
    const user = userEvent.setup();
    render(<Fields initial={{ constraints: [{ id: -1, text: 'n ≥ 1' }] }} />);
    const card = screen
      .getByRole('heading', { name: 'Ograniczenia' })
      .closest('section')!;
    card.style.borderBottom = '1px solid rgb(52, 52, 58)';
    // jsdom has no layout: the card is 100px plus 36px for each shown constraint.
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: HTMLElement) {
        const rows = Array.from(
          this.querySelectorAll<HTMLElement>('.wizard-constraint'),
        ).filter((row) => row.style.display !== 'none').length;
        const height = this === card ? 100 + rows * 36 : 0;
        return { top: 0, bottom: height, height } as DOMRect;
      },
    );
    const clips = () =>
      animations
        .filter(
          ({ element, keyframes }) => element === card && keyframes[0].clipPath,
        )
        .map(({ keyframes }) => keyframes.map(({ clipPath }) => clipPath));

    await user.click(
      screen.getByRole('button', { name: 'Dodaj ograniczenie' }),
    );

    // Grown by a row: the bottom starts where it was and comes down.
    expect(clips()).toEqual([
      [
        expect.stringMatching(/^inset\(0 0 36px 0/),
        expect.stringMatching(/^inset\(0 0 0px 0/),
      ],
    ]);

    animations = [];
    await user.click(
      screen.getByRole('button', { name: 'Usuń ograniczenie 2' }),
    );

    // Folding a row away: the bottom goes up to where it will end and stays.
    expect(clips()).toEqual([
      [
        expect.stringMatching(/^inset\(0 0 0px 0/),
        expect.stringMatching(/^inset\(0 0 36px 0/),
      ],
    ]);
    expect(card).toHaveClass('flow-frame');
    const fold = animations.find(({ element }) =>
      element.matches('.wizard-constraint'),
    )!;
    act(() => fold.finish());

    expect(
      screen.getAllByRole('textbox', { name: /^Ograniczenie/ }),
    ).toHaveLength(1);
    expect(card).not.toHaveClass('flow-frame');
  });
});
