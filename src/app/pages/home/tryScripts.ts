import { narrowScreen } from '../../../features/workspace/editorFont';

/** A part of what the home page's editor writes by itself, a key at a time, as if by hand. */
export type TryScript = {
  id: string;
  /** What the editor does here. */
  title: string;
  /** Under the code, for as long as it is written: what to look at. */
  words: string;
  /** The code before: „|” is where the writing starts. */
  code: string;
  /**
   * „…” opens the list and lets it be read, „↓” goes down in it, „⏎” takes the hint; „⇥” goes on to
   * the next place; „→” goes to where `goes` says, „⌫” takes a letter back.
   */
  write: string;
  goes?: string;
  /** Where the editor is asked to explain the error at the end („|”: the caret). */
  explain?: string;
  /** It starts from an error, which stays in sight until it is mended. */
  mends?: boolean;
  /** How long what came of it stands before the next part. */
  rest: number;
};

/**
 * Who is the quickest, everyone by their best try: a record of one's own, streams, generics and
 * `var`, so there is something for the engine to work out. What is missing is the players' names.
 */
const body = `import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

public class Solution {
    record Run(String player, String task, int ms) {}
    public List<String> ranking(List<Run> runs) {
        Comparator<Run> byTime = Comparator.comparingInt(Run::ms);
        var byPlayer = runs.stream().collect(Collectors.groupingBy(Run::player));
        var best = byPlayer.values().stream()
                .map(tries -> Collections.min(tries, byTime))
                .sorted(byTime).toList();
`;

/**
 * The very same for a phone, no line longer than a narrow screen (45 signs): what is written is watched, not looked for
 * by moving the code sideways.
 */
const narrowBody = `import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

public class Solution {
    record Run(String player, String task,
            int ms) {}
    List<String> ranking(List<Run> runs) {
        Comparator<Run> byTime =
            Comparator.comparingInt(Run::ms);
        var byPlayer = runs.stream()
            .collect(Collectors.groupingBy(
                Run::player));
        var best = byPlayer.values().stream()
            .map(t ->
                Collections.min(t, byTime))
            .sorted(byTime).toList();
`;

/** One piece of code written to its end: every part starts from what the one before has left. */
export function tryCodeFor(narrow: boolean) {
  /** The list being made; a shorter name where every sign counts. */
  const made = narrow ? 'top' : 'ranking';
  const solution = (lines: string, { imports = '', result = 'null' } = {}) =>
    `${imports}${narrow ? narrowBody : body}${lines}
        return ${result};
    }
}
`;
  const imports = 'import java.util.ArrayList;\n';
  const list = `        List<String> ${made} = new ArrayList<>();\n`;
  const loop = (line: string) =>
    solution(
      `${list}        for (Run run : best) {\n            ${line}\n        }`,
      { imports },
    );
  const tryScripts: readonly TryScript[] = [
    {
      id: 'import',
      title: 'Dodaje importy',
      words: 'Piszemy ArrayList, a import sam dopisuje się na górze.',
      code: solution('        |'),
      write: `List<String> ${made} = new ArrayL…⏎→;`,
      goes: 'new ArrayList<>()|',
      rest: 900,
    },
    {
      id: 'loop',
      title: 'Pisze za Ciebie',
      words: 'Z samego best.for powstaje cała pętla z dobrym typem.',
      code: solution(`${list}        |`, { imports }),
      write: 'best.for…⏎⇥⇥',
      rest: 200,
    },
    {
      id: 'error',
      title: 'Łapie błędy',
      words: 'Do listy napisów trafia cały Run. Błąd widać od razu.',
      code: loop('|'),
      write: `${made}.add(run);`,
      explain: `${made}.add(r|un)`,
      rest: 1900,
    },
    {
      id: 'hints',
      title: 'Podpowiada',
      words: 'Po kropce widać, co ma Run. Wybieramy player i błąd znika.',
      code: loop(`${made}.add(run|);`),
      write: `.…↓⏎→⌫⌫⌫⌫${made}`,
      goes: 'return null|;',
      mends: true,
      rest: 1900,
    },
  ];
  const startCode = solution('');
  const startAt = startCode.indexOf('\n\n        return') + 1;
  return {
    tryScripts,
    startCode,
    /** Where the caret stands in the code it starts with, for what the engine says about it. */
    startAt,
    /** The same with the caret ready in the empty line, for the visitor to write on. */
    ownCode: solution('        '),
    ownAt: startAt + 8,
  };
}

export const { tryScripts, startCode, startAt, ownCode, ownAt } =
  tryCodeFor(narrowScreen);
