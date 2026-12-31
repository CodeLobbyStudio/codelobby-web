import type { KeyboardEvent, MouseEvent } from 'react';
import { Icon } from '../../shared/components/Icon';
import type { ProjectFile } from './TaskProjectEditor';

/**
 * The open files as tabs over the code, with the look and the keys of the participant's editor:
 * the arrows, Home and End go along them, Delete closes one, F2 renames its file.
 */
export function FileTabs({
  files,
  selected,
  tabId,
  panelId,
  onSelect,
  onClose,
  onRename,
  onMenu,
}: {
  files: ProjectFile[];
  selected?: number;
  tabId: (key: number) => string;
  /** The code the tabs switch. */
  panelId: string;
  onSelect: (key: number) => void;
  onClose: (key: number) => void;
  onRename?: (file: ProjectFile) => void;
  /** Opens a file's menu on a right click; without it the browser's own menu shows. */
  onMenu?: (key: number, event: MouseEvent<HTMLElement>) => void;
}) {
  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = files.length - 1;
    const adjacent: Record<string, number> = {
      ArrowLeft: index === 0 ? last : index - 1,
      ArrowRight: index === last ? 0 : index + 1,
      Home: 0,
      End: last,
    };
    if (event.key === 'Delete') {
      event.preventDefault();
      onClose(files[index].key);
    } else if (event.key === 'F2' && onRename) {
      event.preventDefault();
      onRename(files[index]);
    } else if (Object.hasOwn(adjacent, event.key)) {
      event.preventDefault();
      const { key } = files[adjacent[event.key]];
      onSelect(key);
      document.getElementById(tabId(key))?.focus();
    }
  }

  return (
    <div className="workspace-tabs" role="tablist" aria-label="Otwarte pliki">
      {files.map((file, index) => (
        <div
          className="workspace-tab"
          key={file.key}
          role="presentation"
          data-active={file.key === selected}
          onContextMenu={
            onMenu &&
            ((event) => {
              event.preventDefault();
              onMenu(file.key, event);
            })
          }
        >
          <button
            type="button"
            role="tab"
            id={tabId(file.key)}
            aria-controls={panelId}
            aria-selected={file.key === selected}
            tabIndex={file.key === selected ? 0 : -1}
            onClick={() => onSelect(file.key)}
            onKeyDown={(event) => onKeyDown(event, index)}
          >
            <Icon
              name={
                file.type === 'VISIBLE_TEST' || file.type === 'HIDDEN_TEST'
                  ? 'file'
                  : 'code'
              }
            />
            <span className="workspace-tab-name">
              {file.path.split('/').at(-1) || 'Nowy plik'}
            </span>
          </button>
          <button
            type="button"
            className="workspace-tab-close"
            aria-label={`Zamknij ${file.path}`}
            onClick={() => onClose(file.key)}
          >
            <Icon name="close" />
          </button>
        </div>
      ))}
    </div>
  );
}
