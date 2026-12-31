import { useState } from 'react';

/**
 * The files open as tabs over the code, as in the participant's editor, and the one shown. It
 * starts with the first file; with the last tab closed none is shown.
 */
export function useFileTabs<File extends { key: number }>(files: File[]) {
  const [tabs, setTabs] = useState<{ open: number[]; selected?: number }>(
    () => ({
      open: files.slice(0, 1).map(({ key }) => key),
      selected: files[0]?.key,
    }),
  );
  const openFiles = tabs.open
    .map((key) => files.find((file) => file.key === key))
    .filter((file) => file !== undefined);

  /** Shows a file, in its tab (a new one at the end when it was not open). */
  function select(key: number | undefined) {
    setTabs(({ open }) => ({
      open: key === undefined || open.includes(key) ? open : [...open, key],
      selected: key,
    }));
  }

  /** Closes a tab; the one shown gives its place to a neighbour. Returns the file shown now. */
  function close(key: number) {
    const keys = openFiles.map((file) => file.key);
    const index = keys.indexOf(key);
    const open = keys.filter((other) => other !== key);
    const selected =
      tabs.selected === key ? (open[index] ?? open[index - 1]) : tabs.selected;
    setTabs({ open, selected });
    return selected;
  }

  return {
    openFiles,
    selectedKey: tabs.selected,
    selectedFile: files.find(({ key }) => key === tabs.selected),
    select,
    close,
  };
}
