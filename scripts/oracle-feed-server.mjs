#!/usr/bin/env node
/**
 * Senzu Command Deck — Oracle Cloud Live Intel Feed Server
 * 
 * Standalone Node.js server for Oracle Cloud VM (or any Linux VPS).
 * Periodically scans Dokkan community feeds and serves cached JSON
 * snapshots to your Senzu Command Deck client over HTTP/HTTPS.
 * 
 * Default port: 43880
 * Endpoints:
 *   GET /api/intel/health
 *   GET /api/intel/feed?region=global|jp [&force=1]
 *   GET /api/intel/event-detail?page=<slug>&region=global|jp
 *   GET /api/intel/banner-detail?page=<slug>&region=global|jp
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scanLiveIntel, fetchEventCheatSheet, fetchBannerDetail } from './intel-scraper.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || process.env.SENZU_PORT || 43880);
const HOST = process.env.HOST || '0.0.0.0';
const AUTH_TOKEN = String(process.env.SENZU_INTEL_TOKEN || '').trim();
const CACHE_TTL_MS = Number(process.env.SENZU_CACHE_TTL_MS || 15 * 60 * 1000); // 15 mins
const DATA_DIR = process.env.SENZU_DATA_DIR || path.join(__dirname, '..', 'data');

try {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
} catch (_) {}

const cache = {
  global: { data: null, timestamp: 0, inFlight: null },
  jp: { data: null, timestamp: 0, inFlight: null },
  eventDetails: new Map(),
  bannerDetails: new Map(),
};

function getDiskCachePath(region) {
  return path.join(DATA_DIR, `intel-cache-${region}.json`);
}

function loadDiskCache(region) {
  try {
    const file = getDiskCachePath(region);
    if (fs.existsSync(file)) {
      const raw = fs.readFileSync(file, 'utf8');
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.events)) {
        const stat = fs.statSync(file);
        cache[region].data = parsed;
        cache[region].timestamp = stat.mtimeMs;
        console.log(`[Intel Server] Loaded disk cache for ${region.toUpperCase()} (${parsed.events.length} events, ${parsed.banners.length} banners)`);
      }
    }
  } catch (err) {
    console.warn(`[Intel Server] Could not read disk cache for ${region}:`, err.message);
  }
}

function saveDiskCache(region, data) {
  try {
    const file = getDiskCachePath(region);
    fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.warn(`[Intel Server] Could not write disk cache for ${region}:`, err.message);
  }
}

loadDiskCache('global');
loadDiskCache('jp');

async function getOrFetchFeed(region, force = false) {
  const norm = String(region || '').toLowerCase() === 'jp' ? 'jp' : 'global';
  const c = cache[norm];
  const now = Date.now();

  if (!force && c.data && (now - c.timestamp < CACHE_TTL_MS)) {
    return { data: c.data, fromCache: true, ageSeconds: Math.round((now - c.timestamp) / 1000) };
  }

  if (c.inFlight) {
    const result = await c.inFlight;
    return { data: result, fromCache: true, ageSeconds: 0 };
  }

  console.log(`[Intel Server] Initiating web-scan for ${norm.toUpperCase()} (force: ${force})...`);
  c.inFlight = (async () => {
    try {
      const live = await scanLiveIntel({ region: norm, maxEventDetails: 8, maxBannerDetails: 8 });
      c.data = live;
      c.timestamp = Date.now();
      saveDiskCache(norm, live);
      console.log(`[Intel Server] Completed web-scan for ${norm.toUpperCase()}: ${live.events.length} events, ${live.banners.length} banners, ${live.news.length} news.`);
      return live;
    } finally {
      c.inFlight = null;
    }
  })();

  const result = await c.inFlight;
  return { data: result, fromCache: false, ageSeconds: 0 };
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Senzu-Token',
    'Cache-Control': 'no-cache',
  });
  res.end(body);
}

function checkAuth(req) {
  if (!AUTH_TOKEN) return true;
  const authHeader = req.headers['authorization'] || '';
  const tokenHeader = req.headers['x-senzu-token'] || '';
  if (authHeader.startsWith('Bearer ') && authHeader.slice(7).trim() === AUTH_TOKEN) return true;
  if (tokenHeader.trim() === AUTH_TOKEN) return true;
  try {
    const urlObj = new URL(req.url, 'http://localhost');
    if (urlObj.searchParams.get('token') === AUTH_TOKEN) return true;
  } catch (_) {}
  return false;
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(200, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Senzu-Token',
    });
    res.end();
    return;
  }

  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  if (!checkAuth(req)) {
    sendJson(res, 401, { error: 'Unauthorized: invalid or missing SENZU_INTEL_TOKEN' });
    return;
  }

  const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = urlObj.pathname;

  if (pathname === '/' || pathname === '/api/intel/health') {
    sendJson(res, 200, {
      ok: true,
      service: 'senzu-oracle-feed',
      version: '1.0.0',
      uptimeSeconds: Math.round(process.uptime()),
      cached: {
        global: { hasData: !!cache.global.data, ageSeconds: cache.global.timestamp ? Math.round((Date.now() - cache.global.timestamp) / 1000) : null },
        jp: { hasData: !!cache.jp.data, ageSeconds: cache.jp.timestamp ? Math.round((Date.now() - cache.jp.timestamp) / 1000) : null },
      },
    });
    return;
  }

  if (pathname === '/api/intel/feed') {
    const region = urlObj.searchParams.get('region') || 'global';
    const force = urlObj.searchParams.get('force') === '1' || urlObj.searchParams.get('fresh') === '1';
    try {
      const { data, fromCache, ageSeconds } = await getOrFetchFeed(region, force);
      sendJson(res, 200, {
        ok: true,
        source: 'oracle_cloud_server',
        fromCache,
        ageSeconds,
        feed: data,
      });
    } catch (err) {
      console.error('[Intel Server] Feed error:', err);
      // If live scan failed but we have stale cache, serve stale cache with warning
      const norm = String(region).toLowerCase() === 'jp' ? 'jp' : 'global';
      if (cache[norm].data) {
        sendJson(res, 200, {
          ok: true,
          source: 'oracle_cloud_server_stale',
          fromCache: true,
          warning: 'Live scan error; serving cached data',
          feed: cache[norm].data,
        });
        return;
      }
      sendJson(res, 502, {
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      });
    }
    return;
  }

  if (pathname === '/api/intel/event-detail') {
    const page = urlObj.searchParams.get('page') || '';
    const region = urlObj.searchParams.get('region') || 'global';
    if (!page) {
      sendJson(res, 400, { error: 'Missing page parameter' });
      return;
    }
    const cacheKey = `${region}:${page}`;
    if (cache.eventDetails.has(cacheKey)) {
      sendJson(res, 200, { ok: true, source: 'cache', detail: cache.eventDetails.get(cacheKey) });
      return;
    }
    try {
      const detail = await fetchEventCheatSheet(page, region);
      cache.eventDetails.set(cacheKey, detail);
      sendJson(res, 200, { ok: true, source: 'live', detail });
    } catch (err) {
      sendJson(res, 500, { ok: false, error: err instanceof Error ? err.message : String(err) });
    }
    return;
  }

  if (pathname === '/api/intel/banner-detail') {
    const id = urlObj.searchParams.get('id') || '';
    const page = urlObj.searchParams.get('page') || '';
    const region = urlObj.searchParams.get('region') || 'global';
    if (!id && !page) {
      sendJson(res, 400, { error: 'Missing banner id or page parameter' });
      return;
    }
    const cacheKey = `${region}:${id || page}`;
    if (cache.bannerDetails.has(cacheKey)) {
      sendJson(res, 200, { ok: true, source: 'cache', detail: cache.bannerDetails.get(cacheKey) });
      return;
    }
    try {
      const detail = await fetchBannerDetail({ sourceId: id ? Number(id) : 0, pageSlug: page }, region);
      cache.bannerDetails.set(cacheKey, detail);
      sendJson(res, 200, { ok: true, source: 'live', detail });
    } catch (err) {
      sendJson(res, 500, { ok: false, error: err instanceof Error ? err.message : String(err) });
    }
    return;
  }

  sendJson(res, 404, { error: 'Route not found' });
});

server.listen(PORT, HOST, () => {
  console.log(`[Senzu Intel Server] Running on http://${HOST}:${PORT}`);
  console.log(`[Senzu Intel Server] Endpoints:`);
  console.log(`  - Health : http://${HOST}:${PORT}/api/intel/health`);
  console.log(`  - Feed   : http://${HOST}:${PORT}/api/intel/feed?region=global`);
  console.log(`  - Details: http://${HOST}:${PORT}/api/intel/event-detail?page=<slug>`);
});
