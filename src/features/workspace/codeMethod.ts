import { javaMethodParameters } from '../lobby/inferJavaTests';
import type { FileRole } from '../lobby/lobbyApi';
import { formatMethodSignature } from './formatTaskDescription';

type CodeFile = { path: string; role: FileRole; content: string };

/**
 * The description as the participant preview of the task creator shows it: a task that does not
 * name its method yet (written before the creator kept it) gets the signature read from the code,
 * the same way the creator reads it (the one public static method of the files to fill in).
 */
export function withCodeMethod(
  description: string,
  files: readonly CodeFile[],
) {
  if (/^## Metoda\s*$/m.test(description)) return description;
  const found = javaMethodParameters(
    files.map(({ path, role, content }) => ({ path, type: role, content })),
    undefined,
    true,
  );
  if ('missing' in found) return description;
  const signature = formatMethodSignature({
    methodName: found.method.methodName,
    returnType: found.returnType,
    parameters: found.parameters,
  });
  if (!signature) return description;
  const section = '## Metoda\n`' + signature + '`';
  const at = description.search(/^## /m);
  return at < 0
    ? description.trimEnd() + '\n\n' + section
    : description.slice(0, at) + section + '\n\n' + description.slice(at);
}
