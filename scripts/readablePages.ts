import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import react from '@vitejs/plugin-react';
// @ts-expect-error jsdom comes without types of its own.
import { JSDOM } from 'jsdom';
import { createServer, type Plugin } from 'vite';
import { plainContent, readablePage, type PublicPage } from './readablePage.ts';

/**
 * The site draws itself with scripts, so what does not run them (most assistants and many search
 * robots) saw an empty page. After the build each public page gets a file of its own
 * (`dla-prowadzacych.html`), with its own title and address and its words written out, drawn from the
 * very components the site shows. The server gives that file at the page's address (Caddyfile).
 * Also `llms.txt`, a short list of the pages for assistants.
 */
export function readablePages(): Plugin {
  let out = '';
  let root = '';
  return {
    name: 'codelobby-readable-pages',
    apply: 'build',
    configResolved(config) {
      root = config.root;
      out = resolve(config.root, config.build.outDir);
    },
    async closeBundle() {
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
        const { publicPages, siteAddress } = (await server.ssrLoadModule(
          '/src/app/publicPages.ts',
        )) as { publicPages: PublicPage[]; siteAddress: string };
        const { drawPublicPage, privateWords } = (await server.ssrLoadModule(
          '/src/app/drawPublicPage.tsx',
        )) as {
          drawPublicPage: (path: string) => string;
          privateWords: string[];
        };
        // The pages ask the window about its size and wishes while they are drawn.
        const { window } = new JSDOM('<!doctype html>', {
          url: `${siteAddress}/`,
        });
        Object.assign(window, {
          innerHeight: 2000,
          matchMedia: () => ({
            matches: false,
            addEventListener() {},
            removeEventListener() {},
          }),
        });
        for (const name of ['window', 'document', 'location'] as const) {
          before.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
          Object.defineProperty(globalThis, name, {
            configurable: true,
            writable: true,
            value: name === 'window' ? window : window[name],
          });
        }
        const shell = readFileSync(join(out, 'index.html'), 'utf8');
        for (const page of publicPages) {
          const content = plainContent(
            new JSDOM(drawPublicPage(page.path)).window.document.body,
            privateWords,
          );
          if (content.length < 400)
            throw new Error(`${page.path} came out almost empty`);
          const file = join(
            out,
            page.path === '/' ? 'index.html' : `${page.path.slice(1)}.html`,
          );
          mkdirSync(dirname(file), { recursive: true });
          writeFileSync(
            file,
            readablePage(shell, page, publicPages, siteAddress, content),
          );
        }
        const searchable = publicPages.filter((page) => page.searchable);
        writeFileSync(
          join(out, 'llms.txt'),
          `# CodeLobby\n\n> ${searchable[0].description}\n\n${searchable
            .map(
              ({ path, title, description }) =>
                `- [${title}](${siteAddress}${path}): ${description}`,
            )
            .join('\n')}\n`,
        );
      } finally {
        for (const [name, descriptor] of before)
          if (descriptor) Object.defineProperty(globalThis, name, descriptor);
          else Reflect.deleteProperty(globalThis, name);
        await server.close();
      }
    },
  };
}
