import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildBundleCode } from './portable-builder.mjs';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outPath = path.resolve(rootDir, 'public/js/senzu-ledger.bundle.js');
const code = buildBundleCode(rootDir);
fs.writeFileSync(outPath, code, 'utf8');
console.log(`Built ${path.relative(rootDir, outPath)} (${code.split('\n').length} lines)`);
