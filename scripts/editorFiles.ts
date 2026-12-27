import type { Plugin } from 'vite';

/**
 * Writes the names of the code editor's files into the built page
 * (`<meta name="codelobby-editor" content="/assets/… /assets/…">`), those it needs on top of what the
 * page loads by itself, in the order they need each other. With them the site can fetch the editor's
 * code, the biggest there is, without running it at once (src/features/workspace/editorFiles.ts).
 * While developing there are no such files, and no line.
 */
export function editorFiles(): Plugin {
  let base = '/';
  return {
    name: 'codelobby-editor-files',
    apply: 'build',
    configResolved(config) {
      base = config.base;
    },
    transformIndexHtml: {
      order: 'post',
      handler(_html, { bundle, chunk: page }) {
        if (!bundle || !page) return;
        const files = new Set<string>();
        const walk = (name: string, onto: Set<string>) => {
          const file = bundle[name];
          if (file?.type !== 'chunk' || onto.has(name)) return;
          for (const needed of file.imports) walk(needed, onto);
          for (const style of file.viteMetadata?.importedCss ?? [])
            onto.add(style);
          onto.add(name);
        };
        const own = new Set<string>();
        walk(page.fileName, own);
        // The editor's own, then the pages that show one: fetched beside it, they are there when its
        // pieces have run, not a round trip later.
        for (const part of [
          '/workspace/warmJavaEditor.ts',
          '/workspace/JavaEditor.tsx',
          '/lobby/LobbyWorkspacePage.tsx',
          '/lobby/SubmissionReviewPage.tsx',
        ]) {
          const chunk = Object.values(bundle).find(
            (file) =>
              file.type === 'chunk' &&
              file.moduleIds.some((id) => id.endsWith(part)),
          );
          if (chunk) walk(chunk.fileName, files);
        }
        const names = [...files].filter((name) => !own.has(name));
        if (!names.length)
          throw new Error('The code editor has no files of its own?');
        return [
          {
            tag: 'meta',
            attrs: {
              name: 'codelobby-editor',
              content: names.map((name) => base + name).join(' '),
            },
            injectTo: 'head',
          },
        ];
      },
    },
  };
}
