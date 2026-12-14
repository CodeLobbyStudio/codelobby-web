import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { lobbyApi } from '../src/features/lobby/lobbyApi';
import {
  fetchReviewAhead,
  readReview,
  takeReviewBase,
  type ReviewBase,
} from '../src/features/lobby/reviewAhead';
import { TransitionLink } from '../src/shared/components/TransitionLink';

vi.mock('../src/features/lobby/SubmissionReviewPage', () => ({
  default: () => null,
}));
// The page brings the code editor with it; its own code is not what is tried here.
vi.mock('../src/features/workspace/javaEditorAhead', () => ({
  loadJavaEditor: () => Promise.resolve(),
  loadEditorForPage: () => Promise.resolve(),
}));

const waits = new Map<string, { done: () => void; fail: () => void }>();
const ahead = vi.fn(
  (name: string) =>
    new Promise<void>((resolve, reject) =>
      waits.set(name, {
        done: resolve,
        fail: () => reject(new Error('offline')),
      }),
    ),
);

beforeEach(() => {
  vi.useFakeTimers();
  waits.clear();
  ahead.mockClear();
  render(
    <MemoryRouter initialEntries={['/results']}>
      <Routes>
        <Route
          path="/results"
          element={
            <ul>
              {['celina', 'bartek'].map((name) => (
                <li key={name} data-opens>
                  <TransitionLink to={`/${name}`} ahead={() => ahead(name)}>
                    {name}
                  </TransitionLink>
                </li>
              ))}
            </ul>
          }
        />
        <Route path="/:name" element={<h1>Rozwiązanie</h1>} />
      </Routes>
    </MemoryRouter>,
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const row = (name: string) =>
  screen.getByRole('link', { name }).closest('li') as HTMLElement;
const settle = () => act(() => vi.advanceTimersByTimeAsync(0));

it('opens a row once its page is ready, the results staying and the row marked meanwhile', async () => {
  fireEvent.click(screen.getByRole('link', { name: 'celina' }));
  await settle();
  expect(row('celina')).toHaveAttribute('data-opening');
  expect(screen.queryByRole('heading')).not.toBeInTheDocument();

  waits.get('celina')!.done();
  await settle();
  expect(screen.getByRole('heading', { name: 'Rozwiązanie' })).toBeVisible();
});

it('opens only the last of several rows clicked while waiting', async () => {
  fireEvent.click(screen.getByRole('link', { name: 'celina' }));
  fireEvent.click(screen.getByRole('link', { name: 'bartek' }));
  expect(row('celina')).not.toHaveAttribute('data-opening');
  expect(row('bartek')).toHaveAttribute('data-opening');

  waits.get('celina')!.done();
  await settle();
  expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  waits.get('bartek')!.done();
  await settle();
  expect(screen.getByRole('heading')).toBeVisible();
});

it('opens the page anyway after a failure', async () => {
  fireEvent.click(screen.getByRole('link', { name: 'celina' }));
  waits.get('celina')!.fail();
  await settle();
  expect(screen.getByRole('heading')).toBeVisible();
});

it('waits for a slow answer no longer than three seconds', async () => {
  fireEvent.click(screen.getByRole('link', { name: 'celina' }));
  await act(() => vi.advanceTimersByTimeAsync(2900));
  expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  await act(() => vi.advanceTimersByTimeAsync(200));
  expect(screen.getByRole('heading')).toBeVisible();
});

it('fetches ahead when the pointer rests on a link, not when it only passes', async () => {
  const link = screen.getByRole('link', { name: 'celina' });
  fireEvent.pointerEnter(link);
  await act(() => vi.advanceTimersByTimeAsync(30));
  fireEvent.pointerLeave(link);
  await act(() => vi.advanceTimersByTimeAsync(200));
  expect(ahead).not.toHaveBeenCalled();

  fireEvent.pointerEnter(link);
  await act(() => vi.advanceTimersByTimeAsync(80));
  expect(ahead).toHaveBeenCalledTimes(1);
});

it('gives the opened page what was fetched ahead, once and only while it is fresh', async () => {
  vi.useRealTimers();
  const review = vi
    .spyOn(lobbyApi, 'submissionReview')
    .mockResolvedValue({ submissionId: 22 } as never);
  vi.spyOn(lobbyApi, 'submissionGrade').mockResolvedValue({
    state: 'QUEUED',
  } as never);
  const base = {
    lobby: { id: 17 },
    submissions: [],
    rankings: [],
  } as unknown as ReviewBase;
  const now = vi.spyOn(performance, 'now').mockReturnValue(1000);

  await fetchReviewAhead(base, 22);
  await fetchReviewAhead(base, 22);
  await expect(takeReviewBase(17)).resolves.toBe(base);
  await readReview(17, 22);
  expect(review).toHaveBeenCalledTimes(1);

  // A minute later the solution is asked for again, not shown from memory.
  now.mockReturnValue(61_000);
  expect(takeReviewBase(17)).toBeUndefined();
  await readReview(17, 22);
  expect(review).toHaveBeenCalledTimes(2);
});
