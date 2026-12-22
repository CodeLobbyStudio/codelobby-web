/** Letters from `from` up to `to` give way to `text`. */
export type Change = { from: number; to: number; text: string };

/** Where two texts differ, as one change. */
function changeIn(old: string, code: string, start: number): Change[] {
  if (old === code) return [];
  const shorter = Math.min(old.length, code.length);
  let from = 0;
  while (from < shorter && old[from] === code[from]) from++;
  let same = 0;
  while (same < shorter - from && old.at(-1 - same) === code.at(-1 - same))
    same++;
  let to = old.length - same;
  const text = code.slice(from, code.length - same);
  // „ArrayList;⏎import java.util.” is the same as the whole line of that import: say the line.
  if (!text && old.slice(from, to).includes('\n')) {
    let back = 0;
    while (
      from > back &&
      old[from - back - 1] !== '\n' &&
      old[from - back - 1] === old[to - back - 1]
    )
      back++;
    if (from === back || old[from - back - 1] === '\n') {
      from -= back;
      to -= back;
    }
  }
  return [{ from: start + from, to: start + to, text }];
}

/**
 * What makes `code` of `old`. The imports and the class are compared apart: an import more moves
 * the code under it, no more than that.
 */
export function changesTo(old: string, code: string): Change[] {
  const oldClass = Math.max(0, old.indexOf('public class'));
  const newClass = Math.max(0, code.indexOf('public class'));
  return [
    ...changeIn(old.slice(0, oldClass), code.slice(0, newClass), 0),
    ...changeIn(old.slice(oldClass), code.slice(newClass), oldClass),
  ];
}
