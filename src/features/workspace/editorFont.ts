/** JetBrains Mono, IntelliJ's editor font (bundled, so it looks the same everywhere). */
const family =
  "'JetBrains Mono Variable', 'JetBrains Mono Variable More', 'JetBrains Mono', Consolas, monospace";

/**
 * How much bigger than usual the person has set text in the browser (1: the usual 16 px). The rest
 * of the page grows with it by itself, being measured in rem.
 */
export const editorScale =
  (typeof document === 'undefined'
    ? 16
    : parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) /
  16;

/**
 * A phone held upright: a sign less across every tenth is a line less to look for by moving the code sideways, so the
 * letters are a pixel smaller there and the numbers of the lines take less room (JavaEditor). Read once, as the site
 * opens: the editors made ahead must have the font of the ones shown.
 */
export const narrowScreen =
  typeof window !== 'undefined' &&
  window.matchMedia?.('(max-width: 44rem)').matches === true;

/** The narrowest phones, most of them (360 px): half a pixel less, and the longest lines of our own code fit. */
const narrowest =
  narrowScreen && window.matchMedia('(max-width: 24.5rem)').matches === true;

/**
 * The font of every editor on the site, the ones made out of sight too: Monaco measures the
 * characters of a font once per page and keeps the answer by these very values, so with one set
 * for all it measures once, ahead, and not again when the first editor is opened.
 */
export const editorFontOptions = {
  fontFamily: family,
  // IntelliJ's default: JetBrains Mono 13 with line spacing 1.2, 22 px a line.
  fontSize: (narrowest ? 11.5 : narrowScreen ? 12 : 13) * editorScale,
  lineHeight: Math.round((narrowScreen ? 20 : 22) * editorScale),
  // IntelliJ sets each character on whole pixels: 8 px apart, not the font's 7.8
  // (measured on IntelliJ 2025.3), so a line is as long as there.
  letterSpacing: 0.2,
} as const;

/** The font as the browser is asked for it (document.fonts). */
export const editorFontFace = `${editorFontOptions.fontSize}px 'JetBrains Mono Variable'`;

/** Whether it is here already: characters measured now are its own, not a stand-in's. */
export const editorFontHere = () =>
  document.fonts?.check?.(editorFontFace) ?? false;

/** Some editor on this page has measured its characters with a stand-in font. */
let standIn = false;

/**
 * After an editor is made (`hereBefore`: what editorFontHere said just before): if it, or one
 * before it, measured with a stand-in font, the characters are measured again once the font has
 * come, for every editor on the page and once. `remeasure` is Monaco's editor.remeasureFonts.
 */
export function remeasureWhenFontComes(
  hereBefore: boolean,
  remeasure: () => void,
) {
  if (!hereBefore) standIn = true;
  if (!standIn) return;
  void document.fonts
    ?.load(editorFontFace)
    .then(() => {
      if (!standIn) return;
      standIn = false;
      remeasure();
    })
    .catch(() => undefined);
}
