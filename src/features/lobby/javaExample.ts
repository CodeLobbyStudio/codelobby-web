import type { TaskDescriptionSections } from '../workspace/formatTaskDescription';
import type { JavaMethod, JavaTaskInput } from './lobbyApi';

const method: JavaMethod = {
  className: 'Solution',
  methodName: 'countVowels',
  parameterTypes: ['String'],
  returnType: 'int',
};

function suite(className: string, id: string, result: number, input: string) {
  return `import codelobby.testing.Cases;

public class ${className} {
    public static void main(String[] args) throws Exception {
        try (var tests = new Cases()) {
            tests.equal("${id}", ${result}, "${input}");
        }
    }
}
`;
}

export const javaExample = {
  title: 'Policz małe samogłoski',
  // Written the way the wizard advises: the goal first, then the rules in points.
  description:
    'Uzupełnij metodę `countVowels`: ma zwrócić, ile małych samogłosek jest w napisie `text`.\n\n- Samogłoski to `a`, `e`, `i`, `o` i `u`.\n- Wielkich liter nie licz.',
  difficulty: 'EASY',
  languages: [
    {
      language: 'JAVA',
      files: [
        {
          path: 'src/Solution.java',
          type: 'EDITABLE',
          content: `public class Solution {
    public static int countVowels(String text) { return 0; }
}
`,
        },
        {
          path: 'src/Helpers.java',
          type: 'READ_ONLY',
          content: `public class Helpers {
    public static int count(String text) {
        int n = 0;
        for (char c : text.toCharArray()) if ("aeiou".indexOf(c) >= 0) n++;
        return n;
    }
}
`,
        },
        {
          path: 'tests/PublicTests.java',
          type: 'VISIBLE_TEST',
          content: suite('PublicTests', 'public-1', 3, 'codelobby'),
        },
        {
          path: 'tests/HiddenTests.java',
          type: 'HIDDEN_TEST',
          content: suite('HiddenTests', 'hidden-1', 5, 'aeiou'),
        },
      ],
      javaPublicTests: {
        mainClass: 'PublicTests',
        testIds: ['public-1'],
        method,
      },
      javaHiddenTests: {
        mainClass: 'HiddenTests',
        testIds: ['hidden-1'],
        method,
      },
    },
  ],
} satisfies JavaTaskInput;

/** The rest of the example's text: what the parameter and the result mean, and one example. */
export const javaExampleSections: TaskDescriptionSections = {
  parameters: [
    {
      id: 1,
      name: 'text',
      type: 'String',
      description: 'Dowolny napis, może być pusty.',
    },
  ],
  output: 'Liczba małych samogłosek, dla pustego napisu 0.',
  examples: [
    {
      id: 1,
      input: '"codelobby"',
      output: '3',
      explanation: 'Samogłoski w tym napisie to o, e, o.',
    },
  ],
};
