/* ==========================================================================
   SENZU COMMAND DECK — LIVE INTEL, EVENTS, BANNERS, SUMMONS & NEWS ENGINE
   Strict Click-to-Update: No background polling on startup.
   Multi-tier Fallback: Oracle Cloud Server -> Web Proxy -> Local Companion -> Direct Wiki API.
   User data safety: User box remains in 'senzu-ledger-v1'. Intel in 'senzu-intel-cache-v1'.
   ========================================================================== */

const INTEL_CACHE_KEY = 'senzu-intel-cache-v1';

function escapeHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#039;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#160;|&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, function (_, n) { return String.fromCharCode(Number(n)); })
    .replace(/\s+/g, ' ')
    .trim();
}

function showToast(msg, kind) {
  if (typeof toast === 'function') {
    toast(msg, kind === 'error' ? 'bad' : kind === 'info' ? 'amber' : 'ok');
  }
}

function intelFallbackImg() {
  if (typeof resolveLocalAsset === 'function') return resolveLocalAsset('SenzuPointer.png');
  return 'SenzuPointer.png';
}

function createTimeoutFetch(url, options, timeoutMs) {
  var opts = Object.assign({}, options || {});
  var ms = Number(timeoutMs) > 0 ? Number(timeoutMs) : 9000;
  if (typeof AbortController !== 'undefined') {
    var ctrl = new AbortController();
    var timer = setTimeout(function () { try { ctrl.abort(); } catch (_) {} }, ms);
    opts.signal = ctrl.signal;
    return fetch(url, opts).finally(function () { clearTimeout(timer); });
  }
  return fetch(url, opts);
}

// Web Audio chime for Dokkan summon simulator
let simAudioCtx = null;
function playSummonChime(tier) {
  if (state.simAudio === false) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!simAudioCtx) simAudioCtx = new AudioCtx();
    if (simAudioCtx.state === 'suspended') simAudioCtx.resume();

    const now = simAudioCtx.currentTime;
    const osc = simAudioCtx.createOscillator();
    const gain = simAudioCtx.createGain();

    osc.type = tier === 'vegito' || tier === 'god' ? 'triangle' : 'sine';
    const baseFreq = tier === 'vegito' ? 587.33 : tier === 'god' ? 523.25 : 440;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.5, now + 0.12);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 2, now + 0.28);

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

    osc.connect(gain);
    gain.connect(simAudioCtx.destination);

    osc.start(now);
    osc.stop(now + 0.4);
  } catch (e) {
    // Ignore audio autoplay restrictions
  }
}

// --------------------------------------------------------------------------
// CACHE & STATE INITIALIZATION
// --------------------------------------------------------------------------

function loadCachedIntel() {
  try {
    const raw = localStorage.getItem(INTEL_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function saveCachedIntel(data) {
  try {
    localStorage.setItem(INTEL_CACHE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota
  }
}

function initLiveIntelState() {
  if (!state.region) state.region = 'global';
  if (state.oracleFeedUrl === undefined) state.oracleFeedUrl = '';
  if (state.oracleFeedToken === undefined) state.oracleFeedToken = '';
  if (!state.intelSyncSource) state.intelSyncSource = 'auto'; // 'auto' | 'web' | 'oracle'
  if (state.simAudio === undefined) state.simAudio = true;
  if (!state.bannerFilterCategory) state.bannerFilterCategory = 1; // 1: Recommended, 2: Dragon Stone, 3: Ticket, 4: Friend Pts.
  if (state.bannerSearchQuery === undefined) state.bannerSearchQuery = '';
  if (state.bannerActiveOnly === undefined) state.bannerActiveOnly = true;

  if (!state.summonSession) {
    state.summonSession = {
      stones: 0,
      currencyLabel: 'DS',
      pulls: 0,
      ssrs: 0,
      featured: 0,
      lastPulled: []
    };
  }

  const cached = loadCachedIntel();
  if (cached && (Array.isArray(cached.events) || Array.isArray(cached.banners))) {
    state.intelData = cached;
  } else {
    state.intelData = {
      events: [],
      banners: [],
      news: [],
      schedule: [],
      lastUpdated: null,
      activeRegion: state.region,
      source: 'offline-empty'
    };
  }
}

function unwrapIntelFeedPayload(json) {
  if (!json || typeof json !== 'object') return null;
  const payload = json.feed && typeof json.feed === 'object' ? json.feed : json;
  if (Array.isArray(payload.events) || Array.isArray(payload.banners) || Array.isArray(payload.schedule)) {
    return payload;
  }
  return null;
}

// --------------------------------------------------------------------------
// MULTI-TIER INTEL SYNC WITH COMPLETE WEB FALLBACK
// --------------------------------------------------------------------------

let intelSyncInFlight = false;

async function syncLiveIntel({ force = true, silent = false } = {}) {
  if (intelSyncInFlight) return false;
  intelSyncInFlight = true;

  const updateBtn = document.getElementById('intel-update-btn');
  const btnLabel = document.getElementById('intel-btn-label');
  const setSpinning = function (on) {
    if (updateBtn) updateBtn.classList.toggle('syncing', !!on);
    if (btnLabel) btnLabel.textContent = on ? 'Syncing…' : 'Update Intel';
    ['events-force-refresh', 'banners-force-refresh', 'banners-empty-refresh-btn', 'news-force-refresh'].forEach(function (id) {
      var b = document.getElementById(id);
      if (b) b.disabled = !!on;
    });
  };
  setSpinning(true);

  try {
    const region = state.region === 'jp' ? 'jp' : 'global';
    const preferredSource = state.intelSyncSource || 'auto';
    const isFileProtocol = typeof window !== 'undefined' && window.location && window.location.protocol === 'file:';
    let feedResult = null;
    let activeSourceName = 'web';

    // Tier 1: Oracle Cloud Compute Feed Server (if configured and not set to web-only)
    if (preferredSource !== 'web' && state.oracleFeedUrl && state.oracleFeedUrl.trim()) {
      try {
        const oracleBase = state.oracleFeedUrl.trim().replace(/\/+$/, '');
        const url = `${oracleBase}/api/intel/feed?region=${region}${force ? '&force=1' : ''}`;
        const headers = { Accept: 'application/json' };
        if (state.oracleFeedToken) headers['X-Senzu-Token'] = state.oracleFeedToken.trim();

        const resp = await createTimeoutFetch(url, { headers }, 8000);
        if (resp.ok) {
          const json = await resp.json();
          const unwrapped = unwrapIntelFeedPayload(json);
          if (unwrapped) {
            feedResult = unwrapped;
            activeSourceName = 'Oracle Cloud Server';
          }
        }
      } catch {
        // Oracle server timed out or failed; seamlessly proceed to web fallback
      }
    }

    // Tier 2: Built-in Web Proxy (/api/intel/feed when served over http/https)
    if (!feedResult && preferredSource !== 'oracle' && !isFileProtocol) {
      try {
        const webUrl = `/api/intel/feed?region=${region}${force ? '&force=1' : ''}`;
        const resp = await createTimeoutFetch(webUrl, {}, 14000);
        if (resp.ok) {
          const json = await resp.json();
          const unwrapped = unwrapIntelFeedPayload(json);
          if (unwrapped) {
            feedResult = unwrapped;
            activeSourceName = 'Web Fallback Proxy';
          }
        }
      } catch {
        // Web proxy unavailable; try local companion or direct CORS APIs
      }
    }

    // Tier 3: Local Port-43871 / 43875 Companion Feed (if running)
    let localCompanionBase = null;
    if (!feedResult && preferredSource !== 'oracle') {
      for (const port of [43871, 43875]) {
        try {
          const compFeedUrl = `http://127.0.0.1:${port}/api/intel/feed?region=${region}`;
          const resp = await createTimeoutFetch(compFeedUrl, {}, 800);
          if (resp.ok) {
            const json = await resp.json();
            const unwrapped = unwrapIntelFeedPayload(json);
            if (unwrapped) {
              feedResult = unwrapped;
              activeSourceName = `Local Companion (Port ${port})`;
              localCompanionBase = `http://127.0.0.1:${port}`;
              break;
            }
          }
        } catch { }
        try {
          const hResp = await createTimeoutFetch(`http://127.0.0.1:${port}/api/intel/health`, {}, 600);
          if (hResp.ok) {
            localCompanionBase = `http://127.0.0.1:${port}`;
            break;
          }
        } catch { }
      }
    }

    // Tier 4: Direct Client-Side DokkanDB + MediaWiki APIs (100% CORS-Friendly)
    if (!feedResult && preferredSource !== 'oracle') {
      try {
        feedResult = await fetchClientSideWikiIntel(region, localCompanionBase);
        if (feedResult && (feedResult.events?.length || feedResult.banners?.length || feedResult.schedule?.length)) {
          activeSourceName = localCompanionBase ? 'Web Fallback + Local Proxy' : 'Direct DokkanDB + Wiki (Web)';
        }
      } catch {
        // Client-side direct fetch failed
      }
    }

    if (feedResult) {
      feedResult.source = activeSourceName;
      feedResult.activeRegion = region;
      feedResult.lastUpdated = new Date().toISOString();
      state.intelData = feedResult;
      state.selectedEvent = (feedResult.events && feedResult.events[0]) || null;
      state.selectedBanner = (feedResult.banners && feedResult.banners[0]) || null;
      saveCachedIntel(feedResult);

      updateIntelBadges();
      if (state.view === 'events') renderEventsView();
      if (state.view === 'banners') renderBannersView();
      if (state.view === 'news') renderNewsView();

      if (!silent) {
        showToast(
          `Synced Dokkan Intel (${region.toUpperCase()}) via ${activeSourceName}: ${feedResult.events?.length || 0} events, ${feedResult.banners?.length || 0} banners`,
          'success'
        );
      }
      return true;
    } else {
      if (!silent) {
        showToast('Could not reach Oracle server or Web fallback. Check your internet connection.', 'error');
      }
      return false;
    }
  } catch (err) {
    if (!silent) {
      showToast('Live Intel sync error: ' + (err && err.message ? err.message : 'Network error'), 'error');
    }
    return false;
  } finally {
    setSpinning(false);
    intelSyncInFlight = false;
  }
}

// --------------------------------------------------------------------------
// DIRECT CLIENT-SIDE DOKKANDB + WIKI + FYI SCRAPER (WORKS EVEN ON FILE://)
// --------------------------------------------------------------------------

const CLIENT_DDB_API_BASE = 'https://api.dokkandb.com';
const CLIENT_DDB_STORAGE_BASE = 'https://enaskhebnjtktdfszdcb.supabase.co/storage/v1/object/public/assets';

function clientBuildCrossSourceLinks(label, region, extra) {
  var q = encodeURIComponent(String(label || '').trim());
  var isJp = String(region || '').toLowerCase() === 'jp';
  var infoHost = isJp ? 'https://jpnen.dokkaninfo.com' : 'https://glben.dokkaninfo.com';
  var ex = extra || {};
  return {
    dokkaninfo: ex.dokkaninfo || (ex.kind === 'banner' ? `${infoHost}/banners` : ex.kind === 'news' ? `${infoHost}/news` : `${infoHost}/events`),
    dokkandb: ex.dokkandb || 'https://www.dokkandb.com/',
    dokkanfyi: ex.dokkanfyi || (ex.kind === 'banner' ? 'https://dokkan.fyi/summons' : ex.kind === 'news' ? 'https://dokkan.fyi/news' : (q ? `https://dokkan.fyi/characters?search=${q}` : 'https://dokkan.fyi/stages/events')),
    wiki: ex.wikiPage ? `https://dbz-dokkanbattle.fandom.com/wiki/${encodeURIComponent(ex.wikiPage).replace(/%2F/g, '/')}` : `https://dbz-dokkanbattle.fandom.com/wiki/Special:Search?query=${q}`,
  };
}

function clientCleanDokkanMarkup(raw) {
  return decodeHtmlEntities(
    String(raw || '')
      .replace(/<\/?color[^>]*>/gi, '')
      .replace(/\{center\s*:\s*begin\}/gi, '')
      .replace(/\{center\s*:\s*end\}/gi, '')
      .replace(/\{center\}|\{line\}/gi, '')
      .replace(/\{color\s*:\s*[^}]+\}/gi, '')
      .replace(/\{\/?color\}/gi, '')
      .replace(/\r\n/g, '\n')
      .replace(/\n+/g, ' ')
  );
}

function clientParseDdbUtcTimestamp(raw) {
  if (raw == null || raw === '') return null;
  if (typeof raw === 'number' && isFinite(raw)) {
    var ms = raw > 1e12 ? raw : raw * 1000;
    var dn = new Date(ms);
    return isNaN(dn.getTime()) ? null : dn.toISOString();
  }
  var s = String(raw).trim();
  if (!s) return null;
  var normalized = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(s) ? s : `${s}Z`;
  var d = new Date(normalized);
  return isNaN(d.getTime()) ? null : d.toISOString();
}

function clientMapDokkanElement(el) {
  var n = Number(el);
  if (!isFinite(n)) return 'AGL';
  return ['AGL', 'TEQ', 'INT', 'STR', 'PHY'][n % 10] || 'AGL';
}

function clientResolveCoinMeta(treasureItemId, bannerType, summonType) {
  var tid = Number(treasureItemId || 0);
  var imageUrl = tid > 0
    ? `${CLIENT_DDB_STORAGE_BASE}/ingame/sugoroku/effect/sugoroku_20000_folder/Images_trade_jewel_${tid}.png`
    : '';
  if (tid === 7420) return { treasureItemId: tid, coinType: 'Dokkan Festival Coin (Limited)', coinImageUrl: imageUrl };
  if (tid === 7000) return { treasureItemId: tid, coinType: 'Dokkan Festival Coin', coinImageUrl: imageUrl };
  if (tid === 7001) return { treasureItemId: tid, coinType: 'Legendary Summon Coin', coinImageUrl: imageUrl };
  if (tid === 7002) return { treasureItemId: tid, coinType: 'Ritual / Special Bonus', coinImageUrl: imageUrl };
  if (tid > 0) {
    var lbl = bannerType === 'carnival' ? 'Carnival Coin' : bannerType === 'legendary' ? 'Legendary Summon Coin' : 'Summon Coin';
    return { treasureItemId: tid, coinType: lbl, coinImageUrl: imageUrl };
  }
  if (summonType === 'friend') return { treasureItemId: 0, coinType: 'Friend Points', coinImageUrl: '' };
  if (summonType === 'ticket') return { treasureItemId: 0, coinType: 'Ticket Only', coinImageUrl: '' };
  return { treasureItemId: 0, coinType: bannerType === 'carnival' ? 'Carnival Coin' : bannerType === 'legendary' ? 'Legendary Coin' : 'Dokkan Fest Coin', coinImageUrl: '' };
}

function clientClassifyEventCat(title, slug) {
  var s = `${title} ${slug || ''}`.toLowerCase();
  if (/extreme z|eza|seza|super extreme z/.test(s)) return 'eza';
  if (/red zone|magnificent battle|battle road|sbr|esbr|fighting legend|god of destruction|mortal will|divine wrath|clash|battlefield|burst mode|blue zone|formidable foes|million arena/.test(s)) return 'challenge';
  if (/hidden potential|ginyu force|team bardock|pan'?s secret|hercule|roshi|orb|growth|zeni|dokkan event|fierce battle|strike/.test(s)) return 'growth';
  return 'story';
}

function clientClassifyBannerType(title) {
  var s = String(title || '').toLowerCase();
  if (/friend summon|フレンドガシャ/.test(s)) return 'friend';
  if (/carnival|祭/.test(s)) return 'carnival';
  if (/double rates|rising dragon|聖龍祭/.test(s)) return 'double_rates';
  if (/step-?up|new year/.test(s)) return 'stepup';
  if (/extreme z|eza/.test(s)) return 'eza';
  if (/ticket|チケット/.test(s)) return 'ticket';
  if (/legendary summon|伝説降臨/.test(s)) return 'legendary';
  return 'dokkanfest';
}

function clientDefaultBannerProfile(bType) {
  switch (bType) {
    case 'friend':
      return { coinType: 'Friend Points', featuredRate: 0.0, unfeaturedRate: 0.005, hasGssrTenthSlot: false, gssrFeaturedRate: 0.0, stoneCostSingle: 200, stoneCostMulti: 2000 };
    case 'carnival':
      return { coinType: 'Carnival Coin', featuredRate: 0.05, unfeaturedRate: 0.05, hasGssrTenthSlot: true, gssrFeaturedRate: 0.05, stoneCostSingle: 5, stoneCostMulti: 50 };
    case 'double_rates':
      return { coinType: 'Carnival / Teal Coin', featuredRate: 0.10, unfeaturedRate: 0.10, hasGssrTenthSlot: true, gssrFeaturedRate: 0.10, stoneCostSingle: 5, stoneCostMulti: 50 };
    case 'legendary':
      return { coinType: 'Legendary Coin', featuredRate: 0.05, unfeaturedRate: 0.05, hasGssrTenthSlot: true, gssrFeaturedRate: 0.05, stoneCostSingle: 5, stoneCostMulti: 50 };
    case 'eza':
      return { coinType: 'Dokkan Fest Coin', featuredRate: 0.05, unfeaturedRate: 0.05, hasGssrTenthSlot: true, gssrFeaturedRate: 0.05, stoneCostSingle: 5, stoneCostMulti: 30 };
    case 'ticket':
      return { coinType: 'Ticket Only', featuredRate: 0.05, unfeaturedRate: 0.05, hasGssrTenthSlot: false, gssrFeaturedRate: 0.05, stoneCostSingle: 1, stoneCostMulti: 7 };
    case 'stepup':
      return { coinType: 'Dokkan Fest Coin', featuredRate: 0.05, unfeaturedRate: 0.05, hasGssrTenthSlot: true, gssrFeaturedRate: 1.0, stoneCostSingle: 5, stoneCostMulti: 50 };
    default:
      return { coinType: 'Dokkan Fest Coin', featuredRate: 0.05, unfeaturedRate: 0.05, hasGssrTenthSlot: true, gssrFeaturedRate: 0.05, stoneCostSingle: 5, stoneCostMulti: 50 };
  }
}

function clientNormalizeDokkanDbBanner(raw, region) {
  if (!raw || typeof raw !== 'object') return null;
  var normRegion = String(region || '').toLowerCase() === 'jp' ? 'jp' : 'global';
  var lang = normRegion === 'jp' ? 'jp' : 'en';
  var idNum = Number(raw.id);
  var title = clientCleanDokkanMarkup(raw.name || ('Banner #' + raw.id)).replace(/\s+/g, ' ').trim();
  var rawPayload = raw.raw_payload || {};
  var gashaCategoryId = Number(raw.gasha_category_id || rawPayload.gasha_category_id || 2);
  var rawType = String(raw.type || rawPayload.type || '');
  var summonType = (rawType === 'Gasha::FriendGasha' || gashaCategoryId === 4)
    ? 'friend'
    : (rawType === 'Gasha::TicketGasha' || gashaCategoryId === 3)
      ? 'ticket'
      : 'stone';
  var bannerType = summonType === 'friend' ? 'friend' : summonType === 'ticket' ? 'ticket' : clientClassifyBannerType(title);
  var profile = clientDefaultBannerProfile(bannerType);

  var startAt = clientParseDdbUtcTimestamp(raw.open_at || rawPayload.open_at);
  var endAt = clientParseDdbUtcTimestamp(raw.end_at || rawPayload.end_at);
  var now = Date.now();
  var status = (endAt && new Date(endAt).getTime() < now)
    ? 'ended'
    : (startAt && new Date(startAt).getTime() > now ? 'upcoming' : 'active');

  var treasureId = Number(raw.treasure_item_id || rawPayload.treasure_item_id || 0);
  var coinMeta = clientResolveCoinMeta(treasureId, bannerType, summonType);
  var courses = Array.isArray(rawPayload.courses) ? rawPayload.courses : [];
  var singleCourse = courses.find(function (c) { return Number(c.items_count) === 1; }) || courses[0];
  var multiCourse = courses.find(function (c) { return Number(c.items_count) > 1; }) || courses[1];
  var currencyLabel = summonType === 'friend' ? 'Friend Pts.' : summonType === 'ticket' ? 'Tickets' : 'DS';
  var costPerSingle = singleCourse && isFinite(Number(singleCourse.price)) ? Number(singleCourse.price) : profile.stoneCostSingle;
  var costPerMulti = multiCourse && isFinite(Number(multiCourse.price)) ? Number(multiCourse.price) : profile.stoneCostMulti;

  var mirrorBannerUrl = `${CLIENT_DDB_STORAGE_BASE}/mirror/banners/${lang}/gashasocool/gasha_top_banner_${idNum}.png`;
  var fyiBannerUrl = `https://cdn.dokkan.fyi/assets/${lang}/banners/${lang}/gashasocool/gasha_top_banner_${idNum}.png`;
  var imageUrl = raw.banner_url_local || raw.banner_url || mirrorBannerUrl;
  var fallbackImageUrl = raw.banner_url_local ? (raw.banner_url || fyiBannerUrl) : fyiBannerUrl;
  var description = clientCleanDokkanMarkup(raw.description || rawPayload.description || (singleCourse ? singleCourse.description : ''));

  return {
    id: 'ddb-' + normRegion + '-' + idNum,
    sourceId: idNum,
    source: 'dokkandb',
    region: normRegion,
    status: status,
    gashaCategoryId: gashaCategoryId,
    summonType: summonType,
    rawType: rawType,
    bannerType: bannerType,
    title: title,
    description: description,
    wikiPage: '',
    imageUrl: imageUrl,
    fallbackImageUrl: fallbackImageUrl,
    startAt: startAt,
    endAt: endAt,
    featuredRate: profile.featuredRate,
    unfeaturedRate: profile.unfeaturedRate,
    hasGssrTenthSlot: profile.hasGssrTenthSlot,
    gssrFeaturedRate: profile.gssrFeaturedRate,
    treasureItemId: coinMeta.treasureItemId,
    coinType: coinMeta.coinType,
    coinImageUrl: coinMeta.coinImageUrl,
    currencyLabel: currencyLabel,
    costPerSingle: costPerSingle,
    costPerMulti: costPerMulti,
    multiItemsCount: multiCourse && Number(multiCourse.items_count) > 0 ? Number(multiCourse.items_count) : 10,
    featuredCount: 7,
    unfeaturedCount: 180,
    srRate: summonType === 'friend' ? 0.30 : 0.60,
    rRate: summonType === 'friend' ? 0.69 : 0.30,
    featuredUnits: [],
    detailLoaded: false,
    sourceLinks: clientBuildCrossSourceLinks(title, normRegion, {
      kind: 'banner',
      dokkandb: `https://www.dokkandb.com/summons/${idNum}`,
      dokkanfyi: `https://dokkan.fyi/summons/${idNum}`
    })
  };
}

async function fetchDokkanDbSummonsClient(region) {
  var normRegion = String(region || '').toLowerCase() === 'jp' ? 'jp' : 'global';
  var prefix = normRegion === 'jp' ? '/jp' : '';
  var headers = { Accept: 'application/json' };

  var activePromise = createTimeoutFetch(`${CLIENT_DDB_API_BASE}${prefix}/api/summons`, { headers }, 8500)
    .then(function (r) { return r.ok ? r.json() : []; })
    .catch(function () { return []; });

  var pagedItems = [];
  for (var from = 0; from < 2500; from += 500) {
    try {
      var res = await createTimeoutFetch(`${CLIENT_DDB_API_BASE}${prefix}/api/summons-all-paged?p_from=${from}&p_to=${from + 499}`, { headers }, 8500);
      if (!res.ok) break;
      var chunk = await res.json();
      if (!Array.isArray(chunk) || !chunk.length) break;
      pagedItems.push.apply(pagedItems, chunk);
      if (chunk.length < 500) break;
    } catch {
      break;
    }
  }

  var activeItems = await activePromise;
  var byId = {};
  pagedItems.forEach(function (item) {
    if (item && item.id != null) byId[String(item.id)] = item;
  });
  (Array.isArray(activeItems) ? activeItems : []).forEach(function (item) {
    if (item && item.id != null) {
      byId[String(item.id)] = Object.assign({}, byId[String(item.id)] || {}, item);
    }
  });

  var normalized = Object.keys(byId).map(function (k) {
    return clientNormalizeDokkanDbBanner(byId[k], normRegion);
  }).filter(Boolean);

  var activeOnes = normalized.filter(function (b) { return b.status !== 'ended'; });
  var recentEnded = normalized
    .filter(function (b) { return b.status === 'ended'; })
    .sort(function (a, b) { return (Date.parse(b.endAt || b.startAt || 0) || 0) - (Date.parse(a.endAt || a.startAt || 0) || 0); })
    .slice(0, 36);

  return activeOnes.concat(recentEnded).sort(function (a, b) {
    var aCat = a.gashaCategoryId === 1 ? 0 : a.gashaCategoryId;
    var bCat = b.gashaCategoryId === 1 ? 0 : b.gashaCategoryId;
    if (a.status !== b.status) return a.status === 'active' ? -1 : 1;
    if (aCat !== bCat) return aCat - bCat;
    return (Number(b.sourceId) || 0) - (Number(a.sourceId) || 0);
  });
}

function clientParseWikiUtcDate(raw) {
  var txt = decodeHtmlEntities(raw).replace(/\s+UTC.*$/i, '').trim();
  if (!txt) return null;
  var d = new Date(txt + ' UTC');
  return isNaN(d.getTime()) ? null : d.toISOString();
}

function clientExtractImmunities(text) {
  var t = String(text || '');
  var flags = [];
  if (/cannot be stunned|immune to stun|stun.*disable|negates? stun/i.test(t)) flags.push('Stun Immune');
  if (/cannot be sealed|immune to.*seal|seal.*disable|super attack seal.*negat/i.test(t)) flags.push('Seal Immune');
  if (/cannot.*atk.*lower|immune to atk|atk reduction.*disable|atk down.*negat/i.test(t)) flags.push('ATK Down Immune');
  if (/cannot.*def.*lower|immune to def|def reduction.*disable|def down.*negat/i.test(t)) flags.push('DEF Down Immune');
  if (/evad(?:e|ing).*disable|dodge.*cancel|disables?.*evasion|cannot.*evade/i.test(t)) flags.push('Cancels Dodge');
  if (/lock(?:s|ing)?.*slot|coercion|unable to switch|cannot.*move/i.test(t)) flags.push('Slot Lock');
  if (/aoe|attacks? all allies/i.test(t)) flags.push('AoE Super');
  if (/domain|territory/i.test(t)) flags.push('Boss Territory');
  return flags;
}

function clientParseWikiTableEvents(tableEl, region, statusFlag, defaultCat) {
  var out = [];
  var seen = {};
  if (!tableEl) return out;
  tableEl.querySelectorAll('tr').forEach(function (tr) {
    var anchors = Array.from(tr.querySelectorAll('a[href*="/wiki/"]'));
    if (!anchors.length) return;
    var best = anchors.find(function (a) {
      var href = a.getAttribute('href') || '';
      var slug = href.replace(/^\/wiki\//, '').split('#')[0];
      return slug && !/^(Category|Special|File|Template):/i.test(slug) && !/All_Events|Weekly_Events|Special_Events|Story_Events|Dokkan_Events|Strike_Events|Prime_Battle_Events|Challenge_Events|Extreme_Z-Battle_Events/i.test(slug);
    });
    if (!best) return;
    var rawHref = best.getAttribute('href') || '';
    var pageSlug = decodeURIComponent(rawHref.replace(/^\/wiki\//, '').split('#')[0]);
    var title = decodeHtmlEntities(best.getAttribute('title') || best.textContent);
    if (!title || /^(All Events|Weekly Events|Special Events|Story Events|Dokkan Events|Strike Events|Prime Battle Events|Extreme Z-Battle Events|Challenge Events)$/i.test(title)) return;
    if (seen[pageSlug]) return;
    seen[pageSlug] = true;

    var img = tr.querySelector('img');
    var imgUrl = img ? (img.getAttribute('data-src') || img.getAttribute('src') || '') : '';
    if (imgUrl && imgUrl.startsWith('data:')) imgUrl = '';

    var cdEl = tr.querySelector('.countdowndate');
    var dateM = tr.textContent.match(/(\d{1,2}\s+[A-Za-z]+\s+\d{4}(?:\s+\d{1,2}:\d{2}(?::\d{2})?\s*UTC)?)/i);
    var iso = clientParseWikiUtcDate(cdEl ? cdEl.textContent : (dateM ? dateM[1] : ''));
    var effStatus = statusFlag;
    if (iso) {
      var targetMs = new Date(iso).getTime();
      if (!isNaN(targetMs) && targetMs < Date.now()) {
        effStatus = 'ended';
      }
    }
    var category = defaultCat || clientClassifyEventCat(title, pageSlug);

    out.push({
      id: 'wiki-ev-' + region + '-' + pageSlug.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 64),
      region: region,
      status: effStatus,
      category: category,
      title: title,
      wikiPage: pageSlug,
      imageUrl: imgUrl,
      startAt: effStatus === 'upcoming' ? iso : null,
      endAt: (effStatus === 'active' || effStatus === 'ended') ? iso : null,
      summary: (effStatus === 'upcoming' ? 'Upcoming ' : effStatus === 'ended' ? 'Concluded ' : 'Active ') + category.toUpperCase() + ' event (' + region.toUpperCase() + ')',
      cheatSheetLoaded: false,
      weaknesses: [],
      stages: [],
      missions: [],
      sourceLinks: clientBuildCrossSourceLinks(title, region, { kind: 'event', wikiPage: pageSlug })
    });
  });
  return out;
}

function clientParseWikiTableSummons(tableEl, region, statusFlag) {
  var out = [];
  var seen = {};
  if (!tableEl) return out;
  tableEl.querySelectorAll('tr').forEach(function (tr) {
    var anchors = Array.from(tr.querySelectorAll('a[href*="/wiki/"]'));
    if (!anchors.length) return;
    var best = anchors.find(function (a) {
      var slug = (a.getAttribute('href') || '').replace(/^\/wiki\//, '').split('#')[0];
      return slug && !/^(Category|Special|File|Template):/i.test(slug) && !/Keys_of_the_Past|All_Gachas/i.test(slug);
    });
    if (!best) return;
    var pageSlug = decodeURIComponent((best.getAttribute('href') || '').replace(/^\/wiki\//, '').split('#')[0]);
    var title = decodeHtmlEntities(best.getAttribute('title') || best.textContent);
    if (!title || seen[pageSlug] || /^(All Gachas|Keys of the Past)$/i.test(title)) return;
    seen[pageSlug] = true;

    var img = tr.querySelector('img');
    var imgUrl = img ? (img.getAttribute('data-src') || img.getAttribute('src') || '') : '';
    if (imgUrl && imgUrl.startsWith('data:')) imgUrl = '';

    var cdEl = tr.querySelector('.countdowndate');
    var dateM = tr.textContent.match(/(\d{1,2}\s+[A-Za-z]+\s+\d{4}(?:\s+\d{1,2}:\d{2}(?::\d{2})?\s*UTC)?)/i);
    var iso = clientParseWikiUtcDate(cdEl ? cdEl.textContent : (dateM ? dateM[1] : ''));
    var effStatus = statusFlag;
    if (iso) {
      var targetMs = new Date(iso).getTime();
      if (!isNaN(targetMs) && targetMs < Date.now()) {
        effStatus = 'ended';
      }
    }
    var bType = clientClassifyBannerType(title);
    var prof = clientDefaultBannerProfile(bType);
    var gashaCat = bType === 'ticket' ? 3 : bType === 'friend' ? 4 : 1;

    out.push({
      id: 'wiki-ban-' + region + '-' + pageSlug.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 64),
      source: 'wiki',
      region: region,
      status: effStatus,
      gashaCategoryId: gashaCat,
      summonType: bType === 'ticket' ? 'ticket' : bType === 'friend' ? 'friend' : 'stone',
      bannerType: bType,
      title: title,
      description: (effStatus === 'upcoming' ? 'Upcoming ' : effStatus === 'ended' ? 'Concluded ' : 'Active ') + 'summon listed on DBZ Dokkan Wiki.',
      wikiPage: pageSlug,
      imageUrl: imgUrl,
      fallbackImageUrl: '',
      startAt: effStatus === 'upcoming' ? iso : null,
      endAt: (effStatus === 'active' || effStatus === 'ended') ? iso : null,
      featuredCount: 7,
      featuredRate: prof.featuredRate,
      unfeaturedRate: prof.unfeaturedRate,
      hasGssrTenthSlot: prof.hasGssrTenthSlot,
      gssrFeaturedRate: prof.gssrFeaturedRate,
      treasureItemId: 0,
      coinType: prof.coinType,
      coinImageUrl: '',
      currencyLabel: bType === 'ticket' ? 'Tickets' : 'DS',
      costPerSingle: prof.stoneCostSingle,
      costPerMulti: prof.stoneCostMulti,
      featuredUnits: [],
      detailLoaded: false,
      sourceLinks: clientBuildCrossSourceLinks(title, region, { kind: 'banner', wikiPage: pageSlug })
    });
  });
  return out;
}

async function fetchWikiPageHtmlClient(pageSlug, localCompanionBase) {
  const url = 'https://dbz-dokkanbattle.fandom.com/api.php?action=parse&redirects=1&prop=text&format=json&origin=*&page=' + encodeURIComponent(pageSlug);
  try {
    const res = await createTimeoutFetch(url, {}, 10000);
    if (res.ok) {
      const data = await res.json();
      if (data && data.parse && data.parse.text) return data.parse.text['*'] || '';
    }
  } catch { }
  if (localCompanionBase) {
    const res2 = await createTimeoutFetch(localCompanionBase + '/api/intel/wiki-parse?page=' + encodeURIComponent(pageSlug), {}, 10000);
    if (res2.ok) {
      const data2 = await res2.json();
      if (data2 && data2.parse && data2.parse.text) return data2.parse.text['*'] || '';
    }
  }
  return '';
}

async function fetchClientSideWikiIntel(region, localCompanionBase) {
  const [frontHtml, challengeHtml, ezaHtml, ddbSummons] = await Promise.all([
    fetchWikiPageHtmlClient('Dragon_Ball_Z_Dokkan_Battle_Wiki', localCompanionBase).catch(function () { return ''; }),
    fetchWikiPageHtmlClient('Challenge_Events', localCompanionBase).catch(function () { return ''; }),
    fetchWikiPageHtmlClient('Extreme_Z-Battle_Events', localCompanionBase).catch(function () { return ''; }),
    fetchDokkanDbSummonsClient(region).catch(function () { return []; })
  ]);

  if (!frontHtml && !ddbSummons.length) throw new Error('Could not load DokkanDB or Dokkan Wiki');

  const parser = new DOMParser();
  const events = [];
  const banners = Array.isArray(ddbSummons) ? ddbSummons.slice() : [];
  const news = [];
  const schedule = [];

  if (frontHtml) {
    // 1. Current Campaign
    const campIdx = frontHtml.indexOf('Current Campaign');
    if (campIdx >= 0) {
      const campEnd = frontHtml.indexOf('New and Upcoming Cards', campIdx);
      const campDoc = parser.parseFromString(frontHtml.slice(campIdx, campEnd > campIdx ? campEnd : campIdx + 3500), 'text/html');
      const cBold = campDoc.querySelector('b');
      const cCd = campDoc.querySelector('.countdowndate');
      const cLink = campDoc.querySelector('a[href*="/wiki/"]');
      if (cBold) {
        const cTitle = decodeHtmlEntities(cBold.textContent);
        const cSlug = cLink ? decodeURIComponent((cLink.getAttribute('href') || '').replace(/^\/wiki\//, '').split('#')[0]) : '';
        schedule.push({
          id: 'camp-' + region,
          region: region,
          kind: 'celebration',
          title: cTitle,
          startsAt: null,
          endsAt: cCd ? clientParseWikiUtcDate(cCd.textContent) : null,
          sourceName: 'Dokkan Wiki',
          sourceUrl: cSlug ? 'https://dbz-dokkanbattle.fandom.com/wiki/' + encodeURIComponent(cSlug) : 'https://dbz-dokkanbattle.fandom.com/wiki/Dragon_Ball_Z_Dokkan_Battle_Wiki'
        });
      }
    }

    // 2. Current & Upcoming Events
    const evStart = frontHtml.indexOf('Current and Upcoming Events');
    const evEnd = frontHtml.indexOf('Current and Upcoming Summons', evStart);
    if (evStart >= 0) {
      const evDoc = parser.parseFromString(frontHtml.slice(evStart, evEnd > evStart ? evEnd : evStart + 120000), 'text/html');
      const evTables = evDoc.querySelectorAll('table');
      if (evTables[0]) events.push.apply(events, clientParseWikiTableEvents(evTables[0], region, 'active', null));
      if (evTables[1] && !/No upcoming events/i.test(evTables[1].textContent || '')) {
        events.push.apply(events, clientParseWikiTableEvents(evTables[1], region, 'upcoming', null));
      }
    }

    // 3. Current & Upcoming Summons (enrich DokkanDB or append Wiki-only)
    const sumStart = frontHtml.indexOf('Current and Upcoming Summons');
    const sumEnd = frontHtml.indexOf('More Links', sumStart);
    if (sumStart >= 0) {
      const sumDoc = parser.parseFromString(frontHtml.slice(sumStart, sumEnd > sumStart ? sumEnd : sumStart + 35000), 'text/html');
      const sumTables = sumDoc.querySelectorAll('table');
      const wikiBanners = [];
      if (sumTables[0]) wikiBanners.push.apply(wikiBanners, clientParseWikiTableSummons(sumTables[0], region, 'active'));
      if (sumTables[1] && !/No upcoming/i.test(sumTables[1].textContent || '')) {
        wikiBanners.push.apply(wikiBanners, clientParseWikiTableSummons(sumTables[1], region, 'upcoming'));
      }
      wikiBanners.forEach(function (wb) {
        var wbLower = wb.title.toLowerCase();
        var match = banners.find(function (b) {
          var bl = b.title.toLowerCase();
          return bl === wbLower || (wb.status === 'active' && (bl.includes(wbLower.slice(0, 18)) || wbLower.includes(bl.slice(0, 18))));
        });
        if (match) {
          if (!match.wikiPage && wb.wikiPage) {
            match.wikiPage = wb.wikiPage;
            match.sourceLinks = clientBuildCrossSourceLinks(match.title, region, {
              kind: 'banner',
              dokkandb: match.sourceLinks && match.sourceLinks.dokkandb,
              dokkanfyi: match.sourceLinks && match.sourceLinks.dokkanfyi,
              wikiPage: wb.wikiPage
            });
          }
          if (!match.imageUrl && wb.imageUrl) match.imageUrl = wb.imageUrl;
        } else {
          banners.push(wb);
        }
      });
    }

    // 4. New & Upcoming Cards -> Schedule / DDL
    const cardsStart = frontHtml.indexOf('New and Upcoming Cards');
    const cardsEnd = frontHtml.indexOf('Current and Upcoming Events', cardsStart);
    if (cardsStart >= 0) {
      const cardsChunk = frontHtml.slice(cardsStart, cardsEnd > cardsStart ? cardsEnd : cardsStart + 35000);
      const cardsDoc = parser.parseFromString(cardsChunk, 'text/html');
      cardsDoc.querySelectorAll('tr').forEach(function (tr) {
        const a = tr.querySelector('a[href*="/wiki/"]');
        if (!a) return;
        const slug = decodeURIComponent((a.getAttribute('href') || '').replace(/^\/wiki\//, '').split('#')[0]);
        const title = decodeHtmlEntities(a.getAttribute('title') || a.textContent);
        if (!title || /All Cards|New Released Cards|Upcoming Cards/i.test(title)) return;
        const dateM = (tr.textContent || '').match(/(\d{1,2}\s+[A-Za-z]+\s+\d{4})/);
        const iso = dateM ? clientParseWikiUtcDate(dateM[1]) : null;
        if (!schedule.some(function (s) { return s.title === title; })) {
          schedule.push({
            id: 'card-rel-' + region + '-' + schedule.length,
            region: region,
            kind: 'ddl',
            title: 'Release: ' + title,
            startsAt: iso,
            endsAt: null,
            sourceName: 'Dokkan Wiki',
            sourceUrl: 'https://dbz-dokkanbattle.fandom.com/wiki/' + encodeURIComponent(slug)
          });
        }
        var isFutureStart = iso && new Date(iso).getTime() > Date.now();
        if (isFutureStart && /Dokkan Festival|Legendary Summon|Carnival|Rising Dragon/i.test(title) && !banners.some(function (b) { return b.wikiPage === slug || b.title.toLowerCase() === title.toLowerCase(); })) {
          const bType = clientClassifyBannerType(title);
          const prof = clientDefaultBannerProfile(bType);
          banners.push({
            id: 'wiki-rel-ban-' + region + '-' + banners.length,
            source: 'wiki',
            region: region,
            status: 'upcoming',
            gashaCategoryId: 1,
            summonType: 'stone',
            bannerType: bType,
            title: title,
            description: 'Upcoming spotlight summon from Dokkan Wiki.',
            wikiPage: slug,
            imageUrl: '',
            fallbackImageUrl: '',
            startAt: iso,
            endAt: null,
            featuredCount: 7,
            featuredRate: prof.featuredRate,
            unfeaturedRate: prof.unfeaturedRate,
            hasGssrTenthSlot: prof.hasGssrTenthSlot,
            gssrFeaturedRate: prof.gssrFeaturedRate,
            treasureItemId: 0,
            coinType: prof.coinType,
            coinImageUrl: '',
            currencyLabel: 'DS',
            costPerSingle: prof.stoneCostSingle,
            costPerMulti: prof.stoneCostMulti,
            featuredUnits: [],
            detailLoaded: false,
            sourceLinks: clientBuildCrossSourceLinks(title, region, { kind: 'banner', wikiPage: slug })
          });
        }
      });
    }
  }

  // 5. Evergreen Top Challenge / EZA Cheat-Sheet Targets
  if (challengeHtml) {
    const chDoc = parser.parseFromString(challengeHtml, 'text/html');
    const chEvents = [];
    chDoc.querySelectorAll('table').forEach(function (tbl) {
      chEvents.push.apply(chEvents, clientParseWikiTableEvents(tbl, region, 'active', 'challenge'));
    });
    const prioritized = chEvents.filter(function (e) {
      return /Red Zone|Magnificent|Battle Road|Fighting Legend|Festival of Battles|Mortal Will|Divine Wrath/i.test(e.title);
    });
    prioritized.slice(-10).reverse().forEach(function (ev) {
      if (!events.some(function (x) { return x.wikiPage === ev.wikiPage; })) events.push(ev);
    });
  }

  if (ezaHtml) {
    const ezaDoc = parser.parseFromString(ezaHtml, 'text/html');
    const ezaEvents = [];
    ezaDoc.querySelectorAll('table').forEach(function (tbl) {
      ezaEvents.push.apply(ezaEvents, clientParseWikiTableEvents(tbl, region, 'active', 'eza'));
    });
    ezaEvents.slice(-8).reverse().forEach(function (ev) {
      if (!events.some(function (x) { return x.wikiPage === ev.wikiPage; })) events.push(ev);
    });
  }

  // 6. Optional Local Companion News from DOKKAN.FYI
  if (localCompanionBase) {
    try {
      const fyiRes = await createTimeoutFetch(localCompanionBase + '/api/intel/fyi-news', {}, 6000);
      if (fyiRes.ok) {
        const fyiJson = await fyiRes.json();
        if (fyiJson && fyiJson.html) {
          const nDoc = parser.parseFromString(fyiJson.html, 'text/html');
          const seenN = {};
          nDoc.querySelectorAll('a[href*="/news/"]').forEach(function (a) {
            const href = a.getAttribute('href') || '';
            const idM = href.match(/\/news\/(\d+)/);
            const title = decodeHtmlEntities(a.textContent);
            if (!idM || !title || seenN[idM[1]]) return;
            seenN[idM[1]] = true;
            const lower = title.toLowerCase();
            news.push({
              id: 'fyi-news-' + idM[1],
              region: region,
              kind: /maintenance/.test(lower) ? 'maintenance' : /upcoming content|data download|ddl/.test(lower) ? 'ddl' : /campaign|celebration|festival/.test(lower) ? 'celebration' : 'news',
              title: title,
              summary: 'Official announcement mirrored on DOKKAN.FYI (' + region.toUpperCase() + ').',
              sourceName: 'DOKKAN.FYI',
              sourceUrl: 'https://dokkan.fyi' + href
            });
          });
        }
      }
    } catch { }
  }

  // Hydrate top 2 banners & top 2 events in background without blocking feed return
  const topEvents = events.filter(function (e) { return e.category === 'challenge' || e.category === 'eza'; }).slice(0, 2);
  const topBanners = banners.filter(function (b) { return b.status !== 'ended'; }).slice(0, 3);
  Promise.allSettled([
    ...topEvents.map(function (ev) { return hydrateEventDetailClient(ev); }),
    ...topBanners.map(function (b) { return hydrateBannerDetailClient(b); })
  ]).then(function () {
    if (state.view === 'events') renderEventsView();
    if (state.view === 'banners') renderBannersView();
  }).catch(function () {});

  return {
    events: events.slice(0, 36),
    banners: banners.slice(0, 80),
    news: news.slice(0, 15),
    schedule: schedule.slice(0, 20),
    sourcesStatus: {
      dokkandb: { status: ddbSummons.length ? 'ok' : 'unavailable', count: ddbSummons.length },
      wiki: { status: frontHtml ? 'ok' : 'unavailable', count: events.length }
    }
  };
}

async function hydrateEventDetailClient(ev) {
  if (!ev || !ev.wikiPage || ev.cheatSheetLoaded) return ev;
  const html = await fetchWikiPageHtmlClient(ev.wikiPage, null);
  if (!html) return ev;

  const doc = new DOMParser().parseFromString(html, 'text/html');
  const plain = decodeHtmlEntities(doc.body ? doc.body.textContent : '');
  const weaknesses = [];
  const weakIdx = html.search(/Weakness<\/th>|Weakness<\/div>|Weakness<\/b>/i);
  if (weakIdx >= 0) {
    const weakDoc = new DOMParser().parseFromString(html.slice(weakIdx, weakIdx + 2400), 'text/html');
    weakDoc.querySelectorAll('a[href*="/wiki/"]').forEach(function (a) {
      const cat = decodeHtmlEntities(a.getAttribute('title') || a.textContent).replace(/\s*\(Category\)$/i, '');
      if (cat && !/No Weakness|Category|Increased Drop|Awakening/i.test(cat) && weaknesses.indexOf(cat) < 0) {
        weaknesses.push(cat);
      }
    });
  }

  const stages = [];
  const seenStages = {};
  doc.querySelectorAll('tr').forEach(function (tr) {
    if (stages.length >= 12) return;
    const txt = decodeHtmlEntities(tr.textContent);
    if (!/(?:Stage\s+\d+|Lv\.?\s*\d+|Phase\s+\d+|Vs\.\s+)/i.test(txt)) return;
    if (txt.length < 6 || txt.length > 420) return;
    const sm = txt.match(/^((?:Stage\s+\d+[^|]*|Lv\.?\s*\d+\b|Vs\.\s+[^|]+))/i);
    const stageTitle = (sm ? sm[1] : txt.slice(0, 72)).trim();
    if (seenStages[stageTitle]) return;
    seenStages[stageTitle] = true;

    const bossTypes = [];
    tr.querySelectorAll('img[alt]').forEach(function (img) {
      const m = (img.getAttribute('alt') || '').match(/\b(AGL|TEQ|INT|STR|PHY)\b/i);
      if (m && bossTypes.indexOf(m[1].toUpperCase()) < 0) bossTypes.push(m[1].toUpperCase());
    });
    const drM = txt.match(/(-?\d{2,3}%)/);
    stages.push({
      name: stageTitle,
      bossTypes: bossTypes.slice(0, 5),
      damageReduction: drM ? drM[1] : '',
      immunities: clientExtractImmunities(txt),
      notes: txt.slice(0, 200)
    });
  });

  ev.weaknesses = weaknesses;
  ev.globalImmunities = clientExtractImmunities(plain);
  if (stages.length) ev.stages = stages;
  ev.cheatSheetLoaded = true;
  return ev;
}

async function hydrateBannerDetailClient(banner) {
  if (!banner || banner.detailLoaded) return banner;

  // 1. DokkanDB Live Public Details & Rates API
  if (banner.sourceId && Number(banner.sourceId) > 0) {
    try {
      var bRegion = banner.region === 'jp' ? 'jp' : 'global';
      var prefix = bRegion === 'jp' ? '/jp' : '';
      var lang = bRegion === 'jp' ? 'jp' : 'en';
      var code = Number(banner.sourceId);
      var headers = { Accept: 'application/json' };

      var results = await Promise.all([
        createTimeoutFetch(`${CLIENT_DDB_API_BASE}${prefix}/api/summons-details?code=${code}`, { headers }, 8500)
          .then(function (r) { return r.ok ? r.json() : []; })
          .catch(function () { return []; }),
        createTimeoutFetch(`${CLIENT_DDB_API_BASE}${prefix}/api/summon-rates?code=${code}`, { headers }, 8500)
          .then(function (r) { return r.ok ? r.json() : []; })
          .catch(function () { return []; })
      ]);

      var det = Array.isArray(results[0]) ? results[0][0] : results[0];
      var ratesDoc = Array.isArray(results[1]) ? results[1][0] : results[1];

      if (det || ratesDoc) {
        var gashaItems = Array.isArray(det && det.gasha_items) ? det.gasha_items : [];
        var steps = Array.isArray(ratesDoc && ratesDoc.raw_payload && ratesDoc.raw_payload.steps) ? ratesDoc.raw_payload.steps : [];
        var normalStep = (steps[0] && steps[0].gasha_rates) || {};
        var gssrStepObj = steps.find(function (s) { return /guaranteed|gssr/i.test(String((s && s.name) || '')); }) || steps[steps.length - 1];
        var gssrStep = (gssrStepObj && gssrStepObj.gasha_rates) || normalStep;

        var rarities = Array.isArray(normalStep.rarities) ? normalStep.rarities : [];
        var ssrTier = rarities.find(function (r) { return Number(r.rarity) === 3; });
        var srTier = rarities.find(function (r) { return Number(r.rarity) === 2; });
        var rTier = rarities.find(function (r) { return Number(r.rarity) === 1; });
        var gssrSsrTier = (Array.isArray(gssrStep.rarities) ? gssrStep.rarities : []).find(function (r) { return Number(r.rarity) === 3; }) || ssrTier;

        var rateFeaturedIds = Array.isArray(normalStep.featured_card_ids) ? normalStep.featured_card_ids : [];
        var gashaCardIds = gashaItems.map(function (g) { return Number(g.card_id); }).filter(function (n) { return isFinite(n) && n > 0; });
        var normalCardIds = Array.isArray(normalStep.normal_card_ids) ? normalStep.normal_card_ids.slice(-10) : [];
        var targetIds = (gashaCardIds.length ? gashaCardIds : (rateFeaturedIds.length ? rateFeaturedIds : normalCardIds)).slice(0, 24);

        var cardRows = [];
        var metaRows = [];
        if (targetIds.length) {
          var idsCsv = targetIds.join(',');
          var cardMetaRes = await Promise.all([
            createTimeoutFetch(`${CLIENT_DDB_API_BASE}${prefix}/api/cards-by-ids?ids=${idsCsv}`, { headers }, 8000)
              .then(function (r) { return r.ok ? r.json() : []; })
              .catch(function () { return []; }),
            createTimeoutFetch(`${CLIENT_DDB_API_BASE}${prefix}/api/summon-card-metadata?card_ids=${idsCsv}`, { headers }, 8000)
              .then(function (r) { return r.ok ? r.json() : []; })
              .catch(function () { return []; })
          ]);
          cardRows = Array.isArray(cardMetaRes[0]) ? cardMetaRes[0] : [];
          metaRows = Array.isArray(cardMetaRes[1]) ? cardMetaRes[1] : [];
        }

        var cardById = {};
        cardRows.forEach(function (c) { if (c && c.id != null) cardById[String(c.id)] = c; });
        var metaById = {};
        metaRows.forEach(function (m) { if (m && m.card_id != null) metaById[String(m.card_id)] = m; });
        var gashaMetaById = {};
        gashaItems.forEach(function (g) { if (g && g.card_id != null) gashaMetaById[String(g.card_id)] = g; });

        var catalogList = Array.isArray(state.catalog) ? state.catalog : [];
        var featuredUnits = targetIds.map(function (cid) {
          var cidStr = String(cid);
          var c = cardById[cidStr] || {};
          var m = metaById[cidStr] || {};
          var gm = gashaMetaById[cidStr] || {};
          var catMatch = catalogList.find(function (entry) {
            return String(entry.id) === cidStr || String(entry.assetId) === cidStr;
          });
          var elType = catMatch && catMatch.type ? catMatch.type : clientMapDokkanElement(c.element);
          var isLr = Boolean(m.awakens_to_lr || Number(m.max_awakening_rarity) >= 5 || (catMatch && catMatch.rarity === 'LR'));
          var rarityLabel = isLr ? 'LR' : (Number(c.rarity) >= 3 ? 'UR' : (Number(c.rarity) === 2 ? 'SR' : 'R'));
          var assetId = String(c.resource_id || (catMatch && catMatch.assetId) || cid);

          return {
            id: cidStr,
            assetId: assetId,
            name: clientCleanDokkanMarkup((catMatch && catMatch.name) || c.name || ('Card ' + cidStr)),
            title: clientCleanDokkanMarkup((catMatch && catMatch.title) || c.subname || (gm.is_dokkan_fes ? 'Dokkan Festival' : gm.is_carnival_only ? 'Carnival Exclusive' : 'Featured Unit')),
            type: `${rarityLabel} ${elType}`,
            rarity: rarityLabel,
            isNew: Boolean(gm.is_new),
            isDokkanFes: Boolean(gm.is_dokkan_fes),
            imageURL: `https://cdn.dokkan.fyi/assets/${lang}/character/thumb/card_${assetId}_thumb/card_${assetId}_thumb.png`,
            fallbackThumb: `${CLIENT_DDB_STORAGE_BASE}/mirror/character/thumb/card_${assetId}_thumb/card_${assetId}_thumb.png`
          };
        });

        if (det && det.treasure_item_id) {
          var coinMeta = clientResolveCoinMeta(det.treasure_item_id, banner.bannerType, banner.summonType);
          banner.treasureItemId = coinMeta.treasureItemId;
          banner.coinType = coinMeta.coinType;
          banner.coinImageUrl = coinMeta.coinImageUrl;
        }
        if (ssrTier) {
          banner.featuredRate = Number(ssrTier.featured_rate || 0) / 100;
          banner.unfeaturedRate = Number(ssrTier.normal_rate || 0) / 100;
          if (Number(ssrTier.featured_cards_num) > 0) banner.featuredCount = Number(ssrTier.featured_cards_num);
          if (Number(ssrTier.normal_cards_num) > 0) banner.unfeaturedCount = Number(ssrTier.normal_cards_num);
        }
        if (gssrSsrTier) banner.gssrFeaturedRate = Number(gssrSsrTier.featured_rate || 0) / 100;
        if (srTier) banner.srRate = Number(srTier.total_rate || 0) / 100;
        if (rTier) banner.rRate = Number(rTier.total_rate || 0) / 100;
        if (featuredUnits.length) {
          banner.featuredUnits = featuredUnits;
          if (!ssrTier) banner.featuredCount = featuredUnits.length;
        }
        banner.hasGssrTenthSlot = banner.gssrFeaturedRate > banner.featuredRate || steps.some(function (s) { return /guaranteed/i.test(String((s && s.name) || '')); }) || banner.summonType === 'stone';
        banner.detailLoaded = true;
        return banner;
      }
    } catch {
      // Fall through to Wiki fallback if wikiPage exists
    }
  }

  // 2. Fallback: Dokkan Wiki HTML parse
  if (!banner.wikiPage) return banner;
  const html = await fetchWikiPageHtmlClient(banner.wikiPage, null);
  if (!html) return banner;

  const doc = new DOMParser().parseFromString(html, 'text/html');
  const plain = decodeHtmlEntities(doc.body ? doc.body.textContent : '');
  const featM = plain.match(/Featured\s*\((\d+)\)\s*(\d+(?:\.\d+)?)%/i);
  const gssrM = plain.match(/Featured\s*(\d+)%\s*Non-Featured\s*(\d+)%/i);

  var wikiFeaturedUnits = [];
  var wikiSeenIds = {};
  for (const m of html.matchAll(/<a href="\/wiki\/([^":#]+)"[^>]*title="([^"]+)"[^>]*>[\s\S]{0,400}?(?:data-src|src)="(https:\/\/static\.wikia[^"]*?Card_(\d{6,8})_thumb\.png[^"]*)"/gi)) {
    const wikiPageSlug = decodeURIComponent(m[1]);
    const fullName = decodeHtmlEntities(m[2]);
    const thumb = m[3];
    const assetId = m[4];
    const cardId = /^[14]\d{5,7}$/.test(assetId) && assetId.endsWith('0') ? assetId.slice(0, -1) + '1' : assetId;
    if (wikiSeenIds[cardId] || /All_Gachas|Gachas_|Category:/i.test(wikiPageSlug)) continue;
    wikiSeenIds[cardId] = true;
    wikiFeaturedUnits.push({
      id: cardId,
      assetId: assetId,
      name: fullName,
      wikiPage: wikiPageSlug,
      imageURL: `https://cdn.dokkan.fyi/assets/en/character/thumb/card_${assetId}_thumb/card_${assetId}_thumb.png`,
      fallbackThumb: thumb
    });
    if (wikiFeaturedUnits.length >= 16) break;
  }

  if (featM) {
    banner.featuredCount = Number(featM[1]);
    banner.featuredRate = Number(featM[2]) / 100;
  } else if (wikiFeaturedUnits.length) {
    banner.featuredCount = Math.max(7, wikiFeaturedUnits.length);
  }
  if (gssrM) banner.gssrFeaturedRate = Number(gssrM[1]) / 100;
  if (wikiFeaturedUnits.length) banner.featuredUnits = wikiFeaturedUnits;
  banner.detailLoaded = true;
  return banner;
}

// --------------------------------------------------------------------------
// TOPBAR & SIDEBAR BADGES
// --------------------------------------------------------------------------

function updateIntelBadges() {
  const intel = state.intelData || {};
  const eventsCount = intel.events?.length || 0;
  const bannersCount = intel.banners?.length || 0;
  const newsCount = (intel.news?.length || 0) + (intel.schedule?.length || 0);

  const eventsBadge = document.getElementById('nav-events-badge');
  const bannersBadge = document.getElementById('nav-banners-badge');
  const newsBadge = document.getElementById('nav-news-badge');

  if (eventsBadge) eventsBadge.textContent = eventsCount > 0 ? String(eventsCount) : '—';
  if (bannersBadge) bannersBadge.textContent = bannersCount > 0 ? String(bannersCount) : '—';
  if (newsBadge) newsBadge.textContent = newsCount > 0 ? String(newsCount) : '—';

  const regionBadge = document.getElementById('region-badge');
  if (regionBadge) regionBadge.textContent = (state.region || 'global').toUpperCase();

  const oracleBtn = document.getElementById('oracle-config-open');
  if (oracleBtn) {
    if (state.oracleFeedUrl && state.oracleFeedUrl.trim()) {
      oracleBtn.classList.add('online');
      oracleBtn.title = `Oracle Cloud connected: ${state.oracleFeedUrl}`;
    } else {
      oracleBtn.classList.remove('online');
      oracleBtn.title = 'Oracle Cloud & Web Sync Settings';
    }
  }
}

function toggleRegion() {
  state.region = state.region === 'jp' ? 'global' : 'jp';
  if (typeof save === 'function') save();
  updateIntelBadges();
  showToast(`Switched release region to ${state.region.toUpperCase()}. Click "Update Intel" to load ${state.region.toUpperCase()} data.`, 'info');
  if (state.view === 'events') renderEventsView();
  if (state.view === 'banners') renderBannersView();
  if (state.view === 'news') renderNewsView();
}

// --------------------------------------------------------------------------
// COUNTDOWN / TIME HELPERS
// --------------------------------------------------------------------------

function formatIntelCountdown(isoDate, fallbackText) {
  if (!isoDate) return fallbackText || 'Active';
  const target = new Date(isoDate).getTime();
  if (isNaN(target)) return fallbackText || 'Active';
  const diffMs = target - Date.now();
  if (diffMs <= 0) return 'Ended';
  const totalHrs = Math.floor(diffMs / 3600000);
  const days = Math.floor(totalHrs / 24);
  const hrs = totalHrs % 24;
  if (days > 0) return `${days}d ${String(hrs).padStart(2, '0')}h left`;
  const mins = Math.floor((diffMs % 3600000) / 60000);
  return `${hrs}h ${String(mins).padStart(2, '0')}m left`;
}

function isEventActiveNow(ev) {
  if (!ev) return false;
  if (ev.status === 'ended') return false;
  const now = Date.now();
  if (ev.endAt) {
    const endMs = new Date(ev.endAt).getTime();
    if (!isNaN(endMs)) return endMs >= now;
  }
  if (ev.status === 'upcoming') return false;
  if (ev.startAt) {
    const startMs = new Date(ev.startAt).getTime();
    if (!isNaN(startMs) && startMs > now) return false;
  }
  return ev.status === 'active' || !ev.status;
}

// --------------------------------------------------------------------------
// EVENTS VIEW & CHEAT SHEETS
// --------------------------------------------------------------------------

let currentEventCategory = 'all';
let currentEventSearch = '';

function renderEventsView() {
  const intel = state.intelData || {};
  const allEvents = Array.isArray(intel.events) ? intel.events : [];
  const activeEvents = allEvents.filter(isEventActiveNow);

  const totalEl = document.getElementById('events-count-total');
  const challengeEl = document.getElementById('events-count-challenge');
  const ezaEl = document.getElementById('events-count-eza');
  const regionEl = document.getElementById('events-region-label');

  if (totalEl) totalEl.textContent = String(activeEvents.length);
  if (challengeEl) challengeEl.textContent = String(activeEvents.filter((e) => e.category === 'challenge').length);
  if (ezaEl) ezaEl.textContent = String(activeEvents.filter((e) => e.category === 'eza').length);
  if (regionEl) regionEl.textContent = (state.region || 'global').toUpperCase();

  const filtered = allEvents.filter((ev) => {
    if (currentEventCategory !== 'all' && ev.category !== currentEventCategory) return false;
    if (currentEventSearch) {
      const q = currentEventSearch.toLowerCase();
      const titleMatch = (ev.title || '').toLowerCase().includes(q);
      const descMatch = ((ev.summary || ev.description) || '').toLowerCase().includes(q);
      const catMatch = (ev.category || '').toLowerCase().includes(q);
      if (!titleMatch && !descMatch && !catMatch) return false;
    }
    return true;
  }).sort((a, b) => {
    const aActive = isEventActiveNow(a);
    const bActive = isEventActiveNow(b);
    if (aActive !== bActive) return aActive ? -1 : 1;
    return 0;
  });

  const grid = document.getElementById('events-cards-grid');
  const emptyState = document.getElementById('events-empty-state');

  if (!grid) return;
  grid.innerHTML = '';

  if (filtered.length === 0) {
    if (emptyState) {
      emptyState.hidden = false;
      emptyState.classList.add('show');
    }
    return;
  }
  if (emptyState) {
    emptyState.hidden = true;
    emptyState.classList.remove('show');
  }

  filtered.forEach((ev) => {
    const isAct = isEventActiveNow(ev);
    const card = document.createElement('div');
    card.className = 'event-card-item' + (!isAct ? ' is-concluded' : '') + (state.selectedEvent?.id === ev.id ? ' selected' : '');
    card.setAttribute('data-event-id', ev.id);

    const readiness = calculateEventBoxReadiness(ev);
    const immList = (ev.globalImmunities && ev.globalImmunities.length)
      ? ev.globalImmunities
      : (ev.immunities && ev.immunities.length)
        ? ev.immunities
        : (ev.category === 'challenge' ? ['Stun Immune', 'Seal Immune'] : ['Category Weakness']);

    const immunitiesHtml = immList
      .slice(0, 3)
      .map((im) => {
        const isDanger = /dodge|slot lock|aoe/i.test(im);
        return `<span class="immunity-chip ${isDanger ? 'danger' : 'warning'}">${escapeHtml(im)}</span>`;
      })
      .join('');

    const tagClass = ev.category === 'challenge' ? 'tag-challenge' : ev.category === 'eza' ? 'tag-eza' : 'tag-growth';
    const periodText = ev.endAt
      ? formatIntelCountdown(ev.endAt, 'Active')
      : ev.startAt
        ? 'Starts ' + formatIntelCountdown(ev.startAt, 'Soon')
        : (ev.period || (ev.status === 'upcoming' ? 'Upcoming' : ev.status === 'ended' ? 'Ended' : 'Active'));
    const isEnded = !isAct && (periodText === 'Ended' || ev.status === 'ended');

    card.innerHTML = `
      <div class="event-thumb-wrap">
        ${ev.imageUrl ? `<img src="${escapeHtml(ev.imageUrl)}" alt="${escapeHtml(ev.title)}" loading="lazy" onerror="this.style.display='none'">` : `<span class="placeholder-glyph">⚔</span>`}
      </div>
      <div class="event-info-col">
        <div class="event-meta-line">
          <span class="event-category-tag ${tagClass}">${escapeHtml((ev.category || 'event').toUpperCase())}</span>
          <span class="badge-pill ${isEnded ? 'pill-ended' : ''}">${escapeHtml(periodText)}</span>
        </div>
        <h3 class="event-title-h3">${escapeHtml(ev.title)}</h3>
        <p class="event-detail-desc">${escapeHtml(ev.summary || ev.description || 'Boss phases, immunities, and recommended categories.')}</p>
        <div class="event-immunities-row">${immunitiesHtml}</div>
      </div>
      <div class="event-readiness-col">
        <span class="readiness-pill ${readiness.count >= 6 ? 'ready' : ''}" title="${escapeHtml(readiness.label)}">${readiness.count}/6 In Box</span>
        <button type="button" class="btn btn-quiet btn-mini">Inspect ↗</button>
      </div>
    `;

    card.addEventListener('click', async () => {
      state.selectedEvent = ev;
      renderEventsView();
      renderEventDetailInspector(ev);
      if (!ev.cheatSheetLoaded && ev.wikiPage) {
        await hydrateEventDetailClient(ev);
        if (state.selectedEvent && state.selectedEvent.id === ev.id) {
          renderEventDetailInspector(ev);
        }
      }
    });

    grid.appendChild(card);
  });

  if (state.selectedEvent) {
    renderEventDetailInspector(state.selectedEvent);
  }
}

function calculateEventBoxReadiness(ev) {
  const boxUnits = Array.isArray(state.box) ? state.box : [];
  if (!boxUnits.length) return { count: 0, label: '0 units in box' };

  const weaknesses = Array.isArray(ev && ev.weaknesses) ? ev.weaknesses : [];
  let readyUnits = boxUnits.filter((u) => u && (u.rarity === 'LR' || u.rarity === 'UR'));
  if (weaknesses.length) {
    const matched = readyUnits.filter((u) => {
      const cats = Array.isArray(u.categories) ? u.categories : [];
      return cats.some((c) => weaknesses.some((w) => String(c).toLowerCase().includes(String(w).toLowerCase())));
    });
    if (matched.length > 0) readyUnits = matched;
  }
  const count = Math.min(6, readyUnits.length);
  return {
    count,
    label: count >= 6 ? 'Full squad available in your box!' : `${count} / 6 units ready`
  };
}

function renderEventDetailInspector(ev) {
  const emptyPanel = document.getElementById('event-detail-empty');
  const contentPanel = document.getElementById('event-detail-content');
  if (!contentPanel) return;

  if (emptyPanel) emptyPanel.hidden = true;
  contentPanel.hidden = false;

  const rawPhases = (ev.stages && ev.stages.length)
    ? ev.stages
    : (ev.bossPhases && ev.bossPhases.length)
      ? ev.bossPhases
      : [
          {
            name: ev.title,
            bossTypes: ['AGL', 'STR'],
            immunities: (ev.globalImmunities && ev.globalImmunities.length) ? ev.globalImmunities : ['Stun Immune', 'Seal Immune'],
            notes: ev.wikiPage ? 'Click "Build Team" below or open full stage links for phase stats.' : 'Standard event rules apply.'
          }
        ];

  const phasesHtml = rawPhases
    .map((ph, idx) => {
      const typeText = Array.isArray(ph.bossTypes) && ph.bossTypes.length
        ? ph.bossTypes.join(' / ')
        : (ph.type || 'VAR');
      const imms = (ph.immunities && ph.immunities.length) ? ph.immunities : [];
      return `
    <div class="boss-phase-card">
      <div class="phase-card-top">
        <b>${escapeHtml(ph.name || `Stage ${idx + 1}`)}</b>
        <span class="phase-type-pill badge-pill" style="color:#ffd86b">${escapeHtml(typeText)}</span>
      </div>
      ${ph.damageReduction || ph.hp ? `
      <div class="phase-stats-row">
        ${ph.damageReduction ? `<span>DMG REDUCTION: <b>${escapeHtml(ph.damageReduction)}</b></span>` : ''}
        ${ph.hp ? `<span>EST. HP: <b>${escapeHtml(ph.hp)}</b></span>` : ''}
      </div>` : ''}
      ${imms.length ? `
      <div class="event-immunities-row">
        ${imms.map((im) => `<span class="immunity-chip danger">${escapeHtml(im)}</span>`).join('')}
      </div>` : ''}
      ${(ph.notes || ph.note) ? `<p style="margin:6px 0 0;font-size:11.5px;color:var(--muted)">${escapeHtml(ph.notes || ph.note)}</p>` : ''}
    </div>
  `;
    })
    .join('');

  const recCategories = (ev.weaknesses && ev.weaknesses.length)
    ? ev.weaknesses
    : (ev.recommendedCategories && ev.recommendedCategories.length)
      ? ev.recommendedCategories
      : ['Realm of Gods', 'Pure Saiyans', 'Super Heroes'];

  const links = ev.sourceLinks || clientBuildCrossSourceLinks(ev.title, state.region, { kind: 'event', wikiPage: ev.wikiPage });

  contentPanel.innerHTML = `
    <div class="inspector-kicker">CHEAT SHEET INSPECTOR</div>
    <div class="event-inspector-head" style="display:flex;align-items:center;gap:12px;margin:4px 0 8px">
      ${ev.imageUrl ? `<div class="event-thumb-wrap" style="width:56px;height:56px"><img src="${escapeHtml(ev.imageUrl)}" alt="${escapeHtml(ev.title)}" loading="lazy" onerror="this.parentElement.style.display='none'"></div>` : ''}
      <div style="min-width:0;flex:1">
        <h3 style="margin:0 0 4px">${escapeHtml(ev.title)}</h3>
        <p style="margin:0">${escapeHtml(ev.summary || ev.description || 'Boss phases, immunities, and weaknesses breakdown.')}</p>
      </div>
    </div>
    
    <div class="boss-phases-grid">
      <div class="inspector-kicker">STAGES &amp; BOSS IMMUNITIES</div>
      ${phasesHtml}
    </div>

    <div class="cheat-sheet-recommendations">
      <div class="inspector-kicker">WEAKNESSES &amp; RECOMMENDED CATEGORIES</div>
      <div>
        ${recCategories.map((c) => `<span class="rec-category-chip">${escapeHtml(c)}</span>`).join('')}
      </div>
    </div>

    <div class="cheat-sheet-recommendations" style="display:flex;gap:8px;flex-wrap:wrap">
      <a class="btn btn-quiet btn-mini" href="${escapeHtml(links.wiki)}" target="_blank" rel="noopener noreferrer">Wiki ↗</a>
      <a class="btn btn-quiet btn-mini" href="${escapeHtml(links.dokkaninfo)}" target="_blank" rel="noopener noreferrer">DokkanInfo ↗</a>
      <a class="btn btn-quiet btn-mini" href="${escapeHtml(links.dokkandb)}" target="_blank" rel="noopener noreferrer">DokkanDB ↗</a>
      <a class="btn btn-quiet btn-mini" href="${escapeHtml(links.dokkanfyi)}" target="_blank" rel="noopener noreferrer">DOKKAN.FYI ↗</a>
    </div>

    <button type="button" class="btn btn-primary build-for-event-btn" id="build-for-event-action">
      <span>⌘</span> Build Team for this Event
    </button>
  `;

  const buildBtn = document.getElementById('build-for-event-action');
  if (buildBtn) {
    buildBtn.addEventListener('click', () => {
      setView('team');
      showToast(`Switched to Team Builder for ${ev.title}!`, 'info');
    });
  }
}

// --------------------------------------------------------------------------
// DOKKANDB-STYLE BANNERS GRID, COUNTDOWNS & POPUP SUMMON SIMULATOR MODAL
// --------------------------------------------------------------------------

let bannerCountdownIntervalId = 0;

function formatDdbCountdown(endAtIso, startAtIso) {
  const now = Date.now();
  if (startAtIso) {
    const st = new Date(startAtIso).getTime();
    if (!isNaN(st) && st > now) {
      const diffStart = Math.max(0, st - now);
      const sd = Math.floor(diffStart / 86400000);
      const sh = Math.floor((diffStart % 86400000) / 3600000);
      const sm = Math.floor((diffStart % 3600000) / 60000);
      const ss = Math.floor((diffStart % 60000) / 1000);
      return { text: `Starts in ${sd}d ${sh}h ${sm}m ${ss}s`, ended: false, hideChip: false };
    }
  }
  if (!endAtIso) return { text: 'Active', ended: false, hideChip: true };
  const target = new Date(endAtIso).getTime();
  if (isNaN(target)) return { text: 'Active', ended: false, hideChip: true };
  const diff = target - now;
  if (diff <= 0) return { text: 'Ended', ended: true, hideChip: false };
  const days = Math.floor(diff / 86400000);
  if (days > 730) return { text: 'Permanent', ended: false, hideChip: true };
  const hrs = Math.floor((diff % 86400000) / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  const secs = Math.floor((diff % 60000) / 1000);
  return { text: `${days}d ${hrs}h ${mins}m ${secs}s`, ended: false, hideChip: false };
}

function formatDdbDateParts(isoDate) {
  if (!isoDate) return { day: 'Ongoing', time: '' };
  const d = new Date(isoDate);
  if (isNaN(d.getTime())) return { day: 'Ongoing', time: '' };
  if (d.getUTCFullYear() >= 2035) return { day: 'Permanent', time: '' };
  const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  const dayNum = String(d.getDate()).padStart(2, '0');
  const mon = months[d.getMonth()] || 'jan';
  const yr = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return { day: `${dayNum} ${mon} ${yr}`, time: `${hh}:${mm}` };
}

function classifyGashaCategory(b) {
  if (b && [1, 2, 3, 4].includes(Number(b.gashaCategoryId))) return Number(b.gashaCategoryId);
  const t = String((b && b.title) || '').toLowerCase();
  const st = String((b && b.summonType) || (b && b.bannerType) || '').toLowerCase();
  if (st === 'friend' || /friend summon|フレンド/.test(t)) return 4;
  if (st === 'ticket' || /ticket|チケット/.test(t)) return 3;
  if (/dokkan festival|carnival|legendary summon|rising dragon|fest/.test(t)) return 1;
  return 2;
}

function isBannerActiveNow(b) {
  if (!b) return false;
  if (b.status === 'ended') return false;
  const now = Date.now();
  if (b.endAt) {
    const endMs = new Date(b.endAt).getTime();
    if (!isNaN(endMs)) return endMs >= now;
  }
  if (b.startAt) {
    const startMs = new Date(b.startAt).getTime();
    if (!isNaN(startMs)) {
      if (startMs > now) return false;
      if (!b.endAt && (now - startMs > 35 * 86400000)) return false;
    }
  }
  if (b.status === 'upcoming') return false;
  return b.status === 'active' || !b.status;
}

function getFilteredBanners(banners, opts) {
  const list = Array.isArray(banners) ? banners : [];
  const o = opts || {};
  const cat = Number(o.categoryId !== undefined ? o.categoryId : (state.bannerFilterCategory || 1));
  const activeOnly = o.activeOnly !== undefined ? o.activeOnly !== false : (state.bannerActiveOnly !== false);
  const q = String(o.search !== undefined ? o.search : (state.bannerSearchQuery || '')).trim().toLowerCase();

  return list.filter((b) => {
    if (!b) return false;
    if (classifyGashaCategory(b) !== cat) return false;

    if (activeOnly && !isBannerActiveNow(b)) return false;
    if (q) {
      const unitNames = Array.isArray(b.featuredUnits)
        ? b.featuredUnits.map((u) => (u && u.name) || '').join(' ')
        : '';
      const haystack = `${b.title || ''} ${b.description || ''} ${b.coinType || ''} ${unitNames}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

function ensureBannerCountdownTicker() {
  if (bannerCountdownIntervalId) return;
  bannerCountdownIntervalId = setInterval(() => {
    const els = document.querySelectorAll('[data-banner-countdown]');
    if (!els.length) {
      clearInterval(bannerCountdownIntervalId);
      bannerCountdownIntervalId = 0;
      return;
    }
    els.forEach((el) => {
      const endAt = el.getAttribute('data-banner-countdown') || '';
      const startAt = el.getAttribute('data-banner-start') || '';
      const info = formatDdbCountdown(endAt, startAt);
      el.textContent = info.text;
      el.classList.toggle('is-ended', info.ended);
    });
  }, 1000);
}

function renderBannersView() {
  const intel = state.intelData || {};
  const banners = Array.isArray(intel.banners) ? intel.banners : [];

  const activeCat = Number(state.bannerFilterCategory || 1);
  const searchQuery = state.bannerSearchQuery || '';
  const activeOnly = state.bannerActiveOnly !== false;

  const tabsWrap = document.getElementById('banners-category-tabs');
  if (tabsWrap) {
    tabsWrap.querySelectorAll('.summon-tab-btn').forEach((btn) => {
      const btnCat = Number(btn.getAttribute('data-banner-cat') || 1);
      const isSelected = btnCat === activeCat;
      btn.classList.toggle('active', isSelected);
      btn.setAttribute('aria-selected', isSelected ? 'true' : 'false');
    });
  }

  const searchInput = document.getElementById('banners-search');
  if (searchInput && searchInput.value !== searchQuery) {
    searchInput.value = searchQuery;
  }

  const activeSwitch = document.getElementById('banners-active-only');
  if (activeSwitch) {
    activeSwitch.classList.toggle('on', activeOnly);
    activeSwitch.setAttribute('aria-checked', activeOnly ? 'true' : 'false');
  }
  const activeSwitchWrap = document.getElementById('banners-active-only-wrap');
  if (activeSwitchWrap) {
    activeSwitchWrap.classList.toggle('on', activeOnly);
    activeSwitchWrap.setAttribute('aria-checked', activeOnly ? 'true' : 'false');
  }

  const grid = document.getElementById('banners-cards-grid');
  const emptyState = document.getElementById('banners-empty-state');
  const emptyTitle = document.getElementById('banners-empty-title');
  const emptyDesc = document.getElementById('banners-empty-desc');
  if (!grid) return;

  const filtered = getFilteredBanners(banners, {
    categoryId: activeCat,
    search: searchQuery,
    activeOnly: activeOnly
  });

  grid.innerHTML = '';
  grid.classList.remove('is-single', 'is-double');

  if (filtered.length === 0) {
    if (emptyState) emptyState.hidden = false;
    if (emptyTitle) {
      emptyTitle.textContent = banners.length === 0
        ? 'No summons loaded yet'
        : 'No summons match your current filter';
    }
    if (emptyDesc) {
      emptyDesc.textContent = banners.length === 0
        ? 'Click "Sync Live Banners" below or "Update Intel" in the top bar to fetch live DokkanDB & Dokkan Wiki summons.'
        : 'Try another category tab, clear the search bar, or toggle Active Only off to browse past summons.';
    }
    return;
  }

  if (emptyState) emptyState.hidden = true;
  if (filtered.length === 1) grid.classList.add('is-single');
  else if (filtered.length === 2) grid.classList.add('is-double');

  filtered.forEach((b) => {
    const cd = formatDdbCountdown(b.endAt, b.startAt);
    const startParts = formatDdbDateParts(b.startAt);
    const endParts = formatDdbDateParts(b.endAt);
    const card = document.createElement('article');
    card.className = 'ddb-banner-card' + (cd.ended ? ' is-ended' : '');
    card.setAttribute('tabindex', '0');
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', `Open Summon Simulator for ${b.title}`);

    const primaryArt = b.imageUrl || b.fallbackImageUrl || '';
    const fallbackArt = b.fallbackImageUrl || '';
    const coinHtml = b.coinImageUrl
      ? `<img class="ddb-coin-icon" src="${escapeHtml(b.coinImageUrl)}" alt="${escapeHtml(b.coinType || 'Summon Coin')}" title="${escapeHtml(b.coinType || 'Summon Coin')}" referrerpolicy="no-referrer" loading="lazy" onerror="this.outerHTML='<span class=\\'ddb-footer-arrow\\'>→</span>'">`
      : `<span class="ddb-footer-arrow" aria-hidden="true">→</span>`;

    card.innerHTML = `
      <div class="ddb-banner-art-wrap ${primaryArt ? '' : 'art-failed'}">
        ${primaryArt ? `<img src="${escapeHtml(primaryArt)}" data-fallback-src="${escapeHtml(fallbackArt)}" alt="${escapeHtml(b.title)}" referrerpolicy="no-referrer" loading="lazy">` : ''}
        <div class="ddb-banner-art-fallback">
          <div class="ddb-fallback-title">${escapeHtml(b.title)}</div>
        </div>
        <div class="ddb-banner-scrim"></div>
        ${!cd.hideChip ? `<div class="ddb-countdown-chip ${cd.ended ? 'is-ended' : ''}" data-banner-countdown="${escapeHtml(b.endAt || '')}" data-banner-start="${escapeHtml(b.startAt || '')}">${escapeHtml(cd.text)}</div>` : ''}
        <button type="button" class="ddb-sim-cta-btn">SUMMON SIMULATOR</button>
      </div>
      <div class="ddb-banner-body">
        <h3 class="ddb-banner-title">${escapeHtml(b.title)}</h3>
        <p class="ddb-banner-desc">${escapeHtml(b.description || `${(b.featuredRate * 100).toFixed(0)}% Featured SSR · ${b.coinType || 'Dokkan Summon'}`)}</p>
      </div>
      <div class="ddb-banner-footer">
        <div class="ddb-date-col start">
          <span class="ddb-date-lbl">START</span>
          <span class="ddb-date-day">${escapeHtml(startParts.day)}</span>
          ${startParts.time ? `<span class="ddb-date-time">${escapeHtml(startParts.time)}</span>` : ''}
        </div>
        <div class="ddb-coin-center">${coinHtml}</div>
        <div class="ddb-date-col end">
          <span class="ddb-date-lbl">END</span>
          <span class="ddb-date-day">${escapeHtml(endParts.day)}</span>
          ${endParts.time ? `<span class="ddb-date-time">${escapeHtml(endParts.time)}</span>` : ''}
        </div>
      </div>
    `;

    const artWrap = card.querySelector('.ddb-banner-art-wrap');
    const imgEl = artWrap ? artWrap.querySelector('img') : null;
    if (imgEl) {
      imgEl.addEventListener('error', function onBannerImgErr() {
        const nextUrl = imgEl.getAttribute('data-fallback-src');
        if (nextUrl && imgEl.src !== nextUrl) {
          imgEl.setAttribute('data-fallback-src', '');
          imgEl.src = nextUrl;
          return;
        }
        if (artWrap) artWrap.classList.add('art-failed');
      });
    }

    const openHandler = (e) => {
      if (e) e.stopPropagation();
      openBannerSimulatorModal(b);
    };
    card.addEventListener('click', openHandler);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openHandler(e);
      }
    });
    const ctaBtn = card.querySelector('.ddb-sim-cta-btn');
    if (ctaBtn) ctaBtn.addEventListener('click', openHandler);

    grid.appendChild(card);
  });

  ensureBannerCountdownTicker();
}

function openBannerSimulatorModal(banner) {
  const root = document.getElementById('modal-root');
  if (!root || !banner) return;

  // Clear any existing modal
  root.querySelectorAll('.modal-backdrop').forEach((m) => m.remove());

  state.selectedBanner = banner;
  const currencyLabel = banner.currencyLabel || (banner.summonType === 'friend' ? 'Friend Pts.' : banner.summonType === 'ticket' ? 'Tickets' : 'DS');
  if (!state.summonSession || state.summonSession.bannerId !== banner.id) {
    state.summonSession = {
      bannerId: banner.id,
      stones: 0,
      currencyLabel: currencyLabel,
      pulls: 0,
      ssrs: 0,
      featured: 0,
      lastPulled: []
    };
  }

  const cd = formatDdbCountdown(banner.endAt, banner.startAt);
  const featPct = ((banner.featuredRate || 0.05) * 100).toFixed(1).replace(/\.0$/, '');
  const unfeatPct = ((banner.unfeaturedRate || 0.05) * 100).toFixed(1).replace(/\.0$/, '');
  const totalSsrPct = (((banner.featuredRate || 0) + (banner.unfeaturedRate || 0)) * 100).toFixed(1).replace(/\.0$/, '');
  const singleCost = Number.isFinite(Number(banner.costPerSingle)) ? Number(banner.costPerSingle) : 5;
  const multiCost = Number.isFinite(Number(banner.costPerMulti)) ? Number(banner.costPerMulti) : 50;
  const multiCount = Number(banner.multiItemsCount) > 0 ? Number(banner.multiItemsCount) : 10;
  const links = banner.sourceLinks || clientBuildCrossSourceLinks(banner.title, banner.region || state.region, { kind: 'banner', wikiPage: banner.wikiPage });

  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `
    <div class="summon-modal-box" role="dialog" aria-modal="true" aria-labelledby="summon-modal-title">
      <div class="summon-modal-head">
        <div class="summon-modal-head-info">
          ${banner.imageUrl || banner.fallbackImageUrl ? `<img class="summon-modal-art-thumb" src="${escapeHtml(banner.imageUrl || banner.fallbackImageUrl)}" alt="${escapeHtml(banner.title)}" referrerpolicy="no-referrer" onerror="this.style.display='none'">` : ''}
          <div class="summon-modal-title-wrap">
            <h2 id="summon-modal-title">${escapeHtml(banner.title)}</h2>
            <div class="summon-modal-meta">
              <span data-banner-countdown="${escapeHtml(banner.endAt || '')}" data-banner-start="${escapeHtml(banner.startAt || '')}">${escapeHtml(cd.text)}</span>
              <span class="sep">·</span>
              <span id="modal-rates-summary">${escapeHtml(`${featPct}% Featured · ${unfeatPct}% Unfeatured (${totalSsrPct}% SSR)`)}</span>
              ${banner.coinType ? `<span class="sep">·</span><span>${banner.coinImageUrl ? `<img class="summon-modal-coin-inline" src="${escapeHtml(banner.coinImageUrl)}" alt="" referrerpolicy="no-referrer"> ` : ''}${escapeHtml(banner.coinType)}</span>` : ''}
            </div>
          </div>
        </div>
        <button type="button" class="icon-btn" id="summon-modal-close" aria-label="Close">×</button>
      </div>

      <div class="summon-modal-body">
        <div class="summon-modal-left">
          ${banner.description ? `<div class="summon-modal-desc-box">${escapeHtml(banner.description)}</div>` : ''}
          <div class="summon-modal-links">
            ${links.dokkandb ? `<a class="summon-source-btn" href="${escapeHtml(links.dokkandb)}" target="_blank" rel="noopener noreferrer">DokkanDB ↗</a>` : ''}
            ${links.dokkaninfo ? `<a class="summon-source-btn" href="${escapeHtml(links.dokkaninfo)}" target="_blank" rel="noopener noreferrer">DokkanInfo ↗</a>` : ''}
            ${links.dokkanfyi ? `<a class="summon-source-btn" href="${escapeHtml(links.dokkanfyi)}" target="_blank" rel="noopener noreferrer">DOKKAN.FYI ↗</a>` : ''}
            ${links.wiki ? `<a class="summon-source-btn" href="${escapeHtml(links.wiki)}" target="_blank" rel="noopener noreferrer">Wiki ↗</a>` : ''}
          </div>
          <div class="featured-units-section">
            <div class="panel-title-row">
              <div>
                <span class="section-kicker">${banner.summonType === 'friend' ? 'FEATURED / TOP POOL' : 'FEATURED SSR POOL'}</span>
                <h3>Featured characters</h3>
              </div>
              <div class="pool-actions">
                <span class="tabular pool-count" id="featured-pool-count">Loading…</span>
              </div>
            </div>
            <div class="featured-pool-grid" id="featured-pool-grid"></div>
          </div>
        </div>

        <div class="summon-modal-right">
          <div class="prob-calc-card">
            <div class="panel-title-row">
              <div>
                <span class="section-kicker">PULL CHANCE CALCULATOR</span>
                <h3>Target unit odds</h3>
              </div>
              <span class="badge-pill badge-math">Binomial GSSR Math</span>
            </div>
            <p class="calc-sub" id="calc-sub-text">Deterministic probability of pulling at least 1 copy of your target featured unit on this banner.</p>
            <div class="calc-controls">
              <div class="slider-row">
                <label for="ds-budget-slider">Dragon Stones: <b id="ds-budget-display" class="highlight-ds">300 DS</b> <span id="ds-multis-display">(6 multi-summons)</span></label>
                <input type="range" id="ds-budget-slider" min="50" max="2500" step="50" value="300">
              </div>
              <div class="calc-rate-row">
                <label class="checkbox-label"><input type="checkbox" id="calc-double-rates" ${banner.bannerType === 'double_rates' ? 'checked' : ''}> <span>Carnival / Double Rates (10% Featured)</span></label>
                <label class="checkbox-label"><input type="checkbox" id="calc-step-up" ${banner.bannerType === 'stepup' ? 'checked' : ''}> <span>Discount / 3+1 Free Cycle</span></label>
              </div>
            </div>
            <div class="odds-display-grid">
              <div class="odds-box main-odds">
                <span class="odds-lbl">CHANCE FOR TARGET</span>
                <strong class="odds-val" id="odds-target-val">0.0%</strong>
                <small id="odds-target-sub">at least 1 copy</small>
              </div>
              <div class="odds-box">
                <span class="odds-lbl">ANY FEATURED SSR</span>
                <strong class="odds-val" id="odds-any-featured">0.0%</strong>
                <small>average pulls</small>
              </div>
              <div class="odds-box">
                <span class="odds-lbl">EXPECTED STONES</span>
                <strong class="odds-val" id="odds-expected-ds">~700 DS</strong>
                <small>for ~63.2% 1-copy rate</small>
              </div>
            </div>
          </div>

          <div class="summon-sim-card">
            <div class="panel-title-row">
              <div>
                <span class="section-kicker">PULL SIMULATOR</span>
                <h3>Simulate summons</h3>
              </div>
              <div class="sim-audio-wrap">
                <button type="button" class="btn btn-quiet btn-mini" id="sim-sound-toggle" title="Toggle audio chime">${state.simAudio !== false ? '🔊 Sound ON' : '🔇 Sound OFF'}</button>
                <button type="button" class="btn btn-quiet btn-mini" id="sim-reset-btn">Reset</button>
              </div>
            </div>
            <div class="sim-actions-row">
              <button type="button" class="btn btn-primary sim-btn" id="sim-multi-btn"><span class="btn-glyph">✦</span> Multi ${multiCount}x (${multiCost} ${escapeHtml(currencyLabel)})</button>
              <button type="button" class="btn btn-quiet sim-btn" id="sim-single-btn">Single (${singleCost} ${escapeHtml(currencyLabel)})</button>
              ${banner.summonType === 'stone' ? `<button type="button" class="btn btn-quiet sim-btn" id="sim-ticket-btn">Free Ticket 10x</button>` : ''}
            </div>
            <div class="sim-animation-stage" id="sim-stage">
              <div class="sim-stage-default" id="sim-stage-placeholder">
                <span class="pod-glyph">🛸</span>
                <p>Ready to summon on ${escapeHtml(banner.title)}. Launch a multi or single pull!</p>
              </div>
              <div class="sim-stage-active" id="sim-stage-active" hidden>
                <div class="sim-summon-tier" id="sim-tier-callout"></div>
                <div class="sim-cards-grid" id="sim-pulled-grid"></div>
              </div>
            </div>
            <div class="sim-ledger-summary" id="sim-ledger-summary">
              <div class="sim-stat"><span>${escapeHtml(currencyLabel.toUpperCase())} USED</span><b id="sim-stones-used">0 ${escapeHtml(currencyLabel)}</b></div>
              <div class="sim-stat"><span>SUMMONS</span><b id="sim-pull-count">0</b></div>
              <div class="sim-stat"><span>SSRs PULLED</span><b id="sim-ssr-count">0</b></div>
              <div class="sim-stat"><span>FEATURED PULLED</span><b id="sim-feat-count">0</b></div>
            </div>
            <div class="sim-save-row">
              <button type="button" class="btn btn-quiet" id="sim-add-to-box-btn">＋ Add pulled SSRs to Box</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  root.appendChild(backdrop);

  const onEsc = (e) => {
    if (e.key === 'Escape') close();
  };
  const close = () => {
    document.removeEventListener('keydown', onEsc);
    backdrop.remove();
  };

  document.addEventListener('keydown', onEsc);
  backdrop.querySelector('#summon-modal-close').addEventListener('click', close);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });

  // Wire modal calculator + simulator controls
  const dsSlider = backdrop.querySelector('#ds-budget-slider');
  const doubleRatesCheck = backdrop.querySelector('#calc-double-rates');
  const stepUpCheck = backdrop.querySelector('#calc-step-up');
  if (dsSlider) dsSlider.addEventListener('input', updateProbabilityCalculator);
  if (doubleRatesCheck) doubleRatesCheck.addEventListener('change', updateProbabilityCalculator);
  if (stepUpCheck) stepUpCheck.addEventListener('change', updateProbabilityCalculator);

  backdrop.querySelector('#sim-multi-btn')?.addEventListener('click', () => launchSimSummon('multi'));
  backdrop.querySelector('#sim-single-btn')?.addEventListener('click', () => launchSimSummon('single'));
  backdrop.querySelector('#sim-ticket-btn')?.addEventListener('click', () => launchSimSummon('ticket'));
  backdrop.querySelector('#sim-reset-btn')?.addEventListener('click', resetSimSummon);
  backdrop.querySelector('#sim-add-to-box-btn')?.addEventListener('click', addPulledSsrsToBox);

  const simAudioBtn = backdrop.querySelector('#sim-sound-toggle');
  if (simAudioBtn) {
    simAudioBtn.addEventListener('click', () => {
      state.simAudio = !state.simAudio;
      simAudioBtn.textContent = state.simAudio ? '🔊 Sound ON' : '🔇 Sound OFF';
      showToast(state.simAudio ? 'Summon chime audio enabled' : 'Summon audio muted', 'info');
    });
  }

  renderModalFeaturedPool(banner);
  updateProbabilityCalculator();
  updateSummonSimulatorSummary();
  ensureBannerCountdownTicker();

  if (!banner.detailLoaded && (banner.sourceId || banner.wikiPage)) {
    hydrateBannerDetailClient(banner).then(() => {
      if (!document.body.contains(backdrop)) return;
      const ratesEl = backdrop.querySelector('#modal-rates-summary');
      if (ratesEl) {
        const fPct = ((banner.featuredRate || 0.05) * 100).toFixed(1).replace(/\.0$/, '');
        const uPct = ((banner.unfeaturedRate || 0.05) * 100).toFixed(1).replace(/\.0$/, '');
        const totPct = (((banner.featuredRate || 0) + (banner.unfeaturedRate || 0)) * 100).toFixed(1).replace(/\.0$/, '');
        ratesEl.textContent = `${fPct}% Featured · ${uPct}% Unfeatured (${totPct}% SSR)`;
      }
      renderModalFeaturedPool(banner);
      updateProbabilityCalculator();
    }).catch(() => {});
  }
}

function renderModalFeaturedPool(activeBanner) {
  const poolGrid = document.getElementById('featured-pool-grid');
  const poolCountEl = document.getElementById('featured-pool-count');
  if (!poolGrid) return;

  poolGrid.innerHTML = '';
  const hasReal = Array.isArray(activeBanner.featuredUnits) && activeBanner.featuredUnits.length > 0;
  const units = hasReal
    ? activeBanner.featuredUnits
    : (activeBanner.detailLoaded || (!activeBanner.sourceId && !activeBanner.wikiPage) ? generateSampleFeaturedPool() : []);

  if (!units.length && !activeBanner.detailLoaded) {
    if (poolCountEl) poolCountEl.textContent = 'Syncing pool…';
    poolGrid.innerHTML = '<div style="grid-column:1/-1;padding:24px;text-align:center;color:var(--muted);font-size:12.5px">Loading official banner units &amp; drop rates…</div>';
    return;
  }

  if (poolCountEl) poolCountEl.textContent = `${units.length} units`;
  const fallbackUrl = escapeHtml(intelFallbackImg());

  units.forEach((u) => {
    const card = document.createElement('div');
    card.className = 'featured-unit-card';
    const aid = u.assetId || (u.id ? (String(u.id).length > 6 ? String(u.id).slice(0, -1) + '0' : String(u.id)) : '1027400');
    const imgUrl = u.imageURL || u.imageUrl || u.fallbackThumb || `https://cdn.dokkan.fyi/assets/en/character/thumb/card_${aid}_thumb/card_${aid}_thumb.png`;
    const unitFallback = u.fallbackThumb || fallbackUrl;

    card.innerHTML = `
      <div class="featured-unit-thumb">
        <img src="${escapeHtml(imgUrl)}" data-fallback-src="${escapeHtml(unitFallback)}" alt="${escapeHtml(u.name)}" loading="lazy">
      </div>
      <span class="featured-unit-type">${escapeHtml(u.type || ('ID ' + (u.id || aid)))}</span>
      <div class="featured-unit-title" title="${escapeHtml(u.title ? `${u.name} — ${u.title}` : u.name)}">${escapeHtml(u.name || 'Featured Character')}</div>
      <button type="button" class="featured-unit-add-btn" data-unit-id="${escapeHtml(u.id || '')}">＋ Add to Box</button>
    `;

    const imgEl = card.querySelector('img');
    if (imgEl) {
      imgEl.addEventListener('error', function () {
        const fb = imgEl.getAttribute('data-fallback-src');
        if (fb && imgEl.src !== fb) {
          imgEl.setAttribute('data-fallback-src', fallbackUrl);
          imgEl.src = fb;
        } else {
          imgEl.onerror = null;
          imgEl.src = fallbackUrl;
        }
      });
    }

    const addBtn = card.querySelector('.featured-unit-add-btn');
    if (addBtn) {
      addBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        addFeaturedUnitToBox(u);
      });
    }
    poolGrid.appendChild(card);
  });
}

function generateSampleFeaturedPool() {
  return [
    { id: '1027401', assetId: '1027400', name: 'Super Saiyan God Goku', type: 'LR PHY' },
    { id: '1022781', assetId: '1022780', name: 'Goku (Kaioken)', type: 'LR STR' },
    { id: '1024351', assetId: '1024350', name: 'Super Saiyan Goku & Vegeta', type: 'LR INT' },
    { id: '1019801', assetId: '1019800', name: 'Super Saiyan 4 Goku', type: 'LR AGL' },
    { id: '1020471', assetId: '1020470', name: 'Piccolo (Power Awakening)', type: 'UR TEQ' },
    { id: '1021931', assetId: '1021930', name: 'Ultimate Gohan', type: 'UR PHY' },
    { id: '1023771', assetId: '1023770', name: 'Gamma 1', type: 'UR STR' }
  ];
}

function addFeaturedUnitToBox(u) {
  const cardId = String(u.id || `feat-${Date.now()}`);
  if (!Array.isArray(state.box)) state.box = [];
  if (state.box.some((c) => String(c.id) === cardId)) {
    showToast(`${u.name} is already in your box!`, 'info');
    return;
  }
  const typeStr = u.type && /^(AGL|TEQ|INT|STR|PHY)$/i.test(u.type.split(' ').pop()) ? u.type.split(' ').pop().toUpperCase() : 'AGL';
  const rarityStr = u.type && /LR/i.test(u.type) ? 'LR' : 'UR';
  const aid = u.assetId || (/^[14]\d{5,7}$/.test(cardId) ? cardId.slice(0, -1) + '0' : cardId);
  const imgUrl = u.imageURL || u.imageUrl || u.fallbackThumb || `https://cdn.dokkan.fyi/assets/en/character/thumb/card_${aid}_thumb/card_${aid}_thumb.png`;
  const rawCard = {
    id: cardId,
    name: u.name || 'Featured Character',
    title: u.title || 'Featured Summon',
    type: typeStr,
    rarity: rarityStr,
    level: 1,
    maxLevel: rarityStr === 'LR' ? 150 : 120,
    sa: 1,
    maxSALevel: rarityStr === 'LR' ? 20 : 10,
    targetSA: rarityStr === 'LR' ? 20 : 10,
    imageURL: imgUrl,
    fallbackThumb: u.fallbackThumb || '',
    copies: 1
  };
  state.box.push(typeof typed === 'function' ? typed(rawCard) : rawCard);
  if (typeof save === 'function') save();
  if (typeof renderStats === 'function') renderStats();
  if (typeof renderBox === 'function') renderBox();
  showToast(`Added ${rawCard.name} to your Character Box!`, 'success');
}

// --------------------------------------------------------------------------
// PROBABILITY CALCULATOR (DETERMINISTIC BINOMIAL MATH)
// --------------------------------------------------------------------------

function updateProbabilityCalculator() {
  const slider = document.getElementById('ds-budget-slider');
  const dsDisplay = document.getElementById('ds-budget-display');
  const multisDisplay = document.getElementById('ds-multis-display');
  const doubleRates = document.getElementById('calc-double-rates')?.checked || false;
  const stepUp = document.getElementById('calc-step-up')?.checked || false;

  const ds = slider ? Number(slider.value) : 300;
  if (dsDisplay) dsDisplay.textContent = `${ds} DS`;

  let multis = Math.floor(ds / 50);
  if (stepUp) {
    const cycles = Math.floor(ds / 150);
    const rem = ds % 150;
    multis = cycles * 4 + Math.floor(rem / 50);
  }
  if (multisDisplay) multisDisplay.textContent = `(${multis} multi-summons · ${multis * 10} pulls)`;

  const banner = state.selectedBanner || {};
  const featuredPoolCount = (banner.featuredUnits && banner.featuredUnits.length) || banner.featuredCount || 7;
  const baseFeatRate = banner.featuredRate !== undefined ? banner.featuredRate : 0.05;
  const baseGssrRate = banner.gssrFeaturedRate !== undefined ? banner.gssrFeaturedRate : baseFeatRate;

  const pAnyFeat1To9 = doubleRates ? 0.10 : baseFeatRate;
  const pAnyFeat10 = doubleRates ? 0.10 : (banner.hasGssrTenthSlot ? baseGssrRate : baseFeatRate);
  const featRateSlots1To9 = featuredPoolCount > 0 ? pAnyFeat1To9 / featuredPoolCount : 0;
  const featRateSlot10 = featuredPoolCount > 0 ? pAnyFeat10 / featuredPoolCount : 0;

  const pFailSlots1To9 = Math.pow(1 - featRateSlots1To9, 9 * multis);
  const pFailSlot10 = Math.pow(1 - featRateSlot10, multis);
  const pFailTotal = pFailSlots1To9 * pFailSlot10;
  const pSuccessTarget = Math.max(0, Math.min(0.999, 1 - pFailTotal));

  const pFailAny = Math.pow(1 - pAnyFeat1To9, 9 * multis) * Math.pow(1 - pAnyFeat10, multis);
  const pSuccessAny = Math.max(0, Math.min(0.999, 1 - pFailAny));

  const pullsPerMulti = 9 * featRateSlots1To9 + featRateSlot10;
  const expectedMultis = pullsPerMulti > 0 ? 1 / pullsPerMulti : 0;
  const expectedDs = expectedMultis > 0 ? Math.round(expectedMultis * (stepUp ? 37.5 : 50)) : 0;

  const targetOddsEl = document.getElementById('odds-target-val');
  const anyOddsEl = document.getElementById('odds-any-featured');
  const expectedDsEl = document.getElementById('odds-expected-ds');

  if (targetOddsEl) targetOddsEl.textContent = `${(pSuccessTarget * 100).toFixed(1)}%`;
  if (anyOddsEl) anyOddsEl.textContent = `${(pSuccessAny * 100).toFixed(1)}%`;
  if (expectedDsEl) expectedDsEl.textContent = expectedDs > 0 ? `~${expectedDs} DS` : 'N/A';
}

// --------------------------------------------------------------------------
// SUMMON SIMULATOR
// --------------------------------------------------------------------------

function launchSimSummon(type = 'multi') {
  const banner = state.selectedBanner || { featuredUnits: generateSampleFeaturedPool() };
  const featured = banner.featuredUnits && banner.featuredUnits.length ? banner.featuredUnits : generateSampleFeaturedPool();
  const count = type === 'single' ? 1 : (Number(banner.multiItemsCount) > 0 ? Number(banner.multiItemsCount) : 10);
  const singleCost = Number.isFinite(Number(banner.costPerSingle)) ? Number(banner.costPerSingle) : 5;
  const multiCost = Number.isFinite(Number(banner.costPerMulti)) ? Number(banner.costPerMulti) : 50;
  const cost = type === 'single' ? singleCost : type === 'ticket' ? 0 : multiCost;

  if (!state.summonSession) state.summonSession = { stones: 0, currencyLabel: banner.currencyLabel || 'DS', pulls: 0, ssrs: 0, featured: 0, lastPulled: [] };
  state.summonSession.stones += cost;
  state.summonSession.pulls += count;

  const featRate = banner.featuredRate !== undefined ? banner.featuredRate : 0.05;
  const totalSsrRate = Math.min(1, featRate + (banner.unfeaturedRate !== undefined ? banner.unfeaturedRate : 0.05));
  const gssrFeatRate = banner.gssrFeaturedRate !== undefined ? banner.gssrFeaturedRate : featRate;
  const srCutoff = totalSsrRate + (banner.srRate !== undefined ? banner.srRate : 0.60);

  const pulled = [];
  let gotFeatured = false;
  let gotLr = false;

  for (let i = 0; i < count; i++) {
    const isSlot10 = count >= 10 && i === count - 1 && banner.hasGssrTenthSlot !== false && banner.summonType !== 'friend';
    const roll = Math.random();
    let card = null;

    if (isSlot10 || roll < totalSsrRate) {
      if ((isSlot10 ? Math.random() < gssrFeatRate : roll < featRate) && featured.length) {
        const chosen = featured[Math.floor(Math.random() * featured.length)];
        const cid = String(chosen.id || '');
        const aid = chosen.assetId || (/^[14]\d{5,7}$/.test(cid) ? cid.slice(0, -1) + '0' : '1027400');
        card = {
          id: cid || ('feat-' + aid),
          name: chosen.name,
          rarity: (chosen.type && /LR/i.test(chosen.type)) || /LR/i.test(chosen.name || '') ? 'LR' : 'SSR',
          isFeatured: true,
          type: chosen.type || 'UR AGL',
          assetId: aid,
          imageURL: chosen.imageURL || chosen.imageUrl || chosen.fallbackThumb || `https://cdn.dokkan.fyi/assets/en/character/thumb/card_${aid}_thumb/card_${aid}_thumb.png`,
          fallbackThumb: chosen.fallbackThumb || ''
        };
        gotFeatured = true;
        if (card.rarity === 'LR') gotLr = true;
      } else {
        card = {
          id: '1004381',
          name: 'General Pool SSR',
          rarity: 'SSR',
          isFeatured: false,
          type: 'SSR INT',
          assetId: '1004380',
          imageURL: 'https://cdn.dokkan.fyi/assets/en/character/thumb/card_1004380_thumb/card_1004380_thumb.png'
        };
      }
      state.summonSession.ssrs++;
      if (card.isFeatured) state.summonSession.featured++;
    } else if (roll < srCutoff) {
      card = { name: 'SR Warrior', rarity: 'SR', isFeatured: false, type: 'SR TEQ', assetId: '1001400', imageURL: 'https://cdn.dokkan.fyi/assets/en/character/thumb/card_1001400_thumb/card_1001400_thumb.png' };
    } else {
      card = { name: 'Rare Fighter', rarity: 'R', isFeatured: false, type: 'R STR', assetId: '1000010', imageURL: 'https://cdn.dokkan.fyi/assets/en/character/thumb/card_1000010_thumb/card_1000010_thumb.png' };
    }
    pulled.push(card);
  }

  let tier = 'standard';
  let tierText = 'Space Pods · Standard Animation';
  if (gotLr) {
    tier = 'vegito';
    tierText = '✦ VEGITO BLUE! Guaranteed LR Summon Animation! ✦';
  } else if (gotFeatured) {
    tier = 'god';
    tierText = '★ Super Saiyan God! Featured SSR! ★';
  } else if (pulled.some((p) => p.rarity === 'SSR')) {
    tier = 'ssj3';
    tierText = '⚡ Super Saiyan 3! SSR Confirmed! ⚡';
  }

  playSummonChime(tier);
  renderSimStage(pulled, tier, tierText);
  updateSummonSimulatorSummary();
}

function renderSimStage(cards, tier, tierText) {
  const placeholder = document.getElementById('sim-stage-placeholder');
  const activeStage = document.getElementById('sim-stage-active');
  const tierCallout = document.getElementById('sim-tier-callout');
  const grid = document.getElementById('sim-pulled-grid');

  if (placeholder) placeholder.hidden = true;
  if (activeStage) activeStage.hidden = false;

  if (tierCallout) {
    tierCallout.className = `sim-summon-tier tier-${tier}`;
    tierCallout.textContent = tierText;
  }

  if (grid) {
    grid.innerHTML = '';
    const fallbackUrl = escapeHtml(intelFallbackImg());
    cards.forEach((c) => {
      const cardEl = document.createElement('div');
      const isLr = c.rarity === 'LR';
      const isSsr = c.rarity === 'SSR';
      cardEl.className = `sim-pulled-card ${isLr ? 'rarity-lr' : isSsr ? 'rarity-ssr' : ''}`;
      const imgUrl = c.imageURL || `https://cdn.dokkan.fyi/assets/en/character/thumb/card_${c.assetId}_thumb/card_${c.assetId}_thumb.png`;

      cardEl.innerHTML = `
        <div class="sim-pulled-thumb">
          <img src="${escapeHtml(imgUrl)}" data-fallback-src="${escapeHtml(c.fallbackThumb || fallbackUrl)}" alt="${escapeHtml(c.name)}" loading="lazy">
        </div>
        <div class="sim-card-name" title="${escapeHtml(c.name)}">${escapeHtml(c.name)}</div>
        <div class="sim-card-rarity" style="color:${isLr ? '#ffd86b' : isSsr ? '#ffb948' : '#8fa0be'}">${escapeHtml(c.rarity)}</div>
      `;
      const imgEl = cardEl.querySelector('img');
      if (imgEl) {
        imgEl.addEventListener('error', function () {
          const fb = imgEl.getAttribute('data-fallback-src');
          if (fb && imgEl.src !== fb) {
            imgEl.setAttribute('data-fallback-src', fallbackUrl);
            imgEl.src = fb;
          } else {
            imgEl.onerror = null;
            imgEl.src = fallbackUrl;
          }
        });
      }
      grid.appendChild(cardEl);
    });
  }

  state.summonSession.lastPulled = cards;
}

function updateSummonSimulatorSummary() {
  const stonesEl = document.getElementById('sim-stones-used');
  const pullCountEl = document.getElementById('sim-pull-count');
  const ssrCountEl = document.getElementById('sim-ssr-count');
  const featCountEl = document.getElementById('sim-feat-count');
  const unitLbl = (state.summonSession && state.summonSession.currencyLabel) || 'DS';

  if (stonesEl) stonesEl.textContent = `${state.summonSession.stones} ${unitLbl}`;
  if (pullCountEl) pullCountEl.textContent = String(state.summonSession.pulls);
  if (ssrCountEl) ssrCountEl.textContent = String(state.summonSession.ssrs);
  if (featCountEl) featCountEl.textContent = String(state.summonSession.featured);
}

function resetSimSummon() {
  const bId = state.selectedBanner && state.selectedBanner.id;
  const cLbl = (state.selectedBanner && state.selectedBanner.currencyLabel) || 'DS';
  state.summonSession = { bannerId: bId, stones: 0, currencyLabel: cLbl, pulls: 0, ssrs: 0, featured: 0, lastPulled: [] };
  const placeholder = document.getElementById('sim-stage-placeholder');
  const activeStage = document.getElementById('sim-stage-active');
  if (placeholder) placeholder.hidden = false;
  if (activeStage) activeStage.hidden = true;
  updateSummonSimulatorSummary();
  showToast('Summon simulator session reset.', 'info');
}

function addPulledSsrsToBox() {
  const cards = state.summonSession.lastPulled || [];
  const ssrs = cards.filter((c) => c.rarity === 'SSR' || c.rarity === 'LR');
  if (!ssrs.length) {
    showToast('No SSRs or LRs in your last summon to add.', 'info');
    return;
  }
  if (!Array.isArray(state.box)) state.box = [];
  let addedCount = 0;
  ssrs.forEach((c) => {
    const cardId = String(c.id || `pulled-${Date.now()}-${Math.floor(Math.random() * 1000)}`);
    const typeStr = c.type && /^(AGL|TEQ|INT|STR|PHY)$/i.test(c.type.split(' ').pop()) ? c.type.split(' ').pop().toUpperCase() : 'AGL';
    const rawCard = {
      id: cardId,
      name: c.name,
      title: c.isFeatured ? 'Featured Pull' : 'Summon Simulator Pull',
      type: typeStr,
      rarity: c.rarity,
      level: 1,
      maxLevel: c.rarity === 'LR' ? 150 : 120,
      sa: 1,
      maxSALevel: c.rarity === 'LR' ? 20 : 10,
      targetSA: c.rarity === 'LR' ? 20 : 10,
      imageURL: c.imageURL || c.fallbackThumb || `https://cdn.dokkan.fyi/assets/en/character/thumb/card_${c.assetId}_thumb/card_${c.assetId}_thumb.png`,
      fallbackThumb: c.fallbackThumb || '',
      copies: 1
    };
    state.box.push(typeof typed === 'function' ? typed(rawCard) : rawCard);
    addedCount++;
  });
  if (typeof save === 'function') save();
  if (typeof renderStats === 'function') renderStats();
  if (typeof renderBox === 'function') renderBox();
  showToast(`Added ${addedCount} pulled unit(s) straight to your Character Box!`, 'success');
}

// --------------------------------------------------------------------------
// NEWS & SCHEDULE VIEW
// --------------------------------------------------------------------------

function renderNewsView() {
  const intel = state.intelData || {};
  const schedule = Array.isArray(intel.schedule) ? intel.schedule : [];
  const news = Array.isArray(intel.news) ? intel.news : [];
  const activeRegionLabel = (state.region || 'global').toUpperCase();

  const scheduleGrid = document.getElementById('schedule-cards-grid');
  if (scheduleGrid) {
    scheduleGrid.innerHTML = '';
    const items = schedule.length ? schedule : generateSampleSchedule();
    items.forEach((item) => {
      const card = document.createElement('div');
      card.className = 'schedule-card';
      const timerLabel = item.timer || (item.endsAt
        ? formatIntelCountdown(item.endsAt, 'Active')
        : item.startsAt
          ? 'Drops ' + formatIntelCountdown(item.startsAt, 'Soon')
          : 'Campaign');
      const isActive = item.active || /active|now|left/i.test(timerLabel);

      card.innerHTML = `
        <div class="schedule-top">
          <span class="schedule-timer ${isActive ? 'active-now' : ''}">${escapeHtml(timerLabel)}</span>
          <span class="badge-pill">${escapeHtml((item.region || activeRegionLabel).toUpperCase())}</span>
        </div>
        <h3 class="schedule-title">${escapeHtml(item.title)}</h3>
        <p class="schedule-sub">${escapeHtml(item.description || item.sourceName || 'Campaign event and upcoming release schedule.')}</p>
        ${item.sourceUrl ? `<a href="${escapeHtml(item.sourceUrl)}" target="_blank" rel="noopener noreferrer" style="margin-top:8px;font-size:11.5px;color:#63a8ff;text-decoration:none">Open source ↗</a>` : ''}
      `;
      scheduleGrid.appendChild(card);
    });
  }

  const newsFeed = document.getElementById('news-feed-list');
  if (newsFeed) {
    newsFeed.innerHTML = '';
    const newsItems = news.length ? news : generateSampleNews();
    newsItems.forEach((n) => {
      const card = document.createElement('div');
      card.className = 'news-card-item';
      const tag = (n.tag || n.kind || 'UPDATE').toUpperCase();
      const dateStr = n.date || (n.publishedAt ? new Date(n.publishedAt).toLocaleDateString() : (n.sourceName || 'Recent'));
      card.innerHTML = `
        <div class="news-header-line">
          <span class="news-tag">${escapeHtml(tag)}</span>
          <span class="news-date">${escapeHtml(dateStr)}</span>
        </div>
        <h3 class="news-card-title">${escapeHtml(n.title)}</h3>
        <p class="news-card-body">${escapeHtml(n.body || n.summary || n.description || 'Official game maintenance and data download announcement.')}</p>
        ${n.sourceUrl ? `<a href="${escapeHtml(n.sourceUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin-top:8px;font-size:11.5px;color:#ffd86b;text-decoration:none">Read announcement ↗</a>` : ''}
      `;
      newsFeed.appendChild(card);
    });
  }

  const sourceBadge = document.getElementById('sync-active-source-badge');
  const timeBadge = document.getElementById('sync-last-time-badge');
  const oracleBadge = document.getElementById('sync-oracle-status-badge');

  if (sourceBadge) sourceBadge.textContent = intel.source && intel.source !== 'offline-empty' ? intel.source : 'Web Fallback Ready';
  if (timeBadge) timeBadge.textContent = intel.lastUpdated ? new Date(intel.lastUpdated).toLocaleTimeString() : 'Not synced yet';
  if (oracleBadge) {
    oracleBadge.textContent = state.oracleFeedUrl ? 'Configured (' + state.oracleFeedUrl.replace(/^https?:\/\//, '').split(':')[0] + ')' : 'Not configured (using Web)';
  }
}

function generateSampleSchedule() {
  return [
    { title: 'Click "Update Intel" to scan live campaigns', timer: 'Ready', description: 'Fetches live campaign end timers, upcoming banners, and new card DDL schedule from Oracle Cloud or Web.' }
  ];
}

function generateSampleNews() {
  return [
    { title: 'Live Bulletin Ready', tag: 'SYNC', date: 'Click Update Intel', body: 'Press "Update Intel" in the topbar or "Refresh news" above to load the latest announcements and data downloads.' }
  ];
}

// --------------------------------------------------------------------------
// ORACLE CLOUD & WEB SYNC CONFIGURATION MODAL
// --------------------------------------------------------------------------

function openOracleConfigModal() {
  const root = document.getElementById('modal-root');
  if (!root) return;

  const currentUrl = state.oracleFeedUrl || '';
  const currentToken = state.oracleFeedToken || '';
  const currentSource = state.intelSyncSource || 'auto';

  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="oracle-modal-box" role="dialog" aria-labelledby="oracle-modal-title">
      <div class="oracle-modal-head">
        <h2 id="oracle-modal-title">☁ Oracle Cloud &amp; Web Sync</h2>
        <button type="button" class="icon-btn" id="oracle-modal-close" aria-label="Close">×</button>
      </div>
      <p style="font-size:13px;color:var(--muted);line-height:1.5;margin:0 0 16px">
        Configure your self-hosted Oracle Cloud Compute instance for live Dokkan web scans, or use the instant Web Fallback.
      </p>

      <div class="oracle-field-group">
        <label for="oracle-server-url">ORACLE CLOUD FEED SERVER URL</label>
        <input type="url" id="oracle-server-url" placeholder="http://129.153.xx.xx:43880" value="${escapeHtml(currentUrl)}">
        <div class="oracle-help-text">Leave blank if you prefer updating directly via the built-in Web Fallback.</div>
      </div>

      <div class="oracle-field-group">
        <label for="oracle-server-token">API SECURITY TOKEN (OPTIONAL)</label>
        <input type="password" id="oracle-server-token" placeholder="Optional pre-shared secret token" value="${escapeHtml(currentToken)}">
      </div>

      <div class="oracle-field-group">
        <label for="oracle-sync-mode">PREFERRED UPDATE SOURCE</label>
        <select id="oracle-sync-mode">
          <option value="auto" ${currentSource === 'auto' ? 'selected' : ''}>Auto (Oracle Cloud with Web Fallback)</option>
          <option value="web" ${currentSource === 'web' ? 'selected' : ''}>Web Fallback Only (Direct / Web Proxy / Wiki API)</option>
          <option value="oracle" ${currentSource === 'oracle' ? 'selected' : ''}>Oracle Cloud Server Only</option>
        </select>
      </div>

      <div id="oracle-ping-container"></div>

      <div class="oracle-modal-actions">
        <button type="button" class="btn btn-quiet" id="oracle-test-btn">Test connection</button>
        <button type="button" class="btn btn-primary" id="oracle-save-btn">Save &amp; Sync Now</button>
      </div>
    </div>
  `;

  root.appendChild(modal);

  const close = () => {
    modal.remove();
  };

  modal.querySelector('#oracle-modal-close').addEventListener('click', close);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });

  const testBtn = modal.querySelector('#oracle-test-btn');
  const saveBtn = modal.querySelector('#oracle-save-btn');
  const pingContainer = modal.querySelector('#oracle-ping-container');

  testBtn.addEventListener('click', async () => {
    const url = modal.querySelector('#oracle-server-url').value.trim();
    if (!url) {
      pingContainer.innerHTML = '<div class="oracle-ping-result success">✓ Web Fallback is always active and ready.</div>';
      return;
    }
    pingContainer.innerHTML = '<div style="font-size:12px;color:var(--muted);padding:8px">Pinging server…</div>';
    try {
      const start = performance.now();
      const testUrl = `${url.replace(/\/+$/, '')}/api/intel/health`;
      const res = await createTimeoutFetch(testUrl, {}, 4000);
      const elapsed = Math.round(performance.now() - start);
      if (res.ok) {
        pingContainer.innerHTML = `<div class="oracle-ping-result success">✓ Online (${elapsed}ms) — Oracle Feed server reachable!</div>`;
      } else {
        pingContainer.innerHTML = `<div class="oracle-ping-result fail">⚠ Server replied with HTTP ${res.status}. Check firewall/port.</div>`;
      }
    } catch (e) {
      pingContainer.innerHTML = `<div class="oracle-ping-result fail">✕ Connection timed out. Make sure port 43880 is open in Oracle Cloud ingress rules.</div>`;
    }
  });

  saveBtn.addEventListener('click', async () => {
    const url = modal.querySelector('#oracle-server-url').value.trim();
    const token = modal.querySelector('#oracle-server-token').value.trim();
    const mode = modal.querySelector('#oracle-sync-mode').value;

    state.oracleFeedUrl = url;
    state.oracleFeedToken = token;
    state.intelSyncSource = mode;
    if (typeof save === 'function') save();

    close();
    showToast('Saved sync configuration. Checking for live updates…', 'info');
    await syncLiveIntel({ force: true, silent: false });
  });
}

// --------------------------------------------------------------------------
// EVENT LISTENERS & SETUP
// --------------------------------------------------------------------------

function wireLiveIntelEvents() {
  const bindClick = function (id, handler) {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', handler);
  };

  bindClick('intel-update-btn', function () { syncLiveIntel({ force: true }); });
  bindClick('region-switch', toggleRegion);
  bindClick('oracle-config-open', openOracleConfigModal);
  bindClick('sync-open-config-btn', openOracleConfigModal);

  const eventsCatPills = document.getElementById('events-category-pills');
  if (eventsCatPills) {
    eventsCatPills.addEventListener('click', (e) => {
      const chip = e.target.closest('.filter-chip');
      if (!chip) return;
      eventsCatPills.querySelectorAll('.filter-chip').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      currentEventCategory = chip.getAttribute('data-event-cat') || 'all';
      renderEventsView();
    });
  }

  const eventsSearch = document.getElementById('events-search');
  if (eventsSearch) {
    eventsSearch.addEventListener('input', (e) => {
      currentEventSearch = e.target.value.trim();
      renderEventsView();
    });
  }

  bindClick('events-force-refresh', function () { syncLiveIntel({ force: true }); });
  bindClick('events-empty-trigger', function () { syncLiveIntel({ force: true }); });
  bindClick('banners-force-refresh', function () { syncLiveIntel({ force: true }); });
  bindClick('banners-empty-refresh-btn', function () { syncLiveIntel({ force: true }); });
  bindClick('news-force-refresh', function () { syncLiveIntel({ force: true }); });

  const bannersCatTabs = document.getElementById('banners-category-tabs');
  if (bannersCatTabs) {
    bannersCatTabs.addEventListener('click', (e) => {
      const tab = e.target.closest('.summon-tab-btn');
      if (!tab) return;
      state.bannerFilterCategory = Number(tab.getAttribute('data-banner-cat') || 1);
      renderBannersView();
    });
  }

  const bannersSearch = document.getElementById('banners-search');
  if (bannersSearch) {
    bannersSearch.addEventListener('input', (e) => {
      state.bannerSearchQuery = e.target.value;
      renderBannersView();
    });
  }

  const toggleActiveOnly = function (e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    state.bannerActiveOnly = !(state.bannerActiveOnly !== false);
    renderBannersView();
  };

  const activeOnlyWrap = document.getElementById('banners-active-only-wrap');
  const bannersActiveSwitch = document.getElementById('banners-active-only');

  if (activeOnlyWrap) {
    activeOnlyWrap.addEventListener('click', toggleActiveOnly);
    activeOnlyWrap.addEventListener('keydown', (e) => {
      if (e.key === ' ' || e.key === 'Enter') {
        toggleActiveOnly(e);
      }
    });
  } else if (bannersActiveSwitch) {
    bannersActiveSwitch.addEventListener('click', toggleActiveOnly);
  }
  if (bannersActiveSwitch && activeOnlyWrap) {
    bannersActiveSwitch.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleActiveOnly(e);
    });
  }

  bindClick('banners-show-all-btn', function () {
    state.bannerActiveOnly = false;
    state.bannerSearchQuery = '';
    renderBannersView();
  });
}
