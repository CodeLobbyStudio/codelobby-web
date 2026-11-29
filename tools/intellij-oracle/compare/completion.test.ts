// @ts-nocheck
import fs from 'node:fs';
import { test } from 'vitest';
import { complete } from '../../../src/features/workspace/java/complete';
import { jdkClass, jdkClasses } from '../../../src/features/workspace/java/jdk';
import { jdkNames } from '../../../src/features/workspace/java/jdkData';

// Folder with the case files and IntelliJ's out-*.json (ORACLE_DIR).
const dir = (process.env.ORACLE_DIR ?? '.').replace(/[\\/]?$/, '/');

type OracleItem = { l: string; t: string; tail: string | null; type: string | null; b: boolean; s: boolean; k: string };
type OracleCase = { id: string; mode: string; items?: OracleItem[]; errors?: unknown[]; failure?: string };

const knownQ = new Set([...jdkNames.map(([name]) => name), ...jdkClasses().map((c) => c.qualified)]);
const known = new Set([
  ...jdkNames.map(([name]) => name.slice(name.lastIndexOf('.') + 1)),
]);

function oracleKind(item: OracleItem) {
  if (item.k === 'LightKeyword' || item.k.includes('Keyword')) return 'keyword';
  if (item.k.includes('LiveTemplate')) return 'template';
  if (item.k.includes('Postfix')) return 'postfix';
  if (/Class/.test(item.k) && !/Method|Field/.test(item.k)) return 'class';
  if (/Method/.test(item.k)) return 'method';
  if (/Field|EnumConstant/.test(item.k)) return 'field';
  if (/LocalVariable|Parameter|Pattern/.test(item.k)) return 'variable';
  if (/Package/.test(item.k)) return 'package';
  return item.k;
}

function ourKind(kind: string) {
  if (['class', 'abstractClass', 'interface', 'enum', 'record', 'annotation'].includes(kind)) return 'class';
  if (['field', 'constant', 'enumMember'].includes(kind)) return 'field';
  if (['variable', 'parameter'].includes(kind)) return 'variable';
  if (['override', 'implement'].includes(kind)) return 'method';
  return kind;
}

test('compare with IntelliJ', () => {
  if (!fs.readdirSync(dir).some((n) => /^out-chunk-c/.test(n))) return;
  const cases: { id: string; mode: string; code: string }[] = JSON.parse(fs.readFileSync(dir + 'cases.json', 'utf8'));
  const oracle: OracleCase[] = fs.readdirSync(dir).filter((n) => /^out-chunk-c\d+\.json$/.test(n)).flatMap((n) => JSON.parse(fs.readFileSync(dir + n, 'utf8')));
  const byId = new Map(oracle.map((c) => [c.id, c]));
  const report: Record<string, unknown>[] = [];
  const stats: Record<string, { cases: number; keyword: number; template: number; member: number; top: number }> = {};
  for (const c of cases) {
    if (c.mode !== 'complete') continue;
    const o = byId.get(c.id);
    if (!o?.items) continue;
    const offset = c.code.indexOf('|');
    const ours = complete(c.code.replace('|', ''), offset).items;
    const scene = c.id.replace(/--.*$/, '');
    const s = (stats[scene] ??= { cases: 0, keyword: 0, template: 0, member: 0, top: 0 });
    s.cases++;
    const set = (items: string[]) => [...new Set(items)].sort();
    const cmp = (kind: string) => {
      const theirs = set(o.items!.filter((i) => oracleKind(i) === kind && !i.l.includes(' ')).map((i) => i.l));
      const mine = set(ours.filter((i) => ourKind(i.kind) === kind && !i.label.includes(' ')).map((i) => (kind === 'method' && i.filter ? i.filter : i.label)));
      const missing = theirs.filter((x) => !mine.includes(x));
      const extra = mine.filter((x) => !theirs.includes(x));
      return { missing, extra };
    };
    const keyword = cmp('keyword');
    const template = cmp('template');
    const theirMembers = set(o.items.filter((i) => ['method', 'field', 'variable'].includes(oracleKind(i))).map((i) => i.l + (i.tail ?? '')));
    const myMembers = set(ours.filter((i) => ['method', 'field', 'variable'].includes(ourKind(i.kind))).map((i) => (i.label.includes(' ') || i.label.includes('.') ? i.label : (i.filter ?? i.label)) + (i.tail ?? '')));
    const memberMissing = theirMembers.filter((x) => !myMembers.includes(x));
    const memberExtra = myMembers.filter((x) => !theirMembers.includes(x));
    // Order: the first 8 of IntelliJ's list that we can know (no unknown JDK classes).
    const own = new Set(['Solution', 'Node', 'Color', 'Shape', 'Point']);
    const comparable = (label: string, kind: string) => kind !== 'class' || known.has(label) || !!jdkClass(label) || own.has(label);
    const theirTop = o.items.filter((i) => oracleKind(i) !== 'class' || own.has(i.l) || knownQ.has(((/\(([\w.]+)\)\s*$/.exec(i.tail ?? '') ?? /\s([a-z][\w.]*)$/.exec(i.tail ?? '') ?? [])[1] ?? '') + '.' + i.l)).slice(0, 8).map((i) => i.t + (oracleKind(i) === 'class' && !/\(/.test(i.tail ?? '') ? (i.tail ?? '').replace(/\s+(default package|[a-z][\w.]*(\.[A-Z][\w.]*)?)$/, '') : (i.tail ?? '')));
    const myTop = ours.slice(0, 8).map((i) => i.label + (i.tail ?? ''));
    const topOk = theirTop.join('|') === myTop.join('|');
    if (!keyword.missing.length && !keyword.extra.length) s.keyword++;
    if (!template.missing.length && !template.extra.length) s.template++;
    if (!memberMissing.length && !memberExtra.length) s.member++;
    if (topOk) s.top++;
    report.push({
      id: c.id, keyword, template,
      member: { missing: memberMissing.slice(0, 12), extra: memberExtra.slice(0, 12) },
      top: topOk ? 'ok' : { intellij: theirTop, ours: myTop },
    });
  }
  fs.writeFileSync(dir + 'compare.json', JSON.stringify(report, null, 1));
  const rows = Object.entries(stats).map(([scene, s]) =>
    `${scene.padEnd(28)} n=${String(s.cases).padStart(3)} kw=${s.keyword} tpl=${s.template} mem=${s.member} top8=${s.top}`);
  console.log(rows.join('\n'));
  const total = Object.values(stats).reduce((a, s) => ({ cases: a.cases + s.cases, keyword: a.keyword + s.keyword, template: a.template + s.template, member: a.member + s.member, top: a.top + s.top }), { cases: 0, keyword: 0, template: 0, member: 0, top: 0 });
  console.log('TOTAL', JSON.stringify(total));
});
