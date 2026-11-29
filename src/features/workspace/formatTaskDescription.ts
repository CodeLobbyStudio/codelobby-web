export const maxTaskDescriptionLength = 20000;

/**
 * The method's contract, named like Javadoc (@param, @return) so it reads
 * differently from the concrete "Wejście" and "Wynik" of each example.
 * Tasks saved earlier used the legacy headings; they are still read.
 */
export const taskDescriptionFields = [
  {
    key: 'input',
    label: 'Parametry',
    legacyLabel: 'Dane wejściowe',
    placeholder:
      'Co oznacza każdy parametr? Np. text – napis z małych liter, może być pusty.',
  },
  {
    key: 'output',
    label: 'Zwraca',
    legacyLabel: 'Wynik',
    placeholder: 'Opisz, co zwraca metoda, np. liczbę samogłosek w text.',
  },
] as const;

export const exampleFields = [
  { key: 'input', label: 'Wejście', placeholder: 'np. "codelobby"' },
  { key: 'output', label: 'Wynik', placeholder: 'np. 3' },
  { key: 'explanation', label: 'Wyjaśnienie', placeholder: 'Opcjonalne' },
] as const;

type ExampleContent = Record<(typeof exampleFields)[number]['key'], string>;

/** One parameter of the participant's method, described by the author. */
export type TaskParameter = {
  id: number;
  name: string;
  type: string;
  description: string;
};

export type TaskDescriptionSections = {
  /** The participant method's name, for its signature under "Metoda". */
  methodName?: string;
  /** Extra notes under the parameter list in "Parametry". */
  input?: string;
  /** What the method returns, under "Zwraca". */
  output?: string;
  /** The method's return type, shown with "Zwraca" ("- `int`: …"). */
  returnType?: string;
  parameters?: TaskParameter[];
  examples?: (ExampleContent & { id: number })[];
  constraints?: { id: number; text: string }[];
};

/**
 * The method as Java declares it, without modifiers: "int countVowels(String
 * text)". Empty without a name; parts not written yet are left out.
 */
export function formatMethodSignature({
  methodName,
  returnType,
  parameters,
}: {
  methodName?: string;
  returnType?: string;
  parameters?: { type: string; name: string }[];
}) {
  const name = methodName?.trim();
  if (!name) return '';
  const list = (parameters ?? [])
    .map(({ type, name }) =>
      [type.trim(), name.trim()].filter(Boolean).join(' '),
    )
    .filter(Boolean)
    .join(', ');
  return [returnType?.trim(), name + '(' + list + ')']
    .filter(Boolean)
    .join(' ');
}

/** Splits a parameter list at commas outside <>, () and []. */
export function splitParameterList(list: string) {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < list.length; index++) {
    const char = list[index];
    if ('<(['.includes(char)) depth++;
    else if ('>)]'.includes(char)) depth = Math.max(0, depth - 1);
    else if (char === ',' && depth === 0) {
      parts.push(list.slice(start, index));
      start = index + 1;
    }
  }
  parts.push(list.slice(start));
  return parts.map((part) => part.trim()).filter(Boolean);
}

/** Reads the signature written under "Metoda" (`int countVowels(String text)`). */
export function readMethodSignature(content: string) {
  const code = /^`([^`\n]+)`$/.exec(content.trim())?.[1].trim();
  const match =
    code && /^(?:(.*\S)\s+)?([\p{L}_$][\p{L}\w$]*)\s*\((.*)\)$/u.exec(code);
  if (!match) return undefined;
  return {
    returnType: match[1] ?? '',
    name: match[2],
    parameters: splitParameterList(match[3]).map((parameter) => {
      const typed = /^(.*\S)\s+([\p{L}_$][\p{L}\w$]*)$/u.exec(parameter);
      return typed
        ? { type: typed[1], name: typed[2] }
        : { type: parameter, name: '' };
    }),
  };
}

/** "name = …" at the start of a line, for any name Java takes, „próg” too (`==` is not one). */
const assignment = /^[ \t]*([\p{L}_$][\p{L}\w$]*)[ \t]*=(?!=)[ \t]?/u;
/** "Type name = …", as Java declares it: `int[] ops = …`, `List<String> words = …`. */
const typedAssignment =
  /^[ \t]*[\p{L}_$][\p{L}\w$.]*(?:[ \t]*<[^=;\n]*>)?(?:[ \t]*\[[ \t]*\])*[ \t]+([\p{L}_$][\p{L}\w$]*)[ \t]*=(?!=)[ \t]?/u;

/**
 * Where `text` starts assigning a parameter: its name and where its value
 * begins. Any name counts with `anyName` (lines written by the creator, also
 * after a parameter was renamed); otherwise only the parameters' own names, so
 * a value such as `"a, b = c"` is never taken apart.
 */
function readAssignment(text: string, names: string[], anyName: boolean) {
  const plain = assignment.exec(text);
  if (plain && (anyName || names.includes(plain[1])))
    return { name: plain[1], valueAt: plain[0].length };
  const typed = typedAssignment.exec(text);
  if (typed && names.includes(typed[1]))
    return { name: typed[1], valueAt: typed[0].length };
  return undefined;
}

/**
 * The places in `text` outside brackets ((), [], {}) and quotes ("…", '…',
 * with backslash escapes). A quote left open (an apostrophe in plain words)
 * is not a quote after all: then only brackets count.
 */
function topLevel(text: string) {
  const scan = (quotes: boolean) => {
    const places: number[] = [];
    let depth = 0;
    let quote = '';
    for (let index = 0; index < text.length; index++) {
      const char = text[index];
      if (quote) {
        if (char === '\\') index++;
        else if (char === quote) quote = '';
      } else if (quotes && (char === '"' || char === "'")) quote = char;
      else if ('([{'.includes(char)) depth++;
      else if (')]}'.includes(char)) depth = Math.max(0, depth - 1);
      else if (depth === 0) places.push(index);
    }
    return quote ? undefined : places;
  };
  return scan(true) ?? scan(false) ?? [];
}

/**
 * One value cut where further parameters are assigned on the same line, as
 * task statements often write the input: "capacity = 2, ops = [1, 0], keys =
 * [3, 4]". Cuts only at a comma or semicolon outside brackets and quotes that
 * is followed by "name =" of one of the parameters.
 */
function splitAssignments(value: string, names: string[]) {
  const parts: { name: string; value: string }[] = [];
  let start = 0;
  let current = '';
  for (const index of topLevel(value)) {
    if (value[index] !== ',' && value[index] !== ';') continue;
    const next = readAssignment(value.slice(index + 1), names, false);
    if (!next) continue;
    parts.push({ name: current, value: value.slice(start, index) });
    current = next.name;
    start = index + 1 + next.valueAt;
  }
  parts.push({ name: current, value: value.slice(start) });
  return parts;
}

/**
 * An example's input split into one value per parameter. The creator writes
 * several parameters as lines "name = value"; inputs written otherwise are
 * read too: on one line ("a = 1, b = [2, 3]") or with the Java type before
 * the name ("int a = 1"). A value is found by its parameter's name, else by
 * its place. One parameter (or none) takes the input as it is: its only
 * field shows exactly what was typed into it.
 */
export function splitExampleInput(input: string, names: string[]) {
  const entries: { name: string; value: string }[] = [];
  const lines = input.split('\n');
  // Written by the creator, every parameter has a line begun with its name: then any other
  // "word = …" is a line of the value above it (a text of several lines).
  let next = 0;
  for (const line of lines)
    if (readAssignment(line, names, false)?.name === names[next]) next++;
  const whole = names.length > 1 && next === names.length;
  for (const line of lines) {
    const match = readAssignment(line, names, !whole);
    if (match)
      entries.push({ name: match.name, value: line.slice(match.valueAt) });
    else if (entries.length) entries[entries.length - 1].value += '\n' + line;
    else entries.push({ name: '', value: line });
  }
  if (names.length <= 1) {
    const own =
      entries.length > 1 && entries.find(({ name }) => name === names[0]);
    return [own ? own.value : input];
  }
  const parts = entries.flatMap((entry) => {
    const cut = splitAssignments(entry.value, names);
    return cut.map((part, at) => ({
      name: at === 0 ? entry.name : part.name,
      // A value cut before the next assignment loses the spaces before its comma.
      value: at < cut.length - 1 ? part.value.trimEnd() : part.value,
    }));
  });
  const used = new Set<number>();
  const byName = names.map((name) => {
    const index = parts.findIndex(
      (entry, at) => !used.has(at) && name !== '' && entry.name === name,
    );
    if (index < 0) return undefined;
    used.add(index);
    return parts[index].value;
  });
  return byName.map((value) => {
    if (value !== undefined) return value;
    const index = parts.findIndex(
      (entry, at) => !used.has(at) && !names.includes(entry.name),
    );
    if (index < 0) return '';
    used.add(index);
    return parts[index].value;
  });
}

/** The values of an example's parameters written back as one input. */
export function joinExampleInput(values: string[], names: string[]) {
  if (names.length <= 1) return values[0] ?? '';
  if (values.every((value) => !value.trim())) return '';
  return names
    .map(
      (name, index) =>
        (name.trim() || 'arg' + (index + 1)) + ' = ' + (values[index] ?? ''),
    )
    .join('\n');
}

/** A parameter as one Markdown list item: "- `name` (type): description". */
function formatParameter({ name, type, description }: TaskParameter) {
  const head = name.trim()
    ? '`' + name.trim() + '`' + (type.trim() ? ' (' + type.trim() + ')' : '')
    : '';
  const text = description.trim().replace(/\r?\n/g, '\n  ');
  if (!head && !text) return '';
  return '- ' + (head && text ? head + ': ' + text : head || text);
}

/**
 * What the method returns: with a type, one list item like a parameter
 * without a name ("- `int`: description"); without one, the text alone.
 */
function formatReturn(type: string, description: string) {
  const text = description.trim();
  // A method that returns nothing has nothing to describe.
  if (!type.trim() || (type.trim() === 'void' && !text)) return text;
  const head = '- `' + type.trim() + '`';
  return text ? head + ': ' + text.replace(/\r?\n/g, '\n  ') : head;
}

export function formatTaskDescription(
  overview: string,
  sections: TaskDescriptionSections,
) {
  const parts = [overview.trim()];
  const signature = formatMethodSignature(sections);
  if (signature) parts.push('## Metoda\n`' + signature + '`');
  for (const { key, label } of taskDescriptionFields) {
    const value =
      key === 'input'
        ? [
            (sections.parameters ?? [])
              .map(formatParameter)
              .filter(Boolean)
              .join('\n'),
            sections.input?.trim(),
          ]
            .filter(Boolean)
            .join('\n\n')
        : formatReturn(sections.returnType ?? '', sections.output ?? '');
    if (value) parts.push('## ' + label + '\n' + value);
  }

  const examples = (sections.examples ?? []).flatMap((example) => {
    const values = exampleFields.flatMap(({ key, label }) => {
      const content = example[key].trimEnd();
      if (!content.trim()) return [];
      const indented = content.replace(/^/gm, '    ');
      return ['#### ' + label + '\n' + indented];
    });
    return values.length ? [values.join('\n')] : [];
  });
  if (examples.length) {
    parts.push(
      '## Przykłady\n' +
        examples
          .map(
            (example, index) => '### Przykład ' + (index + 1) + '\n' + example,
          )
          .join('\n\n'),
    );
  }

  const constraints = (sections.constraints ?? [])
    .map(({ text }) => text.trim())
    .filter(Boolean);
  if (constraints.length) {
    parts.push(
      '## Ograniczenia\n' +
        constraints
          .map((text) => '- ' + text.replace(/\r?\n/g, '\n  '))
          .join('\n'),
    );
  }
  return parts.filter(Boolean).join('\n\n');
}

const sectionHeading =
  /^## (Metoda|Parametry|Zwraca|Dane wejściowe|Wynik|Przykłady|Ograniczenia)[ \t]*\r?\n/m;

export function readTaskDescription(description: string) {
  const [overview, ...parts] = description.split(sectionHeading);
  const sections: { title: string; content: string }[] = [];
  for (let index = 0; index < parts.length; index += 2) {
    const content = parts[index + 1].trim();
    if (content) sections.push({ title: parts[index], content });
  }
  return { overview: parts.length ? overview.trimEnd() : overview, sections };
}

export function readTaskExamples(content: string) {
  const [before, ...examples] = content.split(/^### Przykład \d+\r?\n/m);
  if (before || !examples.length) return [];
  return examples
    .map((example) => {
      const [, ...parts] = example.split(
        /^#### (Wejście|Wynik|Wyjaśnienie)\r?\n/m,
      );
      const fields: { label: string; value: string }[] = [];
      for (let index = 0; index < parts.length; index += 2) {
        fields.push({
          label: parts[index],
          value: parts[index + 1].replace(/^ {4}/gm, '').trimEnd(),
        });
      }
      return fields;
    })
    .filter((fields) => fields.length);
}

const parameterItem = /^`([^`\n]+)`(?: \(([^)\n]*)\))?(?::[ \t]?([\s\S]*))?$/;

/**
 * Splits a "Parametry" section into its leading list of parameters
 * ("- `name` (type): description") and any notes after a blank line. A blank
 * line followed by an indented one is still inside a description.
 */
export function readTaskParameters(content: string): {
  parameters: Omit<TaskParameter, 'id'>[];
  rest: string;
} {
  if (!content.startsWith('- ')) return { parameters: [], rest: content };
  // (Notes may be a list of their own: „- ” after the blank line is theirs.)
  const blank = /\r?\n[ \t]*\r?\n(?![ \t]*\r?\n| {2})/.exec(content);
  const list = blank ? content.slice(0, blank.index) : content;
  const rest = blank ? content.slice(blank.index).trim() : '';
  const parameters = list
    .split(/^- /m)
    .slice(1)
    .map((item) => {
      const body = item.replace(/^ {2}/gm, '').trimEnd();
      const match = parameterItem.exec(body);
      return match
        ? {
            name: match[1],
            type: match[2] ?? '',
            description: (match[3] ?? '').trim(),
          }
        : { name: '', type: '', description: body.trim() };
    });
  return { parameters, rest };
}

const returnItem = /^- `([^`\n]+)`(?::[ \t]?([\s\S]*))?$/;

/**
 * Reads "Zwraca": the type and description written by formatReturn, or
 * plain text (older tasks) as the description alone.
 */
export function readTaskReturn(content: string) {
  const match = returnItem.exec(content.replace(/^ {2}/gm, '').trimEnd());
  if (!match || /^- /m.test(content.slice(2))) {
    return { type: '', description: content };
  }
  return { type: match[1], description: (match[2] ?? '').trim() };
}

/**
 * Reverses formatTaskDescription for editing a saved task. Sections the creator
 * cannot represent stay in the overview verbatim, so saving never drops text.
 * Parsed items get negative ids so they never collide with ids the editor adds.
 */
export function parseTaskDescription(description: string): {
  overview: string;
  sections: TaskDescriptionSections;
} {
  const { overview, sections } = readTaskDescription(description);
  const parsed: TaskDescriptionSections = {};
  const unparsed: string[] = [];
  let id = -1;
  for (const { title, content } of sections) {
    // Legacy headings are read too; saving writes the current ones.
    const field = taskDescriptionFields.find(
      ({ label, legacyLabel }) => label === title || legacyLabel === title,
    );
    if (
      field &&
      parsed[field.key] === undefined &&
      !(field.key === 'input' && parsed.parameters)
    ) {
      // Only the current heading holds a parameter list; legacy text stays notes.
      if (field.key === 'input' && title === field.label) {
        const { parameters, rest } = readTaskParameters(content);
        if (parameters.length) {
          parsed.parameters = parameters.map((parameter) => ({
            id: id--,
            ...parameter,
          }));
        }
        if (rest) parsed.input = rest;
      } else if (field.key === 'output' && title === field.label) {
        const { type, description } = readTaskReturn(content);
        if (type) parsed.returnType = type;
        if (description) parsed.output = description;
      } else {
        parsed[field.key] = content;
      }
      continue;
    }
    if (title === 'Metoda' && parsed.methodName === undefined) {
      const signature = readMethodSignature(content);
      if (signature) {
        parsed.methodName = signature.name;
        continue;
      }
    }
    if (title === 'Przykłady' && !parsed.examples) {
      const examples = readTaskExamples(content);
      if (examples.length) {
        parsed.examples = examples.map((fields) => {
          const value = (label: string) =>
            fields.find((field) => field.label === label)?.value ?? '';
          return {
            id: id--,
            input: value('Wejście'),
            output: value('Wynik'),
            explanation: value('Wyjaśnienie'),
          };
        });
        continue;
      }
    }
    if (title === 'Ograniczenia' && !parsed.constraints) {
      const constraints = readTaskConstraints(content);
      if (constraints.length) {
        parsed.constraints = constraints.map((text) => ({ id: id--, text }));
        continue;
      }
    }
    unparsed.push('## ' + title + '\n' + content);
  }
  return {
    overview: [overview.trim(), ...unparsed].filter(Boolean).join('\n\n'),
    sections: parsed,
  };
}

export function readTaskConstraints(content: string) {
  if (!content.startsWith('- ')) return [];
  return content
    .split(/^- /m)
    .slice(1)
    .map((text) => text.replace(/^ {2}/gm, '').trimEnd());
}
