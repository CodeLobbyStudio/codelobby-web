import { createHash } from 'node:crypto';
import type { Plugin } from 'vite';
import { earlySessionSource } from '../src/features/auth/earlySession.ts';

/**
 * Puts the few lines that ask for the session's renewal (src/features/auth/earlySession.ts) into a
 * file of their own and names it first in the built page: they come one round trip after the page,
 * long before the site's code. A file, not lines in the page: the server lets no inline script run.
 */
export function earlySession(apiBase: string): Plugin {
  let base = '/';
  const source = earlySessionSource(apiBase);
  const fileName = `assets/session-${createHash('sha256').update(source).digest('hex').slice(0, 8)}.js`;
  return {
    name: 'codelobby-early-session',
    apply: 'build',
    configResolved(config) {
      base = config.base;
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName, source });
    },
    transformIndexHtml: {
      order: 'post',
      handler: () => [
        {
          tag: 'script',
          attrs: { async: true, src: base + fileName },
          injectTo: 'head-prepend',
        },
      ],
    },
  };
}
