import { afterEach, beforeEach, expect, it, vi } from 'vitest';

vi.mock('virtual:home-ahead', () => ({
  default: ['home', '<section>Hasło</section>', '<section>Edytor</section>'],
}));

const box = () =>
  document.querySelector<HTMLElement>('body > [aria-hidden="true"][inert]');

beforeEach(() => {
  vi.resetModules();
  vi.stubGlobal('requestIdleCallback', (work: IdleRequestCallback) =>
    window.setTimeout(() =>
      work({ didTimeout: false, timeRemaining: () => 50 }),
    ),
  );
  vi.stubGlobal('cancelIdleCallback', (id: number) => window.clearTimeout(id));
  window.matchMedia ??= (() => ({ matches: false })) as never;
});

afterEach(() => vi.unstubAllGlobals());

it('lays the home page out a part at a time, unseen, and takes it out again', async () => {
  const { homeAhead } = await import('../src/app/homeAhead');
  // Each part is there only for a moment.
  const seen: string[] = [];
  let looks: HTMLElement | null = null;
  const watch = new MutationObserver(() => {
    const now = box();
    if (!now) return;
    looks = now;
    seen.push(
      `${now.textContent}${now.querySelector('.home img.home-dusk') ? ' i zmierzch' : ''}`,
    );
  });
  watch.observe(document.body, { childList: true, subtree: true });
  homeAhead(0);
  await vi.waitFor(() => expect(seen).toContain('Edytor'), 3000);
  await vi.waitFor(() => expect(box()).toBeNull(), 3000);
  watch.disconnect();
  expect([...new Set(seen)].filter(Boolean)).toEqual([
    'Hasło i zmierzch',
    'Edytor',
  ]);
  expect(Number(looks!.style.opacity)).toBeLessThan(0.004);
  // Once for the whole visit.
  expect(homeAhead(0)).toBeUndefined();
});

it('stops when its page is left, and has nothing to do after the home page', async () => {
  const { homeAhead, homeSeen } = await import('../src/app/homeAhead');
  const stop = homeAhead(0);
  await new Promise<void>((there) => {
    const watch = new MutationObserver(() => {
      if (!box()) return;
      watch.disconnect();
      there();
    });
    watch.observe(document.body, { childList: true });
  });
  stop!();
  expect(box()).toBeNull();
  await new Promise((later) => setTimeout(later, 50));
  expect(box()).toBeNull();
  homeSeen();
  expect(homeAhead(0)).toBeUndefined();
});
