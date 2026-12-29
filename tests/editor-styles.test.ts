import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { editorStyles } from '../scripts/editorStyles';

const monaco = resolve('node_modules/monaco-editor/esm/vs/base/browser/ui');
const own = readFileSync('src/app/codeFont.css', 'utf8');
const words = (css: string) =>
  css
    .replace(/["']/g, "'")
    .replace(/\/\*[^]*?\*\//g, '')
    .replace(/\s+/g, ' ');
const cut = (file: string) => {
  const { transform } = editorStyles() as {
    transform: (code: string, id: string) => { code: string } | undefined;
  };
  return transform(readFileSync(file, 'utf8'), file.replace(/\\/g, '/'))!.code;
};

describe("the two rules of Monaco's styles for the whole document", () => {
  it('stand in the site’s own styles, word for word, and no longer in Monaco’s', () => {
    const icons = `${monaco}/codicons/codicon/codicon.css`;
    const sash = `${monaco}/sash/sash.css`;
    expect(cut(icons)).not.toContain('@font-face');
    expect(cut(icons)).toContain('.codicon[class');
    expect(cut(sash)).not.toContain(':root');
    expect(cut(sash)).toContain('.monaco-sash');
    const [sizes] = /:root\s*\{[^}]*\}/.exec(readFileSync(sash, 'utf8'))!;
    expect(words(own)).toContain(words(sizes));
    expect(words(own)).toContain(
      "font-family: 'codicon'; font-display: block;",
    );
  });

  it('lead to the icons that Monaco came with', () => {
    const [, address] = /url\('([^']*codicon\.ttf)'\)/.exec(own)!;
    expect(existsSync(resolve('src/app', address!))).toBe(true);
  });
});
