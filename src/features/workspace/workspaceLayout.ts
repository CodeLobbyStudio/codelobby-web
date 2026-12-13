import { useState } from 'react';

/** How the editor's panels are laid out; kept between tasks and visits. */
export type WorkspaceLayout = {
  /** The task description is folded into a narrow strip. */
  briefCollapsed: boolean;
  /** The project tree is folded into a narrow strip. */
  treeCollapsed: boolean;
  /** The project tree's width in pixels; null keeps the default. */
  treeWidth: number | null;
};

const storageKey = 'codelobby.workspace.layout';
const defaults: WorkspaceLayout = {
  briefCollapsed: false,
  treeCollapsed: false,
  treeWidth: null,
};

/** The project tree's width when dragged: from 8 to 25 rem in pixels. */
export const treeWidthLimits = { min: 128, max: 400 };

function readLayout(): WorkspaceLayout {
  try {
    const stored: unknown = JSON.parse(
      localStorage.getItem(storageKey) ?? 'null',
    );
    if (!stored || typeof stored !== 'object') return defaults;
    const value = stored as Record<string, unknown>;
    const width = value.treeWidth;
    return {
      briefCollapsed: value.briefCollapsed === true,
      treeCollapsed: value.treeCollapsed === true,
      treeWidth:
        typeof width === 'number' && Number.isFinite(width)
          ? Math.min(treeWidthLimits.max, Math.max(treeWidthLimits.min, width))
          : null,
    };
  } catch {
    return defaults;
  }
}

/**
 * The editor's panel layout, remembered in the browser. Not `kept` (the task creator's preview),
 * it starts as everyone's first time and is forgotten.
 */
export function useWorkspaceLayout(kept = true) {
  const [layout, setLayout] = useState(() => (kept ? readLayout() : defaults));
  function update(patch: Partial<WorkspaceLayout>) {
    setLayout((current) => {
      const next = { ...current, ...patch };
      if (!kept) return next;
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // Without storage the layout still changes, only for this visit.
      }
      return next;
    });
  }
  return [layout, update] as const;
}
