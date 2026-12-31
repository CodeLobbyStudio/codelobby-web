import { useRef, useState } from 'react';
import { ContextMenu } from '../../shared/components/ContextMenu';
import { Icon } from '../../shared/components/Icon';
import { lobbyApi } from './lobbyApi';
import { useLobbyAction } from './useLobbyRequest';

/**
 * What else can be done with a saved task, behind three dots at the end of its row: a copy to change on
 * its own, or deleting it. Lobbies made with it keep their own copy, so nothing in them changes.
 */
export function TaskMenu({
  task,
  onCopied,
  onRemove,
}: {
  task: { id: number; title: string };
  /** A copy is there, under this number. */
  onCopied: (id: number) => void;
  /** Deleting it is asked for: the list asks whether really. */
  onRemove: () => void;
}) {
  const button = useRef<HTMLButtonElement>(null);
  const [at, setAt] = useState<{ x: number; y: number; opener: HTMLElement }>();
  const copy = useLobbyAction();

  async function duplicate() {
    const id = await copy.submit((signal) =>
      lobbyApi.duplicateTask(task.id, signal),
    );
    if (id !== undefined) onCopied(id);
  }

  return (
    <>
      <button
        ref={button}
        type="button"
        className="lobby-task-more"
        aria-label={`Więcej: ${task.title}, nr ${task.id}`}
        aria-haspopup="menu"
        aria-expanded={!!at}
        disabled={copy.pending}
        data-failed={copy.error ? '' : undefined}
        title={copy.error || undefined}
        onClick={(event) => {
          if (at) {
            setAt(undefined);
            return;
          }
          const opener = event.currentTarget;
          const box = opener.getBoundingClientRect();
          setAt({ x: box.right, y: box.bottom + 4, opener });
        }}
      >
        <Icon name="more" />
      </button>
      {copy.error && (
        <span className="sr-only" role="alert">
          {copy.error}
        </span>
      )}
      {at && (
        <ContextMenu
          label={`Zadanie ${task.title}`}
          x={at.x}
          y={at.y}
          opener={at.opener}
          items={[
            { id: 'copy', label: 'Utwórz kopię', icon: 'copy' },
            {
              id: 'remove',
              label: 'Usuń zadanie',
              icon: 'trash',
              danger: true,
            },
          ]}
          onSelect={(id) => {
            setAt(undefined);
            if (id === 'copy') void duplicate();
            else onRemove();
          }}
          onClose={(back) => {
            setAt(undefined);
            if (back) button.current?.focus();
          }}
        />
      )}
    </>
  );
}
