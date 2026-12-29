/* Senzu Ledger — local-first Dokkan box companion.
   The community GraphQL source used by the catalog is optional;
box progress stays local. */
(function () {
  'use strict';
var API = 'https://dokkanapi.azurewebsites.net/graphql';
var FIELDS = 'id name title rarity class type cost maxLevel maxSALevel imageURL leaderSkill ezaLeaderSkill superAttack ezaSuperAttack ultraSuperAttack ezaUltraSuperAttack passive ezaPassive activeSkill activeSkillCondition ezaActiveSkill ezaActiveSkillCondition transformationCondition links categories kiMeter baseHP maxLevelHP freeDupeHP rainbowHP baseAttack maxLevelAttack freeDupeAttack rainbowAttack baseDefence maxDefence freeDupeDefence rainbowDefence kiMultiplier';
var STORAGE = 'senzu-ledger-v1';
var VISUAL_STORAGE = 'senzu-visual-refs-v1';
var CURSOR_SKINS = {'orange':'SenzuPointer.png','capsule-blue':'SenzuPointer-CapsuleBlue.png','namek-green':'SenzuPointer-NamekGreen.png','saiyan-gold':'SenzuPointer-SaiyanGold.png','frieza-purple':'SenzuPointer-FriezaPurple.png','majin-pink':'SenzuPointer-MajinPink.png','kai-teal':'SenzuPointer-KaiTeal.png','system':null};
var CURSOR_SETTING_NAMES = {'Senzu Orange':'orange','Capsule Blue':'capsule-blue','Namek Green':'namek-green','Saiyan Gold':'saiyan-gold','Frieza Purple':'frieza-purple','Majin Pink':'majin-pink','Kai Teal':'kai-teal','Windows Default':'system'};
var $ = function (s, root) {
  return (root || document).querySelector(s);
};
var $$ = function (s, root) {
  return Array.prototype.slice.call((root || document).querySelectorAll(s));
};
// Icons live in the sprite at the top of index.html (Lucide, ISC licence).
function icon(name) {
  return '<svg class="icon" aria-hidden="true"><use href="#i-' + name + '"></use></svg>';
}
var blankState = function () {
  return {
  box: [], catalog: [], team: [null,null,null,null,null,null], friend: null, subLeader: null, teamMode: 'standard', supportMemory: null, teamName: 'Untitled team', savedTeams: [], resources: {}, filters: {
  type:'',class:'',rarity:'',progress:''}, layout:'grid', dismissRibbon:false, cursorSkin:'orange',
  region: 'global', oracleFeedUrl: '', oracleFeedToken: '', intelSyncSource: 'auto', simAudio: true};
};
var state;
var storedStateRaw = null;
var storedStateUnreadable = false;
try {
  storedStateRaw = localStorage.getItem(STORAGE);
  state = Object.assign(blankState(), JSON.parse(storedStateRaw || '{}'));
} catch (_) {
  state = blankState();
  // An unreadable save must survive the next save(): keep the raw text under its own key.
  if (storedStateRaw) {
    storedStateUnreadable = true;
    try { localStorage.setItem(STORAGE + '-unreadable-' + Date.now(), storedStateRaw); } catch (_e) {}
  }
}
var visualRefs={};
try{
  visualRefs=JSON.parse(localStorage.getItem(VISUAL_STORAGE)||'{}')||{};
}catch(_){
  visualRefs={};
}
  state.box = Array.isArray(state.box) ? state.box : [];
state.catalog = Array.isArray(state.catalog) ? state.catalog : [];
state.team = Array.isArray(state.team) ? state.team.slice(0,6) : blankState().team;
while (state.team.length < 6) state.team.push(null);
state.teamMode = state.teamMode === 'clash' ? 'clash' : 'standard';
state.subLeader = state.subLeader ? String(state.subLeader) : null;
state.supportMemory = (state.supportMemory && typeof state.supportMemory === 'object' && state.supportMemory.name) ? state.supportMemory : null;
state.savedTeams = Array.isArray(state.savedTeams) ? state.savedTeams : [];
state.resources = state.resources || {};
state.filters = Object.assign(blankState().filters, state.filters || {});
var cursorSettingFromUrl = new URLSearchParams(window.location.search).get('cursor');
if (cursorSettingFromUrl && Object.prototype.hasOwnProperty.call(CURSOR_SETTING_NAMES, cursorSettingFromUrl)) {
  state.cursorSkin = CURSOR_SETTING_NAMES[cursorSettingFromUrl];
try {
  window.history.replaceState(null, document.title, window.location.pathname + window.location.hash);
} catch (_) {}
  }
if (!Object.prototype.hasOwnProperty.call(CURSOR_SKINS, state.cursorSkin)) state.cursorSkin = 'orange';
function resolveLocalAsset(relPath) {
  var p = String(relPath || '').replace(/^\/+/, '');
  var map = (typeof window !== 'undefined' && window.__SENZU_PORTABLE_ASSETS__) ? window.__SENZU_PORTABLE_ASSETS__ : null;
  if (map && Object.prototype.hasOwnProperty.call(map, p)) return map[p];
  return p;
}
function readPortableSeed() {
  try {
    var el = (typeof document !== 'undefined' && typeof document.getElementById === 'function') ? document.getElementById('senzu-portable-seed') : null;
    if (!el || !el.textContent) return null;
    return JSON.parse(el.textContent);
  } catch (_) {
    return null;
  }
}
function applyCursorSkin(skin) {
  var file = Object.prototype.hasOwnProperty.call(CURSOR_SKINS, skin) ? CURSOR_SKINS[skin] : CURSOR_SKINS.orange;
  var resolved = file ? resolveLocalAsset(file) : null;
  var cursor = resolved ? 'url("' + resolved + '") 3 2, auto' : 'auto';
  document.documentElement.style.setProperty('--senzu-cursor', cursor);
}
  applyCursorSkin(state.cursorSkin);
var inWindowsApp = false;
var activeView = 'box', activeSlot = null, teamSelectMode = false, detailTab = 'progress', currentDetails = null, importPreview = null, currentSearch = '', catalogLoading = false;
var fyiSearchResults = [], fyiSearchStatus = 'idle', fyiSearchRequest = 0, fyiSearchTimer = null, fyiSearchType = '', fyiSearchRarity = '';
var ocrWorkerPromise = null, liveScanSession = null;
function esc(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
});
}
function norm(v) {
  return String(v || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
}
function cardAssetId(id) {
  var raw = String(id || '').trim();
  if (/^[14]\d{5,7}$/.test(raw)) return raw.slice(0, -1) + '0';
  return raw;
}
function cardThumbUrl(id) {
  var aid = cardAssetId(id);
  if (!/^\d{6,8}$/.test(aid)) return '';
  var safe = encodeURIComponent(aid);
  return 'https://cdn.dokkan.fyi/assets/en/character/thumb/card_' + safe + '_thumb/card_' + safe + '_thumb.png';
}
function cardCharacterArtUrl(id) {
  var aid = cardAssetId(id);
  if (!/^\d{6,8}$/.test(aid)) return '';
  var safe = encodeURIComponent(aid);
  return 'https://cdn.dokkan.fyi/assets/en/character/card/' + safe + '/card_' + safe + '_character.png';
}
function cardBgUrl(id) {
  var aid = cardAssetId(id);
  if (!/^\d{6,8}$/.test(aid)) return '';
  var safe = encodeURIComponent(aid);
  return 'https://cdn.dokkan.fyi/assets/en/character/card/' + safe + '/card_' + safe + '_bg.png';
}
function cardEffectUrl(id) {
  var aid = cardAssetId(id);
  if (!/^\d{6,8}$/.test(aid)) return '';
  var safe = encodeURIComponent(aid);
  return 'https://cdn.dokkan.fyi/assets/en/character/card/' + safe + '/card_' + safe + '_effect.png';
}
function cardCutinUrl(id) {
  var aid = cardAssetId(id);
  if (!/^\d{6,8}$/.test(aid)) return '';
  var safe = encodeURIComponent(aid);
  return 'https://cdn.dokkan.fyi/assets/en/character/card/' + safe + '/card_' + safe + '_cutin.png';
}
function fixCardImageUrl(url, id) {
  var u = String(url || '').trim();
  if (u.indexOf('//') === 0) u = 'https:' + u;
  else if (u.indexOf('/') === 0) u = 'https://cdn.dokkan.fyi' + u;
  var brokenCutin = u.match(/cdn\.dokkan\.fyi\/assets\/en\/character\/card\/([14]\d{5,7})\/card_\1_cutin\.(?:png|avif|webp)$/i);
  if (brokenCutin && !/0$/.test(brokenCutin[1])) return cardThumbUrl(id || brokenCutin[1]);
  var brokenThumb = u.match(/cdn\.dokkan\.fyi\/assets\/en\/character\/thumb\/card_([14]\d{5,7})_thumb\//i);
  if (brokenThumb && !/0$/.test(brokenThumb[1])) return cardThumbUrl(id || brokenThumb[1]);
  if (!u && /^[14]\d{5,7}$/.test(String(id || '').trim())) return cardThumbUrl(id);
  return u;
}
function matchesNameOrTitle(c, query) {
  var q = norm(query);
  if (!q) return true;
  var target = norm((c && c.name ? c.name : '') + ' ' + (c && c.title ? c.title : ''));
  if (!target) return false;
  var tokens = q.split(/\s+/).filter(Boolean);
  return tokens.every(function (tok) { return target.indexOf(tok) >= 0; });
}
function getCardAnimationTags(c) {
  if (!c) return [];
  var tags = [];
  var pushTag = function (label) {
    if (tags.indexOf(label) < 0) tags.push(label);
  };
  var saText = [c.superAttack, c.ezaSuperAttack].filter(Boolean).join('\n');
  var ultraText = [c.ultraSuperAttack, c.ezaUltraSuperAttack].filter(Boolean).join('\n');
  var unitText = [c.unitSuperAttack].filter(Boolean).join('\n');
  var passiveText = [c.passive, c.ezaPassive].filter(Boolean).join('\n');
  var activeText = [c.activeSkill, c.ezaActiveSkill, c.activeSkillCondition, c.ezaActiveSkillCondition].filter(Boolean).join('\n');
  var standbyText = [c.standbySkill, c.standbyCondition].filter(Boolean).join('\n');
  var finishText = [c.finishSkill].filter(Boolean).join('\n');
  var transText = [c.transformationCondition].filter(Boolean).join('\n');
  var kitText = [saText, ultraText, unitText, passiveText, activeText, standbyText, finishText, transText, c.introSkill, c.domainSkill, c.revivalSkill].filter(Boolean).join('\n');

  if (c.introSkill || /entrance\s+animation|upon\s+the\s+character'?s\s+entry/i.test(passiveText)) pushTag('INTRO');
  if (saText && (!ultraText || /\(\s*\d*\s*Ki,\s*Normal\s*\)/i.test(saText) || saText.split(/\n/).some(function (line) {
    return line.trim() && !/\(\s*\d*\s*Ki,\s*(?:Ultra|Unit)\s*\)/i.test(line);
  }))) pushTag('SUPER ATTACK');
  if (ultraText || /\(\s*\d*\s*Ki,\s*Ultra\s*\)|ultra\s+super\s+attack/i.test(saText)) pushTag('ULTRA SUPER');
  if (unitText || /\(\s*\d*\s*Ki,\s*Unit\s*\)|unit\s+super\s+attack/i.test(saText)) pushTag('UNIT SUPER');
  if (c.activeSkill || c.ezaActiveSkill) pushTag('ACTIVE');
  if (c.standbySkill) pushTag('STANDBY');
  if (finishText || /\bfinish\s+(?:skill|effects?)\b/i.test(standbyText + '\n' + transText)) pushTag('FINISH');
  if (c.domainSkill || /\bcreates?\s+(?:the\s+)?domain\b|\bdomain\s+effect/i.test(kitText)) pushTag('DOMAIN');
  if (c.revivalSkill || /\brevival\s+skill\b|\brevives?\s+with\b/i.test(passiveText + '\n' + activeText)) pushTag('REVIVAL');
  if (/\bcounters?\b.*(?:tremendous|ferocious|enormous)\s+power|\bcounter\s+attack/i.test(passiveText)) pushTag('COUNTER');
  if (/turning\s+into\s+giant\s+ape|\bturns?\s+into\s+(?:a\s+)?(?:giant|great)\s+ape|\bgiant\s+form\b|\benters?\s+rage\b|\(giant\s+ape\)|\(rage\)/i.test(passiveText + '\n' + activeText + '\n' + transText)) pushTag('GIANT FORM');
  if (/\breversible\s+exchange\b|\bexchanges?\s+with\b|\bexchanging\b/i.test(passiveText + '\n' + activeText + '\n' + transText)) pushTag('EXCHANGE');
  if ((transText && !/^\s*-?\s*.*\(standby\s+skill\)/i.test(transText)) || /\b(?:transforms?|fuses?|awakens?\s+into)\b/i.test(passiveText + '\n' + activeText)) pushTag('TRANSFORM');
  if (c.hasKoScreen || /k\.?o\.?\s*(?:screen|animation|finish)/i.test(kitText)) { pushTag('KO SCREEN'); pushTag('K.O. SCREEN'); }
  if (c.hasTarget || /\btaunt\b|directs?\s+(?:all\s+)?(?:attacks|enemy\s+attacks)\s+to/i.test(kitText)) pushTag('TARGET SKILL');
  if (c.hasGuard || /guards?\s+all\s+attacks/i.test(kitText)) pushTag('GUARD');
  if (c.hasDamageReduction || /damage\s+reduction\s+rate|reduces?\s+damage\s+received/i.test(kitText)) pushTag('DAMAGE REDUCTION');
  if (c.hasNullify || /nullif(?:ies|y|ication)/i.test(kitText)) pushTag('NULLIFY');
  if (c.hasScouter || /foresees?\s+(?:enemy\s+)?super\s+attacks?/i.test(kitText)) pushTag('SCOUTER');
  if (c.hasActionBreak || /disables?\s+enemy'?s\s+actions?/i.test(kitText)) pushTag('ACTION BREAK');
  if (c.hasSurviveKo || /survives?\s+(?:a\s+)?fatal\s+attack|survives?\s+k\.?o/i.test(kitText)) pushTag('SURVIVE K.O.');
  if (c.stacksAtk || /raises\s+atk(?!\s+for\s+\d+\s+turn)|greatly\s+raises\s+atk(?!\s+for\s+\d+\s+turn)/i.test(saText + '\n' + ultraText)) pushTag('STACKS ATK');
  if (c.stacksDef || /raises\s+def(?!\s+for\s+\d+\s+turn)|greatly\s+raises\s+def(?!\s+for\s+\d+\s+turn)/i.test(saText + '\n' + ultraText)) pushTag('STACKS DEF');
  if (c.isOrbChanger || /changes?\s+ki\s+spheres?|randomly\s+changes/i.test(kitText)) pushTag('ORB CHANGER');
  if (c.hasStun || /stuns?\s+the\s+enemy|chance\s+of\s+stunning/i.test(kitText)) pushTag('STUN');
  if (c.hasSeal || /seals?\s+(?:enemy\s+)?super\s+attack/i.test(kitText)) pushTag('SEAL');
  return tags;
}

var DOKKAN_STATUS_ICONS = {
  'GUARD': { label: 'Guard All', icon: 'assets/dokkan-icons/guard.png' },
  'DAMAGE REDUCTION': { label: 'Damage Reduction', icon: 'assets/dokkan-icons/damage-reduction.png' },
  'TARGET SKILL': { label: 'Target / Taunt', icon: 'assets/dokkan-icons/target.png' },
  'EVASION': { label: 'Evasion', icon: 'assets/dokkan-icons/evasion.png' },
  'CRITICAL': { label: 'Critical Hit', icon: 'assets/dokkan-icons/critical.png' },
  'ADDITIONAL': { label: 'Additional Attack', icon: 'assets/dokkan-icons/additional.png' },
  'COUNTER': { label: 'Counterattack', icon: 'assets/dokkan-icons/counter.png' },
  'EFFECTIVE': { label: 'Effective to All', icon: 'assets/dokkan-icons/effective.png' },
  'DISABLE GUARD': { label: 'Disable Guard', icon: 'assets/dokkan-icons/disable-guard.png' },
  'GUARANTEED HIT': { label: 'Guaranteed Hit', icon: 'assets/dokkan-icons/always-hit.png' },
  'ORB CHANGER': { label: 'Orb Changer', icon: 'assets/dokkan-icons/ki-change.png' },
  'RECOVERY': { label: 'HP Recovery', icon: 'assets/dokkan-icons/recover.png' },
  'REVIVAL': { label: 'Revival', icon: 'assets/dokkan-icons/revival.png' },
  'SURVIVE K.O.': { label: 'Survive K.O.', icon: 'assets/dokkan-icons/survive-ko.png' },
  'SCOUTER': { label: 'Foresee Super', icon: 'assets/dokkan-icons/scouter.png' },
  'NULLIFY KI': { label: 'Nullify Ki Blast', icon: 'assets/dokkan-icons/nullify-ki.png' },
  'NULLIFY': { label: 'Nullify Super', icon: 'assets/dokkan-icons/nullify-blow.png' },
  'ACTION BREAK': { label: 'Action Break', icon: 'assets/dokkan-icons/action-break.png' },
  'TRANSFORM': { label: 'Transform', icon: 'assets/dokkan-icons/transform.png' },
  'GIANT FORM': { label: 'Giant Form', icon: 'assets/dokkan-icons/giant-form.png' },
  'EXCHANGE': { label: 'Reversible Exchange', icon: 'assets/dokkan-icons/reversible.png' },
  'STACKS ATK': { label: 'Stacks ATK', icon: 'assets/dokkan-icons/atk-up.png' },
  'STACKS DEF': { label: 'Stacks DEF', icon: 'assets/dokkan-icons/def-up.png' },
  'STUN': { label: 'Stun', icon: 'assets/dokkan-icons/stun.png' },
  'SEAL': { label: 'Seal Super', icon: 'assets/dokkan-icons/seal.png' },
  'DELAY': { label: 'Delay Target', icon: 'assets/dokkan-icons/delay.png' }
};

function dokkanStatusIconUrl(key) {
  var entry = DOKKAN_STATUS_ICONS[String(key || '').toUpperCase()];
  return entry ? resolveLocalAsset(entry.icon) : '';
}

function getCardStatusIcons(c) {
  if (!c) return [];
  var out = [];
  var seen = {};
  var push = function (key) {
    var k = String(key || '').toUpperCase();
    var entry = DOKKAN_STATUS_ICONS[k];
    if (!entry || seen[k]) return;
    seen[k] = true;
    out.push({ key: k, label: entry.label, icon: resolveLocalAsset(entry.icon) });
  };
  var tags = getCardAnimationTags(c);
  tags.forEach(function (t) {
    if (t === 'NULLIFY') return;
    if (DOKKAN_STATUS_ICONS[t]) push(t);
  });
  var kit = [
    c.passive, c.ezaPassive, c.superAttack, c.ezaSuperAttack,
    c.ultraSuperAttack, c.ezaUltraSuperAttack, c.unitSuperAttack,
    c.activeSkill, c.ezaActiveSkill, c.standbySkill, c.finishSkill, c.domainSkill
  ].filter(Boolean).join('\n');
  if (/evad(?:e|ing|es)|dodge/i.test(kit)) push('EVASION');
  if (/critical\s+hit/i.test(kit)) push('CRITICAL');
  if (/launches?\s+an?\s+additional/i.test(kit)) push('ADDITIONAL');
  if (/attacks?\s+effective\s+against\s+all\s+types/i.test(kit)) push('EFFECTIVE');
  if (/disables?\s+(?:the\s+)?(?:enemy'?s|target'?s)?\s*guard/i.test(kit)) push('DISABLE GUARD');
  if (/guaranteed\s+to\s+hit|attacks?\s+cannot\s+be\s+evaded/i.test(kit)) push('GUARANTEED HIT');
  if (/recovers?\s+\d+%\s+hp|recovers?\s+hp/i.test(kit)) push('RECOVERY');
  if (/delays?\s+(?:a\s+targeted\s+enemy'?s|the\s+enemy'?s)\s+attack/i.test(kit)) push('DELAY');
  if (c.hasNullify || /nullif(?:ies|y|ication)/i.test(kit)) {
    if (/ki\s*blast/i.test(kit)) push('NULLIFY KI');
    else push('NULLIFY');
  }
  return out;
}

function getCardAwakeningArts(c) {
  if (!c) return [];
  var out = [];
  var seenAssets = {};
  var currentRar = String(c.rarity || 'UR').toUpperCase();

  var stageArtUrl = function (rawUrl, rawId) {
    var fixed = fixCardImageUrl(rawUrl, rawId);
    if (fixed && !/_cutin\.(?:png|avif|webp)/i.test(fixed)) return fixed;
    return cardCharacterArtUrl(rawId) || cardThumbUrl(rawId) || fixed;
  };

  if (Array.isArray(c.awakeningPath) && c.awakeningPath.length) {
    c.awakeningPath.forEach(function (step, idx) {
      if (!step || !step.rarity) return;
      var r = String(step.rarity).toUpperCase();
      var aid = step.id ? cardAssetId(step.id) : '';
      var dedupKey = aid || (r + ':' + String(step.id || ''));
      if (seenAssets[dedupKey]) return;
      seenAssets[dedupKey] = true;
      var stepId = String(step.id || c.id);
      out.push({
        rarity: r,
        id: stepId,
        assetId: aid || cardAssetId(stepId),
        title: step.title || c.title || '',
        name: step.name || c.name || '',
        imageURL: stageArtUrl(step.imageURL, stepId),
        label: r + (step.title ? ' · ' + step.title : ''),
        isFinalStage: stepId === String(c.id) || idx === c.awakeningPath.length - 1
      });
    });
  } else if (currentRar === 'LR') {
    var baseAsset = cardAssetId(c.id);
    var numId = parseInt(baseAsset, 10);
    var ssrId = (numId && numId > 20) ? String(numId - 20) : baseAsset;
    var urId = (numId && numId > 10) ? String(numId - 10) : baseAsset;

    if (ssrId && ssrId !== baseAsset) {
      out.push({ rarity: 'SSR', id: ssrId, assetId: cardAssetId(ssrId), title: c.title, name: c.name, imageURL: cardCharacterArtUrl(ssrId) || cardThumbUrl(ssrId), label: 'SSR Stage', inferred: true, isFinalStage: false });
    }
    if (urId && urId !== baseAsset) {
      out.push({ rarity: 'UR', id: urId, assetId: cardAssetId(urId), title: c.title, name: c.name, imageURL: cardCharacterArtUrl(urId) || cardThumbUrl(urId), label: 'UR Stage', inferred: true, isFinalStage: false });
    }
    out.push({ rarity: 'LR', id: String(c.id), assetId: baseAsset, title: c.title, name: c.name, imageURL: stageArtUrl(c.imageURL, c.id), label: 'LR Final Stage', isFinalStage: true });
  } else {
    out.push({
      rarity: currentRar,
      id: String(c.id),
      assetId: cardAssetId(c.id),
      title: c.title,
      name: c.name,
      imageURL: stageArtUrl(c.imageURL, c.id),
      label: currentRar + ' Stage',
      isFinalStage: true
    });
  }

  if (Array.isArray(c.transformations) && c.transformations.length) {
    c.transformations.forEach(function (t) {
      if (t && t.id) {
        var aid = cardAssetId(t.id);
        var dedupKey = aid || ('tr:' + String(t.id));
        if (seenAssets[dedupKey]) return;
        seenAssets[dedupKey] = true;
        out.push({
          rarity: t.rarity || currentRar,
          id: String(t.id),
          assetId: aid,
          title: t.title || 'Transformed Form',
          name: t.name || c.name,
          imageURL: cardCharacterArtUrl(aid) || cardThumbUrl(aid),
          label: (t.label || 'TRANSFORMED') + ' (' + (t.rarity || currentRar) + ')',
          isTransformation: true
        });
      }
    });
  }

  return out;
}

function getStageSourceRecord(c, stageId) {
  if (!c) return null;
  var sid = String(stageId || c.id || '');
  if (!sid || sid === String(c.id)) return c;
  if (c.stageKits && c.stageKits[sid]) return c.stageKits[sid];
  var catalogList = (typeof state !== 'undefined' && Array.isArray(state.catalog)) ? state.catalog : [];
  var catMatch = catalogList.find(function (item) { return String(item.id) === sid; });
  if (catMatch) return catMatch;
  if (typeof visualRefs !== 'undefined' && visualRefs && visualRefs[sid] && visualRefs[sid].card) {
    return visualRefs[sid].card;
  }
  return null;
}

function getAvailableEzaTiers(c, activeStage) {
  var tiers = [{ key: 'base', label: 'Base' }];
  if (!c) return tiers;
  var stageId = String((activeStage && activeStage.id) || c.id || '');
  var isMainOrFinal = !activeStage || stageId === String(c.id) || Boolean(activeStage.isFinalStage);
  var src = isMainOrFinal ? c : getStageSourceRecord(c, stageId);
  if (!src) return tiers;
  if (src.hasEza || src.ezaPassive || src.ezaLeaderSkill || src.ezaSuperAttack || src.ezaStage === 'EZA' || src.ezaStage === 'SEZA') {
    tiers.push({ key: 'EZA', label: 'EZA' });
  }
  if (src.seza || src.hasSeza || src.sezaPassive || src.sezaLeaderSkill || src.ezaStage === 'SEZA') {
    tiers.push({ key: 'SEZA', label: 'SEZA' });
  }
  return tiers;
}

function resolveStageKit(c, activeStage, ezaTier) {
  if (!c) return {};
  var stageId = String((activeStage && activeStage.id) || c.id || '');
  var src = getStageSourceRecord(c, stageId);
  if (!src) {
    return {
      _needsFetch: true,
      _stageId: stageId,
      _failed: Boolean(c._failedStageIds && c._failedStageIds[stageId]),
      _fetching: Boolean(c._fetchingStageIds && c._fetchingStageIds[stageId])
    };
  }
  var tier = String(ezaTier || 'base');
  if (tier === 'SEZA' && (src.seza || src.hasSeza || src.sezaPassive || src.sezaLeaderSkill || src.ezaStage === 'SEZA' || src.ezaPassive)) {
    return {
      leaderSkill: src.sezaLeaderSkill || src.ezaLeaderSkill || src.leaderSkill || '',
      superAttack: src.sezaSuperAttack || src.ezaSuperAttack || src.superAttack || '',
      ultraSuperAttack: src.sezaUltraSuperAttack || src.ezaUltraSuperAttack || src.ultraSuperAttack || '',
      unitSuperAttack: src.unitSuperAttack || '',
      passive: src.sezaPassive || src.ezaPassive || src.passive || '',
      introSkill: src.introSkill || '',
      activeSkill: src.sezaActiveSkill || src.ezaActiveSkill || src.activeSkill || '',
      activeSkillCondition: src.sezaActiveSkillCondition || src.ezaActiveSkillCondition || src.activeSkillCondition || '',
      standbySkill: src.standbySkill || '',
      standbyCondition: src.standbyCondition || '',
      finishSkill: src.finishSkill || '',
      domainSkill: src.domainSkill || '',
      revivalSkill: src.revivalSkill || '',
      hasKoScreen: Boolean(src.hasKoScreen)
    };
  }
  if (tier === 'EZA' && (src.hasEza || src.ezaPassive || src.ezaLeaderSkill || src.ezaSuperAttack || src.ezaStage === 'EZA' || src.ezaStage === 'SEZA')) {
    return {
      leaderSkill: src.ezaLeaderSkill || src.leaderSkill || '',
      superAttack: src.ezaSuperAttack || src.superAttack || '',
      ultraSuperAttack: src.ezaUltraSuperAttack || src.ultraSuperAttack || '',
      unitSuperAttack: src.unitSuperAttack || '',
      passive: src.ezaPassive || src.passive || '',
      introSkill: src.introSkill || '',
      activeSkill: src.ezaActiveSkill || src.activeSkill || '',
      activeSkillCondition: src.ezaActiveSkillCondition || src.activeSkillCondition || '',
      standbySkill: src.standbySkill || '',
      standbyCondition: src.standbyCondition || '',
      finishSkill: src.finishSkill || '',
      domainSkill: src.domainSkill || '',
      revivalSkill: src.revivalSkill || '',
      hasKoScreen: Boolean(src.hasKoScreen)
    };
  }
  return {
    leaderSkill: src.leaderSkill || '',
    superAttack: src.superAttack || '',
    ultraSuperAttack: src.ultraSuperAttack || '',
    unitSuperAttack: src.unitSuperAttack || '',
    passive: src.passive || '',
    introSkill: src.introSkill || '',
    activeSkill: src.activeSkill || '',
    activeSkillCondition: src.activeSkillCondition || '',
    standbySkill: src.standbySkill || '',
    standbyCondition: src.standbyCondition || '',
    finishSkill: src.finishSkill || '',
    domainSkill: src.domainSkill || '',
    revivalSkill: src.revivalSkill || '',
    hasKoScreen: Boolean(src.hasKoScreen)
  };
}

var DOKKAN_LINK_BONUSES = {
  'Fierce Battle': { atk: 20, label: 'ATK +20%' },
  'Legendary Power': { atk: 15, label: 'ATK +15% on SA' },
  'Prepared for Battle': { ki: 2, atk: 5, def: 5, label: 'Ki +2, ATK & DEF +5%' },
  'Shocking Speed': { ki: 2, def: 5, label: 'Ki +2, DEF +5%' },
  'Over in a Flash': { ki: 3, atk: 7, label: 'Ki +3, ATK +7%' },
  'Shattering the Limit': { ki: 2, atk: 5, def: 5, label: 'Ki +2, ATK & DEF +5%' },
  'Super Saiyan': { atk: 15, label: 'ATK +15%' },
  'Golden Warrior': { ki: 1, label: 'Ki +1, Enemy DEF -10%' },
  'Kamehameha': { atk: 10, label: 'ATK +10% on SA' },
  'Saiyan Warrior Race': { atk: 10, label: 'ATK +10%' },
  'The Saiyan Lineage': { ki: 2, atk: 5, def: 5, label: 'Ki +2, ATK & DEF +5%' },
  'All in the Family': { def: 20, label: 'DEF +20%' },
  'Cold Judgment': { def: 25, label: 'DEF +25%' },
  'Experienced Fighters': { atk: 15, label: 'ATK +15%' },
  'Z Fighters': { atk: 20, label: 'ATK +20%' },
  'Royal Lineage': { ki: 2, atk: 5, label: 'Ki +2, ATK +5%' },
  'Fused Fighter': { ki: 2, atk: 5, def: 5, label: 'Ki +2, ATK & DEF +5%' },
  'Power Bestowed by God': { atk: 10, label: 'ATK +10% on SA' },
  'Godly Power': { atk: 15, crit: 5, label: 'ATK +15%, Crit +5%' },
  'Warrior Gods': { atk: 10, label: 'ATK +10% on SA' },
  'Super-God Combat': { atk: 20, label: 'ATK +20%' },
  'Big Bad Bosses': { atk: 25, def: 25, label: 'ATK & DEF +25%' },
  'Thirst for Conquest': { atk: 15, def: 15, label: 'ATK & DEF +15%' },
  'Metamorphosis': { hp: 5, atk: 5, def: 5, label: 'HP +5%, ATK & DEF +5%' },
  'Nightmare': { atk: 15, label: 'ATK +15%' },
  'Fear and Faith': { ki: 2, label: 'Ki +2, Enemy DEF -10%' },
  'Brutal Beatdown': { atk: 15, label: 'ATK +15%' },
  'Tough as Nails': { def: 20, dr: 5, label: 'DEF +20%, DR +5%' },
  'Prodigies': { atk: 15, label: 'ATK +15%' },
  'Infighter': { atk: 15, label: 'ATK +15%, Enemy DEF -15%' },
  'Brainiacs': { atk: 15, def: 15, label: 'ATK & DEF +15%' },
  'The Innocents': { atk: 15, label: 'ATK +15%' },
  'Battlefield Diva': { ki: 2, evasion: 5, label: 'Ki +2, Dodge +5%' },
  'Guidance of the Dragon Balls': { atk: 20, crit: 7, label: 'ATK +20%, Crit +7%' },
  'The Incredible Adventure': { ki: 3, atk: 7, def: 7, label: 'Ki +3, ATK & DEF +7%' },
  'Solid Support': { atk: 15, label: 'ATK +15%, Enemy DEF -20%' },
  'Dismal Future': { ki: 2, crit: 5, label: 'Ki +2, Crit +5%' },
  'Messenger from the Future': { atk: 10, label: 'ATK +10%' },
  'Soul vs Soul': { ki: 1, atk: 5, def: 5, label: 'Ki +1, ATK & DEF +5%' },
  'GT': { ki: 2, atk: 10, def: 10, label: 'Ki +2, ATK & DEF +10%' },
  'Shadow Dragons': { atk: 20, def: 20, label: 'ATK & DEF +20%' },
  'Tournament of Power': { ki: 3, atk: 7, def: 7, label: 'Ki +3, ATK & DEF +7%' },
  'Warriors of Universe 6': { ki: 2, atk: 6, def: 6, label: 'Ki +2, ATK & DEF +6%' },
  'Revival': { ki: 2, atk: 5, def: 5, label: 'Ki +2, ATK & DEF +5%' },
  'Infinite Energy': { ki: 2, crit: 5, label: 'Ki +2, Crit +5%' },
  'Android Assault': { ki: 2, def: 20, label: 'Ki +2, DEF +20%' },
  'Twin Terrors': { ki: 2, atk: 5, def: 5, evasion: 5, label: 'Ki +2, ATK & DEF +5%, Dodge +5%' },
  'Majin': { ki: 2, atk: 15, def: 15, label: 'Ki +2, ATK & DEF +15%' },
  'Infinite Regeneration': { ki: 2, hp: 3, def: 10, label: 'Ki +2, DEF +10%, HP +3%' },
  'The Wall Standing Tall': { atk: 20, label: 'ATK +20%' },
  'Master of Magic': { atk: 15, label: 'ATK +15%' },
  'Berserker': { atk: 30, label: 'ATK +30% (HP ≤50%)' },
  'Strongest Clan in Space': { ki: 2, label: 'Ki +2, Enemy DEF -10%' },
  'Universe\'s Most Malevolent': { atk: 20, label: 'ATK +20%' },
  'Hero of Justice': { atk: 25, label: 'ATK +25%' },
  'Signature Pose': { ki: 3, atk: 7, label: 'Ki +3, ATK +7%' },
  'Patrol': { ki: 2, def: 20, label: 'Ki +2, DEF +20%' },
  'World Tournament Champion': { atk: 20, label: 'ATK +20%' },
  'Money Money Money': { ki: 1, atk: 15, label: 'Ki +1, ATK +15%' },
  'Gaze of Respect': { ki: 2, label: 'Ki +2' },
  'Supreme Power': { atk: 5, def: 5, label: 'ATK & DEF +5%' },
  'Cold-Blooded': { atk: 10, label: 'ATK +10%' },
  'Rival Duo': { atk: 15, label: 'ATK +15%' },
  'Family Ties': { ki: 2, atk: 10, label: 'Ki +2, ATK +10%' },
  'Golden Z-Fighter': { ki: 2, label: 'Ki +2' },
  'Saiyan Pride': { atk: 20, label: 'ATK +20%' },
  'Resurrection \'F\'': { atk: 10, label: 'ATK +10%' },
  'Over 9000': { atk: 10, def: 10, label: 'ATK & DEF +10%' }
};

function getLinkSkillBonus(name) {
  var key = Object.keys(DOKKAN_LINK_BONUSES).find(function (k) {
    return k.toLowerCase() === String(name || '').trim().toLowerCase();
  });
  return key ? DOKKAN_LINK_BONUSES[key] : { label: 'Link active' };
}

function computePairSynergy(unitA, unitB) {
  if (!unitA || !unitB) return { sharedLinks: [], totalLinks: 0, ki: 0, hp: 0, atk: 0, def: 0, crit: 0, evasion: 0, dr: 0, linkDetails: [] };
  var linksA = Array.isArray(unitA.links) ? unitA.links : [];
  var linksB = Array.isArray(unitB.links) ? unitB.links : [];
  var setB = {};
  linksB.forEach(function (l) { setB[String(l).trim().toLowerCase()] = true; });
  var shared = [];
  var seen = {};
  linksA.forEach(function (l) {
    var low = String(l).trim().toLowerCase();
    if (low && setB[low] && !seen[low]) {
      seen[low] = true;
      shared.push(String(l).trim());
    }
  });
  var ki = 0, hp = 0, atk = 0, def = 0, crit = 0, evasion = 0, dr = 0;
  var linkDetails = shared.map(function (name) {
    var b = getLinkSkillBonus(name);
    ki += b.ki || 0;
    hp += b.hp || 0;
    atk += b.atk || 0;
    def += b.def || 0;
    crit += b.crit || 0;
    evasion += b.evasion || 0;
    dr += b.dr || 0;
    return { name: name, label: b.label || 'Link active', bonus: b };
  });
  return {
    sharedLinks: shared,
    totalLinks: shared.length,
    ki: ki,
    hp: hp,
    atk: atk,
    def: def,
    crit: crit,
    evasion: evasion,
    dr: dr,
    linkDetails: linkDetails
  };
}

function extractSupportPassive(c, ezaTier) {
  if (!c) return { hasSupport: false, ki: 0, atk: 0, def: 0, scope: '', summary: '' };
  var tier = ezaTier || c.ezaStage || (c.seza ? 'SEZA' : (c.hasEza ? 'EZA' : 'base'));
  var text = tier === 'SEZA'
    ? (c.sezaPassive || c.ezaPassive || c.passive || '')
    : (tier === 'EZA' ? (c.ezaPassive || c.passive || '') : (c.passive || ''));
  var lines = String(text).split(/\r?\n|;/);
  var bestKi = 0, bestAtk = 0, bestDef = 0;
  var scopes = [];
  lines.forEach(function (line) {
    if (!/\ballies'?|\ball\s+allies\b/i.test(line)) return;
    var mKi = line.match(/allies'?[^.;\n]*?\bKi\s*\+(\d+)/i);
    if (mKi) bestKi += Number(mKi[1] || 0);
    var mBoth = line.match(/allies'?[^.;\n]*?ATK\s*(?:&|and)\s*DEF\s*\+?(\d+)%/i);
    if (mBoth) {
      bestAtk += Number(mBoth[1] || 0);
      bestDef += Number(mBoth[1] || 0);
    } else {
      var mAtk = line.match(/allies'?[^.;\n]*?ATK\s*\+?(\d+)%/i);
      var mDef = line.match(/allies'?[^.;\n]*?DEF\s*\+?(\d+)%/i);
      if (mAtk) bestAtk += Number(mAtk[1] || 0);
      if (mDef) bestDef += Number(mDef[1] || 0);
    }
    var mScope = line.match(/((?:"[^"]+"\s+Category\s+|Super\s+Class\s+|Extreme\s+Class\s+|All\s+)?allies'?)/i);
    if (mScope && scopes.indexOf(mScope[1].trim()) < 0) scopes.push(mScope[1].trim());
  });
  var parts = [];
  if (bestKi) parts.push('Ki +' + bestKi);
  if (bestAtk && bestAtk === bestDef) parts.push('ATK & DEF +' + bestAtk + '%');
  else {
    if (bestAtk) parts.push('ATK +' + bestAtk + '%');
    if (bestDef) parts.push('DEF +' + bestDef + '%');
  }
  return {
    hasSupport: Boolean(bestKi || bestAtk || bestDef),
    ki: bestKi,
    atk: bestAtk,
    def: bestDef,
    scope: scopes[0] || 'Allies',
    summary: parts.length ? ((scopes[0] ? scopes[0] + ' ' : '') + parts.join(', ')) : ''
  };
}

function findCompatibleBoxUnits(sourceCard, kind, value, boxList) {
  if (!sourceCard || !value) return [];
  var list = Array.isArray(boxList) ? boxList : ((typeof state !== 'undefined' && Array.isArray(state.box)) ? state.box : []);
  var needle = String(value).trim().toLowerCase();
  var srcId = String(sourceCard.id || '');
  var totalSourceLinks = Array.isArray(sourceCard.links) ? sourceCard.links.length : 0;
  var matches = [];
  list.forEach(function (u) {
    if (!u || String(u.id || '') === srcId) return;
    var hasMatch = false;
    if (kind === 'link') {
      hasMatch = (u.links || []).some(function (l) { return String(l).trim().toLowerCase() === needle; });
    } else if (kind === 'category') {
      hasMatch = (u.categories || []).some(function (cat) { return String(cat).trim().toLowerCase() === needle; });
    }
    if (!hasMatch) return;
    var syn = computePairSynergy(sourceCard, u);
    var catsA = Array.isArray(sourceCard.categories) ? sourceCard.categories : [];
    var catsB = Array.isArray(u.categories) ? u.categories : [];
    var sharedCats = catsA.filter(function (cName) {
      return catsB.some(function (x) { return String(x).toLowerCase() === String(cName).toLowerCase(); });
    });
    matches.push({
      unit: u,
      sharedLinks: syn.sharedLinks,
      sharedCount: syn.totalLinks,
      totalSourceLinks: totalSourceLinks || 7,
      sharedCatsCount: sharedCats.length,
      synergy: syn
    });
  });
  matches.sort(function (a, b) {
    return (b.sharedCount - a.sharedCount) ||
      (b.sharedCatsCount - a.sharedCatsCount) ||
      String(a.unit.name || '').localeCompare(String(b.unit.name || ''));
  });
  return matches;
}
var SESSION_ONLY_KEYS = ['intelData', 'selectedEvent', 'selectedBanner', 'summonSession'];
function teamUnitIds() {
  var ids = {};
  [state].concat(state.savedTeams || []).forEach(function (t) {
    if (!t) return;
    (t.team || t.ids || []).concat([t.friend, t.subLeader]).forEach(function (id) {
      if (id) ids[String(id)] = true;
    });
  });
  return ids;
}
function persistedState() {
  var snapshot = Object.assign({}, state);
  SESSION_ONLY_KEYS.forEach(function (k) { delete snapshot[k]; });
  var clean = function (c) {
    var out = {};
    Object.keys(c).forEach(function (k) { if (k.charAt(0) !== '_') out[k] = c[k]; });
    return out;
  };
  var needed = teamUnitIds();
  snapshot.box = state.box.map(clean);
  // The catalog is reloaded on demand; only units a team points at that are not owned must be kept.
  snapshot.catalog = state.catalog.filter(function (c) {
    return needed[String(c.id)] && !ownedById(c.id);
  }).map(clean);
  return snapshot;
}
function save() {
  var savedAt = $('#save-time');
  try {
    localStorage.setItem(STORAGE, JSON.stringify(persistedState()));
    if (savedAt) savedAt.textContent = 'Saved ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch (e) {
    if (savedAt) savedAt.textContent = 'Not saved';
    toast('This change was not saved: browser storage is full. Export a backup now.', 'error');
  }
  renderStats();
}
// kind: 'ok' | 'amber' | 'error'. Errors stay until dismissed. action: { label, run }.
function toast(msg, kind, action) {
  var stack = $('#toast-stack');
  if (!stack) return;
  var n = document.createElement('div');
  n.className = 'toast ' + (kind || '');
  n.setAttribute('role', kind === 'error' ? 'alert' : 'status');
  var text = document.createElement('span');
  text.textContent = msg;
  n.appendChild(text);
  var button = function (label, cls, run) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = cls;
    b.textContent = label;
    b.onclick = function () { n.remove(); if (run) run(); };
    n.appendChild(b);
  };
  if (action) button(action.label, 'toast-action', action.run);
  if (kind === 'error') button('Dismiss', 'toast-action');
  $$('.toast', stack).forEach(function (old) {
    if (old.firstChild && old.firstChild.textContent === msg) old.remove();
  });
  stack.appendChild(n);
  if (kind !== 'error') setTimeout(function () { n.remove(); }, action ? 8000 : 4000);
}
// Runs a destructive change on the ledger and offers to put things back.
function withUndo(msg, change) {
  var before = JSON.stringify({ box: state.box, team: state.team, friend: state.friend, subLeader: state.subLeader, supportMemory: state.supportMemory, teamName: state.teamName, teamMode: state.teamMode, savedTeams: state.savedTeams });
  change();
  save();
  toast(msg, 'ok', { label: 'Undo', run: function () {
    Object.assign(state, JSON.parse(before));
    save();
    renderBox();
    renderTeam();
    renderTraining();
  } });
}
function maxLevel(c) {
  return Number(c.maxLevel || c.levelCap || (String(c.rarity).toUpperCase() === 'LR' ? 150 : 120));
}
function maxSA(c) {
  return Number(c.maxSALevel || c.maxSa || (String(c.rarity).toUpperCase() === 'LR' ? 20 : 10));
}
function unitKey(c) {
  return String(c.id || c.cardId || c.card_id || c.key || (norm(c.name) + '-' + norm(c.title)));
}
function altArtSignature(c) {
  if (!c || !c.name) return '';
  var nName = norm(c.name);
  if (!nName) return '';
  var nTitle = norm(c.title || '');
  var rar = String(c.rarity || c.Rarity || '').toUpperCase().trim();
  var tp = String(c.type || c.characterType || c.Type || '').toUpperCase().trim();
  var cls = String(c.unitClass || c.class || c.characterClass || '').toLowerCase().trim();
  return [nTitle, nName, rar, tp, cls].join('|');
}

function getActiveArtId(c) {
  if (!c) return '';
  if (c.useAltArt && c.altArt && c.altArt.id) return String(c.altArt.id);
  return String(c.id || '');
}

function getActiveThumbUrl(c) {
  if (!c) return '';
  if (c.useAltArt && c.altArt && c.altArt.id) {
    return fixCardImageUrl(c.altArt.thumbURL || c.altArt.imageURL || cardThumbUrl(c.altArt.id), c.altArt.id);
  }
  return fixCardImageUrl(c.imageURL || cardThumbUrl(c.id), c.id);
}

function mergeAltArtPair(cardA, cardB) {
  if (!cardA) return cardB;
  if (!cardB) return cardA;
  var aAwk = Array.isArray(cardA.awakeningPath) ? cardA.awakeningPath.length : 0;
  var bAwk = Array.isArray(cardB.awakeningPath) ? cardB.awakeningPath.length : 0;
  var primary = cardA;
  var secondary = cardB;
  // Prefer card with richer awakening path; otherwise lower numeric ID (original release) as primary
  if (bAwk > aAwk) {
    primary = cardB;
    secondary = cardA;
  } else if (bAwk === aAwk && String(cardB.id || '') < String(cardA.id || '') && /^\d+$/.test(String(cardA.id || '')) && /^\d+$/.test(String(cardB.id || ''))) {
    primary = cardB;
    secondary = cardA;
  }
  var secId = String(secondary.id || '');
  var priId = String(primary.id || '');
  var merged = Object.assign({}, primary);
  if (secId && secId !== priId) {
    merged.altArt = {
      id: secId,
      assetId: cardAssetId(secId),
      imageURL: cardCharacterArtUrl(secId) || fixCardImageUrl(secondary.imageURL, secId),
      thumbURL: cardThumbUrl(secId) || fixCardImageUrl(secondary.imageURL, secId),
      transformations: Array.isArray(secondary.transformations) ? secondary.transformations : []
    };
  }
  // Preserve higher progress if merging owned copies
  if (secondary.level && (!merged.level || Number(secondary.level) > Number(merged.level))) merged.level = secondary.level;
  if (secondary.sa && (!merged.sa || Number(secondary.sa) > Number(merged.sa))) merged.sa = secondary.sa;
  if (secondary.potential && (!merged.potential || Number(secondary.potential) > Number(merged.potential))) merged.potential = secondary.potential;
  if (primary === cardB && cardA.useAltArt) merged.useAltArt = true;
  else if (primary === cardA && cardB.useAltArt) merged.useAltArt = true;
  else if (primary !== cardB && cardB.id && secondary.id === cardB.id && cardB._ownedExplicit) merged.useAltArt = true;
  if (!merged.links || !merged.links.length) merged.links = secondary.links || [];
  if (!merged.categories || !merged.categories.length) merged.categories = secondary.categories || [];
  if (!merged.passive && secondary.passive) merged.passive = secondary.passive;
  if (!merged.ezaPassive && secondary.ezaPassive) merged.ezaPassive = secondary.ezaPassive;
  if (!merged.sezaPassive && secondary.sezaPassive) merged.sezaPassive = secondary.sezaPassive;
  return merged;
}

function mergeAltArtList(list, isBoxMerge) {
  var items = Array.isArray(list) ? list : [];
  var bySig = {};
  var order = [];
  var altMerges = 0;
  var idRemap = {};
  items.forEach(function (item) {
    if (!item) return;
    var sig = altArtSignature(item);
    if (sig && bySig[sig]) {
      var prev = bySig[sig];
      if (String(prev.id) !== String(item.id)) {
        altMerges++;
        var prevAlt = prev.id === item.id ? null : prev.id;
        var combined = mergeAltArtPair(prev, Object.assign({}, item, isBoxMerge ? { _ownedExplicit: true } : {}));
        if (isBoxMerge) {
          combined.copies = Number(prev.copies || 1) + Number(item.copies || 1);
          if (String(prev.id) !== String(combined.id)) idRemap[String(prev.id)] = String(combined.id);
          if (String(item.id) !== String(combined.id)) idRemap[String(item.id)] = String(combined.id);
          if (prevAlt && combined.altArt && String(item.id) === String(combined.altArt.id)) {
            combined.useAltArt = Boolean(prev.useAltArt || item.useAltArt);
          }
        }
        delete combined._ownedExplicit;
        bySig[sig] = combined;
        var idx = order.indexOf(prev);
        if (idx >= 0) order[idx] = combined;
      }
      return;
    }
    var clone = Object.assign({}, item);
    if (sig) bySig[sig] = clone;
    order.push(clone);
  });
  return { merged: order, altMerges: altMerges, idRemap: idRemap };
}

function ownedById(id) {
  var needle = String(id || '');
  return state.box.find(function (c) {
    return String(c.id) === needle || (c.altArt && String(c.altArt.id) === needle);
  });
}
function typed(raw) {
  var c = raw || {};
var id = c.id || c.cardId || c.card_id || c.cardID || c.card_id_num || c.unitId || '';
var name = String(c.name || c.characterName || c.cardName || c.unitName || c.subtitle || c.character || '').replace(/\s+/g, ' ').trim();
var title = String(c.title || c.cardTitle || c.subtitle || c.card_title || '').replace(/\s+/g, ' ').trim();
if (!name && c.subtitle) name = String(c.subtitle).replace(/\s+/g, ' ').trim();
if (!name && title) name = title;
var rar = c.rarity || c.Rarity || 'UR';
var num = function (v, d) {
  var n = parseInt(v,10);
return Number.isFinite(n) ? n : d;
};
var art = fixCardImageUrl(c.imageURL || c.imageUrl || c.image_url || c.image || c.img || '', id);
var altArtObj = (c.altArt && typeof c.altArt === 'object' && c.altArt.id)
  ? {
      id: String(c.altArt.id),
      assetId: String(c.altArt.assetId || cardAssetId(c.altArt.id)),
      imageURL: String(c.altArt.imageURL || cardCharacterArtUrl(c.altArt.id) || ''),
      thumbURL: String(c.altArt.thumbURL || cardThumbUrl(c.altArt.id) || ''),
      transformations: Array.isArray(c.altArt.transformations) ? c.altArt.transformations : []
    }
  : null;
return {
  id: String(id || ('custom-' + Date.now() + '-' + Math.random().toString(36).slice(2,6))),
      name: String(name || 'Custom character'), title: String(title || ''),
      rarity: String(rar).toUpperCase(), type: String(c.type || c.characterType || c.Type || '').toUpperCase(),
      unitClass: String(c.class || c.unitClass || c.characterClass || c.Class || ''),
      cost: num(c.cost,0), maxLevel: num(c.maxLevel || c.max_level, (String(rar).toUpperCase()==='LR' ? 150 : 120)),
      maxSALevel: num(c.maxSALevel || c.maxSa || c.max_sa_level, (String(rar).toUpperCase()==='LR' ? 20 : 10)),
      imageURL: String(art), fallbackThumb: String(c.fallbackThumb || ''), leaderSkill: String(c.leaderSkill || c.leader_skill || ''),
      ezaLeaderSkill: String(c.ezaLeaderSkill || c.eza_leader_skill || ''),
      sezaLeaderSkill: String(c.sezaLeaderSkill || c.seza_leader_skill || ''),
      superAttack: String(c.superAttack || c.super_attack || c.sa || ''),
      ezaSuperAttack: String(c.ezaSuperAttack || c.eza_super_attack || ''),
      sezaSuperAttack: String(c.sezaSuperAttack || c.seza_super_attack || ''),
      ultraSuperAttack: String(c.ultraSuperAttack || c.ultra_super_attack || ''),
      ezaUltraSuperAttack: String(c.ezaUltraSuperAttack || c.eza_ultra_super_attack || ''),
      sezaUltraSuperAttack: String(c.sezaUltraSuperAttack || c.seza_ultra_super_attack || ''),
      unitSuperAttack: String(c.unitSuperAttack || c.unit_super_attack || ''),
      passive: String(c.passive || c.passiveSkill || c.passive_skill || ''),
      ezaPassive: String(c.ezaPassive || c.eza_passive || ''),
      sezaPassive: String(c.sezaPassive || c.seza_passive || ''),
      activeSkill: String(c.activeSkill || c.active_skill || ''),
      activeSkillCondition: String(c.activeSkillCondition || c.active_skill_condition || ''),
      ezaActiveSkill: String(c.ezaActiveSkill || c.eza_active_skill || ''),
      ezaActiveSkillCondition: String(c.ezaActiveSkillCondition || c.eza_active_skill_condition || ''),
      sezaActiveSkill: String(c.sezaActiveSkill || c.seza_active_skill || ''),
      sezaActiveSkillCondition: String(c.sezaActiveSkillCondition || c.seza_active_skill_condition || ''),
      transformationCondition: String(c.transformationCondition || c.transformation_condition || ''),
      introSkill: String(c.introSkill || c.intro_skill || c.entranceAnimation || ''),
      standbySkill: String(c.standbySkill || c.standby_skill || ''),
      standbyCondition: String(c.standbyCondition || c.standby_condition || ''),
      finishSkill: String(c.finishSkill || c.finish_skill || c.finishEffects || ''),
      domainSkill: String(c.domainSkill || c.domain_skill || ''),
      revivalSkill: String(c.revivalSkill || c.revival_skill || ''),
      hasKoScreen: Boolean(c.hasKoScreen),
      hasTarget: Boolean(c.hasTarget),
      hasGuard: Boolean(c.hasGuard),
      hasDamageReduction: Boolean(c.hasDamageReduction),
      hasNullify: Boolean(c.hasNullify),
      hasScouter: Boolean(c.hasScouter),
      hasActionBreak: Boolean(c.hasActionBreak),
      hasSurviveKo: Boolean(c.hasSurviveKo),
      stacksAtk: Boolean(c.stacksAtk),
      stacksDef: Boolean(c.stacksDef),
      isOrbChanger: Boolean(c.isOrbChanger),
      hasStun: Boolean(c.hasStun),
      hasSeal: Boolean(c.hasSeal),
      awakeningPath: Array.isArray(c.awakeningPath) ? c.awakeningPath : [],
      transformations: Array.isArray(c.transformations) ? c.transformations : [],
      stageKits: (c.stageKits && typeof c.stageKits === 'object') ? c.stageKits : {},
      altArt: altArtObj,
      useAltArt: Boolean(c.useAltArt),
      animations: Array.isArray(c.animations) ? c.animations.filter(function (x) {
  return x && x.url;
}).map(function (x) {
  return {
  label:String(x.label || 'Animation'),url:String(x.url),kind:String(x.kind || '')};
}) : [],
      sourceUrl: String(c.sourceUrl || c.source_url || (id && /^\d+$/.test(String(id)) ? 'https://dokkan.fyi/characters/'+encodeURIComponent(id) : '')),
      links: Array.isArray(c.links) ? c.links : splitList(c.links || c.linkSkills),
      categories: Array.isArray(c.categories) ? c.categories : splitList(c.categories),
      kiMeter: Array.isArray(c.kiMeter) ? c.kiMeter : [],
      stats: {
  hp:c.maxLevelHP || c.maxHP || (c.stats && c.stats.hp) || '', atk:c.maxLevelAttack || c.maxAttack || (c.stats && c.stats.atk) || '', def:c.maxDefence || c.maxDefense || (c.stats && c.stats.def) || ''},
      level: num(c.level || c.currentLevel, 1), sa: num(c.sa || c.saLevel || c.superAttackLevel, 1),
      targetSA: num(c.targetSA || c.targetSa, num(c.maxSALevel || c.maxSa, String(rar).toUpperCase()==='LR' ? 20 : 10)),
      copies: num(c.copies || c.dupes || c.duplicateCount, 1), potential: num(c.potential || c.hiddenPotential, 0),
      linkLevel: num(c.linkLevel || c.linksLevel, 1),
      hasEza: c.ezaStage ? (String(c.ezaStage).toUpperCase() === 'EZA' || String(c.ezaStage).toUpperCase() === 'SEZA') : Boolean(c.hasEza || c.eza || c.isEza || c.ezaLeaderSkill || c.ezaPassive || c.seza || c.sezaPassive || c.sezaLeaderSkill),
      seza: c.ezaStage ? (String(c.ezaStage).toUpperCase() === 'SEZA') : Boolean(c.seza || c.hasSeza || c.sezaPassive || c.sezaLeaderSkill),
      ezaStage: String(c.ezaStage || (c.seza || c.sezaPassive || c.sezaLeaderSkill ? 'SEZA' : (c.hasEza || c.eza || c.isEza || c.ezaLeaderSkill || c.ezaPassive ? 'EZA' : 'none'))),
      additional: num(c.additional || c.additionalAttack, 0), critical: num(c.critical || c.criticalHit, 0), dodge: num(c.dodge || c.evasion, 0),
      bronzeOrb: String(c.bronzeOrb || ''), silverOrb: String(c.silverOrb || ''), goldOrb: String(c.goldOrb || ''),
      personalNote: String(c.personalNote || c.note || '')
    };
}
function splitList(v) {
  if (Array.isArray(v)) return v;
if (typeof v === 'string') return v.split(/[,;|]/).map(function(x){
  return x.trim();
}).filter(Boolean);
return [];
}
function normalizeCatalog(c) {
  return typed(c);
}
function enrichBoxFromCatalog() {
  var progressKeys=['level','sa','targetSA','copies','potential','linkLevel','hasEza','seza','ezaStage','stageKits','altArt','useAltArt','additional','critical','dodge','bronzeOrb','silverOrb','goldOrb','personalNote'];
  var catalogBySig = {};
  (state.catalog || []).forEach(function (cat) {
    var sig = altArtSignature(cat);
    if (!sig) return;
    catalogBySig[sig] = catalogBySig[sig] ? mergeAltArtPair(catalogBySig[sig], cat) : cat;
  });
  state.box=state.box.map(function(old){
    var sig = altArtSignature(old);
    var meta=state.catalog.find(function(c){
      return String(c.id)===String(old.id);
    }) || (sig ? catalogBySig[sig] : null);
    if(!meta){
      var repairedUrl=fixCardImageUrl(old.imageURL,old.id);
      if(repairedUrl&&repairedUrl!==old.imageURL)return Object.assign({},old,{imageURL:repairedUrl});
      return old;
    }
    var merged=Object.assign({},meta);
    progressKeys.forEach(function(k){
      if(old[k]!==undefined)merged[k]=old[k];
    });
    if (meta.altArt && (!merged.altArt || !merged.altArt.id)) merged.altArt = meta.altArt;
    if (!merged.altArt && String(meta.id) !== String(old.id)) {
      merged = mergeAltArtPair(meta, old);
    }
    merged.stats=Object.assign({},meta.stats||{},old.stats||{});
    return merged;
  });
  var boxMerge = mergeAltArtList(state.box, true);
  state.box = boxMerge.merged;
  if (boxMerge.idRemap && Object.keys(boxMerge.idRemap).length) {
    state.team = (state.team || []).map(function (tid) {
      return tid && boxMerge.idRemap[String(tid)] ? boxMerge.idRemap[String(tid)] : tid;
    });
    if (state.friend && boxMerge.idRemap[String(state.friend)]) {
      state.friend = boxMerge.idRemap[String(state.friend)];
    }
    if (state.subLeader && boxMerge.idRemap[String(state.subLeader)]) {
      state.subLeader = boxMerge.idRemap[String(state.subLeader)];
    }
  }
}

function hydrateFromPortableSeed(seedObj) {
  var seed = seedObj || readPortableSeed();
  if (!seed || typeof seed !== 'object') return { applied: false, pending: false };
  var result = { applied: false, pending: false, catalogAdded: 0, boxAdded: 0 };
  if (Array.isArray(seed.seededCatalog) && seed.seededCatalog.length) {
    var haveCat = {};
    (state.catalog || []).forEach(function (c) {
      if (c && c.id) haveCat[String(c.id)] = true;
    });
    seed.seededCatalog.forEach(function (raw) {
      if (!raw || !raw.id || haveCat[String(raw.id)]) return;
      haveCat[String(raw.id)] = true;
      state.catalog.push(typed(raw));
      result.catalogAdded++;
    });
  }
  var sb = seed.seededBoxState;
  var exportId = String(seed.exportId || '');
  state._appliedPortableExports = Array.isArray(state._appliedPortableExports) ? state._appliedPortableExports : [];
  if (seed.mode === 'box' && sb && Array.isArray(sb.box) && sb.box.length) {
    var alreadyApplied = exportId && state._appliedPortableExports.indexOf(exportId) >= 0;
    if (!state.box.length && !alreadyApplied) {
      state.box = sb.box.map(typed);
      if (Array.isArray(sb.team)) {
        state.team = sb.team.slice(0, 6);
        while (state.team.length < 6) state.team.push(null);
      }
      if (sb.friend !== undefined) state.friend = sb.friend;
      if (sb.subLeader !== undefined) state.subLeader = sb.subLeader;
      if (sb.teamMode) state.teamMode = sb.teamMode === 'clash' ? 'clash' : 'standard';
      if (sb.supportMemory !== undefined) state.supportMemory = sb.supportMemory || null;
      if (sb.teamName) state.teamName = String(sb.teamName);
      if (Array.isArray(sb.savedTeams)) state.savedTeams = sb.savedTeams.slice();
      if (sb.resources && typeof sb.resources === 'object') state.resources = Object.assign({}, sb.resources);
      if (exportId) state._appliedPortableExports.push(exportId);
      result.applied = true;
      result.boxAdded = state.box.length;
    } else if (!alreadyApplied && typeof window !== 'undefined') {
      window.__SENZU_PENDING_PORTABLE_SEED__ = seed;
      result.pending = true;
    }
  }
  return result;
}

var DOKKAN_SUPPORT_MEMORIES = [
  { id: 'mem-kakarot', name: 'Kakarot!', filmColor: 'yellow', filmCost: 100, condition: 'Once only, from start of battle', effect: '"Pure Saiyans" & "Goku\'s Family" Category allies\' Ki +2 and ATK & DEF +15% for 2 turns.' },
  { id: 'mem-icarus', name: 'Icarus', filmColor: 'yellow', filmCost: 150, condition: 'Once only when HP is 50% or less', effect: 'Recovers 30% HP and allies\' DEF +20% for 2 turns.' },
  { id: 'mem-oolong', name: "Oolong's Wish", filmColor: 'red', filmCost: 100, condition: 'Once only from start of battle', effect: 'Boosts rewards & grants "DB Saga" Category allies ATK & DEF +15% for 2 turns.' },
  { id: 'mem-goku-gohan', name: 'Goku & Grandpa Gohan', filmColor: 'red', filmCost: 120, condition: 'Once only from turn 1', effect: '"DB Saga" & "Youth" Category allies\' Ki +2 and ATK & DEF +15% for 7 turns.' },
  { id: 'mem-bra-trunks', name: "Bulla's Shopping", filmColor: 'red', filmCost: 100, condition: 'Once only when 3+ "Peppy Gals" allies', effect: 'Allies\' Ki +2 and ATK & DEF +15% for 2 turns.' },
  { id: 'mem-buu-savior', name: 'Hercule Saves the Day', filmColor: 'yellow', filmCost: 160, condition: 'Once only when HP ≤ 70%', effect: '"Majin Buu Saga" Category allies\' ATK & DEF +20% for 3 turns and recovers 20% HP.' },
  { id: 'mem-vegeta-pride', name: "Saiyan Pride Awakened", filmColor: 'yellow', filmCost: 150, condition: 'Once only from start of battle', effect: '"Vegeta\'s Family" Category allies\' ATK & DEF +20% for 2 turns.' },
  { id: 'mem-cell-games', name: 'Cell Games Announcement', filmColor: 'yellow', filmCost: 150, condition: 'Once only from turn 1', effect: '"Androids/Cell Saga" Extreme Class allies\' ATK & DEF +20% for 2 turns.' },
  { id: 'mem-new-earth', name: 'A Brand New Planet', filmColor: 'blue', filmCost: 150, condition: 'Once only from start of battle', effect: '"GT Heroes" Category allies\' Ki +2 and ATK & DEF +15% for 3 turns.' },
  { id: 'mem-gt-farewell', name: 'Until We Meet Again', filmColor: 'blue', filmCost: 200, condition: 'Once only when 3+ "GT Heroes" allies', effect: '"GT Heroes" Category allies\' ATK & DEF +20% for 2 turns; reduces damage by 10% for 1 turn.' },
  { id: 'mem-zeno-button', name: "Zeno's Button", filmColor: 'orange', filmCost: 160, condition: 'Once only from turn 1', effect: '"Future Saga" Super Class allies\' Ki +2 and ATK & DEF +15% for 2 turns.' },
  { id: 'mem-u7-wish', name: "Universe 7's Determination", filmColor: 'orange', filmCost: 200, condition: 'Once only when 3+ "Representatives of Universe 7"', effect: '"Representatives of Universe 7" Category allies\' Ki +2 and ATK & DEF +20% for 2 turns.' },
  { id: 'mem-whis-rewind', name: 'Time Do-Over', filmColor: 'orange', filmCost: 200, condition: 'Once only when HP ≤ 60%', effect: 'Recovers 25% HP and "Realm of Gods" allies\' ATK & DEF +15% for 2 turns.' },
  { id: 'mem-enter-savior', name: 'Enter the Savior?!', filmColor: 'green', filmCost: 150, condition: 'Once only from turn 1', effect: '"Movie Heroes" Category allies\' Ki +2 and ATK & DEF +15% for 2 turns.' },
  { id: 'mem-broly-rage', name: 'Wrath of the Legendary Saiyan', filmColor: 'green', filmCost: 150, condition: 'Once only from turn 1', effect: '"Movie Bosses" Category allies\' Ki +2 and ATK & DEF +15% for 2 turns.' }
];

function getEffectiveSecondLeaderId(st) {
  var targetState = st || (typeof state !== 'undefined' ? state : {});
  return targetState.teamMode === 'clash'
    ? (targetState.subLeader || null)
    : (targetState.friend || null);
}

function activeLeaderSkillText(c) {
  if (!c) return '';
  var stage = String(c.ezaStage || '').toUpperCase();
  if (stage === 'SEZA' || c.seza) return String(c.sezaLeaderSkill || c.ezaLeaderSkill || c.leaderSkill || '');
  if (stage === 'EZA' || c.hasEza) return String(c.ezaLeaderSkill || c.leaderSkill || '');
  return String(c.leaderSkill || c.ezaLeaderSkill || '');
}

function parseStatClauseNums(segment) {
  var s = String(segment || '').replace(/[\u2191↑]/g, ' ').replace(/\s+/g, ' ');
  var ki = 0, hp = 0, atk = 0, def = 0;

  var kiMatch = s.match(/\bKi\s*\+\s*(\d+)/i);
  if (kiMatch) ki = Number(kiMatch[1] || 0);

  // Clean out the Ki prefix so we focus on HP/ATK/DEF phrases
  var rest = s.replace(/\bKi\s*\+\s*\d+\s*(?:,|and|&)?/gi, ' ');
  var statMatches = rest.match(/(?:HP|ATK|DEF)(?:\s*(?:,|&|and)\s*(?:HP|ATK|DEF))*\s*\+?\s*\d+%/gi) || [];
  statMatches.forEach(function (chunk) {
    var pctMatch = chunk.match(/(\d+)\s*%/);
    if (!pctMatch) return;
    var val = Number(pctMatch[1] || 0);
    if (/\bHP\b/i.test(chunk)) hp = Math.max(hp, val);
    if (/\bATK\b/i.test(chunk)) atk = Math.max(atk, val);
    if (/\bDEF\b/i.test(chunk)) def = Math.max(def, val);
  });

  return { ki: ki, hp: hp, atk: atk, def: def };
}

function extractClauseCondition(segment) {
  var raw = String(segment || '');
  var cats = [];
  var catRegex = /"([^"]+)"/g;
  var m;
  while ((m = catRegex.exec(raw)) !== null) {
    var name = String(m[1] || '').trim();
    if (name && cats.indexOf(name) < 0) cats.push(name);
  }
  var unitClass = '';
  if (/\bSuper\s+(?:Class|AGL|TEQ|INT|STR|PHY)\b/i.test(raw)) unitClass = 'Super';
  else if (/\bExtreme\s+(?:Class|AGL|TEQ|INT|STR|PHY)\b/i.test(raw)) unitClass = 'Extreme';

  var types = [];
  ['AGL', 'TEQ', 'INT', 'STR', 'PHY'].forEach(function (tp) {
    if (new RegExp('\\b(?:Super\\s+|Extreme\\s+)?' + tp + '\\b', 'i').test(raw)) {
      types.push(tp);
    }
  });
  var allTypes = /\bAll\s+Types\b/i.test(raw);
  return {
    categories: cats,
    unitClass: unitClass,
    types: types,
    allTypes: allTypes
  };
}

function unitMatchesLeaderCondition(unit, cond) {
  if (!unit || !cond) return false;
  var hasCatRule = cond.categories && cond.categories.length > 0;
  var hasTypeRule = cond.types && cond.types.length > 0;
  var hasClassRule = Boolean(cond.unitClass);

  if (cond.allTypes) return true;
  if (!hasCatRule && !hasTypeRule && !hasClassRule) return false;

  if (hasCatRule) {
    var unitCats = Array.isArray(unit.categories) ? unit.categories.map(function (x) { return String(x).trim().toLowerCase(); }) : [];
    var catHit = cond.categories.some(function (cName) {
      return unitCats.indexOf(String(cName).trim().toLowerCase()) >= 0;
    });
    if (!catHit) return false;
  }

  if (hasClassRule) {
    var uc = String(unit.unitClass || '').trim().toLowerCase();
    if (!uc || uc !== cond.unitClass.toLowerCase()) return false;
  }

  if (hasTypeRule) {
    var ut = String(unit.type || '').trim().toUpperCase();
    if (!ut || cond.types.indexOf(ut) < 0) return false;
  }

  return true;
}

function parseLeaderSkillClauses(leaderCard) {
  var text = typeof leaderCard === 'string' ? leaderCard : activeLeaderSkillText(leaderCard);
  if (!text) return [];
  var normalized = String(text)
    .replace(/\r?\n/g, '; ')
    .replace(/(%\s*(?:[↑\u2191])?)\s*(?:,\s*)?\bor\b\s+/gi, '$1; ');
  var rawGroups = normalized
    .split(/\s*;\s*/)
    .map(function (s) { return s.replace(/^\s*or\s+/i, '').trim(); })
    .filter(Boolean);

  return rawGroups.map(function (group) {
    var parts = group.split(/(?:,\s*|\s+)(?:plus|and)\s+an\s+additional\s+/i);
    var basePart = parts[0] || '';
    var addParts = parts.slice(1);
    var baseBeforeStats = basePart.split(/\bKi\s*\+|\bHP(?:\s*(?:,|&|and)\s*(?:ATK|DEF)|\s*\+)|\bATK(?:\s*(?:&|and)\s*DEF|\s*\+)|\bDEF\s*\+/i)[0] || basePart;
    var baseCond = extractClauseCondition(baseBeforeStats);
    var baseStats = parseStatClauseNums(basePart);
    var additionals = addParts.map(function (ap) {
      var condText = ap.replace(/^.*?\b(?:for|to)\s+(?:characters|allies)\b/i, '');
      var cond = extractClauseCondition(condText);
      if (!cond.categories.length && !cond.unitClass && !cond.types.length && !cond.allTypes) {
        cond = extractClauseCondition(ap);
      }
      return {
        condition: cond,
        stats: parseStatClauseNums(ap)
      };
    });
    return {
      raw: group,
      baseCondition: baseCond,
      baseStats: baseStats,
      additionals: additionals
    };
  });
}

function evaluateLeaderSkillOnUnit(leaderCard, unitCard) {
  if (!leaderCard || !unitCard) return { covered: false, full: false, ki: 0, hp: 0, atk: 0, def: 0 };
  var clauses = parseLeaderSkillClauses(leaderCard);
  if (!clauses.length) return { covered: false, full: false, ki: 0, hp: 0, atk: 0, def: 0 };

  var best = { covered: false, full: false, ki: 0, hp: 0, atk: 0, def: 0, score: -1 };
  var maxPossibleClauseScore = 0;

  clauses.forEach(function (cl) {
    var clauseMax = (cl.baseStats.hp + cl.baseStats.atk + cl.baseStats.def) +
      cl.additionals.reduce(function (sum, ad) { return sum + ad.stats.hp + ad.stats.atk + ad.stats.def; }, 0);
    if (clauseMax > maxPossibleClauseScore) maxPossibleClauseScore = clauseMax;

    if (!unitMatchesLeaderCondition(unitCard, cl.baseCondition)) return;
    var ki = cl.baseStats.ki;
    var hp = cl.baseStats.hp;
    var atk = cl.baseStats.atk;
    var def = cl.baseStats.def;
    var matchedAddCount = 0;
    cl.additionals.forEach(function (ad) {
      if (unitMatchesLeaderCondition(unitCard, ad.condition)) {
        ki += ad.stats.ki;
        hp += ad.stats.hp;
        atk += ad.stats.atk;
        def += ad.stats.def;
        matchedAddCount++;
      }
    });
    var matchedAllAdd = cl.additionals.length === 0 || matchedAddCount === cl.additionals.length;
    var sc = hp + atk + def + ki * 20;
    if (sc > best.score) {
      best = {
        covered: sc > 0,
        full: sc > 0 && (matchedAllAdd || hp + atk + def >= maxPossibleClauseScore),
        ki: ki,
        hp: hp,
        atk: atk,
        def: def,
        score: sc
      };
    }
  });

  if (best.score < 0) return { covered: false, full: false, ki: 0, hp: 0, atk: 0, def: 0 };
  return { covered: best.covered, full: best.full, ki: best.ki, hp: best.hp, atk: best.atk, def: best.def };
}

function evaluateSlotLeaderBuffs(leaderCard, secondLeaderCard, targetUnit) {
  if (!targetUnit) return { ki: 0, hp: 0, atk: 0, def: 0, leaderCovered: false, secondCovered: false, coverage: 'none' };
  var r1 = leaderCard ? evaluateLeaderSkillOnUnit(leaderCard, targetUnit) : { covered: false, full: false, ki: 0, hp: 0, atk: 0, def: 0 };
  var r2 = secondLeaderCard ? evaluateLeaderSkillOnUnit(secondLeaderCard, targetUnit) : { covered: false, full: false, ki: 0, hp: 0, atk: 0, def: 0 };
  var coverage = 'none';
  if (leaderCard && secondLeaderCard) {
    if (r1.covered && r2.covered) coverage = 'full';
    else if (r1.covered || r2.covered) coverage = 'partial';
    else coverage = 'none';
  } else if (leaderCard || secondLeaderCard) {
    coverage = (r1.covered || r2.covered) ? 'full' : 'none';
  }
  return {
    ki: r1.ki + r2.ki,
    hp: r1.hp + r2.hp,
    atk: r1.atk + r2.atk,
    def: r1.def + r2.def,
    leaderCovered: r1.covered,
    secondCovered: r2.covered,
    coverage: coverage
  };
}

function computeAllRotationTurns(slotsMap) {
  var m = slotsMap || {};
  var combos = [
    { key: 'r1-f1', rotation: 'ROTATION 1', floaterLabel: 'FLOATER 1', slots: [m.r1s1 || null, m.r1s2 || null, m.f1 || null] },
    { key: 'r1-f2', rotation: 'ROTATION 1', floaterLabel: 'FLOATER 2', slots: [m.r1s1 || null, m.r1s2 || null, m.f2 || null] },
    { key: 'r1-f3', rotation: 'ROTATION 1', floaterLabel: 'FLOATER 3', slots: [m.r1s1 || null, m.r1s2 || null, m.f3 || null] },
    { key: 'r2-f1', rotation: 'ROTATION 2', floaterLabel: 'FLOATER 1', slots: [m.r2s1 || null, m.r2s2 || null, m.f1 || null] },
    { key: 'r2-f2', rotation: 'ROTATION 2', floaterLabel: 'FLOATER 2', slots: [m.r2s1 || null, m.r2s2 || null, m.f2 || null] },
    { key: 'r2-f3', rotation: 'ROTATION 2', floaterLabel: 'FLOATER 3', slots: [m.r2s1 || null, m.r2s2 || null, m.f3 || null] }
  ];
  return combos.map(function (c) {
    var p12 = (c.slots[0] && c.slots[1]) ? computePairSynergy(c.slots[0], c.slots[1]) : null;
    var p23 = (c.slots[1] && c.slots[2]) ? computePairSynergy(c.slots[1], c.slots[2]) : null;
    return {
      key: c.key,
      rotation: c.rotation,
      floaterLabel: c.floaterLabel,
      slots: c.slots,
      pair12: p12,
      pair23: p23
    };
  });
}

function computeTeamSynergyBreakdown(slotsMap) {
  var m = slotsMap || {};
  var ordered = [m.r1s1, m.r1s2, m.f1, m.f2, m.r2s1, m.r2s2, m.f3].filter(Boolean);
  var leader = m.r1s1 || null;
  var secondLead = m.r2s1 || null;

  var fullCount = 0, partialCount = 0, noneCount = 0;
  var leaderCoveredCount = 0, secondCoveredCount = 0;
  var uncoveredByLeader = [], uncoveredBySecond = [];
  var leaderWeight = 0;

  ordered.forEach(function (u) {
    var ev = evaluateSlotLeaderBuffs(leader, secondLead, u);
    if (ev.leaderCovered) leaderCoveredCount++;
    else if (leader) uncoveredByLeader.push(u);
    if (ev.secondCovered) secondCoveredCount++;
    else if (secondLead) uncoveredBySecond.push(u);
    if (ev.coverage === 'full') { fullCount++; leaderWeight += 1; }
    else if (ev.coverage === 'partial') { partialCount++; leaderWeight += 0.5; }
    else noneCount++;
  });

  var leaderScore = ordered.length && (leader || secondLead)
    ? Math.round((leaderWeight / ordered.length) * 70)
    : 0;

  var edges = [
    ['0-1', m.r1s1, m.r1s2],
    ['1-4', m.r1s2, m.f1],
    ['1-5', m.r1s2, m.f2],
    ['1-3', m.r1s2, m.f3],
    ['lead2-2', m.r2s1, m.r2s2],
    ['2-3', m.r2s2, m.f3],
    ['2-4', m.r2s2, m.f1],
    ['2-5', m.r2s2, m.f2]
  ];
  var usableLinks = 0;
  var maxLinks = 0;
  var edgeMap = {};
  edges.forEach(function (e) {
    var key = e[0], uA = e[1], uB = e[2];
    if (uA && uB) {
      var syn = computePairSynergy(uA, uB);
      var cap = Math.max(syn.totalLinks, Math.min(7, (uA.links || []).length || 7, (uB.links || []).length || 7));
      usableLinks += syn.totalLinks;
      maxLinks += cap;
      edgeMap[key] = syn;
    } else {
      edgeMap[key] = null;
    }
  });

  var linkScore = maxLinks ? Math.round((usableLinks / maxLinks) * 30) : 0;
  return {
    totalUnits: ordered.length,
    totalScore: Math.min(100, leaderScore + linkScore),
    leaderScore: leaderScore,
    linkScore: linkScore,
    fullCount: fullCount,
    partialCount: partialCount,
    noneCount: noneCount,
    leaderCoveredCount: leaderCoveredCount,
    secondCoveredCount: secondCoveredCount,
    uncoveredByLeader: uncoveredByLeader,
    uncoveredBySecond: uncoveredBySecond,
    usableLinks: usableLinks,
    maxLinks: maxLinks,
    edgeMap: edgeMap
  };
}



