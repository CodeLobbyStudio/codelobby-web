import { useCallback, useLayoutEffect, useRef, useState } from 'react';

/**
 * A place for files from the computer (place is its ref). The events are caught on the way down,
 * so a code editor inside the place does not take the files as text, and on the page's own
 * elements: an editor put there through a portal is not inside the place for React's events.
 * The place goes out only after a moment with no drag over it: passing between the elements
 * inside it never flickers.
 */
export function useFileDrop(
  onFiles: (files: File[]) => void,
  disabled = false,
) {
  const [over, setOver] = useState(false);
  const latest = useRef({ onFiles, disabled });
  useLayoutEffect(() => {
    latest.current = { onFiles, disabled };
  });

  const place = useCallback((element: HTMLElement | null) => {
    if (!element) return;
    let out: number | undefined;
    const carriesFiles = ({ dataTransfer }: DragEvent) =>
      !!dataTransfer?.types.includes('Files');

    function onDrag(event: DragEvent) {
      if (!carriesFiles(event)) return;
      event.preventDefault();
      event.stopPropagation();
      const refused = latest.current.disabled;
      event.dataTransfer!.dropEffect = refused ? 'none' : 'copy';
      window.clearTimeout(out);
      if (!refused) setOver(true);
    }
    function onLeave(event: DragEvent) {
      if (!carriesFiles(event)) return;
      event.stopPropagation();
      window.clearTimeout(out);
      out = window.setTimeout(() => setOver(false), 90);
    }
    function onDrop(event: DragEvent) {
      const files = Array.from(event.dataTransfer?.files ?? []);
      if (!files.length && !carriesFiles(event)) return;
      event.preventDefault();
      event.stopPropagation();
      window.clearTimeout(out);
      setOver(false);
      latest.current.onFiles(files);
    }

    element.addEventListener('dragenter', onDrag, true);
    element.addEventListener('dragover', onDrag, true);
    element.addEventListener('dragleave', onLeave, true);
    element.addEventListener('drop', onDrop, true);
    return () => {
      window.clearTimeout(out);
      setOver(false);
      element.removeEventListener('dragenter', onDrag, true);
      element.removeEventListener('dragover', onDrag, true);
      element.removeEventListener('dragleave', onLeave, true);
      element.removeEventListener('drop', onDrop, true);
    };
  }, []);

  return { over, place };
}
