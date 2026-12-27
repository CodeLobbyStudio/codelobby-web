// Monaco's internal modules the editor uses to set the completion popup's starting size.
declare module 'monaco-editor/editor/standalone/browser/standaloneServices.js' {
  export const StandaloneServices: { get<T>(id: unknown): T };
}

// What Monaco does with a finger, and how to have it leave one alone (fingerScroll.ts).
declare module 'monaco-editor/base/browser/touch.js' {
  export const Gesture: {
    ignoreTarget(element: HTMLElement): { dispose(): void };
  };
}

// What the first editor of a page sets up, one piece at a time (editorParts.ts).
declare module 'monaco-editor/editor/browser/config/fontMeasurements.js' {
  export const FontMeasurements: {
    readFontInfo(window: Window, font: unknown): unknown;
  };
}
declare module 'monaco-editor/editor/common/config/fontInfoFromSettings.js' {
  export function createBareFontInfoFromRawSettings(
    options: object,
    pixelRatio: number,
  ): unknown;
}
declare module 'monaco-editor/editor/standalone/common/standaloneTheme.js' {
  export const IStandaloneThemeService: unknown;
}

declare module 'monaco-editor/platform/storage/common/storage.js' {
  export const IStorageService: unknown;
}
