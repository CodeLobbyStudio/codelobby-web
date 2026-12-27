import { expect, it } from 'vitest';
import {
  audit,
  copies,
  simulations,
} from '../src/app/pages/guide/proofNumbers';

// The page of the proof says how many trials there were: never that there were none.
it('has a real trial behind each number of the proof', () => {
  const { wrong, otherReason, ...tried } = audit;
  for (const value of Object.values(tried)) expect(value).toBeGreaterThan(0);
  expect(wrong + otherReason).toBeLessThan(audit.solutions / 20);
  // The page says „ani razu” in words: another number needs another sentence.
  expect(copies.wrong).toBe(0);
  expect(copies.pairs).toBe(
    (copies.rankings * copies.programs * (copies.programs - 1)) / 2,
  );
  expect(simulations).toHaveLength(9);
  for (const row of simulations) {
    expect(row.rankings).toBe(simulations[0]!.rankings);
    // What the theorem allows, with room for chance.
    expect(row.worst).toBeLessThan(5);
  }
});

it('takes the upper end of the exact 99 % interval when no verdict differs', () => {
  const upper = 100 * (1 - 0.01 ** (1 / audit.solutions));
  expect(audit.wrong).toBe(0);
  expect(audit.upper).toBeGreaterThanOrEqual(upper);
  expect(audit.upper).toBeLessThan(upper + 0.01);
});
