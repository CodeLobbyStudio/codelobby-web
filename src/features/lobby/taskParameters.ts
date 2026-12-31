import type { TaskParameter } from '../workspace/formatTaskDescription';
import type { JavaParameter } from './inferJavaTests';

/** The next id for a new item: ids only need to be unique within a list. */
export function nextItemId(items: { id: number }[]) {
  return Math.max(0, ...items.map(({ id }) => id)) + 1;
}

/**
 * The parameters of the method in the code, in its order, keeping what the
 * author already wrote for a parameter of the same name. A name changed in the
 * code (this runs with every letter) keeps it too: a parameter that is new by
 * name takes over the one that stood in its place and is no longer in the code.
 * A parameter added without a name yet is filled in by the next code parameter
 * that has no match, so its fields stay where they are instead of being replaced.
 */
export function mergeCodeParameters(
  existing: TaskParameter[],
  fromCode: JavaParameter[],
): TaskParameter[] {
  const used = new Set<TaskParameter>();
  const byName = fromCode.map(({ name }) => {
    const match = existing.find(
      (parameter) => parameter.name === name && !used.has(parameter),
    );
    if (match) used.add(match);
    return match;
  });
  const unnamed = existing.filter((parameter) => !parameter.name.trim());
  let id = nextItemId(existing);
  return fromCode.map(({ name, type }, index) => {
    let previous = byName[index];
    if (!previous) {
      const there = existing[index];
      previous =
        there && !used.has(there)
          ? there
          : unnamed.find((parameter) => !used.has(parameter));
      if (previous) used.add(previous);
    }
    return {
      id: previous?.id ?? id++,
      name,
      type,
      description: previous?.description ?? '',
    };
  });
}
