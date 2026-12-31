/** An invitation's code: eight letters and digits, in any case (the server takes them as capitals). */
export const codeLength = 8;

const wholeCode = /^[a-z\d]{8}$/i;

/** A link (or one being typed) rather than the code itself. */
export function isLink(input: string) {
  return /[/:?=]/.test(input);
}

/** The code in what the field holds: the code itself, or a link to „Dołącz kodem” with one. */
export function joinCode(input: string) {
  const value = input.trim();
  if (wholeCode.test(value)) return value;
  try {
    const url = new URL(value, window.location.origin);
    const code =
      url.pathname === '/lobbies/join' ? url.searchParams.get('code') : null;
    return code && wholeCode.test(code) ? code : null;
  } catch {
    return null;
  }
}

/**
 * The code in a pasted text: a link or the code alone, or either of them in a longer message
 * („Kod: K7Q2 M4PZ”, a whole e-mail). Undefined when it is not clear which part of it is the code.
 */
export function codeInText(text: string) {
  const alone = joinCode(text) ?? joinCode(text.replace(/[\s-]/g, ''));
  if (alone) return alone;
  const linked = /\/lobbies\/join\?(?:[^\s#]*&)?code=([a-z\d]{8})(?![a-z\d])/i;
  const inLink = linked.exec(text)?.[1];
  if (inLink) return inLink;
  // Codes are written in capitals, which tells one from an eight-letter word.
  const written = text.match(
    /(?<![\p{L}\d])[A-Z\d]{4}[ -]?[A-Z\d]{4}(?![\p{L}\d])/gu,
  );
  if (written?.length === 1) return written[0].replace(/[ -]/g, '');
  // In small letters one with a digit in it is no word either, unless it has a character no code
  // has („zadanie1”); in an address it may be anything.
  if (text.includes('/')) return undefined;
  const small = text
    .match(/(?<![\p{L}\d])(?=[a-z]*\d)(?=\d*[a-z])[a-z\d]{8}(?![\p{L}\d])/giu)
    ?.filter((word) => !neverInCode.test(word));
  return small?.length === 1 ? small[0] : undefined;
}

/** Letters and digits no code has, as they are easily taken for one another (LobbyJoinCodeGenerator). */
export const neverInCode = /[OIL01]/i;
