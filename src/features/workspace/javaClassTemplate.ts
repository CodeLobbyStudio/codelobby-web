export type JavaClassKind =
  'class' | 'interface' | 'record' | 'enum' | 'annotation';

const declarations: Record<JavaClassKind, (name: string) => string> = {
  class: (name) => `public class ${name} {`,
  interface: (name) => `public interface ${name} {`,
  record: (name) => `public record ${name}() {`,
  enum: (name) => `public enum ${name} {`,
  annotation: (name) => `public @interface ${name} {`,
};

const javaKeywords = new Set(
  (
    'abstract assert boolean break byte case catch char class const continue default do double else enum ' +
    'extends final finally float for goto if implements import instanceof int interface long native new ' +
    'package private protected public return short static strictfp super switch synchronized this throw ' +
    'throws transient try void volatile while true false null var record yield'
  ).split(' '),
);

const identifier = /^[A-Za-z_$][\w$]*$/;
/** What Java itself takes, also with Polish letters. */
const anyIdentifier = /^[\p{L}_$][\p{L}\p{N}_$]*$/u;

/**
 * The file IntelliJ's "New Java Class" creates: the name may carry a package
 * ("pl.algo.Node"), which becomes folders under the source root (src, tests…) and the
 * package declaration. Returns an error message for names Java does not accept.
 */
export function newJavaClass(
  folder: string,
  input: string,
  kind: JavaClassKind,
) {
  const parts = input
    .trim()
    .replace(/\.java$/, '')
    .split('.');
  if (
    !parts.every((part) => identifier.test(part) && !javaKeywords.has(part))
  ) {
    return {
      error: parts.every(
        (part) => anyIdentifier.test(part) && !javaKeywords.has(part),
      )
        ? 'W nazwie klasy nie używaj polskich znaków: zamiast Samogłoski napisz Samogloski.'
        : 'To nie jest prawidłowa nazwa klasy Java.',
    } as const;
  }
  const name = parts.at(-1)!;
  const segments = folder.split('/').filter(Boolean);
  const root = segments[0] ?? 'src';
  const packageParts = [...segments.slice(1), ...parts.slice(0, -1)];
  if (
    !packageParts.every(
      (part) => identifier.test(part) && !javaKeywords.has(part),
    )
  ) {
    return { error: 'Ten katalog nie może być pakietem Javy.' } as const;
  }
  const pkg = packageParts.join('.');
  const declaration = declarations[kind](name);
  const header = pkg ? `package ${pkg};\n\n` : '';
  return {
    path: [root, ...packageParts, `${name}.java`].join('/'),
    qualifiedName: pkg ? `${pkg}.${name}` : name,
    content: `${header}${declaration}\n}\n`,
    // The caret goes after the opening brace, where IntelliJ puts it.
    caret: { lineNumber: pkg ? 3 : 1, column: declaration.length + 1 },
  } as const;
}

export type NewJavaClassResult = Exclude<
  ReturnType<typeof newJavaClass>,
  { error: string }
>;
