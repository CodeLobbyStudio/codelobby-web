// @ts-nocheck
import fs from 'node:fs';
import { test } from 'vitest';
import { complete } from '../../../src/features/workspace/java/complete';

// Folder with the case files and IntelliJ's out-*.json (ORACLE_DIR).
const dir = (process.env.ORACLE_DIR ?? '.').replace(/[\\/]?$/, '/');

/** Monaco-like snippet insertion: placeholders become their defaults, $0 is the caret. */
function expand(snippet: string, indent: string) {
  let caret = -1;
  let out = '';
  for (let i = 0; i < snippet.length; i++) {
    const c = snippet[i];
    if (c === '\\' && i + 1 < snippet.length) { out += snippet[++i]; continue; }
    if (c === '$') {
      const m = /^\$(\d+)|^\$\{(\d+)(?::((?:[^}\\]|\\.)*))?\}/.exec(snippet.slice(i));
      if (m) {
        const n = m[1] ?? m[2];
        const def = (m[3] ?? '').replace(/\\(.)/g, '$1');
        if (n === '0' && caret < 0) caret = out.length;
        out += def;
        i += m[0].length - 1;
        continue;
      }
    }
    if (c === '\n') { out += '\n' + indent; continue; }
    if (c === '\t') { out += '    '; continue; }
    out += c;
  }
  return { text: out, caret: caret < 0 ? out.length : caret };
}

test('inserts vs IntelliJ', () => {
  const cases = JSON.parse(fs.readFileSync(dir + 'inserts.json', 'utf8'));
  const oracle = new Map(fs.readdirSync(dir).filter((n) => /^out-chunk-i\d+\.json$/.test(n)).flatMap((n) => JSON.parse(fs.readFileSync(dir + n, 'utf8'))).map((c) => [c.id, c]));
  let same = 0, sameText = 0, total = 0, noItem = 0;
  const lines: string[] = [];
  for (const c of cases) {
    const o = oracle.get(c.id);
    if (!o || o.failure || o.text === undefined) continue;
    total++;
    const want = c.mode.slice('insert:'.length);
    const offset = c.code.indexOf('|');
    const source = c.code.replace('|', '');
    const r = complete(source, offset);
    const item = r.items.find((i) => i.label === want || (i.label + (i.tail ?? '')) === want || i.filter === want || i.label === want.replace(/^\./, ''));
    if (!item) { noItem++; lines.push(`### ${c.id} NO ITEM ${want} | ours: ${r.items.slice(0, 6).map((i) => i.label).join(', ')}`); continue; }
    const from = item.from ?? r.prefixStart;
    const to = item.snippet ? offset : r.wordEnd;
    const lineStart = source.lastIndexOf('\n', from - 1) + 1;
    const indent = /^[ \t]*/.exec(source.slice(lineStart))[0];
    const { text, caret } = item.snippet ? expand(item.insert, indent) : { text: item.insert, caret: item.insert.length };
    let result = source.slice(0, from) + text + source.slice(r.wordEnd);
    let caretAt = from + caret;
    // Other edits (imports, the postfix expression), applied from the end.
    const edits = [...(item.edits ?? [])].sort((a, b) => b.from - a.from);
    for (const e of edits) {
      // Offsets of edits are in the original source; shift if before the insertion.
      if (e.from <= from) {
        result = result.slice(0, e.from) + e.text + result.slice(e.to);
        caretAt += e.text.length - (e.to - e.from);
      }
    }
    if (result === o.text) sameText++;
    if (result === o.text && caretAt === o.caret) same++;
    else lines.push(`### ${c.id} [${want}]\n  IJ : ${JSON.stringify(o.text.slice(Math.max(0, from - 30), from + 160))} caret ${o.caret - from}\n  our: ${JSON.stringify(result.slice(Math.max(0, from - 30), from + 160))} caret ${caretAt - from}`);
  }
  fs.writeFileSync(dir + 'inserts-compare.txt', lines.join('\n'));
  console.log('INSERTS same', same, 'sameText', sameText, 'of', total, 'noItem', noItem);
});
