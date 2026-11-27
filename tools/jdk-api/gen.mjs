import fs from 'node:fs';
const [api, names, out] = process.argv.slice(2);
const apiText = fs.readFileSync(api, 'utf8');
const full = new Set(apiText.split('\n').filter((l) => l && !l.startsWith(' ')).map((l) => {
  const m = /(?:class|interface|enum|record|annotation) ([\w.$]+)/.exec(l);
  return m[1];
}));
const nameRows = fs.readFileSync(names, 'utf8').split('\n').filter(Boolean).map((l) => l.split(' '))
  .filter(([q]) => !full.has(q) && !/\.(internal|impl)\./.test(q))
  .map(([q, kind, ...flags]) => {
    const row = [q, flags.includes('abstract') ? 'abstractClass' : kind];
    if (flags.includes('noctor')) row.push(1);
    return row;
  });
if (apiText.includes('`') || apiText.includes('${')) throw new Error('unsafe text');
const ts = `// Generated from the JDK 21 sources (lib/src.zip) by the editor's JDK extractor: the public
// API of the packages algorithm tasks use, one declaration per line. Do not edit by hand.

/**
 * Class headers start a line ("[deprecated] [abstract|final] class|interface|enum|record|annotation
 * qualified.Name<T> extends … implements …"); members are indented ("[deprecated] [protected]
 * [static] [default] [abstract] [final] [<T>] Type name(Type param, …)", "new(…)" for
 * constructors, "Type NAME" for fields, a bare name for an enum constant).
 */
export const jdkSource = \`
${apiText.replace(/\\/g, "\\\\")}\`;

/** The other public types of java.base, known by name only (completion, imports, checks). */
export const jdkNames: [string, 'class' | 'abstractClass' | 'interface' | 'enum' | 'record' | 'annotation', 1?][] = ${JSON.stringify(nameRows)};
`;
fs.writeFileSync(out, ts);
console.log('classes', full.size, 'names-only', nameRows.length, 'bytes', ts.length);
