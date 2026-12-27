import react from '@vitejs/plugin-react';
// @ts-expect-error jsdom comes without types of its own.
import { JSDOM } from 'jsdom';
import { createServer, type Plugin } from 'vite';

const name = 'virtual:home-ahead';

/**
 * The home page's own markup, parts in the order they stand, for src/app/homeAhead.ts: laid out out of sight
 * on another page, it has the browser get the page's writing ready. Drawn from the very components the site
 * shows, so it never falls behind them. Only words and boxes: no pictures, names or links. While developing,
 * and in the tests, there is none.
 */
export function homeAhead(): Plugin {
  let root = '';
  let build = false;
  return {
    name: 'codelobby-home-ahead',
    configResolved(config) {
      root = config.root;
      build = config.command === 'build' && config.mode !== 'test';
    },
    resolveId: (id) => (id === name ? `\0${name}` : undefined),
    async load(id) {
      if (id !== `\0${name}`) return;
      return `export default ${JSON.stringify(build ? await drawn(root) : [])};`;
    },
  };
}

async function drawn(root: string) {
  const server = await createServer({
    root,
    configFile: false,
    appType: 'custom',
    logLevel: 'error',
    plugins: [react()],
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  const before = new Map<string, PropertyDescriptor | undefined>();
  try {
    const { drawPublicPage } = (await server.ssrLoadModule(
      '/src/app/drawPublicPage.tsx',
    )) as { drawPublicPage: (path: string) => string };
    // The page asks the window about its size and wishes while it is drawn.
    const { window } = new JSDOM('<!doctype html>', {
      url: 'http://localhost/',
    });
    Object.assign(window, {
      innerHeight: 2000,
      matchMedia: () => ({
        matches: false,
        addEventListener() {},
        removeEventListener() {},
      }),
    });
    for (const key of ['window', 'document', 'location'] as const) {
      before.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
      Object.defineProperty(globalThis, key, {
        configurable: true,
        writable: true,
        value: key === 'window' ? window : window[key],
      });
    }
    return homeParts(new JSDOM(drawPublicPage('/')).window.document.body);
  } finally {
    for (const [key, descriptor] of before)
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    await server.close();
  }
}

/** The page's frame (its classes) and the parts laid out one after another in it. */
function homeParts(
  body: InstanceType<typeof JSDOM>['window']['document']['body'],
) {
  for (const none of body.querySelectorAll(
    'img, picture, source, canvas, video, script, style, .home-cloth, .home-night',
  ))
    none.remove();
  for (const element of body.querySelectorAll('*'))
    for (const { name: said } of [...element.attributes])
      if (/^(?:id|for|href|src|srcset|name|role|tabindex|aria-.*)$/.test(said))
        element.removeAttribute(said);
  const page = body.querySelector('.home');
  const opening = page?.querySelector('.home-opening');
  if (!page || !opening)
    throw new Error('The home page came out without its opening');
  const inOpening = [...opening.children].map(
    (part) =>
      `<section class="${opening.className}">${part.outerHTML}</section>`,
  );
  const parts = [
    ...inOpening,
    ...[...page.children]
      .filter((part) => part !== opening)
      .map((part) => part.outerHTML),
  ].filter((part) => part.replace(/<[^>]*>/g, '').trim());
  if (parts.length < 4)
    throw new Error(`Only ${parts.length} parts of the home page`);
  return [page.className, ...parts];
}
