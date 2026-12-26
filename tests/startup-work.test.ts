import { expect, it } from 'vitest';

const sources = import.meta.glob<string>('../src/**/*.{ts,tsx}', {
  query: '?raw',
  import: 'default',
  eager: true,
});

it('makes no format of dates or numbers as the code is read', () => {
  // The first one costs some 15 ms on a fast computer and four times that on a slow one, on every page
  // of the site, also on those that format nothing: made on first use instead (shared/onceNeeded.ts).
  const atOnce = Object.entries(sources)
    .filter(([, text]) =>
      /^(?:export )?(?:const|let|var) \w+ = new Intl\./m.test(text),
    )
    .map(([file]) => file);
  expect(atOnce).toEqual([]);
  expect(Object.keys(sources).length).toBeGreaterThan(100);
});
