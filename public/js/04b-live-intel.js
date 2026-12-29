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
    toast(msg, kind === 'error' ? 'error' : kind === 'info' ? 'amber' : 'ok');
  }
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

// Each region keeps its own cache. The un-suffixed key is the older single cache, still read.
function loadCachedIntel(region) {
  for (const key of [`${INTEL_CACHE_KEY}:${region}`, INTEL_CACHE_KEY]) {
    try {
      const parsed = JSON.parse(localStorage.getItem(key) || 'null');
      if (intelFeedHasContent(parsed) && (parsed.activeRegion || 'global') === region) return parsed;
    } catch {
      // Unreadable cache entry: try the next one
    }
  }
  return null;
}

function saveCachedIntel(data) {
  try {
    localStorage.setItem(`${INTEL_CACHE_KEY}:${data.activeRegion}`, JSON.stringify(data));
  } catch {
    showToast('Updated, but there was no room to keep it for next time.', 'info');
  }
}

function emptyIntel(region) {
  return { events: [], banners: [], news: [], schedule: [], lastUpdated: null, activeRegion: region, source: '' };
}

function intelFeedHasContent(feed) {
  return Boolean(feed && ['events', 'banners', 'schedule', 'news'].some((k) => Array.isArray(feed[k]) && feed[k].length));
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

  state.intelData = loadCachedIntel(state.region) || emptyIntel(state.region);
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
let intelSyncError = '';

// One line for the status text beside the update button and on every Intel page.
function renderIntelStatus() {
  const data = state.intelData || {};
  const when = data.lastUpdated ? new Date(data.lastUpdated).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
  const text = intelSyncInFlight ? 'Checking sources…'
    : intelSyncError ? intelSyncError + (when ? ' Showing data from ' + when + '.' : '')
    : when ? 'Updated ' + when + ' from ' + (data.source || 'web') : 'Not updated yet';
  document.querySelectorAll('[data-intel-status]').forEach((el) => {
    el.textContent = text;
    el.classList.toggle('is-error', Boolean(intelSyncError) && !intelSyncInFlight);
  });
}

async function syncLiveIntel({ force = true, silent = false } = {}) {
  if (intelSyncInFlight) return false;
  intelSyncInFlight = true;
  intelSyncError = '';

  const updateBtn = document.getElementById('intel-update-btn');
  const btnLabel = document.getElementById('intel-btn-label');
  const setSpinning = function (on) {
    if (updateBtn) updateBtn.classList.toggle('syncing', !!on);
    if (updateBtn) updateBtn.disabled = !!on;
    if (btnLabel) btnLabel.textContent = on ? 'Updating…' : 'Update';
    ['events-empty-trigger', 'banners-empty-refresh-btn'].forEach(function (id) {
      var b = document.getElementById(id);
      if (b) b.disabled = !!on;
    });
  };
  setSpinning(true);
  renderIntelStatus();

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
          if (intelFeedHasContent(unwrapped)) {
            feedResult = unwrapped;
            activeSourceName = 'your feed server';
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
          if (intelFeedHasContent(unwrapped)) {
            feedResult = unwrapped;
            activeSourceName = 'DokkanDB and Dokkan Wiki';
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
            if (intelFeedHasContent(unwrapped)) {
              feedResult = unwrapped;
              activeSourceName = 'the local helper';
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
        const direct = await fetchClientSideWikiIntel(region, localCompanionBase);
        if (intelFeedHasContent(direct)) {
          feedResult = direct;
          activeSourceName = 'DokkanDB and Dokkan Wiki';
        }
      } catch {
        // Client-side direct fetch failed
      }
    }

    if (feedResult) {
      await labelEventKinds(feedResult.events || []).catch(() => {}); // a missing label is not worth failing the update
      feedResult.source = activeSourceName;
      feedResult.activeRegion = region;
      feedResult.lastUpdated = new Date().toISOString();
      state.intelData = feedResult;
      state.selectedEvent = null;
      state.selectedBanner = null;
      saveCachedIntel(feedResult);

      renderIntelViews();

      if (!silent) {
        showToast(
          `Updated ${region === 'jp' ? 'Japan' : 'Global'}: ${feedResult.events?.length || 0} events, ${feedResult.banners?.length || 0} banners.`,
          'success'
        );
      }
      return true;
    } else {
      intelSyncError = preferredSource === 'oracle'
        ? (state.oracleFeedUrl ? 'Your feed server did not answer.' : 'No feed server address is set.')
        : 'None of the sources answered.';
      if (!silent) showToast(intelSyncError + ' Nothing was changed. Check your connection, then update again.', 'error');
      return false;
    }
  } catch (err) {
    intelSyncError = 'The update stopped: ' + (err && err.message ? err.message : 'network error') + '.';
    if (!silent) showToast(intelSyncError, 'error');
    return false;
  } finally {
    intelSyncInFlight = false;
    setSpinning(false);
    renderIntelStatus();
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
  return 'other';
}

// Most titles do not say what kind of event they are, so ask the wiki which category pages each one is filed under.
async function labelEventKinds(events) {
  // 'story' is what older versions saved for every event they could not name, so real story events are 'tale'.
  const kinds = [['eza', /extreme z/i], ['challenge', /challenge|red zone|magnificent|battle road/i], ['dokkan', /^dokkan event/i],
    ['strike', /strike event/i], ['growth', /weekly event|growth|training event/i], ['tale', /story event/i]];
  const unknown = events.filter((e) => e.wikiPage && (!e.category || e.category === 'other' || e.category === 'story'));
  const name = (t) => String(t).replace(/_/g, ' ');
  for (let i = 0; i < unknown.length; i += 50) {
    const batch = unknown.slice(i, i + 50);
    const url = 'https://dbz-dokkanbattle.fandom.com/api.php?action=query&prop=categories&cllimit=max&redirects=1&format=json&origin=*&titles=' +
      batch.map((e) => encodeURIComponent(name(e.wikiPage))).join('%7C');
    const res = await createTimeoutFetch(url, {}, 8000);
    if (!res.ok) return;
    const query = (await res.json()).query || {};
    const moved = {};
    (query.normalized || []).concat(query.redirects || []).forEach((m) => { moved[m.from] = m.to; });
    const byTitle = {};
    Object.values(query.pages || {}).forEach((p) => { byTitle[p.title] = (p.categories || []).map((c) => c.title.replace(/^Category:/, '')); });
    batch.forEach((e) => {
      let title = name(e.wikiPage);
      for (let hop = 0; moved[title] && hop < 3; hop++) title = moved[title];
      const hit = kinds.find(([, re]) => (byTitle[title] || []).some((c) => re.test(c)));
      if (hit) e.category = hit[0];
    });
  }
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

  const feed = {
    events: events.slice(0, 36),
    banners: banners.slice(0, 80),
    news: news.slice(0, 15),
    schedule: schedule.slice(0, 20),
    sourcesStatus: {
      dokkandb: { status: ddbSummons.length ? 'ok' : 'unavailable', count: ddbSummons.length },
      wiki: { status: frontHtml ? 'ok' : 'unavailable', count: events.length }
    }
  };

  // Hydrate top 2 banners & top 2 events in background without blocking feed return
  const topEvents = events.filter(function (e) { return e.category === 'challenge' || e.category === 'eza'; }).slice(0, 2);
  const topBanners = banners.filter(function (b) { return b.status !== 'ended'; }).slice(0, 3);
  Promise.allSettled([
    ...topEvents.map(function (ev) { return hydrateEventDetailClient(ev); }),
    ...topBanners.map(function (b) { return hydrateBannerDetailClient(b); })
  ]).then(function () {
    if (state.intelData === feed) saveCachedIntel(feed);
    if (state.view === 'events') renderEventsView();
    if (state.view === 'banners') renderBannersView();
  }).catch(function () {});

  return feed;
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

function regionName(region) {
  return region === 'jp' ? 'Japan' : 'Global';
}

function updateIntelBadges() {
  const intel = state.intelData || {};
  const setCount = (id, n) => {
    const el = document.getElementById(id);
    if (el) el.textContent = n > 0 ? String(n) : '';
  };
  setCount('nav-events-badge', (intel.events || []).filter(isEventActiveNow).length);
  setCount('nav-banners-badge', (intel.banners || []).filter(isBannerActiveNow).length);
  setCount('nav-news-badge', (intel.news?.length || 0) + (intel.schedule?.length || 0));
  document.querySelectorAll('[data-region]').forEach((btn) => {
    const on = btn.getAttribute('data-region') === (state.region || 'global');
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}

function renderIntelViews() {
  renderEndingSoon();
  updateIntelBadges();
  renderIntelStatus();
  if (state.view === 'events') renderEventsView();
  if (state.view === 'banners') renderBannersView();
  if (state.view === 'news') renderNewsView();
}

function intelLink(url, label, cls) {
  if (!/^https?:\/\//i.test(String(url || ''))) return '';
  return `<a class="${cls || 'text-btn'}" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)} ${icon('external-link')}</a>`;
}

function setRegion(region) {
  const next = region === 'jp' ? 'jp' : 'global';
  if (next === state.region || intelSyncInFlight) return;
  state.region = next;
  state.selectedEvent = null;
  state.selectedBanner = null;
  intelSyncError = '';
  state.intelData = loadCachedIntel(next) || emptyIntel(next);
  save();
  renderIntelViews();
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

const EVENT_KINDS = { challenge: 'Challenge', eza: 'Extreme Z-Battle', dokkan: 'Dokkan Event', strike: 'Strike', growth: 'Training', tale: 'Story' };

const endMs = (x) => (x.endAt ? new Date(x.endAt).getTime() : Infinity);
const startsLater = (x) => Boolean(x.startAt) && new Date(x.startAt).getTime() > Date.now();

// The art comes in several shapes, so the whole picture is shown over a blurred copy of itself instead of being cropped.
function eventArt(url, iconName) {
  if (!url) return `<span class="event-art">${icon(iconName)}</span>`;
  const big = url.replace(/\/scale-to-width-down\/\d+/, '/scale-to-width-down/640');
  const img = (cls) => `<img class="${cls}" src="${escapeHtml(big)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`;
  return `<span class="event-art">${icon(iconName)}${img('event-art-back')}${img('event-art-front')}</span>`;
}

function endsSoonClass(x) {
  return !startsLater(x) && endMs(x) - Date.now() < 86400000 ? ' is-soon' : '';
}

// Box page: what runs out first, from the last update. Nothing is fetched for this.
function renderEndingSoon() {
  const strip = document.getElementById('ending-soon');
  if (!strip) return;
  const open = (x) => x.imageUrl && !startsLater(x) && endMs(x) > Date.now() && endMs(x) - Date.now() < 14 * 86400000;
  const soonest = (list, kind) => (list || []).filter(open).sort((a, b) => endMs(a) - endMs(b)).slice(0, 4).map((x) => ({ x, kind }));
  const events = soonest(state.intelData?.events, 'events');
  const banners = soonest(state.intelData?.banners, 'banners');
  const items = events.slice(0, Math.max(2, 4 - banners.length)).concat(banners).slice(0, 4);
  strip.hidden = !items.length;
  const grid = strip.querySelector('.ending-grid');
  grid.innerHTML = '';
  items.forEach(({ x, kind }) => {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'event-tile' + endsSoonClass(x);
    tile.innerHTML = `${eventArt(x.imageUrl, kind)}<span class="event-tile-body"><b>${escapeHtml(x.title)}</b><span class="event-time tabular">${escapeHtml(formatIntelCountdown(x.endAt, ''))}</span></span>`;
    tile.addEventListener('click', () => {
      setView(kind);
      if (kind === 'events') selectEvent(x); else openBannerSimulatorModal(x);
    });
    grid.appendChild(tile);
  });
}

function eventTimeText(ev) {
  if (ev.startAt && new Date(ev.startAt).getTime() > Date.now()) {
    return 'Starts in ' + formatIntelCountdown(ev.startAt, '').replace(' left', '');
  }
  if (ev.endAt) return formatIntelCountdown(ev.endAt, 'Open');
  return ev.status === 'upcoming' ? 'Upcoming' : ev.status === 'ended' ? 'Ended' : 'No end date';
}

function renderEventsView() {
  const allEvents = Array.isArray(state.intelData?.events) ? state.intelData.events : [];
  const query = currentEventSearch.toLowerCase();
  const filtered = allEvents.filter((ev) => {
    if (currentEventCategory !== 'all' && ev.category !== currentEventCategory) return false;
    return !query || `${ev.title || ''} ${ev.summary || ev.description || ''}`.toLowerCase().includes(query);
  }).sort((a, b) => Number(isEventActiveNow(b)) - Number(isEventActiveNow(a)) || (endMs(a) === endMs(b) ? 0 : endMs(a) - endMs(b)));

  document.querySelectorAll('[data-event-count]').forEach((el) => {
    const cat = el.getAttribute('data-event-count');
    const count = allEvents.filter((e) => cat === 'all' || e.category === cat).length;
    el.textContent = String(count);
    el.parentElement.hidden = !count && cat !== 'all' && cat !== currentEventCategory;
  });

  const grid = document.getElementById('events-cards-grid');
  const emptyState = document.getElementById('events-empty-state');
  if (!grid) return;
  const view = document.getElementById('view-events');
  if (view) {
    view.classList.toggle('is-empty', !allEvents.length);
    view.classList.toggle('has-selection', Boolean(state.selectedEvent));
  }
  if (emptyState) emptyState.hidden = allEvents.length > 0;
  grid.innerHTML = '';
  if (allEvents.length && !filtered.length) {
    grid.innerHTML = '<div class="synergy-empty"><b>No events match.</b><p>Try another name or show all kinds.</p></div>';
  }

  filtered.forEach((ev) => {
    const active = isEventActiveNow(ev);
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'event-card-item event-tile' + endsSoonClass(ev) + (active ? '' : ' is-concluded') + (state.selectedEvent?.id === ev.id ? ' selected' : '');
    card.setAttribute('data-event-id', ev.id);
    card.setAttribute('aria-pressed', state.selectedEvent?.id === ev.id ? 'true' : 'false');
    const match = calculateEventBoxReadiness(ev);
    card.innerHTML = `
      ${eventArt(ev.imageUrl, 'events')}
      <span class="event-tile-body">
        <span class="event-meta-line">${escapeHtml(EVENT_KINDS[ev.category] || 'Event')}${match.known ? ` · ${match.count} of your cards fit` : ''}</span>
        <b>${escapeHtml(ev.title)}</b>
        <span class="event-time tabular">${escapeHtml(eventTimeText(ev))}</span>
      </span>
    `;
    card.addEventListener('click', () => selectEvent(ev));
    grid.appendChild(card);
  });

  renderEventDetailInspector(allEvents.find((e) => e.id === state.selectedEvent?.id) || null);
}

async function selectEvent(ev) {
  state.selectedEvent = ev;
  ev.detailLoading = Boolean(ev.wikiPage && !ev.cheatSheetLoaded);
  renderEventsView();
  const card = document.querySelector('.event-card-item.selected');
  if (card) card.focus({ preventScroll: true });
  if (window.matchMedia('(max-width: 1100px)').matches) {
    document.getElementById('event-detail-panel').scrollIntoView({ block: 'start' });
  }
  if (!ev.detailLoading) return;
  await hydrateEventDetailClient(ev).catch(() => {});
  ev.detailLoading = false;
  if (state.intelData?.events?.includes(ev)) saveCachedIntel(state.intelData);
  if (state.selectedEvent === ev && state.view === 'events') renderEventsView();
}

// Counts cards in the box that share a category with the event's listed weaknesses.
function calculateEventBoxReadiness(ev) {
  const weaknesses = (ev?.weaknesses || []).map((w) => String(w).toLowerCase());
  if (!weaknesses.length) return { known: false, count: 0, cards: [] };
  const cards = (state.box || []).filter((c) =>
    (c.categories || []).some((cat) => weaknesses.includes(String(cat).toLowerCase())));
  return { known: true, count: cards.length, cards };
}

function renderEventDetailInspector(ev) {
  const emptyPanel = document.getElementById('event-detail-empty');
  const contentPanel = document.getElementById('event-detail-content');
  if (!contentPanel) return;
  if (emptyPanel) emptyPanel.hidden = Boolean(ev);
  contentPanel.hidden = !ev;
  if (!ev) return;

  const chips = (list, cls) => list.map((x) => `<span class="${cls}">${escapeHtml(x)}</span>`).join('');
  const stages = ev.stages && ev.stages.length ? ev.stages : ev.bossPhases || [];
  const immunities = ev.globalImmunities && ev.globalImmunities.length ? ev.globalImmunities : ev.immunities || [];
  const weaknesses = ev.weaknesses || [];
  const match = calculateEventBoxReadiness(ev);
  const links = ev.sourceLinks || clientBuildCrossSourceLinks(ev.title, state.region, { kind: 'event', wikiPage: ev.wikiPage });

  let sheet;
  if (ev.detailLoading) {
    sheet = '<p class="inspector-note" role="status">Loading the cheat sheet from Dokkan Wiki…</p>';
  } else if (!stages.length && !immunities.length && !weaknesses.length) {
    sheet = `<p class="inspector-note">No cheat sheet ${ev.cheatSheetLoaded ? 'could be read from the wiki page' : 'loaded'} for this event. The links below have the full stage details.</p>`;
  } else {
    sheet = `
      ${weaknesses.length ? `<h4>Weak to these categories</h4><div class="chip-row">${chips(weaknesses, 'rec-category-chip')}</div>` : ''}
      ${immunities.length ? `<h4>Immunities</h4><div class="chip-row">${chips(immunities, 'immunity-chip')}</div>` : ''}
      ${stages.length ? `<h4>Stages</h4><div class="boss-phases-grid">${stages.map((ph, idx) => `
        <div class="boss-phase-card">
          <div class="phase-card-top"><b>${escapeHtml(ph.name || `Stage ${idx + 1}`)}</b>
            <span>${(ph.bossTypes || []).map((t) => `<i class="type-tag type-${escapeHtml(String(t).toLowerCase())}">${escapeHtml(t)}</i>`).join('')}</span></div>
          ${ph.damageReduction || ph.hp ? `<div class="phase-stats-row">${ph.damageReduction ? `<span>Damage reduction <b>${escapeHtml(ph.damageReduction)}</b></span>` : ''}${ph.hp ? `<span>HP <b>${escapeHtml(ph.hp)}</b></span>` : ''}</div>` : ''}
          ${(ph.immunities || []).length ? `<p>${escapeHtml(ph.immunities.join(', '))}</p>` : ''}
          ${ph.notes || ph.note ? `<p>${escapeHtml(ph.notes || ph.note)}</p>` : ''}
        </div>`).join('')}</div>` : ''}`;
  }

  contentPanel.innerHTML = `
    ${eventArt(ev.imageUrl, 'events')}
    <div class="event-inspector-head">
      <button type="button" class="icon-btn" id="event-close" aria-label="Close details">${icon('x')}</button>
      <h3>${escapeHtml(ev.title)}</h3>
      <p>${escapeHtml(EVENT_KINDS[ev.category] || 'Event')} · ${escapeHtml(eventTimeText(ev))}</p>
    </div>
    ${match.known ? `<h4>Cards in your box that fit</h4>${match.count
      ? `<div class="fit-cards">${match.cards.slice(0, 12).map((c) => `<button type="button" class="fit-card" data-fit-card="${escapeHtml(c.id)}" aria-label="${escapeHtml(c.name)}" title="${escapeHtml(c.name)}">${art(c, 'fit-art')}</button>`).join('')}${match.count > 12 ? `<span class="fit-more">+${match.count - 12}</span>` : ''}</div>`
      : '<p class="inspector-note">None yet. Cards need category data for this check, which the card catalog fills in.</p>'}` : ''}
    ${sheet}
    <div class="inspector-links">
      ${intelLink(links.wiki, 'Wiki')}${intelLink(links.dokkaninfo, 'DokkanInfo')}${intelLink(links.dokkandb, 'DokkanDB')}${intelLink(links.dokkanfyi, 'DOKKAN.FYI')}
    </div>
    <button type="button" class="btn btn-quiet" id="build-for-event-action">Open the team board</button>
  `;
  contentPanel.querySelectorAll('[data-fit-card]').forEach((btn) => {
    btn.addEventListener('click', () => openDetails(btn.getAttribute('data-fit-card')));
  });
  document.getElementById('build-for-event-action').addEventListener('click', () => setView('team'));
  document.getElementById('event-close').addEventListener('click', () => {
    state.selectedEvent = null;
    renderEventsView();
    const tile = document.querySelector(`[data-event-id="${CSS.escape(String(ev.id))}"]`);
    if (tile) tile.focus();
  });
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

// Stand-in for missing banner artwork: the featured cards themselves, when they are known.
function bannerPortraits(b) {
  return (b.featuredUnits || []).slice(0, 5).map((u) => unitImg(u)).join('') || icon('banners');
}

function unitThumbUrl(u) {
  const id = String(u.assetId || (/^[14]\d{5,7}$/.test(String(u.id || '')) ? String(u.id).slice(0, -1) + '0' : ''));
  return u.imageURL || u.imageUrl || u.fallbackThumb || (id ? `https://cdn.dokkan.fyi/assets/en/character/thumb/card_${id}_thumb/card_${id}_thumb.png` : '');
}

function unitImg(u) {
  const src = unitThumbUrl(u);
  if (!src) return '';
  return `<img src="${escapeHtml(src)}" data-fallback-src="${escapeHtml(u.fallbackThumb || '')}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="var f=this.dataset.fallbackSrc;this.dataset.fallbackSrc='';if(f&&f!==this.src)this.src=f;else this.remove()">`;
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
      btn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
      const count = btn.querySelector('.count');
      if (count) count.textContent = String(getFilteredBanners(banners, { categoryId: btnCat, search: searchQuery, activeOnly }).length);
    });
  }

  const searchInput = document.getElementById('banners-search');
  if (searchInput && searchInput.value !== searchQuery) {
    searchInput.value = searchQuery;
  }

  const activeSwitch = document.getElementById('banners-active-only');
  if (activeSwitch) activeSwitch.checked = activeOnly;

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
    const none = banners.length === 0;
    if (emptyTitle) emptyTitle.textContent = none ? 'No summons loaded yet' : 'Nothing here matches';
    if (emptyDesc) {
      emptyDesc.textContent = none
        ? 'Press Update to fetch the current banners from DokkanDB and Dokkan Wiki.'
        : 'Pick another tab, clear the search, or include banners that have ended.';
    }
    const showAll = document.getElementById('banners-show-all-btn');
    if (showAll) showAll.hidden = none;
    const refresh = document.getElementById('banners-empty-refresh-btn');
    if (refresh) refresh.hidden = !none;
    return;
  }

  if (emptyState) emptyState.hidden = true;
  if (filtered.length === 1) grid.classList.add('is-single');
  else if (filtered.length === 2) grid.classList.add('is-double');

  filtered.forEach((b) => {
    const cd = formatDdbCountdown(b.endAt, b.startAt);
    const endParts = formatDdbDateParts(b.endAt);
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'ddb-banner-card' + (cd.ended ? ' is-ended' : '');
    const primaryArt = b.imageUrl || b.fallbackImageUrl || '';
    const fallbackArt = b.fallbackImageUrl || '';
    card.innerHTML = `
      <span class="ddb-banner-art-wrap ${primaryArt ? '' : 'art-failed'}">
        ${primaryArt ? `<img class="event-art-front" src="${escapeHtml(primaryArt)}" data-fallback-src="${escapeHtml(fallbackArt)}" alt="" referrerpolicy="no-referrer" loading="lazy">` : ''}
        <span class="ddb-banner-art-fallback">${bannerPortraits(b)}</span>
      </span>
      <span class="ddb-banner-body">
        <b class="ddb-banner-title">${escapeHtml(b.title)}</b>
        <span class="ddb-banner-desc">${escapeHtml(b.coinType || b.description || '')}</span>
        <span class="ddb-banner-time tabular">
          ${cd.hideChip ? `<span>${escapeHtml(cd.text)}</span>` : `<span class="ddb-countdown-chip ${cd.ended ? 'is-ended' : ''}" data-banner-countdown="${escapeHtml(b.endAt || '')}" data-banner-start="${escapeHtml(b.startAt || '')}">${escapeHtml(cd.text)}</span>`}
          ${endParts.time ? `<span>until ${escapeHtml(endParts.day)}, ${escapeHtml(endParts.time)}</span>` : ''}
        </span>
      </span>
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
      imgEl.addEventListener('load', () => { artWrap.style.setProperty('--back', `url(${JSON.stringify(imgEl.src)})`); });
    }

    card.addEventListener('click', () => openBannerSimulatorModal(b));
    grid.appendChild(card);
  });

  ensureBannerCountdownTicker();
}

function bannerRatesText(banner) {
  const pct = (n) => (Number(n || 0) * 100).toFixed(1).replace(/\.0$/, '') + '%';
  const text = `SSR ${pct((banner.featuredRate || 0) + (banner.unfeaturedRate || 0))}, of which featured ${pct(banner.featuredRate)}.`;
  return banner.detailLoaded && banner.source !== 'wiki' ? text : text + ' Typical for this kind of banner, not confirmed for this one.';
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
  const singleCost = Number.isFinite(Number(banner.costPerSingle)) ? Number(banner.costPerSingle) : 5;
  const multiCost = Number.isFinite(Number(banner.costPerMulti)) ? Number(banner.costPerMulti) : 50;
  const multiCount = Number(banner.multiItemsCount) > 0 ? Number(banner.multiItemsCount) : 10;
  const links = banner.sourceLinks || clientBuildCrossSourceLinks(banner.title, banner.region || state.region, { kind: 'banner', wikiPage: banner.wikiPage });

  const stoneBanner = !['friend', 'ticket'].includes(banner.summonType);
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `
    <div class="summon-modal-box" role="dialog" aria-modal="true" aria-labelledby="summon-modal-title">
      <div class="modal-head">
        <div>
          <h2 id="summon-modal-title">${escapeHtml(banner.title)}</h2>
          <p><span data-banner-countdown="${escapeHtml(banner.endAt || '')}" data-banner-start="${escapeHtml(banner.startAt || '')}">${escapeHtml(cd.text)}</span>${banner.coinType ? ' · ' + escapeHtml(banner.coinType) : ''}</p>
        </div>
        <button type="button" class="icon-btn" id="summon-modal-close" aria-label="Close">${icon('x')}</button>
      </div>
      <div class="summon-modal-body">
        <section class="summon-sim-card">
          <h3>Practice pulls</h3>
          <p class="calc-sub">Uses the rates below. No stones are spent.</p>
          <div class="sim-actions-row">
            <button type="button" class="btn btn-primary sim-btn" id="sim-multi-btn">Pull ${multiCount} for ${multiCost} ${escapeHtml(currencyLabel)}</button>
            <button type="button" class="btn btn-quiet sim-btn" id="sim-single-btn">Pull 1 for ${singleCost}</button>
            ${stoneBanner ? '<button type="button" class="btn btn-quiet sim-btn" id="sim-ticket-btn">Free 10</button>' : ''}
          </div>
          <div class="sim-animation-stage" id="sim-stage" aria-live="polite">
            <div class="sim-stage-default" id="sim-stage-placeholder">${eventArt(banner.imageUrl || banner.fallbackImageUrl, 'banners')}<p>Your pulls land here.</p></div>
            <div class="sim-stage-active" id="sim-stage-active" hidden>
              <div class="sim-summon-tier" id="sim-tier-callout"></div>
              <div class="sim-cards-grid" id="sim-pulled-grid"></div>
            </div>
          </div>
          <p class="calc-sub" id="sim-pool-note"></p>
          <p class="sim-ledger-summary tabular"><b id="sim-pull-count">0</b> pulls, <b id="sim-ssr-count">0</b> SSR, <b id="sim-feat-count">0</b> featured, <b id="sim-stones-used">0 ${escapeHtml(currencyLabel)}</b> spent</p>
          <div class="sim-save-row">
            <button type="button" class="btn btn-quiet" id="sim-add-to-box-btn">Add these SSRs to my box</button>
            <button type="button" class="text-btn" id="sim-reset-btn">Reset</button>
            <button type="button" class="text-btn" id="sim-sound-toggle" aria-pressed="${state.simAudio !== false}">Sound ${state.simAudio !== false ? 'on' : 'off'}</button>
          </div>
          <div class="sim-best" id="sim-best" hidden></div>
        </section>
        <div class="summon-modal-side">
          ${stoneBanner ? `<section class="prob-calc-card">
            <h3>Odds of one specific card</h3>
            <div class="odds-line"><strong class="tabular" id="odds-target-val">0.0%</strong><span>with <b id="ds-budget-display">300 DS</b> <span id="ds-multis-display"></span></span></div>
            <input type="range" id="ds-budget-slider" min="50" max="2500" step="50" value="300" aria-label="Dragon Stones to spend">
            <dl class="odds-more tabular">
              <div><dt>Any featured card</dt><dd id="odds-any-featured">0.0%</dd></div>
              <div><dt>Average cost of that one card</dt><dd id="odds-expected-ds"></dd></div>
            </dl>
            <label class="checkbox-label"><input type="checkbox" id="calc-double-rates" ${banner.bannerType === 'double_rates' ? 'checked' : ''}> Double rates (10% featured)</label>
            <label class="checkbox-label"><input type="checkbox" id="calc-step-up" ${banner.bannerType === 'stepup' ? 'checked' : ''}> Every fourth multi is free</label>
          </section>` : ''}
          <section class="featured-units-section">
            <h3>Featured characters <span class="tabular pool-count" id="featured-pool-count"></span></h3>
            <p class="calc-sub" id="modal-rates-summary">${escapeHtml(bannerRatesText(banner))}</p>
            <div class="featured-pool-grid" id="featured-pool-grid"></div>
          </section>
          <div class="inspector-links">
            ${intelLink(links.dokkandb, 'DokkanDB')}${intelLink(links.dokkaninfo, 'DokkanInfo')}${intelLink(links.dokkanfyi, 'DOKKAN.FYI')}${intelLink(links.wiki, 'Wiki')}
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
  backdrop.querySelector('#sim-stage-active')?.addEventListener('click', (e) => { // a click skips the wait
    e.currentTarget.classList.add('is-shown');
    updateSummonSimulatorSummary();
  });
  backdrop.querySelector('#sim-reset-btn')?.addEventListener('click', resetSimSummon);
  backdrop.querySelector('#sim-add-to-box-btn')?.addEventListener('click', addPulledSsrsToBox);

  const simAudioBtn = backdrop.querySelector('#sim-sound-toggle');
  if (simAudioBtn) {
    simAudioBtn.addEventListener('click', () => {
      state.simAudio = !state.simAudio;
      simAudioBtn.textContent = 'Sound ' + (state.simAudio ? 'on' : 'off');
      simAudioBtn.setAttribute('aria-pressed', String(state.simAudio));
      save();
    });
  }

  renderModalFeaturedPool(banner);
  updateProbabilityCalculator();
  updateSummonSimulatorSummary();
  ensureBannerCountdownTicker();

  if (!banner.detailLoaded && (banner.sourceId || banner.wikiPage)) {
    banner.detailPromise = hydrateBannerDetailClient(banner).then(() => {
      if (!document.body.contains(backdrop)) return;
      const ratesEl = backdrop.querySelector('#modal-rates-summary');
      if (ratesEl) ratesEl.textContent = bannerRatesText(banner);
      renderModalFeaturedPool(banner);
      updateProbabilityCalculator();
    }).catch(() => {}).finally(() => {
      banner.detailTried = true;
      delete banner.detailPromise;
      if (document.body.contains(backdrop)) renderModalFeaturedPool(banner);
    });
  }
  (banner.detailPromise || Promise.resolve()).then(() => loadSummonPool(banner)).catch(() => {}); // ready before the first pull
}

function renderModalFeaturedPool(banner) {
  const poolGrid = document.getElementById('featured-pool-grid');
  const poolCountEl = document.getElementById('featured-pool-count');
  if (!poolGrid) return;
  const units = banner.featuredUnits || [];
  if (poolCountEl) poolCountEl.textContent = units.length ? String(units.length) : '';
  if (!units.length) {
    const loading = !banner.detailLoaded && !banner.detailTried && (banner.sourceId || banner.wikiPage);
    poolGrid.innerHTML = `<p class="inspector-note">${loading ? 'Loading the featured cards…' : 'No source lists the featured cards for this banner, so practice pulls show them without names.'}</p>`;
    return;
  }
  poolGrid.innerHTML = units.map((u, i) => {
    const owned = u.id && state.box.some((c) => String(c.id) === String(u.id));
    return `<div class="featured-unit-card">
      <span class="featured-unit-thumb">${unitImg(u)}</span>
      <span class="featured-unit-title"><b>${escapeHtml(u.name || 'Unnamed card')}</b><small>${escapeHtml(u.type || '')}</small></span>
      <button type="button" class="text-btn" data-pool-add="${i}">${owned ? 'Add a copy' : 'Add to box'}</button>
    </div>`;
  }).join('');
  poolGrid.querySelectorAll('[data-pool-add]').forEach((btn) => {
    btn.addEventListener('click', () => {
      addUnitsToBox([units[Number(btn.getAttribute('data-pool-add'))]]);
      renderModalFeaturedPool(banner);
    });
  });
}


// Adds real cards only; one already owned gains a copy instead of a second entry.
function addUnitsToBox(units) {
  const real = units.filter((u) => u && /^\d+$/.test(String(u.id || '')));
  if (!real.length) {
    showToast('No SSR in that pull to add.', 'info');
    return;
  }
  withUndo(real.length === 1 ? `${real[0].name} added to your box.` : `${real.length} cards added to your box.`, () => {
    real.forEach((u) => {
      const owned = state.box.find((c) => String(c.id) === String(u.id));
      if (owned) {
        owned.copies = Number(owned.copies || 1) + 1;
        return;
      }
      const lr = /\bLR\b/i.test(u.type || '') || u.rarity === 'LR';
      state.box.push(typed({
        id: String(u.id),
        name: u.name,
        title: u.title || '',
        type: ((u.type || '').match(/\b(AGL|TEQ|INT|STR|PHY)\b/i) || [''])[0].toUpperCase(),
        rarity: lr ? 'LR' : 'UR',
        imageURL: unitThumbUrl(u),
        fallbackThumb: u.fallbackThumb || ''
      }));
    });
    enrichBoxFromCatalog();
  });
  renderBox();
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
  if (slider) slider.style.setProperty('--fill', `${((ds - slider.min) / (slider.max - slider.min)) * 100}%`);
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

const summonPools = {};

// Asks DokkanDB about many cards at once. Whatever a large request leaves out is asked for again in the small size the app has always used.
async function ddbCardRows(prefix, path, key, ids) {
  const found = {};
  for (const size of [100, 24]) {
    const missing = ids.filter((id) => !found[id]);
    if (size === 24 && missing.length > 400) break; // the large requests failed, so the small ones would too
    const batches = [];
    for (let i = 0; i < missing.length; i += size) batches.push(missing.slice(i, i + size));
    const answers = await Promise.all(batches.map((batch) =>
      createTimeoutFetch(`${CLIENT_DDB_API_BASE}${prefix}/api/${path}=${batch.join(',')}`, { headers: { Accept: 'application/json' } }, 9000)
        .then((res) => (res.ok ? res.json() : [])).catch(() => [])));
    answers.flat().forEach((row) => { if (row && row[key] != null) found[row[key]] = row; });
  }
  return found;
}

// Every card a banner can give besides its featured ones, sorted by rarity.
async function fetchSummonPool(banner) {
  const jp = banner.region === 'jp';
  const prefix = jp ? '/jp' : '';
  const res = await createTimeoutFetch(`${CLIENT_DDB_API_BASE}${prefix}/api/summon-rates?code=${Number(banner.sourceId)}`, { headers: { Accept: 'application/json' } }, 9000);
  const doc = res.ok ? await res.json() : null;
  const steps = (Array.isArray(doc) ? doc[0] : doc)?.raw_payload?.steps;
  const ids = new Set();
  const featured = new Set((banner.featuredUnits || []).map((u) => String(u.id)));
  (Array.isArray(steps) ? steps : []).forEach((step) => {
    (step?.gasha_rates?.featured_card_ids || []).forEach((id) => featured.add(String(id)));
    (step?.gasha_rates?.normal_card_ids || []).forEach((id) => ids.add(String(id)));
  });
  const list = [...ids].filter((id) => /^\d+$/.test(id) && !featured.has(id));
  const cards = await ddbCardRows(prefix, 'cards-by-ids?ids', 'id', list);
  const ssrIds = list.filter((id) => cards[id] && Number(cards[id].rarity) >= 3);
  const meta = await ddbCardRows(prefix, 'summon-card-metadata?card_ids', 'card_id', ssrIds);
  const pool = { SSR: [], SR: [], R: [] };
  list.forEach((id) => {
    const c = cards[id];
    if (!c || !c.name) return;
    const m = meta[id] || {};
    const lr = Boolean(m.awakens_to_lr || Number(m.max_awakening_rarity) >= 5);
    const rarity = Number(c.rarity) >= 3 ? 'SSR' : Number(c.rarity) === 2 ? 'SR' : 'R';
    const assetId = String(c.resource_id || id);
    pool[rarity].push({
      id,
      assetId,
      name: clientCleanDokkanMarkup(c.name),
      title: clientCleanDokkanMarkup(c.subname || ''),
      type: `${rarity === 'SSR' ? (lr ? 'LR' : 'UR') : rarity} ${clientMapDokkanElement(c.element)}`,
      rarity: lr ? 'LR' : rarity,
      imageURL: `https://cdn.dokkan.fyi/assets/${jp ? 'jp' : 'en'}/character/thumb/card_${assetId}_thumb/card_${assetId}_thumb.png`,
      fallbackThumb: `${CLIENT_DDB_STORAGE_BASE}/mirror/character/thumb/card_${assetId}_thumb/card_${assetId}_thumb.png`
    });
  });
  return pool;
}

const poolSize = (p) => p.SSR.length + p.SR.length + p.R.length;

// A banner without a card list of its own borrows the one from another banner that is on now: they share most of the regular cards.
async function loadSummonPool(banner) {
  const others = (state.intelData?.banners || []).filter((b) =>
    b !== banner && b.sourceId && b.summonType === 'stone' && isBannerActiveNow(b)).slice(0, 2);
  for (const source of [banner, ...others]) {
    if (!(Number(source.sourceId) > 0)) continue;
    const key = `${source.region || state.region}:${source.sourceId}`;
    const pool = summonPools[key] || await fetchSummonPool(source).catch(() => null);
    if (!pool || !poolSize(pool)) continue;
    summonPools[key] = pool;
    return Object.assign({}, pool, { from: source === banner ? '' : source.title });
  }
  return { SSR: [], SR: [], R: [], from: '' };
}

function drawSummon(banner, pool, count, random = Math.random) {
  const featured = banner.featuredUnits || [];
  const featuredIds = new Set(featured.map((u) => String(u.id)));
  const pick = (list) => list[Math.floor(random() * list.length)];
  const featRate = banner.featuredRate !== undefined ? banner.featuredRate : 0.05;
  const totalSsrRate = Math.min(1, featRate + (banner.unfeaturedRate !== undefined ? banner.unfeaturedRate : 0.05));
  const gssrFeatRate = banner.gssrFeaturedRate !== undefined ? banner.gssrFeaturedRate : featRate;
  const srCutoff = totalSsrRate + (banner.srRate !== undefined ? banner.srRate : 0.60);
  const others = pool.SSR.filter((u) => !featuredIds.has(String(u.id)));

  return Array.from({ length: count }, (_, i) => {
    const isSlot10 = count >= 10 && i === count - 1 && banner.hasGssrTenthSlot !== false && banner.summonType !== 'friend';
    const roll = random();
    if (isSlot10 || roll < totalSsrRate) {
      const isFeatured = isSlot10 ? random() < gssrFeatRate : roll < featRate;
      const card = pick(isFeatured ? featured : others) || { name: isFeatured ? 'Featured SSR' : 'Other SSR', type: '' };
      const isLr = /\bLR\b/i.test(card.type || '') || card.rarity === 'LR';
      return Object.assign({}, card, { rarity: isLr ? 'LR' : 'SSR', isFeatured });
    }
    const rarity = roll < srCutoff ? 'SR' : 'R';
    return Object.assign({ name: `${rarity} card` }, pick(pool[rarity]), { rarity, isFeatured: false });
  });
}

let simRevealTimer = 0;

async function launchSimSummon(type = 'multi') {
  const banner = state.selectedBanner;
  if (!banner) return;
  const buttons = [...document.querySelectorAll('.sim-btn')];
  const stage = document.getElementById('sim-stage');
  buttons.forEach((b) => { b.disabled = true; });
  if (stage) stage.classList.add('is-loading');
  if (banner.detailPromise) await banner.detailPromise;
  const pool = await loadSummonPool(banner);
  buttons.forEach((b) => { b.disabled = false; });
  if (stage) stage.classList.remove('is-loading');
  if (state.selectedBanner !== banner || (stage && !stage.isConnected)) return;

  const count = type === 'single' ? 1 : (Number(banner.multiItemsCount) > 0 ? Number(banner.multiItemsCount) : 10);
  const singleCost = Number.isFinite(Number(banner.costPerSingle)) ? Number(banner.costPerSingle) : 5;
  const multiCost = Number.isFinite(Number(banner.costPerMulti)) ? Number(banner.costPerMulti) : 50;
  const session = state.summonSession;
  const pulled = drawSummon(banner, pool, count);
  const ssrs = pulled.filter((c) => c.rarity === 'SSR' || c.rarity === 'LR');
  session.stones += type === 'single' ? singleCost : type === 'ticket' ? 0 : multiCost;
  session.pulls += count;
  session.ssrs += ssrs.length;
  session.featured += pulled.filter((c) => c.isFeatured).length;
  session.best = ssrs.concat(session.best || []);

  let tier = 'standard';
  let tierText = 'No SSR this time.';
  if (ssrs.some((c) => c.rarity === 'LR')) {
    tier = 'vegito';
    tierText = 'VEGITO BLUE! Guaranteed LR';
  } else if (ssrs.some((c) => c.isFeatured)) {
    tier = 'god';
    tierText = 'Super Saiyan God! Featured SSR!';
  } else if (ssrs.length) {
    tier = 'ssj3';
    tierText = 'Super Saiyan 3! SSR confirmed';
  }

  const note = document.getElementById('sim-pool-note');
  if (note) {
    note.textContent = !poolSize(pool)
      ? 'DokkanDB did not send the list of regular cards, so those have no names. Pull again to retry.'
      : pool.from ? `This banner does not list its regular cards, so they come from ${pool.from}.` : '';
  }
  playSummonChime(tier);
  const wait = renderSimStage(pulled, tier, tierText);
  // The counters would give the result away, so they follow the last card.
  clearTimeout(simRevealTimer);
  simRevealTimer = setTimeout(updateSummonSimulatorSummary, window.matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : wait * 1000);
}

function renderSimStage(cards, tier, tierText) {
  const placeholder = document.getElementById('sim-stage-placeholder');
  const activeStage = document.getElementById('sim-stage-active');
  const tierCallout = document.getElementById('sim-tier-callout');
  const grid = document.getElementById('sim-pulled-grid');

  if (placeholder) placeholder.hidden = true;
  if (activeStage) {
    activeStage.hidden = false;
    activeStage.classList.remove('is-shown');
  }

  // Cards turn over one after the other, and an SSR keeps you waiting a little longer.
  let wait = 0.35;
  const tiles = cards.map((c) => {
    const big = c.rarity === 'SSR' || c.rarity === 'LR';
    wait += big ? 0.6 : 0.13;
    const kind = ((c.type || '').match(/\b(AGL|TEQ|INT|STR|PHY)\b/i) || [''])[0];
    return `
      <div class="sim-pulled-card rarity-${c.rarity.toLowerCase()}${kind ? ` type-${kind.toLowerCase()}` : ''}${c.isFeatured ? ' is-featured' : ''}" style="--wait:${wait.toFixed(2)}s" title="${escapeHtml([c.title, c.name].filter(Boolean).join(' · '))}">
        <span class="sim-pulled-thumb"><span class="sim-face">${unitImg(c)}<b class="card-rarity rarity-${c.rarity.toLowerCase()}">${escapeHtml(c.rarity)}</b></span><span class="sim-back" aria-hidden="true"><svg viewBox="-25 -25 50 50">${ballSvg(4, 0, 0, 24)}</svg></span></span>
        <span class="sim-card-name">${escapeHtml(c.name)}</span>
        <span class="sim-card-kind">${c.isFeatured ? 'Featured' : escapeHtml(kind)}</span>
      </div>`;
  });
  if (tierCallout) {
    tierCallout.className = `sim-summon-tier tier-${tier}`;
    tierCallout.textContent = tierText;
    tierCallout.style.setProperty('--wait', `${(wait + 0.3).toFixed(2)}s`);
  }
  if (grid) grid.innerHTML = tiles.join('');

  state.summonSession.lastPulled = cards;
  return wait;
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
  const bestEl = document.getElementById('sim-best');
  if (bestEl) {
    const best = state.summonSession.best || [];
    bestEl.hidden = !best.length;
    bestEl.innerHTML = `<h4>SSRs so far</h4><div class="sim-best-row">${best.slice(0, 24).map((c) =>
      `<span class="${c.isFeatured ? 'is-featured' : ''}" title="${escapeHtml(c.name)}">${unitImg(c)}</span>`).join('')}${best.length > 24 ? `<b>+${best.length - 24}</b>` : ''}</div>`;
  }
}

function resetSimSummon() {
  clearTimeout(simRevealTimer);
  const bId = state.selectedBanner && state.selectedBanner.id;
  const cLbl = (state.selectedBanner && state.selectedBanner.currencyLabel) || 'DS';
  state.summonSession = { bannerId: bId, stones: 0, currencyLabel: cLbl, pulls: 0, ssrs: 0, featured: 0, lastPulled: [] };
  const note = document.getElementById('sim-pool-note');
  if (note) note.textContent = '';
  const placeholder = document.getElementById('sim-stage-placeholder');
  const activeStage = document.getElementById('sim-stage-active');
  if (placeholder) placeholder.hidden = false;
  if (activeStage) activeStage.hidden = true;
  updateSummonSimulatorSummary();
}

function addPulledSsrsToBox() {
  addUnitsToBox((state.summonSession.lastPulled || []).filter((c) => c.rarity === 'SSR' || c.rarity === 'LR'));
  if (state.selectedBanner) renderModalFeaturedPool(state.selectedBanner);
}

// --------------------------------------------------------------------------
// NEWS & SCHEDULE VIEW
// --------------------------------------------------------------------------

const NEWS_KINDS = { maintenance: 'Maintenance', ddl: 'Release', celebration: 'Celebration', news: 'News' };

function renderNewsView() {
  const intel = state.intelData || {};
  const schedule = Array.isArray(intel.schedule) ? intel.schedule : [];
  const news = Array.isArray(intel.news) ? intel.news : [];
  const row = (item, when, body) => `
    <article class="news-card-item">
      <div class="news-when tabular"><b>${escapeHtml(when)}</b><span>${escapeHtml(NEWS_KINDS[item.kind] || 'News')}</span></div>
      <div><h3 class="news-card-title">${escapeHtml(item.title)}</h3>${body ? `<p class="news-card-body">${escapeHtml(body)}</p>` : ''}</div>
      ${intelLink(item.sourceUrl, item.sourceName || 'Source')}
    </article>`;
  const nothing = (text) => `<p class="inspector-note">${text}</p>`;

  const scheduleGrid = document.getElementById('schedule-cards-grid');
  if (scheduleGrid) {
    scheduleGrid.innerHTML = schedule.map((item) => {
      const starts = item.startsAt ? new Date(item.startsAt) : null;
      const when = starts && starts.getTime() > Date.now()
        ? starts.toLocaleDateString([], { day: 'numeric', month: 'short' })
        : item.endsAt ? formatIntelCountdown(item.endsAt, 'On now') : starts ? 'Out now' : 'On now';
      return row(item, when, item.description || '');
    }).join('') || nothing(intel.lastUpdated ? 'Nothing is scheduled right now.' : 'Press Update to load campaigns and release dates.');
  }
  const newsFeed = document.getElementById('news-feed-list');
  if (newsFeed) {
    newsFeed.innerHTML = news.map((n) => row(n, n.date || (n.publishedAt ? new Date(n.publishedAt).toLocaleDateString([], { day: 'numeric', month: 'short' }) : 'Recent'), n.body || n.summary || n.description || '')).join('')
      || nothing(intel.lastUpdated ? 'No announcements came back. They need the Windows app or a feed server; DOKKAN.FYI does not answer browsers directly.' : 'Press Update to load announcements.');
  }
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

  const option = (value, label) => `<option value="${value}" ${currentSource === value ? 'selected' : ''}>${label}</option>`;
  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="oracle-modal-title">
      <div class="modal-head">
        <div><h2 id="oracle-modal-title">Update settings</h2><p>Update works without changing anything here.</p></div>
        <button type="button" class="icon-btn" id="oracle-modal-close" aria-label="Close">${icon('x')}</button>
      </div>
      <div class="modal-content">
        <label class="edit-field"><span>Where to get updates</span>
          <select id="oracle-sync-mode">${option('auto', 'My feed server first, then the web')}${option('web', 'The web only')}${option('oracle', 'My feed server only')}</select></label>
        <label class="edit-field"><span>Feed server address (optional)</span>
          <input type="url" id="oracle-server-url" placeholder="http://129.153.xx.xx:43880" value="${escapeHtml(currentUrl)}"></label>
        <label class="edit-field"><span>Access token (optional)</span>
          <input type="password" id="oracle-server-token" autocomplete="off" value="${escapeHtml(currentToken)}"></label>
        <div id="oracle-ping-container" role="status"></div>
        <div class="modal-actions">
          <button type="button" class="btn btn-quiet" id="oracle-test-btn">Test the server</button>
          <button type="button" class="btn btn-primary" id="oracle-save-btn">Save and update</button>
        </div>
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
      pingContainer.innerHTML = '<p class="oracle-ping-result">Enter an address first.</p>';
      return;
    }
    pingContainer.innerHTML = '<p class="oracle-ping-result">Checking…</p>';
    try {
      const start = performance.now();
      const testUrl = `${url.replace(/\/+$/, '')}/api/intel/health`;
      const res = await createTimeoutFetch(testUrl, {}, 4000);
      const elapsed = Math.round(performance.now() - start);
      if (res.ok) {
        pingContainer.innerHTML = `<p class="oracle-ping-result success">The server answered in ${elapsed} ms.</p>`;
      } else {
        pingContainer.innerHTML = `<p class="oracle-ping-result fail">The server answered with error ${res.status}.</p>`;
      }
    } catch (e) {
      pingContainer.innerHTML = '<p class="oracle-ping-result fail">No answer. Check the address, and that port 43880 is open on the server.</p>';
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
  bindClick('oracle-config-open', openOracleConfigModal);
  document.querySelectorAll('[data-region]').forEach((btn) => {
    btn.addEventListener('click', () => setRegion(btn.getAttribute('data-region')));
  });

  const eventsCatPills = document.getElementById('events-category-pills');
  if (eventsCatPills) {
    eventsCatPills.addEventListener('click', (e) => {
      const chip = e.target.closest('.filter-chip');
      if (!chip) return;
      eventsCatPills.querySelectorAll('.filter-chip').forEach((c) => {
        c.classList.toggle('active', c === chip);
        c.setAttribute('aria-pressed', String(c === chip));
      });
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

  bindClick('events-empty-trigger', function () { syncLiveIntel({ force: true }); });
  bindClick('banners-empty-refresh-btn', function () { syncLiveIntel({ force: true }); });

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

  const activeOnly = document.getElementById('banners-active-only');
  if (activeOnly) {
    activeOnly.addEventListener('change', () => {
      state.bannerActiveOnly = activeOnly.checked;
      renderBannersView();
    });
  }

  bindClick('banners-show-all-btn', function () {
    state.bannerActiveOnly = false;
    state.bannerSearchQuery = '';
    renderBannersView();
  });
}
