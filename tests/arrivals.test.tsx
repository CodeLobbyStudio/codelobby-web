import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ArrivalNews } from '../src/features/lobby/ArrivalNews';
import { later, nextMessage } from '../src/features/auth/later';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

const person = (userId: number, displayName: string) => ({
  userId,
  displayName,
});
const ada = person(1, 'Ada Nowak');
const jan = person(2, 'Jan Lis');

it('says who comes to the lobby: one by name, several at once as a number', () => {
  const { rerender } = render(<ArrivalNews people={[ada]} seats={19} />);
  const news = screen.getByRole('status');
  const wait = () => act(() => void vi.advanceTimersByTime(1600));
  wait();
  // Whoever is there when the room opens is read with the page.
  expect(news).toBeEmptyDOMElement();

  rerender(<ArrivalNews people={[ada, jan]} seats={19} />);
  expect(news).toBeEmptyDOMElement();
  wait();
  expect(news).toHaveTextContent('Dołącza Jan Lis. W lobby 2 z 19.');

  const more = [3, 4, 5].map((id) => person(id, `Osoba ${id}`));
  rerender(<ArrivalNews people={[ada, jan, more[0]!]} seats={19} />);
  act(() => void vi.advanceTimersByTime(500));
  rerender(<ArrivalNews people={[ada, jan, ...more]} seats={19} />);
  wait();
  expect(news).toHaveTextContent('Dołączyły 3 osoby. W lobby 5 z 19.');

  // Somebody leaving is no arrival.
  rerender(<ArrivalNews people={[ada, ...more]} seats={19} />);
  wait();
  expect(news).toHaveTextContent('Dołączyły 3 osoby. W lobby 5 z 19.');
});

it('says a long wait in hours, and never „tomorrow”', () => {
  const hours = (count: number) => later(count * 3_600_000);
  expect(later(40_000)).toBe('za 40 s');
  expect(later(12 * 60_000)).toBe('za 12 min');
  expect([2, 5, 12, 22].map(hours)).toEqual([
    'za 2 godziny',
    'za 5 godzin',
    'za 12 godzin',
    'za 22 godziny',
  ]);
  expect(nextMessage(11 * 3_600_000)).toBe(
    'Następną wyślemy najwcześniej za 11 godzin.',
  );
  expect(nextMessage(undefined)).toContain('24 godziny');
});
