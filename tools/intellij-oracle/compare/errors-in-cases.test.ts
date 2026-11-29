// @ts-nocheck
import fs from 'node:fs';
import { test } from 'vitest';
import { diagnose } from '../../../src/features/workspace/java/diagnostics';

// Folder with the case files and IntelliJ's out-*.json (ORACLE_DIR).
const dir = (process.env.ORACLE_DIR ?? '.').replace(/[\\/]?$/, '/');
test('errors in cases.json vs IntelliJ', () => {
  if (!fs.readdirSync(dir).some((n) => /^out-chunk-c/.test(n))) return;
  const cases = JSON.parse(fs.readFileSync(dir + 'cases.json', 'utf8')).filter((c) => c.mode === 'highlight');
  const oracle = new Map(fs.readdirSync(dir).filter((n) => /^out-chunk-c\d+\.json$/.test(n)).flatMap((n) => JSON.parse(fs.readFileSync(dir + n, 'utf8'))).map((c) => [c.id, c]));
  let same = 0;
  for (const c of cases) {
    const o = oracle.get(c.id);
    const theirs = (o?.errors ?? []).filter((e) => e.sev === 'ERROR').map((e) => `${e.from}-${e.to} ${e.msg}`);
    const ours = diagnose(c.code).map((d) => `${d.from}-${d.to} ${d.message}`);
    const ok = theirs.join('\n') === ours.join('\n');
    if (ok) same++;
    else {
      console.log(`### ${c.id}`);
      console.log('  IJ :', (o?.errors ?? []).map((e) => `[${c.code.slice(e.from, e.to)}]@${e.from} ${e.sev}: ${e.msg}`).join(' | '));
      console.log('  OUR:', diagnose(c.code).map((d) => `[${c.code.slice(d.from, d.to)}]@${d.from} ${d.message}`).join(' | '));
    }
  }
  console.log('SAME', same, 'of', cases.length);
});
