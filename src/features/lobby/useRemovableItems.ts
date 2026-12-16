import { useLayoutEffect, useRef, useState } from 'react';
import { useItemMotion } from './useItemMotion';

type Item = { id: number };
/** What was removed: the item, its place in the list and the number it had. */
type Removed<T> = { item: T; index: number; number: number };

/**
 * The examples and the constraints of a task: adding, removing and „Cofnij”.
 *
 * An item with something in it can be brought back until another change to the list; an empty one
 * just goes. The numbers after a removed item change as it starts to fold, not when it is gone.
 * When the removed item had the keyboard focus, the item that took its place gets it, or the
 * button that adds one when none is left.
 */
export function useRemovableItems<T extends Item>(
  items: T[],
  onItems: (items: T[]) => void,
  /** Something of the author's in it: worth bringing back. */
  filled: (item: T) => boolean,
) {
  const list = useRef<HTMLDivElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const [removed, setRemoved] = useState<Removed<T>>();
  /** Folding now, with the number each had when its × was pressed. */
  const [going, setGoing] = useState<ReadonlyMap<number, number>>(
    () => new Map(),
  );
  // The item to focus once it is there: itself, or its first field when it was just added.
  const focusNext = useRef<
    { id: number; field: boolean } | { place: number } | undefined
  >(undefined);
  // Never an id used here before: the motion would take the new item for the removed one.
  const lastId = useRef(0);

  const motion = useItemMotion(items, (next) => {
    const index = items.findIndex((item) => !next.includes(item));
    const item = items[index];
    onItems(next);
    if (!item) return;
    const number = going.get(item.id) ?? index + 1;
    setGoing((current) => {
      const left = new Map(current);
      left.delete(item.id);
      return left;
    });
    if (filled(item)) setRemoved({ item, index, number });
  });

  useLayoutEffect(() => {
    const want = focusNext.current;
    if (!want) return;
    if ('id' in want) {
      const item = list.current?.querySelector<HTMLElement>(
        `:scope > [data-motion-id="${want.id}"]`,
      );
      if (!item) return;
      focusNext.current = undefined;
      (want.field
        ? (item.querySelector<HTMLElement>('textarea') ?? item)
        : item
      ).focus();
      return;
    }
    // Still folding: the button that was pressed is there.
    if (going.size) return;
    focusNext.current = undefined;
    const active = document.activeElement;
    if (active && active !== document.body && active.isConnected) return;
    const rows = list.current?.querySelectorAll<HTMLElement>(
      ':scope > [data-motion-id]',
    );
    (rows?.[Math.min(want.place, rows.length - 1)] ?? addButton.current)?.focus(
      { preventScroll: true },
    );
  }, [items, going]);

  function newId() {
    const id = Math.max(lastId.current, ...items.map((item) => item.id)) + 1;
    lastId.current = id;
    return id;
  }

  /** Puts new items after (or in place of) the one at `index`; the focus goes to the last. */
  function add(item: Omit<T, 'id'>) {
    const id = newId();
    setRemoved(undefined);
    focusNext.current = { id, field: true };
    onItems([...items, { ...item, id } as T]);
  }

  function remove(item: T, index: number) {
    setRemoved(undefined);
    setGoing((current) => new Map(current).set(item.id, numberOf(item, index)));
    focusNext.current = { place: index };
    motion.remove(item.id);
  }

  function bringBack() {
    if (!removed) return;
    const id = newId();
    setRemoved(undefined);
    // „Cofnij” is gone: the item that came back says what it is.
    focusNext.current = { id, field: false };
    const next = [...items];
    next.splice(Math.min(removed.index, next.length), 0, {
      ...removed.item,
      id,
    });
    onItems(next);
  }

  /** Its number among those that stay; one that is folding keeps the number it had. */
  function numberOf(item: T, index: number) {
    return (
      going.get(item.id) ??
      items.slice(0, index).filter(({ id }) => !going.has(id)).length + 1
    );
  }

  return {
    list,
    addButton,
    itemRef: motion.itemRef,
    numberOf,
    newId,
    focusOn: (id: number) => {
      focusNext.current = { id, field: true };
    },
    add,
    remove,
    removed,
    bringBack,
  };
}
