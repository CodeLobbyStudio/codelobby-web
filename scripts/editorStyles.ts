import type { Plugin } from 'vite';

/**
 * Two rules of Monaco's styles that concern the whole document: a font of its own (@font-face) and two
 * sizes on :root. Its styles come long after the page is there, and with them the browser worked out the
 * styles and the layout of the whole page anew (0.05 s, on a slow computer 0.2 s, just as somebody may
 * be clicking). They stand in the site's own styles from the start instead (src/app/codeFont.css) and are
 * taken out here.
 */
const taken = [
  { file: /\/codicon\/codicon\.css$/, rule: /@font-face\s*\{[^}]*\}/ },
  { file: /\/sash\/sash\.css$/, rule: /:root\s*\{[^}]*\}/ },
];

export function editorStyles(): Plugin {
  return {
    name: 'codelobby-editor-styles',
    enforce: 'pre',
    transform(code, id) {
      const path = id.replace(/\\/g, '/').replace(/\?.*$/, '');
      if (!path.includes('/monaco-editor/')) return;
      const one = taken.find(({ file }) => file.test(path));
      if (!one) return;
      if (!one.rule.test(code))
        throw new Error(
          `Monaco's ${path.split('/').at(-1)} has changed: see scripts/editorStyles.ts`,
        );
      return { code: code.replace(one.rule, ''), map: null };
    },
  };
}
