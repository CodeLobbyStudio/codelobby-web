import type { FileRole } from './lobbyApi';

export const fileRoleLabels: Record<FileRole, string> = {
  EDITABLE: 'Do edycji',
  READ_ONLY: 'Tylko do odczytu',
  VISIBLE_TEST: 'Testy publiczne',
  HIDDEN_TEST: 'Testy ukryte',
};

/**
 * A file's role as a short word with its icon, after the file's name in the wizard's trees (the
 * files step and the references): green pencil to fill in, grey lock to read, an eye for the
 * tests the participant sees, a crossed eye for those they do not.
 */
export const fileRoleTags: Record<FileRole, { label: string; icon: string }> = {
  EDITABLE: { label: 'do edycji', icon: 'pencil' },
  READ_ONLY: { label: 'odczyt', icon: 'lock' },
  VISIBLE_TEST: { label: 'testy', icon: 'eye' },
  HIDDEN_TEST: { label: 'ukryte', icon: 'eyeOff' },
};

export const fileRoleHints: Record<FileRole, string> = {
  EDITABLE: 'Uczestnik uzupełnia ten plik w edytorze.',
  READ_ONLY: 'Uczestnik może przeczytać ten plik.',
  VISIBLE_TEST: 'Runner uruchamia testy z tego pliku przy Run i Submit.',
  HIDDEN_TEST:
    'Runner używa pliku przy Submit. Uczestnik nie widzi jego treści.',
};

const packageDeclaration =
  /^[ \t]*package\s+([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\s*;/m;

export function javaSourceClass(path: string, content: string) {
  const className = path.split('/').at(-1)?.slice(0, -'.java'.length) ?? '';
  const packageName = content.match(packageDeclaration)?.[1];
  return packageName ? packageName + '.' + className : className;
}

export function inferFileRole(className: string): FileRole {
  if (/(?:^|\.)HiddenTests?$/i.test(className)) {
    return 'HIDDEN_TEST';
  }
  if (/Tests?$/.test(className)) {
    return 'VISIBLE_TEST';
  }
  return 'EDITABLE';
}

/**
 * The role of a file taken in from the computer. The nodes of a list, a tree or a graph come with the task and the
 * tests build them, so a participant may not change them (as files to edit the wizard would refuse them). A class
 * begun by hand under such a name is still one to write.
 */
export function importedFileRole(className: string): FileRole {
  return /(?:^|\.)(?:ListNode|TreeNode|Node)$/.test(className)
    ? 'READ_ONLY'
    : inferFileRole(className);
}

export function importedJavaPath(
  fileName: string,
  content: string,
  role: FileRole,
) {
  const folder =
    role === 'VISIBLE_TEST' || role === 'HIDDEN_TEST' ? 'tests' : 'src';
  const packagePath = content
    .match(packageDeclaration)?.[1]
    .replaceAll('.', '/');
  return [folder, packagePath, fileName].filter(Boolean).join('/');
}
