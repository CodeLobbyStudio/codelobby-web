type Yields = { scheduler?: { yield?: () => Promise<void> } };

/**
 * A moment in which the page can answer a click or draw a frame, between two pieces of heavy work.
 * The browser's own way where it has one (what waits is then taken up first); elsewhere a task of its own,
 * not a timer: a timer in a row of them is held back for some milliseconds.
 */
export function breath(): Promise<void> {
  const own = (globalThis as Yields).scheduler;
  if (typeof own?.yield === 'function') return own.yield();
  return new Promise((go) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      go();
    };
    port2.postMessage(0);
  });
}
