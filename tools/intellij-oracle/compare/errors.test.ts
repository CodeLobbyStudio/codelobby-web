// @ts-nocheck
import fs from 'node:fs';
import { test } from 'vitest';
import { diagnose } from '../../../src/features/workspace/java/diagnostics';

// Folder with the case files and IntelliJ's out-*.json (ORACLE_DIR).
const dir = (process.env.ORACLE_DIR ?? '.').replace(/[\\/]?$/, '/');
test('errors vs IntelliJ', () => {
  const cases = JSON.parse(fs.readFileSync(dir + 'errors.json', 'utf8'));
  const oracle = new Map(JSON.parse(fs.readFileSync(dir + 'out-chunk-e1.json', 'utf8')).map((c) => [c.id, c]));
  let same = 0;
  const lines = [];
  for (const c of cases) {
    const o = oracle.get(c.id);
    const theirs = (o?.errors ?? []).filter((e) => e.sev === 'ERROR').map((e) => `${e.from}-${e.to} ${e.msg}`);
    const ours = diagnose(c.code).filter((d) => d.severity !== 'warning').map((d) => `${d.from}-${d.to} ${d.message}`);
    if (theirs.join('\n') === ours.join('\n')) { same++; continue; }
    lines.push(`### ${c.id}`);
    lines.push('  IJ : ' + (o?.errors ?? []).filter((e) => e.sev === 'ERROR').map((e) => `[${c.code.slice(e.from, e.to).replace(/\n/g, '⏎')}]@${e.from} ${e.msg}`).join(' | '));
    lines.push('  OUR: ' + diagnose(c.code).map((d) => `[${c.code.slice(d.from, d.to).replace(/\n/g, '⏎')}]@${d.from} ${d.message}`).join(' | '));
  }
  fs.writeFileSync(dir + 'errors-compare.txt', lines.join('\n'));
  console.log('ERRORS same', same, 'of', cases.length);
});
