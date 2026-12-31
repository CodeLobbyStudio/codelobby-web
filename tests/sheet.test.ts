import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { foldSheet, sheetFold } from '../src/features/auth/sheet';
import { anchorOf } from '../src/app/scrollToSection';

const { classList } = document.documentElement;

beforeEach(() => {
  vi.useFakeTimers();
  document.startViewTransition = vi.fn() as never;
  document.body.innerHTML =
    '<div class="account-sheet"><div class="auth-panel"></div></div>';
});
afterEach(() => {
  vi.useRealTimers();
  classList.remove('page-transition', sheetFold);
  document.body.innerHTML = '';
  delete (document as { startViewTransition?: unknown }).startViewTransition;
});

it('leaves a panel once, however many times the way back is clicked', () => {
  const then = vi.fn();
  foldSheet(then);
  foldSheet(then);
  expect(then).toHaveBeenCalledTimes(1);
  // The same panel still there a while later can be left again.
  vi.advanceTimersByTime(2000);
  foldSheet(then);
  expect(then).toHaveBeenCalledTimes(2);
});

it('folds the panel in the change of pages, and leaves no mark where none came', () => {
  foldSheet(() => classList.add('page-transition'));
  expect(classList.contains(sheetFold)).toBe(true);

  classList.remove('page-transition', sheetFold);
  document
    .querySelector('.auth-panel')!
    .replaceWith(
      Object.assign(document.createElement('div'), { className: 'auth-panel' }),
    );
  foldSheet(() => undefined);
  expect(classList.contains(sheetFold)).toBe(false);
});

it('reads the part an address names, none when its end was cut off', () => {
  expect(anchorOf('#us%C5%82ugi')).toBe('usługi');
  expect(anchorOf('#us%C5%8')).toBe('');
  expect(anchorOf('')).toBe('');
});
