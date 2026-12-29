import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ORDERED_JS_FRAGMENTS = [
  'public/js/01-state-and-catalog.js',
  'public/js/02-box-and-details.js',
  'public/js/03-team-and-synergy.js',
  'public/js/04-import-ocr-scan.js',
  'public/js/04a-add-and-catalog.js',
  'public/js/04b-live-intel.js',
  'public/js/05-training-and-init.js',
];

export function resolveProjectRoot(hint = process.cwd()) {
  const candidates = [
    hint,
    path.resolve(hint, 'SENZU'),
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'),
    process.cwd(),
    path.resolve(process.cwd(), 'SENZU'),
  ];
  for (const c of candidates) {
    if (fs.existsSync(path.resolve(c, 'public/js/01-state-and-catalog.js'))) {
      return c;
    }
  }
  return hint;
}

export function buildBundleCode(rootDir = process.cwd()) {
  const resolvedRoot = resolveProjectRoot(rootDir);
  let out =
    '/* Generated from the ordered Ledger source fragments. Edit the numbered source files. */\n';
  for (const rel of ORDERED_JS_FRAGMENTS) {
    const full = path.resolve(resolvedRoot, rel);
    let content = fs.readFileSync(full, 'utf8');
    if (rel === 'public/js/01-state-and-catalog.js') {
      content = content.replace(/^\s*\/\*[\s\S]*?\*\/\s*/, '');
    }
    out += `\n// --- ${rel} ---\n` + content.trimEnd() + '\n';
  }
  new Function(out);
  return out;
}

function escapeInlineClosingTags(code, tagName) {
  const re = new RegExp(`</(${tagName})`, 'gi');
  return String(code || '').replace(re, '<\\/$1');
}

function mimeFromExt(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.png') return 'image/png';
  if (ext === '.svg') return 'image/svg+xml';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.gif') return 'image/gif';
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.woff2') return 'font/woff2';
  return 'application/octet-stream';
}

function walkAssets(dir, baseDir, outMap) {
  if (!fs.existsSync(dir)) return;
  const entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    const rel = path.relative(baseDir, full).replace(/\\/g, '/');
    if (entry.isDirectory()) {
      if (rel === 'js' || rel === 'css') continue;
      walkAssets(full, baseDir, outMap);
      continue;
    }
    if (!/\.(png|svg|webp|gif|jpg|jpeg|woff2)$/i.test(entry.name)) continue;
    const mime = mimeFromExt(full);
    const b64 = fs.readFileSync(full).toString('base64');
    outMap[rel] = `data:${mime};base64,${b64}`;
  }
}

export function collectPortablePayload(rootDir = process.cwd()) {
  rootDir = resolveProjectRoot(rootDir);
  const indexPath = path.resolve(rootDir, 'index.html');
  const rawHtml = fs.readFileSync(indexPath, 'utf8');

  const headMatch = rawHtml.match(/<head[^>]*>([\s\S]*?)<\/head>/i);
  const bodyMatch = rawHtml.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  const rawHead = headMatch ? headMatch[1] : '<meta charset="utf-8"><title>Senzu Ledger</title>';
  const rawBody = bodyMatch ? bodyMatch[1] : '';

  const headMetaHtml = rawHead
    .replace(/<link[^>]+href=["']\/?css\/[^"']+["'][^>]*>\s*/gi, '')
    .replace(/<script[^>]+src=["']\/?@vite\/client["'][^>]*><\/script>\s*/gi, '')
    .trim();

  const bodyHtml = rawBody
    .replace(/<script[^>]+src=["']\/?js\/senzu-ledger\.bundle\.js["'][^>]*><\/script>\s*/gi, '')
    .trim();

  const cssDir = path.resolve(rootDir, 'public/css');
  const cssFiles = fs.existsSync(cssDir)
    ? fs
        .readdirSync(cssDir)
        .filter((f) => f.endsWith('.css'))
        .sort((a, b) => a.localeCompare(b))
    : [];
  const cssText = cssFiles
    .map((f) => `/* --- ${f} --- */\n${fs.readFileSync(path.join(cssDir, f), 'utf8')}`)
    .join('\n\n');

  const bundlePath = path.resolve(rootDir, 'public/js/senzu-ledger.bundle.js');
  const jsText = fs.existsSync(bundlePath) ? fs.readFileSync(bundlePath, 'utf8') : buildBundleCode(rootDir);

  const publicDir = path.resolve(rootDir, 'public');
  const assets = {};
  walkAssets(publicDir, publicDir, assets);

  return { headMetaHtml, bodyHtml, cssText, jsText, assets };
}

function inlineCssAssets(cssText, assets) {
  if (!cssText || !assets) return String(cssText || '');
  return String(cssText).replace(/url\(\s*["']?([^"')]+)["']?\s*\)/gi, (full, rawRef) => {
    const clean = String(rawRef || '').replace(/^(\.\.\/|\.\/|\/)+/, '');
    if (Object.prototype.hasOwnProperty.call(assets, clean)) {
      return `url("${assets[clean]}")`;
    }
    return full;
  });
}

export function assemblePortableHtml({ headMetaHtml, bodyHtml, cssText, jsText, assets, seed }) {
  const safeCss = escapeInlineClosingTags(inlineCssAssets(cssText || '', assets), 'style');
  const safeAssetsJson = escapeInlineClosingTags(JSON.stringify(assets || {}), 'script');
  const safeSeedJson = escapeInlineClosingTags(JSON.stringify(seed || { mode: 'clean', seededCatalog: [] }), 'script');
  const safeJs = escapeInlineClosingTags(jsText || '', 'script');

  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    headMetaHtml || '<meta charset="utf-8"><title>Senzu Ledger</title>',
    '<style id="senzu-portable-styles">',
    safeCss,
    '</style>',
    '</head>',
    '<body>',
    bodyHtml || '',
    `<template id="senzu-portable-shell">${bodyHtml || ''}</template>`,
    `<script id="senzu-portable-assets">window.__SENZU_PORTABLE_ASSETS__=${safeAssetsJson};</script>`,
    `<script id="senzu-portable-seed" type="application/json">${safeSeedJson}</script>`,
    '<script id="senzu-portable-app">',
    safeJs,
    '</script>',
    '</body>',
    '</html>',
    '',
  ].join('\n');
}
