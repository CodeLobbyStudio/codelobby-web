/*
 * Copyright (c) 2026 Jędrzej Stefanowski. All rights reserved.
 * Part of the Java engine of the CodeLobby editor. See LICENSE in the repository root.
 */
/** What Ctrl+Shift+Enter makes of a line: closed brackets, then ";" or a block, or only a new line. */
export type CompletedLine = {
  /** The line with its brackets closed. */
  closed: string;
  ends: 'semicolon' | 'block' | 'nothing';
};

/** `else`, `try`… with nothing after it: a block opens there. */
const bareControl = /^\s*(?:\}\s*)?(?:else|try|finally|do)\s*$/;
/** A condition, a loop, a try…, up to its bracket. */
const control =
  /^\s*(?:\}\s*)?(?:else\s+)?(?:if|for|while|switch|catch|synchronized|try)\b\s*/;
/** The end of a do loop. */
const loopEnd = /^\s*\}\s*while\b/;
const typeDeclared = /\b(?:class|interface|enum|record)\s+\w+/;
const methodDeclared =
  /^\s*(?:@\w+\s+)*(?:(?:public|private|protected|static|final|abstract|synchronized|default)\s+)*(?:<.*>\s*)?(?:[\w.]+(?:<.*>)?(?:\[\])*\s+)?\w+\s*\(.*\)\s*(?:throws\b.*)?$/;
/** No declaration begins with these, however much the rest looks like one. */
const expression =
  /^\s*(?:\}\s*)?(?:return|throw|new|assert|yield|case|break|continue|this|super|if|else|for|while|do)\b/;
const modifier = /^\s*(?:public|private|protected|static|final|abstract)\b/;

export function completedLine(line: string): CompletedLine {
  const trimmed = line.trimEnd();
  // What is in quotes says nothing about the statement.
  const code = trimmed.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '""');
  const count = (sign: string) => code.split(sign).length - 1;
  const missing = Math.max(0, count('(') - count(')'));
  const closed = trimmed + ')'.repeat(missing);
  if (!trimmed.trim() || (/[;{}]$/.test(trimmed) && !missing))
    return { closed, ends: 'nothing' };
  const whole = code + ')'.repeat(missing);
  if (opensBlock(whole) && !loopEnd.test(whole))
    return { closed, ends: 'block' };
  const declares =
    !expression.test(whole) &&
    !/=/.test(whole.replace(/[=!<>]=/g, '')) &&
    (typeDeclared.test(whole) || declaresMethod(whole));
  return { closed, ends: declares ? 'block' : 'semicolon' };
}

/** Only the head of a control: `if (a > b) max = a` has its statement already, and wants ";". */
function opensBlock(code: string): boolean {
  if (bareControl.test(code)) return true;
  const head = control.exec(code)?.[0];
  if (head === undefined) return false;
  const rest = code.slice(head.length).trimEnd();
  let depth = 0;
  for (let index = 0; index < rest.length; index++) {
    if (rest[index] === '(') depth++;
    else if (rest[index] === ')' && --depth === 0)
      // Another loop or condition may follow on the same line: its head opens the block then.
      return index === rest.length - 1 || opensBlock(rest.slice(index + 1));
  }
  return !rest;
}

/** `int sum(int a)`, `public Point(int x)`; `sum(a)` alone is a call. */
function declaresMethod(code: string) {
  if (!methodDeclared.test(code)) return false;
  const name = code.slice(0, code.indexOf('('));
  return modifier.test(code) || /[\w>\]]\s+\w+\s*$/.test(name);
}
