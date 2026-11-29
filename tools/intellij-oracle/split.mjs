// Splits a cases file into chunks IntelliJ can run one by one: node split.mjs cases.txt c 300
// writes chunk-c1.txt, chunk-c2.txt… next to the input (300 cases each).
import fs from 'node:fs';
import path from 'node:path';

const [input, prefix = 'c', size = '300'] = process.argv.slice(2);
const blocks = fs.readFileSync(input, 'utf8').split(/^(?==== )/m).filter((b) => b.startsWith('=== '));
const per = Number(size);
for (let i = 0; i * per < blocks.length; i++) {
  const file = path.join(path.dirname(input), `chunk-${prefix}${i + 1}.txt`);
  fs.writeFileSync(file, blocks.slice(i * per, (i + 1) * per).join(''));
}
console.log(blocks.length, 'cases in', Math.ceil(blocks.length / per), 'chunks');
