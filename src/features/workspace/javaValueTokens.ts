export type JavaValueToken = {
  kind: 'plain' | 'number' | 'string' | 'escape' | 'keyword';
  text: string;
};

/** Words IntelliJ colours as keywords in a value: literals, `new` and primitive types. */
const keywords = new Set([
  'true',
  'false',
  'null',
  'new',
  'boolean',
  'byte',
  'char',
  'double',
  'float',
  'int',
  'long',
  'short',
]);

const number =
  /^(?:0[xX][\da-fA-F_]*[\da-fA-F][lL]?|0[bB][01_]*[01][lL]?|(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?\d[\d_]*)?[fFdDlL]?)/;

/**
 * A value as Java writes it (an example's input or result: `[1, -1, 3]`,
 * `"ala"`, `new int[]{1, 2}`) cut into the pieces IntelliJ colours: numbers,
 * strings and chars with their escape sequences, keywords; the rest (brackets,
 * commas, the minus sign, names) stays plain. Text that is not Java is only
 * coloured where it looks like a number or a quoted string.
 */
export function tokenizeJavaValue(text: string) {
  const tokens: JavaValueToken[] = [];
  const push = (kind: JavaValueToken['kind'], piece: string) => {
    const last = tokens[tokens.length - 1];
    if (last?.kind === kind) last.text += piece;
    else tokens.push({ kind, text: piece });
  };
  let index = 0;
  while (index < text.length) {
    const char = text[index];
    if (char === '"' || char === "'") {
      push('string', char);
      index++;
      // Up to the closing quote, or the end of the line when it is missing.
      while (index < text.length && text[index] !== char) {
        if (text[index] === '\n') break;
        if (text[index] === '\\' && index + 1 < text.length) {
          const escape =
            /^\\(?:u+[\da-fA-F]{0,4}|[0-3]?[0-7]{1,2}|[\s\S])/.exec(
              text.slice(index),
            )![0];
          push('escape', escape);
          index += escape.length;
          continue;
        }
        push('string', text[index]);
        index++;
      }
      if (text[index] === char) {
        push('string', char);
        index++;
      }
      continue;
    }
    const before = text[index - 1] ?? '';
    if (
      /[\d.]/.test(char) &&
      !/[\w$]/.test(before) &&
      (char !== '.' || /\d/.test(text[index + 1] ?? ''))
    ) {
      const match = number.exec(text.slice(index))![0];
      push('number', match);
      index += match.length;
      continue;
    }
    if (/[A-Za-z_$]/.test(char)) {
      const word = /^[A-Za-z_$][\w$]*/.exec(text.slice(index))![0];
      push(keywords.has(word) ? 'keyword' : 'plain', word);
      index += word.length;
      continue;
    }
    push('plain', char);
    index++;
  }
  return tokens;
}
