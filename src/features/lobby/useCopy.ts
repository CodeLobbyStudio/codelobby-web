import { useEffect, useState } from 'react';

/**
 * The way that needs no permission: the text selected in a field out of sight, and copied as if
 * by Ctrl+C. The focus goes back to where it was.
 */
function copySelected(text: string) {
  const back = document.activeElement;
  const field = document.createElement('textarea');
  field.value = text;
  field.readOnly = true;
  field.setAttribute('aria-hidden', 'true');
  field.style.cssText = 'position:fixed;inset:0 auto auto 0;opacity:0';
  document.body.append(field);
  try {
    field.focus({ preventScroll: true });
    field.setSelectionRange(0, text.length);
    return document.execCommand?.('copy') ?? false;
  } catch {
    return false;
  } finally {
    field.remove();
    if (back instanceof HTMLElement) back.focus({ preventScroll: true });
  }
}

async function copyText(text: string) {
  try {
    // Missing outside https and localhost; refused in a page shown inside another application.
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return copySelected(text);
  }
}

/** Copying to the clipboard, and for a moment how it went, to be said where it was asked for. */
export function useCopy(text: string) {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle');
  useEffect(() => {
    if (state === 'idle') return;
    const timer = window.setTimeout(() => setState('idle'), 2200);
    return () => window.clearTimeout(timer);
  }, [state]);
  async function copy() {
    setState((await copyText(text)) ? 'done' : 'failed');
  }
  return [state, copy] as const;
}
