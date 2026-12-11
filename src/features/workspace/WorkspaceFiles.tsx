import { useRef, useState } from 'react';
import type { DragEvent, MouseEvent, ReactNode } from 'react';
import { Icon } from '../../shared/components/Icon';
import type { FileRole } from '../lobby/lobbyApi';

type FileId = string | number;
type ProjectFile<Id extends FileId> = { id: Id; path: string; role: FileRole };
type Folder<Id extends FileId> = {
  folders: Map<string, Folder<Id>>;
  files: ProjectFile<Id>[];
};
/** What a right click (or the menu key) was on: a file, a folder or the tree. */
export type FileTreeTarget<Id extends FileId> =
  | { kind: 'file'; id: Id }
  | { kind: 'folder'; path: string }
  | { kind: 'tree' };
type MenuHandler<Id extends FileId> = (
  target: FileTreeTarget<Id>,
  event: MouseEvent<HTMLElement>,
) => void;
type Selection<Id extends FileId> = {
  selected?: Id;
  open: (id: Id) => void;
  /** Opens a context menu; without it the browser's own menu shows. */
  onMenu?: MenuHandler<Id>;
  /**
   * A short word for each role at the end of a file's row (the task creator), in place of the
   * lock: what the file is to the participant, at a glance.
   */
  roleTags?: Record<FileRole, { label: string; icon?: string }>;
  /** The folder files are being dragged over, lit as the place they will go. */
  dropFolder?: string;
  /** Given, a file can be dragged onto a folder (or onto another file's folder) to move it. */
  onMove?: (id: Id, folder: string) => void;
  /** Without the browser's tooltips with the whole path (the editor). */
  tips?: boolean;
};

/** The drag of a file within the tree (not files from the computer). */
const fileDragType = 'application/x-codelobby-file';

function folderOf(path: string) {
  return path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '';
}

function menuOn<Id extends FileId>(
  onMenu: MenuHandler<Id> | undefined,
  target: FileTreeTarget<Id>,
) {
  if (!onMenu) return undefined;
  return (event: MouseEvent<HTMLElement>) => {
    event.preventDefault();
    event.stopPropagation();
    onMenu(target, event);
  };
}

function folder<Id extends FileId>(): Folder<Id> {
  return { folders: new Map(), files: [] };
}

function FileList<Id extends FileId>({
  current,
  prefix,
  selected,
  open,
  onMenu,
  roleTags,
  dropFolder,
  onMove,
  tips = true,
}: Selection<Id> & { current: Folder<Id>; prefix: string }) {
  return (
    <ul className="workspace-tree-list">
      {Array.from(current.folders)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([name, child]) => (
          <li key={`folder:${name}`}>
            {/* The whole folder (its row, its files, the indent beside them) is one place to drop. */}
            <details open data-folder={prefix + name}>
              <summary
                data-folder={prefix + name}
                data-drop={dropFolder === prefix + name || undefined}
                onContextMenu={menuOn(onMenu, {
                  kind: 'folder',
                  path: prefix + name,
                })}
              >
                <Icon name="chevron" />
                <Icon name="folder" />
                <span title={tips ? name : undefined}>{name}</span>
              </summary>
              <FileList
                current={child}
                prefix={prefix + name + '/'}
                selected={selected}
                open={open}
                onMenu={onMenu}
                roleTags={roleTags}
                dropFolder={dropFolder}
                onMove={onMove}
                tips={tips}
              />
            </details>
          </li>
        ))}
      {current.files.map(({ id, path, role }) => (
        <li key={`file:${id}`}>
          <button
            type="button"
            aria-current={id === selected ? 'true' : undefined}
            aria-label={
              role === 'READ_ONLY'
                ? `${path} (tylko do odczytu)`
                : role === 'VISIBLE_TEST'
                  ? `${path} (testy publiczne)`
                  : role === 'HIDDEN_TEST'
                    ? `${path} (testy ukryte)`
                    : path
            }
            title={tips ? path : undefined}
            data-file-id={String(id)}
            data-folder={folderOf(path)}
            draggable={onMove ? true : undefined}
            onDragStart={
              onMove
                ? (event) => {
                    event.dataTransfer.setData(fileDragType, String(id));
                    event.dataTransfer.effectAllowed = 'move';
                    event.currentTarget.setAttribute('data-dragged', '');
                  }
                : undefined
            }
            onDragEnd={
              onMove
                ? (event) => event.currentTarget.removeAttribute('data-dragged')
                : undefined
            }
            onClick={() => open(id)}
            onContextMenu={menuOn(onMenu, { kind: 'file', id })}
          >
            <Icon
              name={
                role === 'VISIBLE_TEST' || role === 'HIDDEN_TEST'
                  ? 'file'
                  : 'code'
              }
            />
            <span>{path.split('/').at(-1)}</span>
            {roleTags ? (
              <span
                className="workspace-file-tag"
                data-role={role}
                aria-hidden="true"
              >
                {roleTags[role].icon && <Icon name={roleTags[role].icon} />}
                {roleTags[role].label}
              </span>
            ) : (
              (role === 'READ_ONLY' || role === 'HIDDEN_TEST') && (
                <Icon name="lock" className="workspace-file-lock" />
              )
            )}
          </button>
        </li>
      ))}
    </ul>
  );
}

export function WorkspaceFiles<Id extends FileId>({
  files,
  selected,
  open,
  onMenu,
  className = '',
  id,
  action,
  roleTags,
  onMove,
  tips,
}: Selection<Id> & {
  files: ProjectFile<Id>[];
  className?: string;
  id?: string;
  /** A control in the header, next to „Projekt” (e.g. folding the panel). */
  action?: ReactNode;
}) {
  const root = folder<Id>();
  for (const file of [...files].sort((a, b) => a.path.localeCompare(b.path))) {
    let current = root;
    for (const name of file.path.split('/').slice(0, -1).filter(Boolean)) {
      let child = current.folders.get(name);
      if (!child) {
        child = folder<Id>();
        current.folders.set(name, child);
      }
      current = child;
    }
    current.files.push(file);
  }

  // Moving a file: the folder under the pointer (a file row stands for its own folder), lit while
  // a file from another folder hovers it. The tree around the folders takes nothing, so no frame
  // flickers there while the pointer crosses it.
  const [dropFolder, setDropFolder] = useState<string>();
  const dragged = useRef<{ id: Id; folder: string }>(undefined);
  const byId = (value: string) =>
    files.find((file) => String(file.id) === value);
  const target = (event: DragEvent<HTMLElement>) =>
    (event.target as Element).closest<HTMLElement>('[data-folder]')?.dataset
      .folder;
  const moving = onMove && {
    onDragStart: (event: DragEvent<HTMLElement>) => {
      const file = byId(
        (event.target as HTMLElement).dataset.fileId ?? '\u0000',
      );
      dragged.current = file && { id: file.id, folder: folderOf(file.path) };
    },
    onDragOver: (event: DragEvent<HTMLElement>) => {
      if (!event.dataTransfer.types.includes(fileDragType)) return;
      const folder = target(event);
      const elsewhere =
        folder !== undefined && dragged.current?.folder !== folder;
      event.preventDefault();
      event.dataTransfer.dropEffect = elsewhere ? 'move' : 'none';
      setDropFolder(elsewhere ? folder : undefined);
    },
    onDragLeave: (event: DragEvent<HTMLElement>) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null))
        setDropFolder(undefined);
    },
    onDrop: (event: DragEvent<HTMLElement>) => {
      if (!event.dataTransfer.types.includes(fileDragType)) return;
      event.preventDefault();
      const file = byId(event.dataTransfer.getData(fileDragType));
      const folder = target(event);
      setDropFolder(undefined);
      dragged.current = undefined;
      if (file && folder !== undefined && folderOf(file.path) !== folder)
        onMove(file.id, folder);
    },
    onDragEnd: () => {
      setDropFolder(undefined);
      dragged.current = undefined;
    },
  };

  return (
    <nav
      id={id}
      tabIndex={id ? -1 : undefined}
      className={`workspace-explorer ${className}`}
      aria-label="Pliki projektu"
      onContextMenu={menuOn(onMenu, { kind: 'tree' })}
      {...moving}
    >
      <h2>Projekt</h2>
      {action}
      <FileList
        current={root}
        prefix=""
        selected={selected}
        open={open}
        onMenu={onMenu}
        roleTags={roleTags}
        dropFolder={dropFolder}
        onMove={onMove}
        tips={tips}
      />
    </nav>
  );
}
