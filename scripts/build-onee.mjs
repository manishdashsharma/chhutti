import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

if (!process.argv[2]) throw new Error('Usage: node scripts/build-onee.mjs <path-to-onee-avatar>');
const sourceDir = resolve(process.argv[2]);
const outFile = resolve(import.meta.dirname, '../src/onee/onee.js');

const runtimeTs = readFileSync(resolve(sourceDir, 'avatar-runtime.ts'), 'utf8');
const avatarTs = readFileSync(resolve(sourceDir, 'onee.avatar.ts'), 'utf8');

const extractString = (name) => {
  const match = runtimeTs.match(new RegExp(`const ${name} = (".*")\\n`));
  if (!match) throw new Error(`${name} not found`);
  return JSON.parse(match[1]);
};

const dataMatch = avatarTs.match(/export const avatarData = (\{.*\}) as const/s);
if (!dataMatch) throw new Error('avatarData not found');
const data = JSON.stringify(JSON.parse(dataMatch[1]));

const output = [
  extractString('ENGINE_SOURCE'),
  `const DATA = ${data};`,
  extractString('BROWSER_RUNTIME_SOURCE'),
  'export function createAvatar(target, options = {}) { return mountAvatar(target, options); }',
  '',
].join('\n');

writeFileSync(outFile, output);
process.stdout.write(`wrote ${outFile} (${output.length} bytes)\n`);
