import {
  useCallback,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { Dispatch, Ref, SetStateAction } from 'react';
import { Alert } from '../../shared/components/Alert';
import { useFinger } from '../../shared/usePhone';
import { Button } from '../../shared/components/Button';
import {
  ContextMenu,
  type ContextMenuItem,
} from '../../shared/components/ContextMenu';
import { FormField } from '../../shared/components/FormField';
import { Icon } from '../../shared/components/Icon';
import { JavaEditorWhenHere as JavaEditor } from '../workspace/JavaEditorWhenHere';
import { FileTabs } from './FileTabs';
import { canAnimate } from './flowMotion';
import { useFileDrop } from './useFileDrop';
import { useFileTabs } from './useFileTabs';
import type { NewJavaClassResult } from '../workspace/javaClassTemplate';
import { javaMethodParameters } from './inferJavaTests';
import { isTestRole, newTestsFile, withTests } from './javaTestClass';
import { sharedClass } from './sharedClasses';
import { NewJavaClass } from '../workspace/NewJavaClass';
import { isJavaSourcePath, lettersProblem } from '../workspace/javaSourcePath';
import {
  WorkspaceFiles,
  type FileTreeTarget,
} from '../workspace/WorkspaceFiles';
import {
  fileRoleHints,
  fileRoleLabels,
  fileRoleTags,
  importedJavaPath,
  importedFileRole,
  inferFileRole,
  javaSourceClass,
} from './javaFileImport';
import {
  maxJavaFileBytes,
  maxJavaFiles,
  maxJavaProjectBytes,
} from './javaTaskConfig';
import type { FileRole, TaskFile } from './lobbyApi';

export type ProjectFile = TaskFile & { key: number };

const keysOf = (files: ProjectFile[]) => files.map(({ key }) => key).join(' ');

type Props = {
  files: ProjectFile[];
  onFiles: Dispatch<SetStateAction<ProjectFile[]>>;
  disabled: boolean;
  importing: boolean;
  setImporting: (value: boolean) => void;
  /**
   * cards: the task form; flow: the lobby wizard's step, one window as the participant's
   * editor (the project, the open files as tabs, the code), or a dashed place for files while
   * there are none.
   */
  layout?: 'cards' | 'flow';
  /** The first number not used yet for a file, also not by references to files since removed. */
  freeKey?: number;
  /** The participant's method, when the files have several (see inferJavaTests). */
  method?: string;
  ref?: Ref<TaskProjectEditorHandle>;
};

/** For the step of tests: a new file of them is made there with one click, and opened here. */
export type TaskProjectEditorHandle = {
  addTests: (role: 'VISIBLE_TEST' | 'HIDDEN_TEST') => void;
  /** A class for the participant and the tests alike („ListNode”), in a read-only file of its own. */
  addShared: (name: string) => void;
};

const roleTags = fileRoleTags;

/** What each role means to the participant, in the words of their editor (Run, Oddaj). */
const roleMeanings: Record<FileRole, string> = {
  EDITABLE: 'Uczestnik uzupełnia ten plik w edytorze.',
  READ_ONLY: 'Uczestnik widzi ten plik, ale nie może go zmienić.',
  VISIBLE_TEST:
    'Uczestnik uruchamia te testy przyciskiem „Run” i widzi wyniki, nie kod. Sprawdzają też oddane rozwiązanie.',
  HIDDEN_TEST:
    'Uczestnik nie widzi tych testów. Sprawdzają rozwiązanie po jego oddaniu.',
};

const roleOptions = (Object.keys(fileRoleLabels) as FileRole[]).map((role) => ({
  value: role,
  label: fileRoleLabels[role],
  icon: roleTags[role].icon,
}));

type ImportResult = {
  added: number;
  replaced: number;
  rejected: { name: string; reason: string }[];
};

export function TaskProjectEditor({
  files,
  onFiles,
  disabled,
  importing,
  setImporting,
  layout = 'cards',
  freeKey = Math.max(-1, ...files.map(({ key }) => key)) + 1,
  method,
  ref,
}: Props) {
  const flow = layout === 'flow';
  // The role for imported files stays a quiet line until asked for (or set).
  const [roleOpen, setRoleOpen] = useState(false);
  // Opened from „Ustaw ręcznie”: the choice gets the focus once, where the button was.
  const focusRole = useRef(false);
  // What just changed, for its motion once the tree shows it: a file's role (its tag pops, as
  // „Zapisano” does) or a new file (its row slides in).
  const popRole = useRef(false);
  const popRow = useRef(false);
  // The project replacing the empty start (or the other way): it comes in softly.
  const [wasEmpty, setWasEmpty] = useState(!files.length);
  const [arrived, setArrived] = useState(false);
  if (!files.length !== wasEmpty) {
    setWasEmpty(!files.length);
    setArrived(true);
  }
  // The files open as tabs, as in the participant's editor (the wizard), and the one shown.
  const {
    openFiles,
    selectedKey,
    selectedFile,
    select: setSelectedKey,
    close,
  } = useFileTabs(files);
  // Not the count of files: after one was removed that number may belong to another.
  const nextKey = useRef(freeKey);
  const chooser = useRef<HTMLInputElement>(null);
  const finger = useFinger();
  const reading = useRef(false);
  const [importRole, setImportRole] = useState<FileRole | 'auto'>('auto');
  const [result, setResult] = useState<ImportResult>();
  /** The file removed last, to be brought back until files come, go or take its name. */
  const [removed, setRemoved] = useState<{
    file: ProjectFile;
    index: number;
    others: string;
  }>();
  const pathId = useId();
  const editorPanelId = pathId + '-editor';
  const tabId = (key: number) => `${pathId}-tab-${key}`;
  const tree = useRef<HTMLDivElement>(null);
  const [menu, setMenu] = useState<{
    target: FileTreeTarget<number>;
    /** Opened by a button above the code: the file's role, or what else can be done with it. */
    button?: 'add' | 'role' | 'file';
    x: number;
    y: number;
    opener: HTMLElement;
  }>();
  // IntelliJ's "New Java Class" popup: in which folder, and what to focus after it.
  const [creating, setCreating] = useState<{
    folder: string;
    opener: HTMLElement;
  }>();
  // The caret of a class just created, for its editor to open there.
  const [createdCaret, setCreatedCaret] = useState<{
    key: number;
    caret: NewJavaClassResult['caret'];
  }>();
  // The wizard: the path is shown, and edited in its place (F2, a click, „Zmień nazwę”), as in
  // IntelliJ; the draft is kept until it is a path that can be saved.
  const [rename, setRename] = useState<{
    key: number;
    draft: string;
    error?: string;
  }>();
  const renameCancelled = useRef(false);
  const renameHint = useId();
  const [treeNotice, setTreeNotice] = useState<string>();
  const noFiles = useRef<HTMLDivElement>(null);
  // What gets focus after a menu action, once the files have re-rendered.
  const [focusAfter, setFocusAfter] = useState<{
    on: 'path' | 'tree';
    request: number;
  }>();

  useLayoutEffect(() => {
    if (!focusAfter) return;
    if (focusAfter.on === 'tree') {
      const list = tree.current;
      (
        list?.querySelector<HTMLElement>('[aria-current="true"]') ??
        list?.querySelector<HTMLElement>('[data-file-id]') ??
        // The last file has gone: the place for new ones stands there now.
        noFiles.current?.querySelector('button')
      )?.focus();
      return;
    }
    // Rename: the file name is selected, ready to be typed over.
    const input = document.getElementById(pathId);
    if (!(input instanceof HTMLInputElement)) return;
    input.focus();
    const start = input.value.lastIndexOf('/') + 1;
    const dot = input.value.lastIndexOf('.');
    input.setSelectionRange(start, dot > start ? dot : input.value.length);
  }, [focusAfter, pathId]);

  useLayoutEffect(() => {
    const role = popRole.current;
    const row = popRow.current;
    popRole.current = false;
    popRow.current = false;
    if (!flow || !(role || row)) return;
    const current = tree.current?.querySelector<HTMLElement>(
      '[aria-current="true"]',
    );
    if (!current || !canAnimate(current)) return;
    const tag = current.querySelector<HTMLElement>('.workspace-file-tag');
    if (tag)
      tag.animate(
        [
          { transform: 'scale(0.6)', opacity: 0 },
          { transform: 'scale(1.12)', opacity: 1, offset: 0.55 },
          { transform: 'scale(1)', opacity: 1 },
        ],
        { duration: 420, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' },
      );
    if (row)
      current.animate(
        [
          { transform: 'translateX(-0.375rem)', opacity: 0 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 320, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      );
  }, [files, selectedKey, flow]);

  function focusNext(on: 'path' | 'tree') {
    setFocusAfter((current) => ({ on, request: (current?.request ?? 0) + 1 }));
  }

  function closeTab(key: number) {
    const shown = close(key);
    if (shown === undefined) focusNext('tree');
    else document.getElementById(tabId(shown))?.focus();
  }

  function startRename(file: ProjectFile) {
    setSelectedKey(file.key);
    setRename({ key: file.key, draft: file.path });
    renameCancelled.current = false;
    focusNext('path');
  }

  function pathProblem(key: number, path: string) {
    if (!isJavaSourcePath(path))
      return (
        lettersProblem(path) ??
        'Podaj ścieżkę zakończoną na .java, np. src/Solution.java.'
      );
    if (
      files.some(
        (file) =>
          file.key !== key &&
          file.path.trim().toLowerCase() === path.toLowerCase(),
      )
    )
      return 'Plik o tej ścieżce już jest w projekcie.';
    return undefined;
  }

  /** Saves the path being edited; a path that cannot be saved stays open with what is wrong. */
  function finishRename(backToTree: boolean) {
    if (!rename || renameCancelled.current) return;
    const file = files.find(({ key }) => key === rename.key);
    if (!file) {
      setRename(undefined);
      return;
    }
    const path = rename.draft.trim();
    const error = pathProblem(file.key, path);
    if (error) {
      setRename({ ...rename, error });
      return;
    }
    if (path !== file.path) editFile(file, { path });
    setRename(undefined);
    if (backToTree) focusNext('tree');
  }

  /** A file dragged onto a folder in the tree: the same name there. */
  function moveFile(key: number, folder: string) {
    const file = files.find((item) => item.key === key);
    if (!file) return;
    const name = file.path.split('/').at(-1) || 'Nowy.java';
    const path = folder ? folder + '/' + name : name;
    if (pathProblem(key, path)) {
      setTreeNotice(`W ${folder || 'katalogu głównym'} jest już plik ${name}.`);
      return;
    }
    setTreeNotice(undefined);
    editFile(file, { path });
    setSelectedKey(key);
    popRow.current = true;
  }

  function addFile() {
    if (files.length >= maxJavaFiles) return;
    const key = nextKey.current++;
    onFiles([...files, { key, path: '', type: 'EDITABLE', content: '' }]);
    setSelectedKey(key);
    popRow.current = true;
  }

  /** A new empty Java file in a folder, named so it can be renamed at once. */
  function addFileIn(folder: string) {
    if (files.length >= maxJavaFiles) return;
    const base = folder ? folder + '/' : '';
    let path = base + 'Nowy.java';
    for (let n = 2; files.some((file) => file.path === path); n++) {
      path = base + 'Nowy' + n + '.java';
    }
    const key = nextKey.current++;
    onFiles([...files, { key, path, type: 'EDITABLE', content: '' }]);
    setSelectedKey(key);
    setCreatedCaret(undefined);
    popRow.current = true;
    if (flow) {
      setRename({ key, draft: path });
      renameCancelled.current = false;
    }
    focusNext('path');
  }

  /** The folder new classes go to by default: the selected file's, or src. */
  function currentFolder() {
    const path = selectedFile?.path ?? '';
    return path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : 'src';
  }

  /** What new tests are to call, once there is a method to call. */
  function testedMethod() {
    const found = javaMethodParameters(files, method);
    return 'missing' in found
      ? undefined
      : { methodName: found.method.methodName, ...found };
  }

  useImperativeHandle(ref, () => ({
    addTests: (role) => createClass(newTestsFile(files, role, testedMethod())),
    addShared: (name) => {
      const made = sharedClass(name);
      if (made) createClass(made, 'READ_ONLY');
    },
  }));

  function createClass(made: NewJavaClassResult, role?: FileRole) {
    if (files.length >= maxJavaFiles) return;
    // Called as tests are: with their shape already there, not an empty class.
    const created =
      isTestRole(inferFileRole(made.qualifiedName)) &&
      /^(?:package [^;]+;\s*)?public class \w+ \{\s*\}\s*$/.test(made.content)
        ? withTests(made, testedMethod())
        : made;
    const key = nextKey.current++;
    onFiles((current) => [
      ...current,
      {
        key,
        path: created.path,
        type: role ?? inferFileRole(created.qualifiedName),
        content: created.content,
      },
    ]);
    setSelectedKey(key);
    popRow.current = true;
    setCreatedCaret({ key, caret: created.caret });
  }

  function removeFile(removed = selectedKey) {
    setCreatedCaret(undefined);
    // The next file is the neighbouring tab, or without one the neighbour in the tree, which is
    // sorted by path.
    const open = openFiles.map(({ key }) => key);
    const tab = open.indexOf(removed!);
    const others = open.filter((key) => key !== removed);
    const ordered = [...files].sort((a, b) => a.path.localeCompare(b.path));
    const index = ordered.findIndex(({ key }) => key === removed);
    const remaining = ordered.filter(({ key }) => key !== removed);
    const place = files.findIndex(({ key }) => key === removed);
    const left = files.filter(({ key }) => key !== removed);
    setRemoved(
      files[place]?.content.trim()
        ? { file: files[place], index: place, others: keysOf(left) }
        : undefined,
    );
    onFiles(left);
    if (removed === selectedKey) {
      setSelectedKey(
        others[tab] ??
          others[tab - 1] ??
          (remaining[index] ?? remaining[index - 1])?.key,
      );
    }
  }

  const back =
    removed &&
    removed.others === keysOf(files) &&
    !files.some(
      ({ path }) => path.toLowerCase() === removed.file.path.toLowerCase(),
    )
      ? removed
      : undefined;

  /** Under its own number again: the references' own versions of it fit once more. */
  function bringBack() {
    if (!back) return;
    onFiles([
      ...files.slice(0, back.index),
      back.file,
      ...files.slice(back.index),
    ]);
    setRemoved(undefined);
    setSelectedKey(back.file.key);
    popRow.current = true;
    focusNext('tree');
  }

  function openMenu(
    target: FileTreeTarget<number>,
    event: React.MouseEvent<HTMLElement>,
  ) {
    const opener = event.currentTarget;
    // From the keyboard (menu key, Shift+F10) there is no pointer position.
    const keyboard = event.clientX === 0 && event.clientY === 0;
    const box = opener.getBoundingClientRect();
    setMenu({
      target,
      x: keyboard ? box.left + 16 : event.clientX,
      y: keyboard ? box.bottom : event.clientY,
      opener,
    });
  }

  /** A menu under a button above the code (or „Dodaj”); pressed again, the button closes it. */
  function openButtonMenu(
    button: 'add' | 'role' | 'file',
    opener: HTMLElement,
  ) {
    if (menu?.opener === opener) {
      setMenu(undefined);
      return;
    }
    const box = opener.getBoundingClientRect();
    // „Dodaj” opens to the right, the ones at the window's right end to the left.
    const width = { add: box.width, role: 352, file: 224 }[button];
    setMenu({
      target:
        button !== 'add' && selectedFile
          ? { kind: 'file', id: selectedFile.key }
          : { kind: 'tree' },
      button,
      x: box.right - width,
      y: box.bottom + 6,
      opener,
    });
  }

  function menuItems(target: FileTreeTarget<number>): ContextMenuItem[] {
    const full = files.length >= maxJavaFiles;
    if (flow) return flowMenuItems(target, full);
    if (target.kind === 'file') {
      return [
        { id: 'rename', label: 'Zmień nazwę', icon: 'pencil' },
        'separator',
        { id: 'delete', label: 'Usuń plik', icon: 'trash', danger: true },
      ];
    }
    const folder = target.kind === 'folder' ? target.path : '';
    return [
      {
        id: 'newClass',
        label: 'Nowa klasa Java',
        icon: 'code',
        disabled: full,
      },
      {
        id: 'new',
        label: folder ? 'Nowy plik w ' + folder : 'Nowy plik',
        icon: 'file',
        disabled: full,
      },
    ];
  }

  /**
   * The wizard's menus. A file: rename (F2), its role as a choice of four with the current one
   * ticked, delete. A folder: a class or a file in it. The tree: a class, a file, import.
   */
  function flowMenuItems(
    target: FileTreeTarget<number>,
    full: boolean,
  ): ContextMenuItem[] {
    if (target.kind === 'file') {
      const file = files.find(({ key }) => key === target.id);
      const roles = roleOptions.map(({ value, label, icon }) => ({
        id: 'role:' + value,
        label,
        // Chosen above the code, each role says what it means to the participant.
        hint: menu?.button === 'role' ? roleMeanings[value] : undefined,
        icon,
        tone: value,
        checked: file?.type === value,
      }));
      if (menu?.button === 'role') return roles;
      return [
        {
          id: 'rename',
          label: 'Zmień nazwę lub katalog',
          icon: 'pencil',
          shortcut: 'F2',
        },
        'separator',
        ...(menu?.button
          ? []
          : ([{ heading: 'Rola pliku' }, ...roles, 'separator'] as const)),
        { id: 'delete', label: 'Usuń plik', icon: 'trash', danger: true },
      ];
    }
    const folder = target.kind === 'folder' ? target.path : '';
    const items: ContextMenuItem[] = [
      {
        id: 'newClass',
        label: folder ? 'Nowa klasa Java w ' + folder : 'Nowa klasa Java',
        icon: 'code',
        disabled: full,
      },
      {
        id: 'new',
        label: folder ? 'Nowy plik w ' + folder : 'Nowy plik',
        icon: 'plus',
        disabled: full,
      },
    ];
    return folder
      ? items
      : [
          ...items,
          'separator',
          {
            id: 'import',
            label: 'Importuj pliki .java',
            icon: 'folder',
            disabled: disabled || importing,
          },
        ];
  }

  function runMenuAction(target: FileTreeTarget<number>, action: string) {
    const file =
      target.kind === 'file'
        ? files.find(({ key }) => key === target.id)
        : undefined;
    if (action === 'new') {
      addFileIn(
        target.kind === 'folder' ? target.path : flow ? currentFolder() : '',
      );
    }
    if (action === 'newClass' && menu) {
      setCreating({
        folder: target.kind === 'folder' ? target.path : currentFolder(),
        opener: menu.opener,
      });
    }
    if (action === 'rename' && file) {
      if (flow) startRename(file);
      else {
        setSelectedKey(file.key);
        focusNext('path');
      }
    }
    if (action.startsWith('role:') && file) {
      popRole.current = true;
      setSelectedKey(file.key);
      editFile(file, { type: action.slice(5) as FileRole });
    }
    if (action === 'import') chooser.current?.click();
    if (action === 'delete' && file) {
      removeFile(file.key);
      focusNext('tree');
    }
  }

  function editFile(file: ProjectFile, patch: Partial<TaskFile>) {
    if (patch.path) setCreatedCaret(undefined);
    onFiles((current) =>
      current.map((item) =>
        item.key === file.key ? { ...item, ...patch } : item,
      ),
    );
  }

  const editSource = useCallback(
    (_: string, content: string) => {
      onFiles((current) =>
        current.map((item) =>
          item.key === selectedKey ? { ...item, content } : item,
        ),
      );
    },
    [onFiles, selectedKey],
  );

  // The wizard's code editor holds the whole project, as the participant's does: files open at
  // once, keep their caret and know each other. Its author may edit every one of them.
  const projectFiles = useMemo(
    () =>
      files.map(({ path, content }) => ({
        path,
        role: 'EDITABLE' as const,
        content,
      })),
    [files],
  );
  const editByPath = (path: string, content: string) =>
    onFiles((current) =>
      current.map((item) => (item.path === path ? { ...item, content } : item)),
    );

  async function importFiles(selected: File[]) {
    if (!selected.length || disabled || reading.current) return;
    reading.current = true;
    setImporting(true);
    setResult(undefined);
    const nextFiles = [...files];
    const imported = new Set<string>();
    const rejected: ImportResult['rejected'] = [];
    const encoder = new TextEncoder();
    const decoder = new TextDecoder('utf-8', { fatal: true });
    const byteCount = (content: string) => encoder.encode(content).byteLength;
    let projectBytes = files.reduce(
      (total, file) => total + byteCount(file.content),
      0,
    );
    let added = 0;
    let replaced = 0;
    let opened: ProjectFile | undefined;

    function reject(file: File, reason: string) {
      rejected.push({ name: file.name, reason });
    }

    try {
      for (const file of selected) {
        if (!isJavaSourcePath(file.name)) {
          reject(
            file,
            lettersProblem(file.name) ??
              'Oczekiwano pliku .java z poprawną nazwą.',
          );
          continue;
        }
        if (file.size > maxJavaFileBytes) {
          reject(file, 'Plik przekracza 256 KiB.');
          continue;
        }
        let content: string;
        try {
          content = decoder.decode(await file.arrayBuffer());
        } catch {
          reject(file, 'Nie udało się odczytać pliku jako UTF-8.');
          continue;
        }
        const qualifiedClass = javaSourceClass(file.name, content);
        const type =
          importRole === 'auto' ? importedFileRole(qualifiedClass) : importRole;
        const place = importedJavaPath(file.name, content, type);
        const atPath = (path: string) =>
          nextFiles.findIndex(
            (item) => item.path.trim().toLowerCase() === path.toLowerCase(),
          );
        let position = atPath(place);
        if (position < 0) {
          // The same class may stand elsewhere: with a role given by hand, or moved. It is that one.
          const same = nextFiles.filter(
            (item) =>
              javaSourceClass(item.path.trim(), item.content) ===
              qualifiedClass,
          );
          if (same.length === 1) position = nextFiles.indexOf(same[0]!);
        }
        const path = nextFiles[position]?.path.trim() ?? place;
        if (!isJavaSourcePath(path)) {
          reject(file, 'Pakiet tworzy nieprawidłową lub zbyt długą ścieżkę.');
          continue;
        }
        const pathKey = path.toLowerCase();
        if (imported.has(pathKey)) {
          reject(file, 'Ścieżka powtarza się w tej partii plików.');
          continue;
        }
        const previous = nextFiles[position];
        if (!previous && nextFiles.length >= maxJavaFiles) {
          reject(file, 'Projekt ma już maksymalnie 50 plików.');
          continue;
        }
        const nextBytes =
          projectBytes +
          byteCount(content) -
          (previous ? byteCount(previous.content) : 0);
        if (nextBytes > maxJavaProjectBytes) {
          reject(file, 'Po dodaniu pliku projekt przekroczyłby 2 MiB.');
          continue;
        }
        projectBytes = nextBytes;
        imported.add(pathKey);
        const entry = {
          key: previous?.key ?? nextKey.current++,
          path,
          type: importRole === 'auto' ? (previous?.type ?? type) : type,
          content,
        };
        if (previous) {
          nextFiles[position] = entry;
          replaced++;
        } else {
          nextFiles.push(entry);
          added++;
        }
        if (
          !opened ||
          (opened.type !== 'EDITABLE' && entry.type === 'EDITABLE')
        ) {
          opened = entry;
        }
      }
      if (opened) {
        onFiles(nextFiles);
        setSelectedKey(opened.key);
        setCreatedCaret(undefined);
        popRow.current = true;
      }
      setResult({ added, replaced, rejected });
    } finally {
      reading.current = false;
      setImporting(false);
    }
  }

  const importSummary = [
    result?.added && 'Dodano ' + result.added,
    result?.replaced && 'Zaktualizowano ' + result.replaced,
  ]
    .filter(Boolean)
    .join(' · ');
  // Adding files: under the project tree, or on their own while there are none.
  const addFiles = (
    <div className="create-add-files">
      <Button
        className="create-add-file"
        variant="secondary"
        onClick={(event) =>
          setCreating({
            folder: currentFolder(),
            opener: event.currentTarget,
          })
        }
        disabled={disabled || importing || files.length >= maxJavaFiles}
      >
        <Icon name="code" /> Nowa klasa Java
      </Button>
      <Button
        className="create-add-file"
        variant="secondary"
        onClick={addFile}
        disabled={files.length >= maxJavaFiles}
      >
        <Icon name="file" /> Dodaj pusty plik
      </Button>
    </div>
  );

  // Files from the computer: on the empty start, or anywhere on the project.
  const { over: dropping, place: dropPlace } = useFileDrop(
    (selected) => void importFiles(selected),
    disabled || importing,
  );
  const fileInput = (
    <input
      ref={chooser}
      type="file"
      aria-label="Pliki Java do importu"
      accept=".java"
      multiple
      hidden
      onChange={(event) => {
        const selected = Array.from(event.currentTarget.files ?? []);
        event.currentTarget.value = '';
        void importFiles(selected);
      }}
    />
  );
  const empty = !files.length;
  // The wizard with no files yet: a dashed place for them is the whole start of the step (drop,
  // choose, or begin a class or an empty file).
  const flowImport = flow && empty && (
    <div
      className={
        arrived ? 'wizard-file-drop wizard-arrive' : 'wizard-file-drop'
      }
      role="group"
      aria-label="Import plików Java"
      data-dragging={dropping || undefined}
      data-empty=""
      ref={dropPlace}
    >
      <span className="wizard-file-drop-icon" aria-hidden="true">
        <Icon name="file" />
      </span>
      <div className="wizard-file-drop-copy">
        <p>
          {dropping
            ? 'Upuść pliki tutaj'
            : finger
              ? 'Wczytaj pliki .java'
              : 'Przeciągnij tu pliki .java'}
        </p>
        <small>
          Pakiety z kodu utworzą katalogi. Ten sam plik zaimportowany ponownie
          zaktualizuje kod.
        </small>
      </div>
      <div ref={noFiles} className="wizard-file-drop-actions">
        <Button
          variant="secondary"
          onClick={() => chooser.current?.click()}
          disabled={disabled || importing}
        >
          <Icon name="folder" /> {finger ? 'Wybierz pliki' : 'Wybierz z dysku'}
        </Button>
        <Button
          variant="secondary"
          onClick={(event) =>
            setCreating({
              folder: currentFolder(),
              opener: event.currentTarget,
            })
          }
          disabled={disabled || importing}
        >
          <Icon name="code" /> Nowa klasa Java
        </Button>
        <Button
          variant="secondary"
          onClick={() => addFileIn(currentFolder())}
          disabled={disabled || importing}
        >
          <Icon name="plus" /> Pusty plik
        </Button>
      </div>
    </div>
  );

  const rejectedFiles = !!result?.rejected.length && (
    <Alert title="Pominięte pliki" variant="error" announce>
      <ul>
        {result.rejected.map(({ name, reason }, index) => (
          <li key={name + index}>
            <strong>{name}</strong> — {reason}
          </li>
        ))}
      </ul>
    </Alert>
  );

  const importFeedback = (
    <>
      {(importing || importSummary) && (
        <p className="create-import-status" role="status">
          {importing ? (
            'Odczytywanie plików…'
          ) : (
            <>
              <Icon name="checkCircle" /> {importSummary}
            </>
          )}
        </p>
      )}
      {rejectedFiles}
    </>
  );

  const chooseRole = roleOpen || importRole !== 'auto';
  // One quiet line over the window: files from the computer, their roles, what the import did.
  const importLine = flow && (
    <div className="wizard-import">
      <p>
        {!empty && (
          <>
            {finger
              ? 'Masz gotowe pliki .java?'
              : 'Przeciągnij pliki .java na okno albo'}{' '}
            <span className="wizard-import-choose">
              <button
                type="button"
                className="wizard-undo"
                onClick={() => chooser.current?.click()}
                disabled={disabled || importing}
              >
                {finger ? 'Wczytaj je' : 'wybierz z dysku'}
              </button>
              .
            </span>{' '}
          </>
        )}
        {!chooseRole && (
          <>
            Role nadamy po nazwach klas, np. PublicTests to testy publiczne.{' '}
            <button
              type="button"
              className="wizard-undo"
              onClick={() => {
                focusRole.current = true;
                setRoleOpen(true);
              }}
            >
              Ustaw ręcznie
            </button>
          </>
        )}
      </p>
      {chooseRole && (
        <label className="wizard-import-role-field wizard-reveal">
          Rola importowanych plików
          <select
            ref={(select) => {
              if (!select || !focusRole.current) return;
              focusRole.current = false;
              select.focus();
            }}
            value={importRole}
            onChange={(event) =>
              setImportRole(event.target.value as typeof importRole)
            }
          >
            <option value="auto">Według nazw klas</option>
            {roleOptions.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      )}
      {!importing && back && (
        <p className="wizard-import-status is-removed" role="status">
          Usunięto {back.file.path.slice(back.file.path.lastIndexOf('/') + 1)}.{' '}
          <button
            type="button"
            className="wizard-undo"
            disabled={disabled}
            onClick={bringBack}
          >
            Cofnij
          </button>
        </p>
      )}
      {(importing || (importSummary && !back)) && (
        <p className="wizard-import-status" role="status">
          {importing ? (
            'Odczytywanie plików…'
          ) : (
            <>
              <Icon name="checkCircle" /> {importSummary}
            </>
          )}
        </p>
      )}
    </div>
  );

  const renaming =
    selectedFile && rename?.key === selectedFile.key ? rename : undefined;
  // The project as the participant's editor shows it: the tree, the open files as tabs, the code.
  // What only its author needs stands in the same places: „Dodaj” by „Projekt”, the open file's
  // role and its menu at the end of the row of tabs.
  const projectWindow = flow && !empty && (
    <div
      className={arrived ? 'wizard-ide wizard-arrive' : 'wizard-ide'}
      role="group"
      aria-label="Projekt zadania"
      data-dragging={dropping || undefined}
      ref={dropPlace}
    >
      {dropping && (
        <div className="wizard-project-drop" aria-hidden="true">
          <span className="wizard-file-drop-icon">
            <Icon name="file" />
          </span>
          <p>Upuść pliki tutaj</p>
          <small>
            Pakiety z kodu utworzą katalogi. Ten sam plik zaktualizuje kod.
          </small>
        </div>
      )}
      <div
        ref={tree}
        className="wizard-ide-tree"
        onKeyDown={(event) => {
          if (event.key !== 'F2') return;
          const id = (event.target as Element).closest<HTMLElement>(
            '[data-file-id]',
          )?.dataset.fileId;
          const file = files.find(({ key }) => String(key) === id);
          if (!file) return;
          event.preventDefault();
          startRename(file);
        }}
      >
        <WorkspaceFiles
          className="workspace-source-tree"
          files={files.map(({ key, path, type }) => ({
            id: key,
            path,
            role: type,
          }))}
          selected={selectedKey}
          open={setSelectedKey}
          onMenu={disabled || importing ? undefined : openMenu}
          roleTags={roleTags}
          onMove={disabled || importing ? undefined : moveFile}
          tips={false}
          action={
            <button
              type="button"
              className="wizard-ide-add"
              aria-haspopup="menu"
              aria-expanded={menu?.button === 'add'}
              disabled={disabled || importing}
              onClick={(event) => openButtonMenu('add', event.currentTarget)}
            >
              <Icon name="plus" /> Dodaj
            </button>
          }
        />
      </div>
      <div className="workspace-source">
        {renaming ? (
          <div className="workspace-tabs-bar wizard-rename">
            <input
              id={pathId}
              aria-label="Ścieżka pliku"
              aria-invalid={renaming.error ? true : undefined}
              aria-describedby={renameHint}
              maxLength={240}
              // As wide as the path (and a little room to type).
              size={Math.max(16, renaming.draft.length + 4)}
              spellCheck={false}
              autoComplete="off"
              value={renaming.draft}
              onChange={(event) =>
                setRename({ key: renaming.key, draft: event.target.value })
              }
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  finishRename(true);
                }
                if (event.key === 'Escape') {
                  event.preventDefault();
                  event.stopPropagation();
                  renameCancelled.current = true;
                  setRename(undefined);
                  focusNext('tree');
                }
              }}
              onBlur={() => finishRename(false)}
            />
            <p
              id={renameHint}
              className={
                renaming.error
                  ? 'wizard-rename-hint is-error'
                  : 'wizard-rename-hint'
              }
              role={renaming.error ? 'alert' : undefined}
            >
              {renaming.error ?? (
                <>
                  <kbd>Enter</kbd> zapisz <kbd>Esc</kbd> anuluj{' '}
                  <span>Ukośnik tworzy katalog.</span>
                </>
              )}
            </p>
          </div>
        ) : (
          <div className="workspace-tabs-bar">
            <FileTabs
              files={openFiles}
              selected={selectedKey}
              tabId={tabId}
              panelId={editorPanelId}
              onSelect={setSelectedKey}
              onClose={closeTab}
              onRename={startRename}
              onMenu={
                disabled || importing
                  ? undefined
                  : (key, event) => openMenu({ kind: 'file', id: key }, event)
              }
            />
            {selectedFile && (
              <div className="workspace-code-side">
                <button
                  type="button"
                  className="wizard-ide-role"
                  data-role={selectedFile.type}
                  aria-label={
                    'Rola pliku: ' + fileRoleLabels[selectedFile.type]
                  }
                  aria-haspopup="menu"
                  aria-expanded={menu?.button === 'role'}
                  disabled={disabled || importing}
                  onClick={(event) =>
                    openButtonMenu('role', event.currentTarget)
                  }
                >
                  <Icon name={roleTags[selectedFile.type].icon} />
                  <span>{fileRoleLabels[selectedFile.type]}</span>
                  {/* In a narrow row, as on the tag in the tree: the file's name keeps its room. */}
                  <span>{roleTags[selectedFile.type].label}</span>
                  <Icon name="chevron" />
                </button>
                <button
                  type="button"
                  className="workspace-panel-toggle"
                  aria-label="Opcje pliku"
                  aria-haspopup="menu"
                  aria-expanded={menu?.button === 'file'}
                  disabled={disabled || importing}
                  onClick={(event) =>
                    openButtonMenu('file', event.currentTarget)
                  }
                >
                  <Icon name="more" />
                </button>
              </div>
            )}
          </div>
        )}
        {!selectedFile && (
          <p className="workspace-no-file">Wybierz plik w drzewie projektu.</p>
        )}
        <div
          role="tabpanel"
          id={editorPanelId}
          aria-labelledby={
            selectedFile && !renaming ? tabId(selectedFile.key) : undefined
          }
          hidden={!selectedFile}
          inert={disabled || importing}
        >
          <JavaEditor
            file={selectedFile && { path: selectedFile.path, role: 'EDITABLE' }}
            files={projectFiles}
            onChange={editByPath}
            follow
            offline
            caret={
              createdCaret?.key === selectedKey
                ? createdCaret?.caret
                : undefined
            }
          />
        </div>
      </div>
    </div>
  );

  return (
    <div
      className={
        flow ? 'create-project create-project--flow' : 'create-project'
      }
      // The note on how tests compare results stands under the window (CSS makes room for it).
      data-foot={(flow && !empty) || undefined}
    >
      {flowImport}
      {flow && fileInput}
      {importLine}
      {flow && rejectedFiles}
      {projectWindow}
      {flow && !empty && (
        <p className="wizard-files-foot">
          W testach porównuj wyniki przez <code>Cases.equal</code>. Gdy ich
          kolejność jest dowolna, użyj <code>Cases.anyOrder</code>, a gdy
          uczestnik pisze całą klasę, <code>Cases.calls</code>.
        </p>
      )}
      {!flow && (
        <div
          className="create-file-drop"
          role="group"
          aria-label="Import plików Java"
          data-dragging={dropping || undefined}
          ref={dropPlace}
        >
          <span className="create-drop-icon">
            <Icon name="file" />
          </span>
          <div className="create-drop-copy">
            <p>{dropping ? 'Upuść pliki tutaj' : 'Przeciągnij pliki .java'}</p>
            <small>
              Pakiety z kodu utworzą katalogi. Powtórny import tej samej ścieżki
              aktualizuje kod.
            </small>
          </div>
          {fileInput}
          <Button
            variant="secondary"
            className="create-upload-button create-tinted-button"
            onClick={() => chooser.current?.click()}
          >
            Wybierz pliki
          </Button>
          <div className="create-import-options">
            <label className="lobby-field">
              Rola importowanych plików
              <select
                value={importRole}
                onChange={(event) =>
                  setImportRole(event.target.value as typeof importRole)
                }
              >
                <option value="auto">Automatycznie</option>
                {Object.entries(fileRoleLabels).map(([role, label]) => (
                  <option key={role} value={role}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <small>
              {importRole === 'auto'
                ? 'Rozpoznaje testy po nazwie klasy. Rolę każdego pliku możesz zmienić w projekcie.'
                : fileRoleHints[importRole]}
            </small>
          </div>
        </div>
      )}
      {!flow && importFeedback}
      {flow ? null : selectedFile ? (
        <div className="create-editor">
          <div className="create-tree-column">
            <div ref={tree} className="create-source-tree-wrap">
              <WorkspaceFiles
                className="create-source-tree"
                files={files.map(({ key, path, type }) => ({
                  id: key,
                  path: path || 'Nowy plik',
                  role: type,
                }))}
                selected={selectedFile.key}
                open={setSelectedKey}
                onMenu={disabled || importing ? undefined : openMenu}
              />
            </div>
            {addFiles}
          </div>
          <div className="create-source">
            <div className="create-source-properties">
              <FormField
                id={pathId}
                label="Ścieżka"
                maxLength={240}
                placeholder="src/Solution.java"
                value={selectedFile.path}
                onChange={(event) =>
                  editFile(selectedFile, { path: event.target.value })
                }
              />
              <label className="lobby-field">
                Rola pliku
                <select
                  aria-describedby="create-file-role-hint"
                  value={selectedFile.type}
                  onChange={(event) =>
                    editFile(selectedFile, {
                      type: event.target.value as FileRole,
                    })
                  }
                >
                  {Object.entries(fileRoleLabels).map(([role, label]) => (
                    <option key={role} value={role}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <Button
                variant="secondary"
                className="create-remove-file"
                onClick={() => removeFile()}
              >
                <Icon name="trash" /> Usuń plik
              </Button>
              <p className="lobby-hint" id="create-file-role-hint">
                {fileRoleHints[selectedFile.type]}
              </p>
            </div>
            <div inert={disabled || importing}>
              <JavaEditor
                key={selectedFile.key}
                // Far down a long form, made just after the form is shown.
                lazy
                file={{
                  path: selectedFile.path || 'Nowy plik',
                  role: 'EDITABLE',
                }}
                content={selectedFile.content}
                onChange={editSource}
                caret={
                  createdCaret?.key === selectedFile.key
                    ? createdCaret.caret
                    : undefined
                }
              />
            </div>
          </div>
        </div>
      ) : (
        <p className="lobby-hint">
          Zaimportuj kod lub dodaj pusty plik, aby otworzyć edytor.
        </p>
      )}
      {!selectedFile && !flow && addFiles}
      {flow && treeNotice && (
        <p className="wizard-tree-notice" role="status">
          {treeNotice}
        </p>
      )}
      {creating && (
        <NewJavaClass
          folder={creating.folder}
          exists={(path) =>
            files.some(
              (file) => file.path.trim().toLowerCase() === path.toLowerCase(),
            )
          }
          onCreate={createClass}
          onClose={(returnFocus) => {
            if (returnFocus && creating.opener.isConnected)
              creating.opener.focus();
            setCreating(undefined);
          }}
        />
      )}
      {menu && (
        <ContextMenu
          key={menu.button}
          label={
            { add: 'Dodaj', role: 'Rola pliku', file: 'Plik' }[
              menu.button ?? 'file'
            ]
          }
          x={menu.x}
          y={menu.y}
          items={menuItems(menu.target)}
          opener={menu.button && menu.opener}
          onSelect={(action) => runMenuAction(menu.target, action)}
          onClose={(returnFocus) => {
            if (returnFocus && menu.opener.isConnected) menu.opener.focus();
            setMenu(undefined);
          }}
        />
      )}
    </div>
  );
}
