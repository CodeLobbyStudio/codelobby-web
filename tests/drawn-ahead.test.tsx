import { act, render } from '@testing-library/react';
import { useEffect } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { DrawnAhead } from '../src/features/lobby/DrawnAhead';
import { diagnose } from '../src/features/workspace/java/diagnostics';
import {
  parameterHints,
  usageHints,
} from '../src/features/workspace/java/hints';
import { semanticTokens } from '../src/features/workspace/java/semantic';
import { warmSources } from '../src/features/workspace/java/warmSources';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const pass = (ms: number) => act(() => new Promise((go) => setTimeout(go, ms)));

it('draws a page once out of sight, runs none of its effects and leaves nothing behind', async () => {
  vi.stubGlobal('requestIdleCallback', (work: IdleRequestCallback) =>
    window.setTimeout(() =>
      work({ didTimeout: false, timeRemaining: () => 50 }),
    ),
  );
  vi.stubGlobal('cancelIdleCallback', (id: number) => window.clearTimeout(id));
  const effect = vi.fn();
  function Page() {
    useEffect(() => effect(), []);
    return (
      <section className="workspace-page">
        <h1 id="only-one">Rozwiązanie</h1>
      </section>
    );
  }
  const laidOut: string[] = [];
  const append = document.body.append.bind(document.body);
  vi.spyOn(document.body, 'append').mockImplementation((...nodes) => {
    for (const node of nodes)
      if (
        node instanceof HTMLElement &&
        node.querySelector('.workspace-page')
      ) {
        expect(node.style.visibility).toBe('hidden');
        expect(node.querySelector('[id]')).toBeNull();
        laidOut.push(node.textContent ?? '');
      }
    append(...nodes);
  });
  const load = vi.fn(() => Promise.resolve(<Page />));
  const { container, unmount } = render(<DrawnAhead name="page" load={load} />);
  for (let tries = 0; tries < 60 && !laidOut.length; tries += 1) await pass(50);
  await pass(50);
  expect(laidOut).toEqual(['Rozwiązanie']);
  expect(effect).not.toHaveBeenCalled();
  expect(container).toBeEmptyDOMElement();
  expect(document.querySelector('.workspace-page')).toBeNull();
  unmount();
  // Once for the visit: opened again, the page has nothing more to get ready.
  render(<DrawnAhead name="page" load={load} />);
  await pass(1200);
  expect(load).toHaveBeenCalledOnce();
});

it('warms the Java support up with code that is right', () => {
  for (const source of warmSources) {
    expect(diagnose(source, [], 'Solution.java')).toEqual([]);
    expect(semanticTokens(source).length).toBeGreaterThan(3);
    expect(
      parameterHints(source).length + usageHints(source).length,
    ).toBeGreaterThan(0);
  }
});
