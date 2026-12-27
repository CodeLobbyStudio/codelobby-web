import { FontMeasurements } from 'monaco-editor/editor/browser/config/fontMeasurements.js';
import { createBareFontInfoFromRawSettings } from 'monaco-editor/editor/common/config/fontInfoFromSettings.js';
import { StandaloneServices } from 'monaco-editor/editor/standalone/browser/standaloneServices.js';
import { IStandaloneThemeService } from 'monaco-editor/editor/standalone/common/standaloneTheme.js';
import { editorFontHere, editorFontOptions } from './editorFont';

/**
 * What Monaco sets up with the first editor of a page, as pieces of their own: run one at a time, in
 * between the page can answer a click. An editor made without them does the same by itself.
 */
export const editorParts: readonly (() => void)[] = [
  // Its colours and what it draws them with.
  () => void StandaloneServices.get(IStandaloneThemeService),
  // How wide each character is: kept by the font's values, once for the page. Not with a stand-in font
  // (it would be measured again).
  () => {
    if (editorFontHere())
      FontMeasurements.readFontInfo(
        window,
        createBareFontInfoFromRawSettings(
          editorFontOptions,
          window.devicePixelRatio,
        ),
      );
  },
];
