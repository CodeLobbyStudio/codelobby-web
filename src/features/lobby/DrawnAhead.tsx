import {
  Activity,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { sparing } from '../../app/homeAhead';
import { whenSettled } from '../workspace/whenIdle';

/** So often (ms) it is looked whether React has drawn the page: it does so in small pieces, in its free time. */
const lookMs = 120;

/**
 * Lays the drawn page out once, out of sight, as it would stand (a page of the section in its panel). The first
 * time a browser lays out words in some size and weight it has to work each of them out: a fifth to a quarter of a
 * second of the first switch to „Utwórz lobby” on a slow computer. What they come to is kept by the browser; the
 * page is not.
 */
function layOut(drawn: HTMLElement) {
  const whole = drawn.matches('.showcase, .workspace-page');
  const box = document.createElement('div');
  if (!whole) box.className = 'showcase lobby-showcase';
  box.setAttribute('aria-hidden', 'true');
  box.setAttribute('inert', '');
  box.style.cssText =
    'position:fixed;inset:0;overflow:hidden;contain:strict;visibility:hidden;pointer-events:none';
  const panel = document.createElement('div');
  panel.className = 'showcase-panel profile-panel lobby-showcase-panel';
  const body = document.createElement('div');
  body.className = 'profile-panel-body';
  const page = drawn.cloneNode(true) as HTMLElement;
  // As React keeps it out of sight.
  page.style.removeProperty('display');
  for (const part of page.querySelectorAll('[id], [name]'))
    for (const name of ['id', 'name']) part.removeAttribute(name);
  body.append(page);
  panel.append(body);
  box.append(whole ? page : panel);
  document.body.append(box);
  void box.offsetHeight;
  box.remove();
}

/**
 * A page drawn once out of sight while the person is still, so the first way to it is as quick as any later one: by
 * React in an Activity that is hidden (it runs none of its effects: nothing is asked of the server, kept or
 * focused), then laid out once. `onDone` takes it away.
 */
export function Drawn({
  page,
  onDone,
}: {
  page: ReactNode;
  onDone: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const done = useEffectEvent(onDone);
  useEffect(() => {
    let cancel = () => {};
    const look = () => {
      cancel = whenSettled(() => {
        const drawn = box.current?.firstElementChild;
        if (!(drawn instanceof HTMLElement)) {
          look();
          return;
        }
        layOut(drawn);
        done();
      }, lookMs);
    };
    look();
    return () => cancel();
  }, []);
  // Not among what is on the page: a rule for its last child must not see it.
  return createPortal(
    <div ref={box} hidden inert aria-hidden="true" data-aside="">
      <Activity mode="hidden">{page}</Activity>
    </div>,
    document.body,
  );
}

/** The pages drawn so already: once for the whole visit. */
const drawn = new Set<string>();

/**
 * One page got ready from another: `load` brings it (its code, what it shows) in a free moment. What does not
 * come is not tried again until this page is opened anew: it is only a head start.
 */
export function DrawnAhead({
  name,
  load,
  delay = 300,
}: {
  name: string;
  load: () => Promise<ReactNode>;
  /** So long (ms) at least after this page has come. */
  delay?: number;
}) {
  const [page, setPage] = useState<ReactNode>();
  const bring = useEffectEvent(load);
  useEffect(() => {
    // Without it (Safari, the tests) there is no telling a free moment.
    if (
      drawn.has(name) ||
      sparing() ||
      typeof window.requestIdleCallback !== 'function'
    )
      return;
    let left = false;
    const cancel = whenSettled(
      () =>
        void bring().then(
          (brought) => {
            if (!left) setPage(brought);
          },
          () => undefined,
        ),
      delay,
      3000,
    );
    return () => {
      left = true;
      cancel();
    };
  }, [name, delay]);
  if (!page) return null;
  return (
    <Drawn
      page={page}
      onDone={() => {
        drawn.add(name);
        setPage(undefined);
      }}
    />
  );
}
