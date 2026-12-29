const WIKI_API = 'https://dbz-dokkanbattle.fandom.com/api.php';
const WIKI_BASE = 'https://dbz-dokkanbattle.fandom.com/wiki/';
const FYI_BASE = 'https://dokkan.fyi';
const DDB_BASE = 'https://www.dokkandb.com';
const DDB_API_BASE = 'https://api.dokkandb.com';
const DDB_STORAGE_BASE = 'https://enaskhebnjtktdfszdcb.supabase.co/storage/v1/object/public/assets';

function decodeHtml(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#039;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#160;|&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, ' ')
    .trim();
}

function stripTags(html) {
  return decodeHtml(String(html || '').replace(/<[^>]+>/g, ' '));
}

export function cleanDokkanMarkup(raw) {
  return decodeHtml(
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

function parseDdbUtcTimestamp(raw) {
  if (raw == null || raw === '') return null;
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    const ms = raw > 1e12 ? raw : raw * 1000;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  }
  const s = String(raw).trim();
  if (!s) return null;
  const normalized = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(s) ? s : `${s}Z`;
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function mapDokkanElement(el) {
  const n = Number(el);
  if (!Number.isFinite(n)) return 'AGL';
  const base = ['AGL', 'TEQ', 'INT', 'STR', 'PHY'][n % 10] || 'AGL';
  return base;
}

function resolveCoinMeta(treasureItemId, bannerType = 'dokkanfest', summonType = 'stone') {
  const tid = Number(treasureItemId || 0);
  const imageUrl = tid > 0
    ? `${DDB_STORAGE_BASE}/ingame/sugoroku/effect/sugoroku_20000_folder/Images_trade_jewel_${tid}.png`
    : '';
  if (tid === 7420) return { treasureItemId: tid, coinType: 'Dokkan Festival Coin (Limited)', coinImageUrl: imageUrl };
  if (tid === 7000) return { treasureItemId: tid, coinType: 'Dokkan Festival Coin', coinImageUrl: imageUrl };
  if (tid === 7001) return { treasureItemId: tid, coinType: 'Legendary Summon Coin', coinImageUrl: imageUrl };
  if (tid === 7002) return { treasureItemId: tid, coinType: 'Ritual / Special Bonus', coinImageUrl: imageUrl };
  if (tid > 0) {
    const label = bannerType === 'carnival' ? 'Carnival Coin' : bannerType === 'legendary' ? 'Legendary Summon Coin' : 'Summon Coin';
    return { treasureItemId: tid, coinType: label, coinImageUrl: imageUrl };
  }
  if (summonType === 'friend') return { treasureItemId: 0, coinType: 'Friend Points', coinImageUrl: '' };
  if (summonType === 'ticket') return { treasureItemId: 0, coinType: 'Ticket Only', coinImageUrl: '' };
  return { treasureItemId: 0, coinType: defaultBannerProfile(bannerType).coinType, coinImageUrl: '' };
}

export function buildCrossSourceLinks(label, region = 'global', extra = {}) {
  const q = encodeURIComponent(String(label || '').trim());
  const isJp = String(region || '').toLowerCase() === 'jp';
  const infoHost = isJp ? 'https://jpnen.dokkaninfo.com' : 'https://glben.dokkaninfo.com';
  return {
    dokkaninfo: extra.dokkaninfo || (extra.kind === 'banner'
      ? `${infoHost}/banners`
      : extra.kind === 'news'
        ? `${infoHost}/news`
        : `${infoHost}/events`),
    dokkandb: extra.dokkandb || `${DDB_BASE}/`,
    dokkanfyi: extra.dokkanfyi || (extra.kind === 'banner'
      ? `${FYI_BASE}/summons`
      : extra.kind === 'news'
        ? `${FYI_BASE}/news`
        : q ? `${FYI_BASE}/characters?search=${q}` : `${FYI_BASE}/stages/events`),
    wiki: extra.wiki || (extra.wikiPage ? `${WIKI_BASE}${encodeURIComponent(extra.wikiPage).replace(/%2F/g, '/')}` : `https://dbz-dokkanbattle.fandom.com/wiki/Special:Search?query=${q}`),
    dokkanwiki: 'https://dokkan.wiki/',
  };
}

function parseUtcDateString(raw) {
  const txt = decodeHtml(raw).replace(/\s+UTC.*$/i, '').trim();
  if (!txt) return null;
  const d = new Date(`${txt} UTC`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function classifyEventCategory(title, slug = '') {
  const s = `${title} ${slug}`.toLowerCase();
  if (/extreme z|eza|seza|super extreme z/.test(s)) return 'eza';
  if (/red zone|magnificent battle|battle road|sbr|esbr|fighting legend|god of destruction|mortal will|divine wrath|clash|battlefield|burst mode|blue zone|formidable foes|million arena/.test(s)) return 'challenge';
  if (/hidden potential|ginyu force|team bardock|pan'?s secret|hercule|roshi|orb|growth|zeni|dokkan event|fierce battle|strike/.test(s)) return 'growth';
  return 'other';
}

function classifyBannerType(title) {
  const s = String(title || '').toLowerCase();
  if (/friend summon|フレンドガシャ/.test(s)) return 'friend';
  if (/carnival|祭/.test(s)) return 'carnival';
  if (/double rates|rising dragon|聖龍祭/.test(s)) return 'double_rates';
  if (/step-?up|new year/.test(s)) return 'stepup';
  if (/extreme z|eza/.test(s)) return 'eza';
  if (/ticket|チケット/.test(s)) return 'ticket';
  if (/legendary summon|伝説降臨/.test(s)) return 'legendary';
  return 'dokkanfest';
}

function defaultBannerProfile(bannerType) {
  switch (bannerType) {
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

export function normalizeDokkanDbBanner(raw, region = 'global') {
  if (!raw || typeof raw !== 'object') return null;
  const normRegion = String(region || '').toLowerCase() === 'jp' ? 'jp' : 'global';
  const lang = normRegion === 'jp' ? 'jp' : 'en';
  const idNum = Number(raw.id);
  const title = cleanDokkanMarkup(raw.name || `Banner #${raw.id}`).replace(/\s+/g, ' ').trim();
  const rawPayload = raw.raw_payload || {};
  const gashaCategoryId = Number(raw.gasha_category_id || rawPayload.gasha_category_id || 2);
  const rawType = String(raw.type || rawPayload.type || '');
  const summonType = rawType === 'Gasha::FriendGasha' || gashaCategoryId === 4
    ? 'friend'
    : rawType === 'Gasha::TicketGasha' || gashaCategoryId === 3
      ? 'ticket'
      : 'stone';

  const bannerType = summonType === 'friend'
    ? 'friend'
    : summonType === 'ticket'
      ? 'ticket'
      : classifyBannerType(title);
  const profile = defaultBannerProfile(bannerType);

  const startAt = parseDdbUtcTimestamp(raw.open_at || rawPayload.open_at);
  const endAt = parseDdbUtcTimestamp(raw.end_at || rawPayload.end_at);
  const now = Date.now();
  const status = endAt && new Date(endAt).getTime() < now
    ? 'ended'
    : (startAt && new Date(startAt).getTime() > now ? 'upcoming' : 'active');

  const treasureId = Number(raw.treasure_item_id || rawPayload.treasure_item_id || 0);
  const coinMeta = resolveCoinMeta(treasureId, bannerType, summonType);

  const courses = Array.isArray(rawPayload.courses) ? rawPayload.courses : [];
  const singleCourse = courses.find((c) => Number(c.items_count) === 1) || courses[0];
  const multiCourse = courses.find((c) => Number(c.items_count) > 1) || courses[1];
  const currencyLabel = summonType === 'friend' ? 'Friend Pts.' : summonType === 'ticket' ? 'Tickets' : 'DS';
  const costPerSingle = singleCourse && Number.isFinite(Number(singleCourse.price)) ? Number(singleCourse.price) : profile.stoneCostSingle;
  const costPerMulti = multiCourse && Number.isFinite(Number(multiCourse.price)) ? Number(multiCourse.price) : profile.stoneCostMulti;

  const mirrorBannerUrl = `${DDB_STORAGE_BASE}/mirror/banners/${lang}/gashasocool/gasha_top_banner_${idNum}.png`;
  const fyiBannerUrl = `https://cdn.dokkan.fyi/assets/${lang}/banners/${lang}/gashasocool/gasha_top_banner_${idNum}.png`;
  const imageUrl = raw.banner_url_local || raw.banner_url || mirrorBannerUrl;
  const fallbackImageUrl = raw.banner_url_local ? (raw.banner_url || fyiBannerUrl) : fyiBannerUrl;

  const description = cleanDokkanMarkup(raw.description || rawPayload.description || singleCourse?.description || '');

  return {
    id: `ddb-${normRegion}-${idNum}`,
    sourceId: idNum,
    source: 'dokkandb',
    region: normRegion,
    status,
    gashaCategoryId,
    summonType,
    rawType,
    bannerType,
    title,
    description,
    wikiPage: '',
    imageUrl,
    fallbackImageUrl,
    startAt,
    endAt,
    ...profile,
    treasureItemId: coinMeta.treasureItemId,
    coinType: coinMeta.coinType,
    coinImageUrl: coinMeta.coinImageUrl,
    currencyLabel,
    costPerSingle,
    costPerMulti,
    multiItemsCount: multiCourse && Number(multiCourse.items_count) > 0 ? Number(multiCourse.items_count) : 10,
    featuredCount: 7,
    unfeaturedCount: 180,
    srRate: summonType === 'friend' ? 0.30 : 0.60,
    rRate: summonType === 'friend' ? 0.69 : 0.30,
    featuredUnits: [],
    detailLoaded: false,
    sourceLinks: buildCrossSourceLinks(title, normRegion, {
      kind: 'banner',
      dokkandb: `${DDB_BASE}/summons/${idNum}`,
      dokkanfyi: `${FYI_BASE}/summons/${idNum}`,
    }),
  };
}

async function fetchDokkanDbSummons(region = 'global') {
  const normRegion = String(region || '').toLowerCase() === 'jp' ? 'jp' : 'global';
  const prefix = normRegion === 'jp' ? '/jp' : '';
  const headers = { Accept: 'application/json', 'User-Agent': 'SenzuCommandDeck/1.0' };

  const activePromise = fetch(`${DDB_API_BASE}${prefix}/api/summons`, {
    headers,
    signal: AbortSignal.timeout(9000),
  }).then((r) => (r.ok ? r.json() : [])).catch(() => []);

  const pagedItems = [];
  for (let from = 0; from < 2500; from += 500) {
    try {
      const res = await fetch(`${DDB_API_BASE}${prefix}/api/summons-all-paged?p_from=${from}&p_to=${from + 499}`, {
        headers,
        signal: AbortSignal.timeout(9000),
      });
      if (!res.ok) break;
      const chunk = await res.json();
      if (!Array.isArray(chunk) || !chunk.length) break;
      pagedItems.push(...chunk);
      if (chunk.length < 500) break;
    } catch {
      break;
    }
  }

  const activeItems = await activePromise;
  const byId = new Map();
  for (const item of pagedItems) {
    if (item && item.id != null) byId.set(Number(item.id), item);
  }
  for (const item of (Array.isArray(activeItems) ? activeItems : [])) {
    if (item && item.id != null) {
      byId.set(Number(item.id), Object.assign({}, byId.get(Number(item.id)) || {}, item));
    }
  }

  const normalized = Array.from(byId.values())
    .map((item) => normalizeDokkanDbBanner(item, normRegion))
    .filter(Boolean);

  const activeOnes = normalized.filter((b) => b.status !== 'ended');
  const recentEnded = normalized
    .filter((b) => b.status === 'ended')
    .sort((a, b) => (Date.parse(b.endAt || b.startAt || 0) || 0) - (Date.parse(a.endAt || a.startAt || 0) || 0))
    .slice(0, 36);

  const combined = [...activeOnes, ...recentEnded].sort((a, b) => {
    const aCat = a.gashaCategoryId === 1 ? 0 : a.gashaCategoryId;
    const bCat = b.gashaCategoryId === 1 ? 0 : b.gashaCategoryId;
    if (a.status !== b.status) return a.status === 'active' ? -1 : 1;
    if (aCat !== bCat) return aCat - bCat;
    return (Number(b.sourceId) || 0) - (Number(a.sourceId) || 0);
  });

  return combined;
}

function parseWikiEventRows(tableHtml, region, statusFlag, defaultCat = null) {
  const out = [];
  const seen = new Set();
  const rows = String(tableHtml || '').matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi);
  for (const rowMatch of rows) {
    const row = rowMatch[1];
    if (/<th\b/i.test(row) && !/<a href="\/wiki\//i.test(row)) continue;
    const links = Array.from(row.matchAll(/<a href="\/wiki\/([^"#]+)"[^>]*title="([^"]+)"/gi));
    if (!links.length) continue;
    const bestLink = links.find((l) => !/^(Category|Special|File|Template):/i.test(l[1]) && !/All_Events|Weekly_Events|Special_Events|Story_Events|Dokkan_Events|Strike_Events|Prime_Battle_Events|Challenge_Events|Extreme_Z-Battle_Events/i.test(l[1]));
    if (!bestLink) continue;
    const pageSlug = decodeURIComponent(bestLink[1]);
    const title = decodeHtml(bestLink[2]);
    if (!title || /^(All Events|Weekly Events|Special Events|Story Events|Dokkan Events|Strike Events|Prime Battle Events|Extreme Z-Battle Events|Challenge Events)$/i.test(title)) continue;
    const key = `${region}:${pageSlug}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const imgMatch = row.match(/(?:data-src|src)="(https:\/\/static\.wikia[^"]+)"/i);
    const cdMatch = row.match(/<span class="countdowndate">([^<]+)<\/span>/i);
    const dateMatch = row.match(/(\d{1,2}\s+[A-Za-z]+\s+\d{4}(?:\s+\d{1,2}:\d{2}(?::\d{2})?\s*UTC)?)/i);
    const iso = parseUtcDateString(cdMatch ? cdMatch[1] : (dateMatch ? dateMatch[1] : ''));
    let effStatus = statusFlag;
    if (iso) {
      const targetMs = Date.parse(iso);
      if (!Number.isNaN(targetMs) && targetMs < Date.now()) {
        effStatus = 'ended';
      }
    }
    const category = defaultCat || classifyEventCategory(title, pageSlug);

    out.push({
      id: `wiki-ev-${region}-${pageSlug.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 64)}`,
      region,
      status: effStatus,
      category,
      title,
      wikiPage: pageSlug,
      imageUrl: imgMatch ? imgMatch[1] : '',
      startAt: effStatus === 'upcoming' ? iso : null,
      endAt: (effStatus === 'active' || effStatus === 'ended') ? iso : null,
      summary: effStatus === 'upcoming'
        ? `Upcoming ${category.toUpperCase()} event (${region.toUpperCase()})`
        : effStatus === 'ended'
          ? `Concluded ${category.toUpperCase()} event (${region.toUpperCase()})`
          : `Active ${category.toUpperCase()} event (${region.toUpperCase()})`,
      cheatSheetLoaded: false,
      weaknesses: [],
      stages: [],
      missions: [],
      sourceLinks: buildCrossSourceLinks(title, region, { kind: 'event', wikiPage: pageSlug }),
    });
  }
  return out;
}

function parseWikiSummonRows(chunkHtml, region, statusFlag) {
  const out = [];
  const seen = new Set();
  const rows = String(chunkHtml || '').matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi);
  for (const rowMatch of rows) {
    const row = rowMatch[1];
    const links = Array.from(row.matchAll(/<a href="\/wiki\/([^"#]+)"[^>]*title="([^"]+)"/gi));
    if (!links.length) continue;
    const link = links.find((l) => !/^(Category|Special|File|Template):/i.test(l[1]) && !/Keys_of_the_Past|All_Gachas/i.test(l[1]));
    if (!link) continue;
    const pageSlug = decodeURIComponent(link[1]);
    const title = decodeHtml(link[2]);
    if (!title || seen.has(pageSlug) || /^(All Gachas|Keys of the Past)$/i.test(title)) continue;
    seen.add(pageSlug);

    const imgMatch = row.match(/(?:data-src|src)="(https:\/\/static\.wikia[^"]+)"/i);
    const cdMatch = row.match(/<span class="countdowndate">([^<]+)<\/span>/i);
    const dateMatch = row.match(/(\d{1,2}\s+[A-Za-z]+\s+\d{4}(?:\s+\d{1,2}:\d{2}(?::\d{2})?\s*UTC)?)/i);
    const iso = parseUtcDateString(cdMatch ? cdMatch[1] : (dateMatch ? dateMatch[1] : ''));
    let effStatus = statusFlag;
    if (iso) {
      const targetMs = Date.parse(iso);
      if (!Number.isNaN(targetMs) && targetMs < Date.now()) {
        effStatus = 'ended';
      }
    }
    const bType = classifyBannerType(title);
    const profile = defaultBannerProfile(bType);
    const gashaCat = bType === 'ticket' ? 3 : bType === 'friend' ? 4 : 1;

    out.push({
      id: `wiki-ban-${region}-${pageSlug.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 64)}`,
      source: 'wiki',
      region,
      status: effStatus,
      gashaCategoryId: gashaCat,
      summonType: bType === 'ticket' ? 'ticket' : bType === 'friend' ? 'friend' : 'stone',
      bannerType: bType,
      title,
      description: `${effStatus === 'upcoming' ? 'Upcoming' : effStatus === 'ended' ? 'Concluded' : 'Active'} summon listed on DBZ Dokkan Wiki.`,
      wikiPage: pageSlug,
      imageUrl: imgMatch ? imgMatch[1] : '',
      fallbackImageUrl: '',
      startAt: effStatus === 'upcoming' ? iso : null,
      endAt: (effStatus === 'active' || effStatus === 'ended') ? iso : null,
      ...profile,
      treasureItemId: 0,
      coinImageUrl: '',
      currencyLabel: bType === 'ticket' ? 'Tickets' : 'DS',
      costPerSingle: profile.stoneCostSingle,
      costPerMulti: profile.stoneCostMulti,
      featuredCount: 7,
      unfeaturedCount: 180,
      srRate: 0.60,
      rRate: 0.30,
      featuredUnits: [],
      detailLoaded: false,
      sourceLinks: buildCrossSourceLinks(title, region, { kind: 'banner', wikiPage: pageSlug }),
    });
  }
  return out;
}

function extractImmunitiesFromText(text) {
  const t = String(text || '');
  const flags = [];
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

export async function fetchEventCheatSheet(pageSlug, region = 'global') {
  const cleanSlug = String(pageSlug || '').trim();
  if (!cleanSlug) throw new Error('Missing event page slug');
  const url = `${WIKI_API}?action=parse&page=${encodeURIComponent(cleanSlug)}&redirects=1&prop=text&format=json`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'SenzuCommandDeck/1.0 (local companion)' },
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`Wiki returned HTTP ${res.status}`);
  const data = await res.json();
  if (data.error) throw new Error(data.error.info || 'Wiki page not found');
  const html = data?.parse?.text?.['*'] || '';
  const title = decodeHtml(data?.parse?.title || cleanSlug.replace(/_/g, ' '));
  const plain = stripTags(html);

  const weaknesses = [];
  const weakIdx = html.search(/Weakness<\/th>|Weakness<\/div>|Weakness<\/b>/i);
  if (weakIdx >= 0) {
    const weakChunk = html.slice(weakIdx, weakIdx + 2200);
    for (const m of weakChunk.matchAll(/<a href="\/wiki\/([^":#]+)"[^>]*title="([^"]+)"/gi)) {
      const cat = decodeHtml(m[2]).replace(/\s*\(Category\)$/i, '');
      if (cat && !/No Weakness|Category|Increased Drop|Awakening/i.test(cat) && !weaknesses.includes(cat)) {
        weaknesses.push(cat);
      }
    }
  }
  const typeWeakMatches = Array.from(plain.matchAll(/\b(Super|Extreme)\s+(AGL|TEQ|INT|STR|PHY)\b/g)).map((m) => `${m[1]} ${m[2]}`);
  const uniqueTypeHints = [...new Set(typeWeakMatches)].slice(0, 6);

  const stages = [];
  const seenStages = new Set();
  for (const m of html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const rowHtml = m[1];
    const rowText = stripTags(rowHtml);
    if (!/(?:Stage\s+\d+|Lv\.?\s*\d+|Phase\s+\d+|Vs\.\s+)/i.test(rowText)) continue;
    if (rowText.length < 6 || rowText.length > 420) continue;
    const stageNameMatch = rowText.match(/^((?:Stage\s+\d+[^|]*|Lv\.?\s*\d+\b|Vs\.\s+[^|]+))/i);
    const stageTitle = (stageNameMatch ? stageNameMatch[1] : rowText.slice(0, 72)).trim();
    if (seenStages.has(stageTitle)) continue;
    seenStages.add(stageTitle);

    const drMatch = rowText.match(/(-?\d{2,3}%)/);
    const bossTypes = Array.from(rowHtml.matchAll(/alt="[^"]*?(AGL|TEQ|INT|STR|PHY)[^"]*"/gi)).map((tm) => tm[1].toUpperCase());
    const immunities = extractImmunitiesFromText(rowText);
    stages.push({
      name: stageTitle,
      bossTypes: [...new Set(bossTypes)].slice(0, 5),
      damageReduction: drMatch ? drMatch[1] : '',
      immunities,
      notes: rowText.slice(0, 220),
    });
    if (stages.length >= 16) break;
  }

  const missions = [];
  const missIdx = html.search(/id="Missions"|Missions<\/span>|<h[23][^>]*>Missions/i);
  if (missIdx >= 0) {
    const mChunk = html.slice(missIdx, missIdx + 12000);
    const seenM = new Set();
    for (const rowM of mChunk.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const txt = stripTags(rowM[1]);
      if (!txt || /Mission|Reward|Condition/i.test(txt) && txt.length < 32) continue;
      if (!/Clear|category|allies|turns|without|team|defeat|lv\./i.test(txt)) continue;
      const cats = [];
      for (const qm of txt.matchAll(/"([^"]+)"/g)) {
        if (qm[1].length >= 3 && qm[1].length <= 42) cats.push(qm[1]);
      }
      const types = Array.from(txt.matchAll(/\b(AGL|TEQ|INT|STR|PHY)\b/g)).map((x) => x[1]);
      const stoneM = txt.match(/x\s*(\d+)/i);
      const cleanDesc = txt.slice(0, 180);
      if (seenM.has(cleanDesc)) continue;
      seenM.add(cleanDesc);
      missions.push({
        description: cleanDesc,
        requiredCategories: [...new Set(cats)],
        requiredTypes: [...new Set(types)],
        reward: stoneM ? `${stoneM[1]} Dragon Stones` : 'Special Reward',
      });
      if (missions.length >= 14) break;
    }
  }

  const globalImmunities = extractImmunitiesFromText(plain);
  const rules = [];
  const infoIdx = html.search(/Additional Information/i);
  if (infoIdx >= 0) {
    const infoChunk = html.slice(infoIdx, infoIdx + 2400);
    for (const li of infoChunk.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)) {
      const t = stripTags(li[1]);
      if (t) rules.push(t);
    }
  }

  return {
    title,
    wikiPage: cleanSlug,
    weaknesses,
    typeHints: uniqueTypeHints,
    globalImmunities,
    rules: rules.slice(0, 8),
    stages,
    missions,
    cheatSheetLoaded: true,
    sourceLinks: buildCrossSourceLinks(title, region, { kind: 'event', wikiPage: cleanSlug }),
  };
}

export async function fetchDokkanDbBannerDetail(bannerId, region = 'global') {
  const normRegion = String(region || '').toLowerCase() === 'jp' ? 'jp' : 'global';
  const prefix = normRegion === 'jp' ? '/jp' : '';
  const lang = normRegion === 'jp' ? 'jp' : 'en';
  const code = Number(bannerId);
  if (!Number.isFinite(code) || code <= 0) throw new Error('Missing DokkanDB banner ID');

  const headers = { Accept: 'application/json', 'User-Agent': 'SenzuCommandDeck/1.0' };
  const [detArr, ratesArr] = await Promise.all([
    fetch(`${DDB_API_BASE}${prefix}/api/summons-details?code=${code}`, { headers, signal: AbortSignal.timeout(9000) })
      .then((r) => (r.ok ? r.json() : []))
      .catch(() => []),
    fetch(`${DDB_API_BASE}${prefix}/api/summon-rates?code=${code}`, { headers, signal: AbortSignal.timeout(9000) })
      .then((r) => (r.ok ? r.json() : []))
      .catch(() => []),
  ]);

  const det = Array.isArray(detArr) ? detArr[0] : detArr;
  const ratesDoc = Array.isArray(ratesArr) ? ratesArr[0] : ratesArr;
  if (!det && !ratesDoc) throw new Error(`DokkanDB returned no data for summon ${code}`);

  const baseNormalized = det ? normalizeDokkanDbBanner(det, normRegion) : {};
  const gashaItems = Array.isArray(det?.gasha_items) ? det.gasha_items : [];
  const steps = Array.isArray(ratesDoc?.raw_payload?.steps) ? ratesDoc.raw_payload.steps : [];
  const normalStep = steps[0]?.gasha_rates || {};
  const gssrStep = steps.find((s) => /guaranteed|gssr/i.test(String(s?.name || '')))?.gasha_rates || steps[steps.length - 1]?.gasha_rates || normalStep;

  const rarities = Array.isArray(normalStep.rarities) ? normalStep.rarities : [];
  const ssrTier = rarities.find((r) => Number(r.rarity) === 3);
  const srTier = rarities.find((r) => Number(r.rarity) === 2);
  const rTier = rarities.find((r) => Number(r.rarity) === 1);
  const gssrSsrTier = (Array.isArray(gssrStep.rarities) ? gssrStep.rarities : []).find((r) => Number(r.rarity) === 3) || ssrTier;

  const rateFeaturedIds = Array.isArray(normalStep.featured_card_ids) ? normalStep.featured_card_ids : [];
  const gashaCardIds = gashaItems.map((g) => Number(g.card_id)).filter((n) => Number.isFinite(n) && n > 0);
  const normalCardIds = Array.isArray(normalStep.normal_card_ids) ? normalStep.normal_card_ids.slice(-10) : [];
  const targetIds = (gashaCardIds.length ? gashaCardIds : (rateFeaturedIds.length ? rateFeaturedIds : normalCardIds)).slice(0, 24);

  let cardRows = [];
  let metaRows = [];
  if (targetIds.length) {
    const idsCsv = targetIds.join(',');
    [cardRows, metaRows] = await Promise.all([
      fetch(`${DDB_API_BASE}${prefix}/api/cards-by-ids?ids=${idsCsv}`, { headers, signal: AbortSignal.timeout(8000) })
        .then((r) => (r.ok ? r.json() : []))
        .catch(() => []),
      fetch(`${DDB_API_BASE}${prefix}/api/summon-card-metadata?card_ids=${idsCsv}`, { headers, signal: AbortSignal.timeout(8000) })
        .then((r) => (r.ok ? r.json() : []))
        .catch(() => []),
    ]);
  }

  const cardById = new Map((Array.isArray(cardRows) ? cardRows : []).map((c) => [Number(c.id), c]));
  const metaById = new Map((Array.isArray(metaRows) ? metaRows : []).map((m) => [Number(m.card_id), m]));
  const gashaMetaById = new Map(gashaItems.map((g) => [Number(g.card_id), g]));

  const featuredUnits = targetIds.map((cid) => {
    const c = cardById.get(cid) || {};
    const m = metaById.get(cid) || {};
    const gm = gashaMetaById.get(cid) || {};
    const elType = mapDokkanElement(c.element);
    const isLr = Boolean(m.awakens_to_lr || Number(m.max_awakening_rarity) >= 5);
    const rarityLabel = isLr ? 'LR' : (Number(c.rarity) >= 3 ? 'UR' : (Number(c.rarity) === 2 ? 'SR' : 'R'));
    const assetId = String(c.resource_id || cid);
    return {
      id: String(cid),
      assetId,
      name: cleanDokkanMarkup(c.name || `Card ${cid}`),
      title: cleanDokkanMarkup(c.subname || (gm.is_dokkan_fes ? 'Dokkan Festival' : gm.is_carnival_only ? 'Carnival Exclusive' : 'Featured Unit')),
      type: `${rarityLabel} ${elType}`,
      rarity: rarityLabel,
      isNew: Boolean(gm.is_new),
      isDokkanFes: Boolean(gm.is_dokkan_fes),
      imageURL: `https://cdn.dokkan.fyi/assets/${lang}/character/thumb/card_${assetId}_thumb/card_${assetId}_thumb.png`,
      fallbackThumb: `${DDB_STORAGE_BASE}/mirror/character/thumb/card_${assetId}_thumb/card_${assetId}_thumb.png`,
    };
  });

  const featuredRate = ssrTier ? Number(ssrTier.featured_rate || 0) / 100 : (baseNormalized.featuredRate ?? 0.05);
  const unfeaturedRate = ssrTier ? Number(ssrTier.normal_rate || 0) / 100 : (baseNormalized.unfeaturedRate ?? 0.05);
  const gssrFeaturedRate = gssrSsrTier ? Number(gssrSsrTier.featured_rate || 0) / 100 : (baseNormalized.gssrFeaturedRate ?? featuredRate);
  const featuredCount = ssrTier && Number(ssrTier.featured_cards_num) > 0
    ? Number(ssrTier.featured_cards_num)
    : Math.max(featuredUnits.length || 1, baseNormalized.featuredCount || 7);

  return {
    ...baseNormalized,
    featuredCount,
    featuredRate,
    unfeaturedRate,
    hasGssrTenthSlot: gssrFeaturedRate > featuredRate || steps.some((s) => /guaranteed/i.test(String(s?.name || ''))) || baseNormalized.summonType === 'stone',
    gssrFeaturedRate,
    unfeaturedCount: ssrTier && Number(ssrTier.normal_cards_num) > 0 ? Number(ssrTier.normal_cards_num) : 180,
    srRate: srTier ? Number(srTier.total_rate || 0) / 100 : (baseNormalized.srRate ?? 0.60),
    rRate: rTier ? Number(rTier.total_rate || 0) / 100 : (baseNormalized.rRate ?? 0.30),
    stepsSummary: steps.map((s) => ({
      step: s.step,
      name: s.name,
      ssrRate: s.gasha_rates?.rarities?.find((r) => Number(r.rarity) === 3)?.total_rate || '',
      featuredRate: s.gasha_rates?.rarities?.find((r) => Number(r.rarity) === 3)?.featured_rate || '',
    })),
    featuredUnits,
    detailLoaded: true,
  };
}

export async function fetchBannerDetail(pageSlugOrOpts, region = 'global') {
  const opts = typeof pageSlugOrOpts === 'object' && pageSlugOrOpts !== null
    ? pageSlugOrOpts
    : { pageSlug: /^\d+$/.test(String(pageSlugOrOpts || '').trim()) ? '' : String(pageSlugOrOpts || ''), sourceId: /^\d+$/.test(String(pageSlugOrOpts || '').trim()) ? Number(pageSlugOrOpts) : 0 };

  if (opts.sourceId && Number(opts.sourceId) > 0) {
    return fetchDokkanDbBannerDetail(Number(opts.sourceId), region);
  }

  const cleanSlug = String(opts.pageSlug || '').trim();
  if (!cleanSlug) throw new Error('Missing banner ID or page slug');
  const url = `${WIKI_API}?action=parse&page=${encodeURIComponent(cleanSlug)}&redirects=1&prop=text&format=json`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'SenzuCommandDeck/1.0 (local companion)' },
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`Wiki returned HTTP ${res.status}`);
  const data = await res.json();
  if (data.error) throw new Error(data.error.info || 'Banner page not found');
  const html = data?.parse?.text?.['*'] || '';
  const plain = stripTags(html);
  const title = decodeHtml(data?.parse?.title || cleanSlug.replace(/_/g, ' '));
  const bannerType = classifyBannerType(title);
  const defaults = defaultBannerProfile(bannerType);

  const featCountM = plain.match(/Featured\s*\((\d+)\)\s*(\d+(?:\.\d+)?)%/i);
  const unfeatCountM = plain.match(/\)\s*\((\d{2,4})\)\s*(\d+(?:\.\d+)?)%\s*\(/i) || plain.match(/Non-Featured[\s\S]{0,60}?(\d+)%/i);
  const gssrM = plain.match(/Featured\s*(\d+)%\s*Non-Featured\s*(\d+)%/i);
  const srM = plain.match(/SR\s*(\d+)%/i);
  const rM = plain.match(/\bR\s*(\d+)%/i);

  const featuredUnits = [];
  const seenCardIds = new Set();
  for (const m of html.matchAll(/<a href="\/wiki\/([^":#]+)"[^>]*title="([^"]+)"[^>]*>[\s\S]{0,400}?(?:data-src|src)="(https:\/\/static\.wikia[^"]*?Card_(\d{6,8})_thumb\.png[^"]*)"/gi)) {
    const wikiPage = decodeURIComponent(m[1]);
    const fullName = decodeHtml(m[2]);
    const thumb = m[3];
    const assetId = m[4];
    const cardId = /^[14]\d{5,7}$/.test(assetId) && assetId.endsWith('0') ? assetId.slice(0, -1) + '1' : assetId;
    if (seenCardIds.has(cardId)) continue;
    if (/All_Gachas|Gachas_|Category:/i.test(wikiPage)) continue;
    seenCardIds.add(cardId);
    featuredUnits.push({
      id: cardId,
      assetId,
      name: fullName,
      wikiPage,
      imageURL: `https://cdn.dokkan.fyi/assets/en/character/thumb/card_${assetId}_thumb/card_${assetId}_thumb.png`,
      fallbackThumb: thumb,
    });
    if (featuredUnits.length >= 16) break;
  }

  let coinType = defaults.coinType;
  if (/Carnival Coin|Teal/i.test(plain)) coinType = 'Carnival Coin';
  else if (/Legendary Summon Coin|Yellow/i.test(plain)) coinType = 'Legendary Coin';
  else if (/Dokkan Festival Coin|Red/i.test(plain)) coinType = 'Dokkan Fest Coin';
  else if (/No .*Coin/i.test(plain)) coinType = 'None';

  const featuredCount = featCountM ? Number(featCountM[1]) : Math.max(7, featuredUnits.length || 7);
  const featuredRate = featCountM ? Number(featCountM[2]) / 100 : defaults.featuredRate;
  const unfeaturedCount = unfeatCountM && unfeatCountM[1] ? Number(unfeatCountM[1]) : 180;
  const unfeaturedRate = unfeatCountM && unfeatCountM[2]
    ? Number(unfeatCountM[2]) / 100
    : (unfeatCountM && !unfeatCountM[2] ? Number(unfeatCountM[1]) / 100 : defaults.unfeaturedRate);

  return {
    title,
    wikiPage: cleanSlug,
    bannerType,
    coinType,
    featuredCount,
    featuredRate,
    unfeaturedCount,
    unfeaturedRate,
    hasGssrTenthSlot: /Guaranteed.*per Multi-Summon/i.test(plain) || defaults.hasGssrTenthSlot,
    gssrFeaturedRate: gssrM ? Number(gssrM[1]) / 100 : defaults.gssrFeaturedRate,
    srRate: srM ? Number(srM[1]) / 100 : 0.60,
    rRate: rM ? Number(rM[1]) / 100 : 0.30,
    featuredUnits,
    detailLoaded: true,
    sourceLinks: buildCrossSourceLinks(title, region, { kind: 'banner', wikiPage: cleanSlug }),
  };
}

async function fetchFyiPublicNews(region = 'global') {
  const out = [];
  const res = await fetch(`${FYI_BASE}/news`, {
    headers: { 'User-Agent': 'SenzuCommandDeck/1.0', Accept: 'text/html' },
    signal: AbortSignal.timeout(9000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const html = await res.text();
  const seen = new Set();
  for (const m of html.matchAll(/<a[^>]+href="(\/news\/(\d+))"[^>]*>([\s\S]*?)<\/a>/gi)) {
    const href = m[1];
    const id = m[2];
    const title = stripTags(m[3]);
    if (!title || seen.has(id)) continue;
    seen.add(id);
    const lower = title.toLowerCase();
    const kind = /maintenance/.test(lower)
      ? 'maintenance'
      : /upcoming content|data download|ddl/.test(lower)
        ? 'ddl'
        : /campaign|celebration|festival|anniversary/.test(lower)
          ? 'celebration'
          : 'news';
    out.push({
      id: `fyi-news-${id}`,
      region,
      kind,
      title,
      summary: `Official announcement mirrored on DOKKAN.FYI (${region.toUpperCase()}).`,
      publishedAt: null,
      sourceName: 'DOKKAN.FYI',
      sourceUrl: `${FYI_BASE}${href}`,
      sourceLinks: buildCrossSourceLinks(title, region, { kind: 'news', dokkanfyi: `${FYI_BASE}${href}` }),
    });
  }
  return out;
}

async function probeOptionalCommunitySite(url, sourceName) {
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/json',
      },
      signal: AbortSignal.timeout(6500),
    });
    const text = await res.text();
    if (res.status === 403 || /Attention Required! \| Cloudflare|Just a moment\.\.\./i.test(text)) {
      return { status: 'cloudflare_protected', note: `${sourceName} Cloudflare shield active; direct links enabled`, count: 0 };
    }
    if (!res.ok) {
      return { status: 'unavailable', note: `${sourceName} returned HTTP ${res.status}`, count: 0 };
    }
    return { status: 'ok', note: `${sourceName} reachable`, count: 1 };
  } catch (err) {
    return { status: 'unavailable', note: err instanceof Error ? err.message : String(err), count: 0 };
  }
}

export async function scanLiveIntel({ region = 'global', maxEventDetails = 6, maxBannerDetails = 6 } = {}) {
  const normRegion = String(region || '').toLowerCase() === 'jp' ? 'jp' : 'global';
  const syncedAt = new Date().toISOString();

  const sourcesStatus = {
    wiki: { label: 'Dokkan Wiki', status: 'pending', count: 0, note: '' },
    dokkanfyi: { label: 'DOKKAN.FYI', status: 'pending', count: 0, note: '' },
    dokkaninfo: { label: 'DokkanInfo', status: 'pending', count: 0, note: '' },
    dokkandb: { label: 'DokkanDB', status: 'pending', count: 0, note: '' },
  };

  let events = [];
  let banners = [];
  let news = [];
  let schedule = [];
  let currentCampaign = null;

  const [wikiFrontRes, wikiChallengeRes, wikiEzaRes, fyiNewsRes, infoProbe, ddbSummonsRes] = await Promise.allSettled([
    fetch(`${WIKI_API}?action=parse&page=Dragon_Ball_Z_Dokkan_Battle_Wiki&prop=text&format=json`, { signal: AbortSignal.timeout(10000) }).then((r) => r.json()),
    fetch(`${WIKI_API}?action=parse&page=Challenge_Events&prop=text&format=json`, { signal: AbortSignal.timeout(10000) }).then((r) => r.json()),
    fetch(`${WIKI_API}?action=parse&page=Extreme_Z-Battle_Events&prop=text&format=json`, { signal: AbortSignal.timeout(10000) }).then((r) => r.json()),
    fetchFyiPublicNews(normRegion),
    probeOptionalCommunitySite(normRegion === 'jp' ? 'https://jpnen.dokkaninfo.com/' : 'https://glben.dokkaninfo.com/', 'DokkanInfo'),
    fetchDokkanDbSummons(normRegion),
  ]);

  const ddbBanners = ddbSummonsRes.status === 'fulfilled' && Array.isArray(ddbSummonsRes.value) ? ddbSummonsRes.value : [];
  if (ddbBanners.length) {
    banners.push(...ddbBanners);
  }

  if (wikiFrontRes.status === 'fulfilled' && wikiFrontRes.value?.parse?.text?.['*']) {
    const wh = wikiFrontRes.value.parse.text['*'];

    // 1. Current Campaign
    const campIdx = wh.indexOf('Current Campaign');
    if (campIdx >= 0) {
      const campEnd = wh.indexOf('New and Upcoming Cards', campIdx);
      const campHtml = wh.slice(campIdx, campEnd > campIdx ? campEnd : campIdx + 3500);
      const cTitleM = campHtml.match(/<b>([^<]+)<\/b>/i);
      const cImgM = campHtml.match(/(?:data-src|src)="(https:\/\/static\.wikia[^"]+)"/i);
      const cEndM = campHtml.match(/<span class="countdowndate">([^<]+)<\/span>/i);
      const cLinkM = campHtml.match(/<a href="\/wiki\/([^"#]+)"[^>]*title="([^"]+)"/i);
      if (cTitleM) {
        currentCampaign = {
          title: decodeHtml(cTitleM[1]),
          wikiPage: cLinkM ? decodeURIComponent(cLinkM[1]) : '',
          imageUrl: cImgM ? cImgM[1] : '',
          endAt: cEndM ? parseUtcDateString(cEndM[1]) : null,
        };
        schedule.push({
          id: `camp-${normRegion}`,
          region: normRegion,
          kind: 'celebration',
          title: currentCampaign.title,
          startsAt: null,
          endsAt: currentCampaign.endAt,
          sourceName: 'Dokkan Wiki',
          sourceUrl: currentCampaign.wikiPage ? `${WIKI_BASE}${currentCampaign.wikiPage}` : `${WIKI_BASE}Dragon_Ball_Z_Dokkan_Battle_Wiki`,
        });
      }
    }

    // 2. Current and Upcoming Events
    const evStart = wh.indexOf('Current and Upcoming Events');
    const evEnd = wh.indexOf('Current and Upcoming Summons', evStart);
    if (evStart >= 0) {
      const evHtml = wh.slice(evStart, evEnd > evStart ? evEnd : evStart + 120000);
      const evTables = Array.from(evHtml.matchAll(/<table[\s\S]*?<\/table>/gi));
      if (evTables.length >= 1) {
        events.push(...parseWikiEventRows(evTables[0][0], normRegion, 'active'));
      }
      if (evTables.length >= 2 && !/No upcoming events/i.test(evTables[1][0])) {
        events.push(...parseWikiEventRows(evTables[1][0], normRegion, 'upcoming'));
      }
    }

    // 3. Current and Upcoming Summons (enrich DokkanDB or append Wiki-only summons)
    const sumStart = wh.indexOf('Current and Upcoming Summons');
    const sumEnd = wh.indexOf('More Links', sumStart);
    if (sumStart >= 0) {
      const sumHtml = wh.slice(sumStart, sumEnd > sumStart ? sumEnd : sumStart + 35000);
      const sumTables = Array.from(sumHtml.matchAll(/<table[\s\S]*?<\/table>/gi));
      const wikiBanners = [];
      if (sumTables.length >= 1) {
        wikiBanners.push(...parseWikiSummonRows(sumTables[0][0], normRegion, 'active'));
      }
      if (sumTables.length >= 2 && !/No upcoming/i.test(sumTables[1][0])) {
        wikiBanners.push(...parseWikiSummonRows(sumTables[1][0], normRegion, 'upcoming'));
      }
      for (const wb of wikiBanners) {
        const wbLower = wb.title.toLowerCase();
        const match = banners.find((b) => {
          const bl = b.title.toLowerCase();
          return bl === wbLower || (wb.status === 'active' && (bl.includes(wbLower.slice(0, 18)) || wbLower.includes(bl.slice(0, 18))));
        });
        if (match) {
          if (!match.wikiPage && wb.wikiPage) {
            match.wikiPage = wb.wikiPage;
            match.sourceLinks = buildCrossSourceLinks(match.title, normRegion, {
              kind: 'banner',
              dokkandb: match.sourceLinks?.dokkandb,
              dokkanfyi: match.sourceLinks?.dokkanfyi,
              wikiPage: wb.wikiPage,
            });
          }
          if (!match.imageUrl && wb.imageUrl) match.imageUrl = wb.imageUrl;
        } else {
          banners.push(wb);
        }
      }
    }

    // 4. New & Upcoming Cards -> Upcoming Banner drops + Schedule / DDL entries
    const cardsStart = wh.indexOf('New and Upcoming Cards');
    const cardsEnd = wh.indexOf('Current and Upcoming Events', cardsStart);
    if (cardsStart >= 0) {
      const cardsHtml = wh.slice(cardsStart, cardsEnd > cardsStart ? cardsEnd : cardsStart + 35000);
      for (const r of cardsHtml.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
        const linkM = r[1].match(/<a href="\/wiki\/([^"#]+)"[^>]*title="([^"]+)"/i);
        const dateM = r[1].match(/(\d{1,2}\s+[A-Za-z]+\s+\d{4})/);
        if (!linkM) continue;
        const pageSlug = decodeURIComponent(linkM[1]);
        const title = decodeHtml(linkM[2]);
        const iso = dateM ? parseUtcDateString(dateM[1]) : null;
        const isUp = /Upcoming_Cards/i.test(cardsHtml.slice(0, r.index));

        if (title && !schedule.some((s) => s.title === title) && !/All Cards|New Released Cards|Upcoming Cards/i.test(title)) {
          schedule.push({
            id: `card-rel-${normRegion}-${schedule.length}`,
            region: normRegion,
            kind: isUp ? 'ddl' : 'celebration',
            title: `${isUp ? 'Upcoming Drop: ' : 'New Release: '}${title}`,
            startsAt: iso,
            endsAt: null,
            sourceName: 'Dokkan Wiki',
            sourceUrl: `${WIKI_BASE}${encodeURIComponent(pageSlug)}`,
          });
        }

        if (isUp && /Dokkan Festival|Legendary Summon|Carnival|Rising Dragon/i.test(title) && !banners.some((b) => b.wikiPage === pageSlug || b.title.toLowerCase() === title.toLowerCase())) {
          const bType = classifyBannerType(title);
          const prof = defaultBannerProfile(bType);
          banners.push({
            id: `wiki-rel-ban-${normRegion}-${banners.length}`,
            source: 'wiki',
            region: normRegion,
            status: 'upcoming',
            gashaCategoryId: 1,
            summonType: 'stone',
            bannerType: bType,
            title,
            description: `${isUp ? 'Upcoming' : 'Active'} spotlight summon from Dokkan Wiki.`,
            wikiPage: pageSlug,
            imageUrl: '',
            fallbackImageUrl: '',
            startAt: iso,
            endAt: null,
            ...prof,
            treasureItemId: 0,
            coinImageUrl: '',
            currencyLabel: 'DS',
            costPerSingle: prof.stoneCostSingle,
            costPerMulti: prof.stoneCostMulti,
            featuredCount: 7,
            unfeaturedCount: 180,
            srRate: 0.60,
            rRate: 0.30,
            featuredUnits: [],
            detailLoaded: false,
            sourceLinks: buildCrossSourceLinks(title, normRegion, { kind: 'banner', wikiPage: pageSlug }),
          });
        }
      }
    }

    sourcesStatus.wiki = {
      label: 'Dokkan Wiki',
      status: 'ok',
      count: events.length + banners.filter((b) => b.source === 'wiki').length,
      note: `Synced ${events.length} events via Wiki`,
    };
  } else {
    sourcesStatus.wiki = { label: 'Dokkan Wiki', status: 'unavailable', count: 0, note: 'Wiki front page unavailable' };
  }

  // Enrich events with evergreen top Challenge / Red Zone / EZA cheat-sheet targets
  if (wikiChallengeRes.status === 'fulfilled' && wikiChallengeRes.value?.parse?.text?.['*']) {
    const chEvents = parseWikiEventRows(wikiChallengeRes.value.parse.text['*'], normRegion, 'active', 'challenge');
    const prioritized = chEvents.filter((e) => /Red Zone|Magnificent|Battle Road|Fighting Legend|Festival of Battles|Mortal Will|Divine Wrath/i.test(e.title));
    for (const ev of prioritized.slice(-12).reverse()) {
      if (!events.some((x) => x.wikiPage === ev.wikiPage)) events.push(ev);
    }
  }
  if (wikiEzaRes.status === 'fulfilled' && wikiEzaRes.value?.parse?.text?.['*']) {
    const ezaEvents = parseWikiEventRows(wikiEzaRes.value.parse.text['*'], normRegion, 'active', 'eza');
    for (const ev of ezaEvents.slice(-12).reverse()) {
      if (!events.some((x) => x.wikiPage === ev.wikiPage)) events.push(ev);
    }
  }

  // Hydrate detailed cheat sheets for top Challenge & EZA events
  const cheatTargets = events.filter((e) => e.category === 'challenge' || e.category === 'eza').slice(0, maxEventDetails);
  const cheatResults = await Promise.allSettled(cheatTargets.map((ev) => fetchEventCheatSheet(ev.wikiPage, normRegion)));
  cheatResults.forEach((r, idx) => {
    if (r.status === 'fulfilled') {
      Object.assign(cheatTargets[idx], r.value);
    }
  });

  // Hydrate detailed featured pools & exact rates for top active banners
  const bannerTargets = banners.filter((b) => b.status !== 'ended').slice(0, maxBannerDetails);
  const bannerResults = await Promise.allSettled(bannerTargets.map((b) => fetchBannerDetail({ sourceId: b.sourceId, pageSlug: b.wikiPage }, normRegion)));
  bannerResults.forEach((r, idx) => {
    if (r.status === 'fulfilled') {
      Object.assign(bannerTargets[idx], r.value);
    }
  });

  if (fyiNewsRes.status === 'fulfilled') {
    news.push(...fyiNewsRes.value);
    sourcesStatus.dokkanfyi = { label: 'DOKKAN.FYI', status: 'ok', count: fyiNewsRes.value.length, note: `${fyiNewsRes.value.length} public news items` };
  } else {
    sourcesStatus.dokkanfyi = { label: 'DOKKAN.FYI', status: 'unavailable', count: 0, note: fyiNewsRes.reason?.message || 'Fetch error' };
  }

  if (infoProbe.status === 'fulfilled') {
    sourcesStatus.dokkaninfo = { label: 'DokkanInfo', ...infoProbe.value };
  }
  sourcesStatus.dokkandb = ddbBanners.length
    ? { label: 'DokkanDB', status: 'ok', count: ddbBanners.length, note: `Synced ${ddbBanners.length} summons via DokkanDB` }
    : { label: 'DokkanDB', status: 'unavailable', count: 0, note: 'DokkanDB feed unavailable' };

  // Mirror events/banners deadlines into schedule timeline
  events.forEach((ev) => {
    if (ev.endAt || ev.startAt) {
      schedule.push({
        id: `sched-ev-${ev.id}`,
        region: normRegion,
        kind: ev.status === 'upcoming' ? 'ddl' : 'event',
        title: ev.title,
        startsAt: ev.startAt,
        endsAt: ev.endAt,
        sourceName: 'Dokkan Wiki',
        sourceUrl: ev.sourceLinks.wiki,
      });
    }
  });
  banners.forEach((b) => {
    if (b.endAt || b.startAt) {
      schedule.push({
        id: `sched-ban-${b.id}`,
        region: normRegion,
        kind: 'banner',
        title: b.title,
        startsAt: b.startAt,
        endsAt: b.endAt,
        sourceName: 'Dokkan Wiki',
        sourceUrl: b.sourceLinks.wiki,
      });
    }
  });

  return {
    region: normRegion,
    syncedAt,
    currentCampaign,
    sourcesStatus,
    events,
    banners,
    news,
    schedule,
  };
}
