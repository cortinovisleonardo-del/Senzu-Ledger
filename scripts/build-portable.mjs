import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { assemblePortableHtml, buildBundleCode, collectPortablePayload } from './portable-builder.mjs';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const rootArg = args.find((a) => a.startsWith('--root='));
const rootDir = rootArg ? path.resolve(rootArg.slice(7)) : path.resolve(scriptDir, '..');
const outArg = args.find((a) => a.startsWith('--out='));
const outPath = path.resolve(rootDir, outArg ? outArg.slice(6) : 'dist/Senzu-Ledger-Portable.html');

const bundleCode = buildBundleCode(rootDir);
fs.writeFileSync(path.resolve(rootDir, 'public/js/senzu-ledger.bundle.js'), bundleCode, 'utf8');

const payload = collectPortablePayload(rootDir);
const html = assemblePortableHtml({
  ...payload,
  jsText: bundleCode,
  seed: {
    exportId: `clean-${Date.now()}`,
    mode: 'clean',
    exportedAt: new Date().toISOString(),
    seededCatalog: [],
  },
});

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, html, 'utf8');
console.log(`Built portable HTML app: ${path.relative(rootDir, outPath)} (${Math.round(Buffer.byteLength(html, 'utf8') / 1024)} KB)`);
