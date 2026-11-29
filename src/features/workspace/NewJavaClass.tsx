import { useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import {
  newJavaClass,
  type JavaClassKind,
  type NewJavaClassResult,
} from './javaClassTemplate';

const kinds: { kind: JavaClassKind; label: string; letter: string }[] = [
  { kind: 'class', label: 'Klasa', letter: 'C' },
  { kind: 'interface', label: 'Interfejs', letter: 'I' },
  { kind: 'record', label: 'Rekord', letter: 'R' },
  { kind: 'enum', label: 'Typ wyliczeniowy', letter: 'E' },
  { kind: 'annotation', label: 'Adnotacja', letter: '@' },
];

const popover =
  typeof HTMLElement !== 'undefined' && 'showPopover' in HTMLElement.prototype
    ? 'manual'
    : undefined;

/**
 * IntelliJ's "New Java Class" popup: a name field and the kinds of type below it.
 * Like in IntelliJ it opens in the middle of the window, wherever it was asked
 * for. Arrows pick the kind, Enter creates the file, Escape or a click elsewhere
 * closes.
 */
export function NewJavaClass({
  folder,
  exists,
  onCreate,
  onClose,
}: {
  folder: string;
  exists: (path: string) => boolean;
  onCreate: (created: NewJavaClassResult) => void;
  onClose: (returnFocus: boolean) => void;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const close = useRef(onClose);
  const [name, setName] = useState('');
  const [kind, setKind] = useState(0);
  const [error, setError] = useState<string>();

  useLayoutEffect(() => {
    close.current = onClose;
  });

  useLayoutEffect(() => {
    const element = panel.current;
    if (!element) return;
    element.showPopover?.();
    input.current?.focus();
    const outside = (event: Event) => {
      if (!element.contains(event.target as Node)) close.current(false);
    };
    document.addEventListener('pointerdown', outside, true);
    return () => document.removeEventListener('pointerdown', outside, true);
  }, []);

  function create(index = kind) {
    const created = newJavaClass(folder, name, kinds[index]!.kind);
    if ('error' in created) {
      setError(name.trim() ? created.error : 'Wpisz nazwę klasy.');
      return;
    }
    if (exists(created.path)) {
      setError(`Plik ${created.path} już istnieje.`);
      return;
    }
    close.current(false);
    onCreate(created);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      close.current(true);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setKind((current) => (current + step + kinds.length) % kinds.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      create();
    } else if (event.key === 'Tab') {
      // The name is the only field (the arrows choose the kind): behind the window Escape is not heard.
      event.preventDefault();
    }
  }

  const listId = 'new-java-class-kinds';
  return (
    <div
      ref={panel}
      className="new-java-class"
      popover={popover}
      role="dialog"
      aria-label="Nowa klasa Java"
      onKeyDown={onKeyDown}
    >
      <p className="new-java-class-title">Nowa klasa Java</p>
      <input
        ref={input}
        className="new-java-class-name"
        aria-label="Nazwa klasy"
        aria-controls={listId}
        aria-activedescendant={`${listId}-${kind}`}
        aria-invalid={error ? true : undefined}
        placeholder="Nazwa"
        spellCheck={false}
        autoComplete="off"
        value={name}
        onChange={(event) => {
          setName(event.target.value);
          setError(undefined);
        }}
      />
      {error && (
        <p className="new-java-class-error" role="alert">
          {error}
        </p>
      )}
      <ul
        id={listId}
        className="new-java-class-kinds"
        role="listbox"
        aria-label="Rodzaj"
      >
        {kinds.map((item, index) => (
          <li
            key={item.kind}
            id={`${listId}-${index}`}
            role="option"
            aria-selected={index === kind}
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => {
              setKind(index);
              input.current?.focus();
            }}
            onDoubleClick={() => create(index)}
          >
            <span
              className="new-java-class-icon"
              data-kind={item.kind}
              aria-hidden="true"
            >
              {item.letter}
            </span>
            {item.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
