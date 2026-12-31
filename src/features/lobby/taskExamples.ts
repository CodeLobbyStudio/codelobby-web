import {
  formatTaskDescription,
  splitExampleInput,
  type TaskDescriptionSections,
} from '../workspace/formatTaskDescription';

type Example = NonNullable<TaskDescriptionSections['examples']>[number];
type Constraint = NonNullable<TaskDescriptionSections['constraints']>[number];

/** Whether anything is written in it: an example left empty is not saved nor shown. */
export function isExampleFilled({ input, output, explanation }: Example) {
  return [input, output, explanation].some((value) => value.trim() !== '');
}

function sameExample(one: Example, other: Example) {
  return (
    one.input === other.input &&
    one.output === other.output &&
    one.explanation === other.explanation
  );
}

export type ExampleGap = {
  id: number;
  /** The field that lacks its value: the place of the parameter, or the result. */
  at: number | 'output';
  message: string;
};

/**
 * The first example begun and not finished: without its result, or without a value of one of the
 * parameters. The participants would read a dash there and take it for the value. The examples a
 * saved task came with may stay as they were (`saved`): changing its files does not wait for them.
 * They are known by what is in them, also when they come back with an unfinished edit. A value they
 * had, or one of a parameter the method did not have then, is asked for as in any other.
 */
export function findExampleGap(
  { examples = [], parameters = [], returnType }: TaskDescriptionSections,
  saved?: Pick<TaskDescriptionSections, 'examples' | 'parameters'>,
): ExampleGap | undefined {
  const names = parameters.map(({ name }) => name.trim());
  const savedNames = (saved?.parameters ?? []).map(({ name }) => name.trim());
  for (const [index, example] of examples.entries()) {
    if (!isExampleFilled(example)) continue;
    const asSaved = saved?.examples?.some((one) => sameExample(one, example));
    const before = asSaved ? splitExampleInput(example.input, savedNames) : [];
    /** The value was missing in the saved task too: by the parameter's name, or a renamed one's place. */
    const missingBefore = (at: number) => {
      const then = savedNames.indexOf(names[at]!);
      const place = then < 0 && savedNames.length === names.length ? at : then;
      return asSaved && place >= 0 && !before[place]?.trim();
    };
    const number = index + 1;
    const values = names.length ? splitExampleInput(example.input, names) : [];
    const at = values.findIndex(
      (value, place) => !value.trim() && !missingBefore(place),
    );
    if (at >= 0)
      return {
        id: example.id,
        at,
        message: names[at]
          ? `Dopisz wartość „${names[at]}” w przykładzie ${number} albo usuń ten przykład.`
          : `Dopisz wejście przykładu ${number} albo usuń ten przykład.`,
      };
    if (!asSaved && !example.output.trim() && returnType?.trim() !== 'void')
      return {
        id: example.id,
        at: 'output',
        message: `Dopisz wynik przykładu ${number} albo usuń ten przykład.`,
      };
  }
  return undefined;
}

/** What the author wrote under the task's text; the parts that come from the code do not count. */
export function writtenSections(sections: TaskDescriptionSections) {
  return formatTaskDescription('', {
    ...sections,
    methodName: '',
    returnType: '',
    parameters: sections.parameters?.map((parameter) => ({
      ...parameter,
      name: '',
      type: '',
    })),
  });
}

/**
 * A constraint's text with line breaks in it, as separate constraints: Enter starts the next one
 * and a pasted list splits by itself, without its own signs at the beginning of the lines.
 */
export function splitConstraint(
  text: string,
  caret: number,
  /** Enter: the line with the caret stays also when it is empty (it is the next one to write). */
  typed: boolean,
  withoutBullet: (line: string) => string,
) {
  const lines: { text: string; caret?: number }[] = [];
  let from = 0;
  for (const line of text.split('\n')) {
    const to = from + line.length;
    const clean = typed ? line : withoutBullet(line);
    const here = caret >= from && caret <= to;
    if (clean.trim() || (typed && here))
      lines.push({
        text: clean,
        ...(here && {
          caret: Math.max(0, clean.length - (to - caret)),
        }),
      });
    from = to + 1;
  }
  return lines;
}

export type { Constraint, Example };
