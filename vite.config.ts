import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {collectPortablePayload} from './scripts/portable-builder.mjs';
import {scanLiveIntel, fetchEventCheatSheet, fetchBannerDetail} from './scripts/intel-scraper.mjs';

const devIntelCache: { global: { data: any; time: number }; jp: { data: any; time: number } } = {
  global: { data: null, time: 0 },
  jp: { data: null, time: 0 },
};

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      {
        name: 'senzu-fyi-proxy',
        configureServer(server: any) {
          server.middlewares.use(async (req: any, res: any, next: any) => {
        if (req.url && req.url.startsWith('/api/fyi-proxy/')) {
          const id = req.url.split('/api/fyi-proxy/')[1]?.split('?')[0];
          if (id) {
            try {
              const fetchRes = await fetch(`https://dokkan.fyi/characters/${id}`, {
                headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
              });
              let html = await fetchRes.text();
              res.setHeader('Content-Type', 'text/html; charset=utf-8');
              res.setHeader('Access-Control-Allow-Origin', '*');
              res.end(html);
              return;
            } catch (e) {
              res.statusCode = 500;
              res.end('Proxy error: ' + (e instanceof Error ? e.message : String(e)));
              return;
            }
          }
        }
        if (req.url && req.url.startsWith('/api/fyi-md/')) {
          const id = req.url.split('/api/fyi-md/')[1]?.split('?')[0];
          if (id && /^\d+$/.test(id)) {
            try {
              const fetchRes = await fetch(`https://dokkan.fyi/characters/${encodeURIComponent(id)}.md`, {
                headers: {
                  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
                  'Accept': 'text/markdown, text/plain, */*'
                }
              });
              const md = await fetchRes.text();
              res.statusCode = fetchRes.status;
              res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
              res.setHeader('Access-Control-Allow-Origin', '*');
              res.end(md);
              return;
            } catch (e) {
              res.statusCode = 500;
              res.end('Markdown proxy error: ' + (e instanceof Error ? e.message : String(e)));
              return;
            }
          }
        }
        if (req.url && req.url.startsWith('/api/fyi-api/')) {
          const subPath = req.url.replace('/api/fyi-api/', '');
          try {
            const fetchRes = await fetch(`https://dokkan.fyi/api/${subPath}`, {
              method: req.method || 'GET',
              headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
                'Referer': 'https://dokkan.fyi/'
              }
            });
            const data = await fetchRes.text();
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Access-Control-Allow-Origin', '*');
            res.end(data);
            return;
          } catch (e) {
            res.statusCode = 500;
            res.end(JSON.stringify({ error: String(e) }));
            return;
          }
        }
        if (req.url && req.url.startsWith('/api/fyi-search')) {
          try {
            const urlObj = new URL(req.url, 'http://localhost:3000');
            const q = String(urlObj.searchParams.get('q') || '').trim().slice(0, 80);
            const pageRaw = parseInt(urlObj.searchParams.get('page') || '1', 10);
            const page = Number.isFinite(pageRaw) && pageRaw >= 1 && pageRaw <= 50 ? pageRaw : 1;

            const searchParams = new URLSearchParams();
            if (q) searchParams.set('search', q);
            searchParams.set('page', String(page));

            const listRes = await fetch(`https://dokkan.fyi/characters?${searchParams.toString()}`, {
              headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
                'Accept': 'text/html,application/xhtml+xml'
              },
              signal: AbortSignal.timeout(12000)
            });
            const html = await listRes.text();
            const seenIds = new Set<string>();
            const pageIds: string[] = [];
            for (const m of html.matchAll(/\/characters\/(\d{6,8})/g)) {
              const cid = m[1];
              if (!seenIds.has(cid)) {
                seenIds.add(cid);
                pageIds.push(cid);
              }
            }
            const pageNums = Array.from(html.matchAll(/[?&]page=(\d+)/g)).map((m) => Number(m[1]));
            const hasMore = pageIds.length > 0 && (pageNums.some((n) => n > page) || html.includes(`page=${page + 1}`));

            const cards: Array<{ id: string; markdown: string; imageURL: string }> = [];
            const concurrency = 6;
            for (let i = 0; i < pageIds.length; i += concurrency) {
              const chunk = pageIds.slice(i, i + concurrency);
              const fetched = await Promise.all(
                chunk.map(async (cid) => {
                  try {
                    const mdRes = await fetch(`https://dokkan.fyi/characters/${encodeURIComponent(cid)}.md`, {
                      headers: {
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
                        'Accept': 'text/markdown, text/plain, */*'
                      },
                      signal: AbortSignal.timeout(9000)
                    });
                    if (!mdRes.ok) return null;
                    const md = await mdRes.text();
                    if (!md || !/^#\s*\[/m.test(md)) return null;
                    const aid = /^[14]\d{5,7}$/.test(cid) ? cid.slice(0, -1) + '0' : cid;
                    return {
                      id: cid,
                      markdown: md,
                      imageURL: `https://cdn.dokkan.fyi/assets/en/character/thumb/card_${aid}_thumb/card_${aid}_thumb.png`
                    };
                  } catch {
                    return null;
                  }
                })
              );
              for (const item of fetched) {
                if (item) cards.push(item);
              }
            }

            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Access-Control-Allow-Origin', '*');
            res.end(JSON.stringify({
              page,
              hasMore,
              nextPage: hasMore ? page + 1 : null,
              idsCount: pageIds.length,
              cards
            }));
            return;
          } catch (e) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ error: e instanceof Error ? e.message : String(e), cards: [], hasMore: false }));
            return;
          }
        }
        if (req.url && req.url.startsWith('/api/portable-manifest')) {
          try {
            const payload = collectPortablePayload(__dirname);
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Access-Control-Allow-Origin', '*');
            res.end(JSON.stringify(payload));
            return;
          } catch (e) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ error: e instanceof Error ? e.message : String(e) }));
            return;
          }
        }
        if (req.url && req.url.startsWith('/api/intel/health')) {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Access-Control-Allow-Origin', '*');
          res.end(JSON.stringify({
            ok: true,
            service: 'senzu-web-proxy',
            uptimeSeconds: Math.round(process.uptime()),
            cached: {
              global: Boolean(devIntelCache.global.data),
              jp: Boolean(devIntelCache.jp.data),
            },
          }));
          return;
        }
        if (req.url && req.url.startsWith('/api/intel/feed')) {
          try {
            const urlObj = new URL(req.url, 'http://localhost:3000');
            const region = urlObj.searchParams.get('region') === 'jp' ? 'jp' : 'global';
            const force = urlObj.searchParams.get('force') === '1' || urlObj.searchParams.get('fresh') === '1';
            const now = Date.now();
            const cached = devIntelCache[region];

            if (!force && cached.data && now - cached.time < 15 * 60 * 1000) {
              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
              res.setHeader('Access-Control-Allow-Origin', '*');
              res.end(JSON.stringify({
                ok: true,
                source: 'web_proxy_cached',
                fromCache: true,
                ageSeconds: Math.round((now - cached.time) / 1000),
                feed: cached.data,
              }));
              return;
            }

            const live = await scanLiveIntel({ region, maxEventDetails: 6, maxBannerDetails: 6 });
            devIntelCache[region] = { data: live, time: Date.now() };

            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Access-Control-Allow-Origin', '*');
            res.end(JSON.stringify({
              ok: true,
              source: 'web_proxy_live',
              fromCache: false,
              ageSeconds: 0,
              feed: live,
            }));
            return;
          } catch (e) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Access-Control-Allow-Origin', '*');
            res.end(JSON.stringify({ ok: false, error: e instanceof Error ? e.message : String(e) }));
            return;
          }
        }
        if (req.url && req.url.startsWith('/api/intel/event-detail')) {
          try {
            const urlObj = new URL(req.url, 'http://localhost:3000');
            const page = urlObj.searchParams.get('page') || '';
            const region = urlObj.searchParams.get('region') || 'global';
            if (!page) {
              res.statusCode = 400;
              res.end(JSON.stringify({ error: 'Missing page parameter' }));
              return;
            }
            const detail = await fetchEventCheatSheet(page, region);
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Access-Control-Allow-Origin', '*');
            res.end(JSON.stringify({ ok: true, source: 'live', detail }));
            return;
          } catch (e) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ ok: false, error: e instanceof Error ? e.message : String(e) }));
            return;
          }
        }
        if (req.url && req.url.startsWith('/api/intel/banner-detail')) {
          try {
            const urlObj = new URL(req.url, 'http://localhost:3000');
            const id = urlObj.searchParams.get('id') || '';
            const page = urlObj.searchParams.get('page') || '';
            const region = urlObj.searchParams.get('region') || 'global';
            if (!id && !page) {
              res.statusCode = 400;
              res.end(JSON.stringify({ error: 'Missing banner id or page parameter' }));
              return;
            }
            const detail = await fetchBannerDetail({ sourceId: id ? Number(id) : 0, pageSlug: page }, region);
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Access-Control-Allow-Origin', '*');
            res.end(JSON.stringify({ ok: true, source: 'live', detail }));
            return;
          } catch (e) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ ok: false, error: e instanceof Error ? e.message : String(e) }));
            return;
          }
        }
        next();
          });
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
