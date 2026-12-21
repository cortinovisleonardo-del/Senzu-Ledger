/* Generated from the ordered Ledger source fragments. Edit the numbered source files. */

// --- public/js/01-state-and-catalog.js ---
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
var blankState = function () {
  return {
  box: [], catalog: [], team: [null,null,null,null,null,null], friend: null, subLeader: null, teamMode: 'standard', supportMemory: null, teamName: 'Untitled team', savedTeams: [], resources: {}, filters: {
  type:'',class:'',rarity:'',progress:''}, layout:'grid', dismissRibbon:false, cursorSkin:'orange',
  region: 'global', oracleFeedUrl: '', oracleFeedToken: '', intelSyncSource: 'auto', simAudio: true};
};
var state;
try {
  state = Object.assign(blankState(), JSON.parse(localStorage.getItem(STORAGE) || '{}'));
} catch (_) {
  state = blankState();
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
function save() {
  try {
  var snapshot=Object.assign({},state,{
  catalog:[]});
localStorage.setItem(STORAGE, JSON.stringify(snapshot));
} catch (e) {
  toast('Browser storage is full. Export a backup before continuing.', 'error');
}
var now = new Date();
$('#save-time').textContent = now.toLocaleTimeString([], {
  hour:'2-digit',minute:'2-digit'});
renderStats();
}
function toast(msg, kind) {
  var n = document.createElement('div');
n.className = 'toast ' + (kind || '');
n.textContent = msg;
$('#toast-stack').appendChild(n);
setTimeout(function () {
  n.remove();
}, 3200);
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
  hp:c.maxLevelHP || c.maxHP || '', atk:c.maxLevelAttack || c.maxAttack || '', def:c.maxDefence || c.maxDefense || ''},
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

// --- public/js/02-box-and-details.js ---
  function initials(name) {
    return '';
  }

  function palette(c) {
    var t = String((c && c.type) || '').toUpperCase();
    var map = {
      AGL: ['#4f8eff', '#1c355c'],
      TEQ: ['#54d29b', '#183b32'],
      INT: ['#a97eff', '#2e214d'],
      STR: ['#ff7171', '#481d25'],
      PHY: ['#f4bd55', '#42331a']
    };
    var pair = map[t] || ['#536da0', '#233b5b'];
    return ' style="--art-a:' + pair[0] + ';--art-b:' + pair[1] + '"';
  }

  function senzuImgFallback(img, id) {
    if (!img) return;
    var step = Number(img.dataset.fbStep || '0');
    var aid = typeof cardAssetId === 'function' ? cardAssetId(id) : String(id || '').replace(/\d$/, '0');
    var explicitFb = (img.dataset && img.dataset.fallbackUrl) ? String(img.dataset.fallbackUrl).trim() : '';
    var rawTries = [];
    if (/^\d{6,8}$/.test(aid)) {
      var safe = encodeURIComponent(aid);
      rawTries.push('https://cdn.dokkan.fyi/assets/en/character/thumb/card_' + safe + '_thumb/card_' + safe + '_thumb.png');
      rawTries.push('https://cdn.dokkan.fyi/assets/en/character/thumb/card_' + safe + '_thumb/card_' + safe + '_thumb.avif');
      rawTries.push('https://cdn.dokkan.fyi/assets/jp/character/thumb/card_' + safe + '_thumb/card_' + safe + '_thumb.png');
      rawTries.push('https://cdn.dokkan.fyi/assets/jp/character/thumb/card_' + safe + '_thumb/card_' + safe + '_thumb.avif');
      if (explicitFb) rawTries.push(explicitFb);
      rawTries.push('https://cdn.dokkan.fyi/assets/en/character/card/' + safe + '/card_' + safe + '_character.png');
      rawTries.push('https://cdn.dokkan.fyi/assets/jp/character/card/' + safe + '/card_' + safe + '_character.png');
      rawTries.push('https://cdn.dokkan.fyi/assets/en/character/card/' + safe + '/card_' + safe + '_cutin.png');
      rawTries.push('https://cdn.dokkan.fyi/assets/jp/character/card/' + safe + '/card_' + safe + '_cutin.png');
    } else if (explicitFb) {
      rawTries.push(explicitFb);
    }
    var tries = [];
    var seen = {};
    for (var i = 0; i < rawTries.length; i++) {
      var u = String(rawTries[i] || '').trim();
      if (u && !seen[u]) { seen[u] = 1; tries.push(u); }
    }
    while (step < tries.length && tries[step] === img.src) step++;
    if (step < tries.length) {
      img.dataset.fbStep = String(step + 1);
      img.src = tries[step];
      return;
    }
    if (img.parentElement) img.parentElement.classList.remove('has-art');
    img.remove();
  }
  function senzuDossierFallback(img, id) {
    if (!img) return;
    var step = Number(img.dataset.fbStep || '0');
    var aid = typeof cardAssetId === 'function' ? cardAssetId(id) : String(id || '').replace(/\d$/, '0');
    var explicitFb = (img.dataset && img.dataset.fallbackUrl) ? String(img.dataset.fallbackUrl).trim() : '';
    var baseFb = (img.dataset && img.dataset.baseFallbackUrl) ? String(img.dataset.baseFallbackUrl).trim() : '';
    var rawTries = [];
    if (/^\d{6,8}$/.test(aid)) {
      var safe = encodeURIComponent(aid);
      rawTries.push('https://cdn.dokkan.fyi/assets/en/character/card/' + safe + '/card_' + safe + '_character.png');
      rawTries.push('https://cdn.dokkan.fyi/assets/en/character/card/' + safe + '/card_' + safe + '_character.avif');
      rawTries.push('https://cdn.dokkan.fyi/assets/jp/character/card/' + safe + '/card_' + safe + '_character.png');
      rawTries.push('https://cdn.dokkan.fyi/assets/jp/character/card/' + safe + '/card_' + safe + '_character.avif');
      if (explicitFb) rawTries.push(explicitFb);
      rawTries.push('https://cdn.dokkan.fyi/assets/en/character/thumb/card_' + safe + '_thumb/card_' + safe + '_thumb.png');
      rawTries.push('https://cdn.dokkan.fyi/assets/en/character/thumb/card_' + safe + '_thumb/card_' + safe + '_thumb.avif');
      rawTries.push('https://cdn.dokkan.fyi/assets/jp/character/thumb/card_' + safe + '_thumb/card_' + safe + '_thumb.png');
      rawTries.push('https://cdn.dokkan.fyi/assets/jp/character/thumb/card_' + safe + '_thumb/card_' + safe + '_thumb.avif');
      rawTries.push('https://cdn.dokkan.fyi/assets/en/character/card/' + safe + '/card_' + safe + '_cutin.png');
      rawTries.push('https://cdn.dokkan.fyi/assets/jp/character/card/' + safe + '/card_' + safe + '_cutin.png');
    } else if (explicitFb) {
      rawTries.push(explicitFb);
    }
    if (baseFb) rawTries.push(baseFb);
    var tries = [];
    var seen = {};
    for (var i = 0; i < rawTries.length; i++) {
      var u = String(rawTries[i] || '').trim();
      if (u && !seen[u]) { seen[u] = 1; tries.push(u); }
    }
    while (step < tries.length && tries[step] === img.src) step++;
    if (step < tries.length) {
      var nextSrc = tries[step];
      img.dataset.fbStep = String(step + 1);
      var isFullLayer = /_character\.(?:png|avif|webp)|_cutin\.(?:png|avif|webp)/i.test(nextSrc);
      if (!isFullLayer) img.classList.add('is-thumb-fallback');
      else img.classList.remove('is-thumb-fallback');
      img.src = nextSrc;
      return;
    }
    if (img.parentElement) img.parentElement.classList.remove('has-art');
    img.remove();
  }
  if (typeof window !== 'undefined') {
    window.senzuImgFallback = senzuImgFallback;
    window.senzuDossierFallback = senzuDossierFallback;
  }

  function artImgTag(c) {
    if (!c) return '';
    var activeId = typeof getActiveArtId === 'function' ? getActiveArtId(c) : String(c.id || '');
    var src = typeof getActiveThumbUrl === 'function'
      ? getActiveThumbUrl(c)
      : (typeof fixCardImageUrl === 'function' ? fixCardImageUrl(c.imageURL, activeId) : (c.imageURL || ''));
    if (!src) return '';
    var fbAttr = c.fallbackThumb && c.fallbackThumb !== src ? ' data-fallback-url="' + esc(c.fallbackThumb) + '"' : '';
    return '<img src="' + esc(src) + '"' + fbAttr + ' alt="" referrerpolicy="no-referrer" onload="this.parentElement&&this.parentElement.classList.add(\'has-art\')" onerror="window.senzuImgFallback?window.senzuImgFallback(this,\'' + esc(activeId) + '\'):this.remove()">';
  }

  function art(c, cls) {
    var className = cls || 'card-art';
    return '<div class="' + esc(className) + '"' + palette(c) + '>' + artImgTag(c) + '<span class="art-initial" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" opacity="0.4"><circle cx="12" cy="8" r="4"/><path d="M6 20v-2a6 6 0 0 1 12 0v2"/></svg></span></div>';
  }

  function needsWork(c) {
    var target = Number((c && c.targetSA) || maxSA(c));
    return Number((c && c.level) || 1) < maxLevel(c) || Number((c && c.sa) || 1) < target;
  }

  function progress(c) {
    var ml = Math.max(1, maxLevel(c));
    var ms = Math.max(1, Number((c && c.targetSA) || maxSA(c)));
    var lvRatio = Math.min(1, Math.max(0, Number((c && c.level) || 1) / ml));
    var saRatio = Math.min(1, Math.max(0, Number((c && c.sa) || 1) / ms));
    return Math.round(((lvRatio + saRatio) / 2) * 100);
  }

  function renderStats() {
    var total = state.box.length;
    var work = state.box.filter(needsWork).length;
    var ready = Math.max(0, total - work);
    var teamCount = state.team.filter(Boolean).length;
    var el;
    if ((el = $('#stat-cards'))) el.textContent = total;
    if ((el = $('#nav-box-count'))) el.textContent = total;
    if ((el = $('#stat-ready'))) el.textContent = ready;
    if ((el = $('#stat-work'))) el.textContent = work;
    if ((el = $('#stat-team'))) el.textContent = teamCount;
  }

  function setView(view) {
    var validViews = ['box', 'team', 'training', 'events', 'banners', 'news'];
    var next = validViews.indexOf(view) !== -1 ? view : 'box';
    activeView = next;
    state.view = next;
    $$('.nav-item[data-view]').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.view === next);
    });
    $$('.view').forEach(function (panel) {
      panel.classList.toggle('active', panel.id === 'view-' + next);
    });
    var crumb = $('#crumb-current');
    if (crumb) {
      var crumbMap = {
        box: 'CHARACTER BOX',
        team: 'TEAM BUILDER',
        training: 'TRAINING LAB',
        events: 'EVENTS & CHEAT SHEETS',
        banners: 'BANNERS & SUMMONS',
        news: 'NEWS & SCHEDULE'
      };
      crumb.textContent = crumbMap[next] || 'CHARACTER BOX';
    }
    if (next === 'team') renderTeam();
    else if (next === 'training') renderTraining();
    else if (next === 'events' && typeof renderEventsView === 'function') renderEventsView();
    else if (next === 'banners' && typeof renderBannersView === 'function') renderBannersView();
    else if (next === 'news' && typeof renderNewsView === 'function') renderNewsView();
    else renderBox();
  }

  function renderBox() {
    var grid = $('#card-grid');
    var empty = $('#box-empty');
    if (!grid || !empty) return;

    var searchEl = $('#box-search');
    var sortEl = $('#box-sort');
    var query = norm(searchEl ? searchEl.value : '');
    var sortBy = sortEl ? sortEl.value : 'name';
    var f = state.filters || {};

    ['class', 'progress'].forEach(function (k) {
      var sel = $('#filter-' + k);
      if (sel && sel.value !== (f[k] || '')) sel.value = f[k] || '';
    });
    $$('[data-filter-type]').forEach(function (btn) {
      var isOn = (f.type || '') === (btn.dataset.filterType || '');
      btn.classList.toggle('active', isOn);
      btn.setAttribute('aria-pressed', isOn ? 'true' : 'false');
    });
    $$('[data-filter-rarity]').forEach(function (btn) {
      var isOn = (f.rarity || '') === (btn.dataset.filterRarity || '');
      btn.classList.toggle('active', isOn);
      btn.setAttribute('aria-pressed', isOn ? 'true' : 'false');
    });
    $$('.view-toggle button[data-layout]').forEach(function (btn) {
      var isSel = (state.layout || 'grid') === btn.dataset.layout;
      btn.classList.toggle('selected', isSel);
      btn.setAttribute('aria-pressed', isSel ? 'true' : 'false');
    });

    var activeFilters = ['type', 'class', 'rarity', 'progress'].filter(function (k) {
      return Boolean(f[k]);
    }).length;
    var clearBtn = $('#filter-clear');
    if (clearBtn) clearBtn.hidden = activeFilters === 0;

    var filtered = state.box.filter(function (c) {
      if (query) {
        if (typeof matchesNameOrTitle === 'function') {
          if (!matchesNameOrTitle(c, query)) return false;
        } else {
          var hay = norm([c.name, c.title].join(' '));
          if (hay.indexOf(query) < 0) return false;
        }
      }
      if (f.type && String(c.type || '').toUpperCase() !== f.type) return false;
      if (f.class && String(c.unitClass || '').toLowerCase() !== String(f.class).toLowerCase()) return false;
      if (f.rarity && String(c.rarity || '').toUpperCase() !== f.rarity) return false;
      if (f.progress === 'work' && !needsWork(c)) return false;
      if (f.progress === 'ready' && needsWork(c)) return false;
      if (f.progress === 'sa' && Number(c.sa || 1) >= Number(c.targetSA || maxSA(c))) return false;
      return true;
    });

    var rarityRank = { LR: 0, UR: 1, SSR: 2, SR: 3, R: 4, N: 5 };
    filtered.sort(function (a, b) {
      if (sortBy === 'type') {
        return String(a.type || '').localeCompare(String(b.type || '')) || String(a.name || '').localeCompare(String(b.name || ''));
      }
      if (sortBy === 'rarity') {
        var ra = Object.prototype.hasOwnProperty.call(rarityRank, String(a.rarity || '').toUpperCase()) ? rarityRank[String(a.rarity || '').toUpperCase()] : 9;
        var rb = Object.prototype.hasOwnProperty.call(rarityRank, String(b.rarity || '').toUpperCase()) ? rarityRank[String(b.rarity || '').toUpperCase()] : 9;
        return ra - rb || String(a.name || '').localeCompare(String(b.name || ''));
      }
      if (sortBy === 'progress') {
        return progress(a) - progress(b) || String(a.name || '').localeCompare(String(b.name || ''));
      }
      return String(a.name || '').localeCompare(String(b.name || ''));
    });

    var countEl = $('#results-count');
    var subEl = $('#results-sub');
    if (countEl) countEl.textContent = filtered.length + ' card' + (filtered.length === 1 ? '' : 's');
    if (subEl) {
      subEl.textContent = state.box.length !== filtered.length
        ? '· filtered from ' + state.box.length + ' in box'
        : '· click any card to inspect kit & awakening';
    }

    var layout = (state.layout === 'list' || state.layout === 'compact') ? state.layout : 'grid';
    grid.classList.toggle('list-layout', layout === 'list');
    grid.classList.toggle('compact-layout', layout === 'compact');

    if (!state.box.length) {
      grid.innerHTML = '';
      empty.classList.add('show');
      return;
    }

    empty.classList.remove('show');
    if (!filtered.length) {
      grid.innerHTML = '<div class="synergy-empty" style="grid-column:1/-1">No cards in your box match the current search or filters.</div>';
      return;
    }

    grid.innerHTML = filtered.map(function (c) {
      var target = Number(c.targetSA || maxSA(c));
      var pct = progress(c);
      var ready = !needsWork(c);
      var rUp = String(c.rarity || 'UR').toUpperCase();
      var tUp = String(c.type || 'UNIT').toUpperCase();
      var cLow = String(c.unitClass || 'Super').toLowerCase();
      var ezaBadge = c.hasEza ? '<span class="card-eza">' + esc(c.ezaStage === 'SEZA' ? 'SEZA' : 'EZA') + '</span>' : '';
      var altBadge = (c.altArt && c.altArt.id)
        ? '<span class="card-alt-badge' + (c.useAltArt ? ' is-on' : '') + '" title="' + (c.useAltArt ? 'Alternate Art active' : 'Alternate Art available') + '">ALT</span>'
        : '';
      var img = artImgTag(c);
      var statusIcons = (layout === 'grid' && typeof getCardStatusIcons === 'function') ? getCardStatusIcons(c).slice(0, 4) : [];
      var statusStrip = statusIcons.length
        ? '<span class="card-art-status-bar">' + statusIcons.map(function (st) {
            return '<img src="' + esc(st.icon) + '" alt="' + esc(st.label) + '" title="' + esc(st.label) + '" loading="lazy">';
          }).join('') + '</span>'
        : '';
      var potPct = Number(c.potential || 0);
      var listMeta = layout === 'list'
        ? '<span><b>' + esc(rUp) + ' ' + esc(tUp) + '</b></span>' +
          (c.hasEza ? '<span><b>' + esc(c.ezaStage === 'SEZA' ? 'SEZA' : 'EZA') + '</b></span>' : '') +
          ((c.altArt && c.altArt.id) ? '<span class="list-alt-tag' + (c.useAltArt ? ' is-on' : '') + '">ALT</span>' : '') +
          '<span>LV <b>' + esc(c.level) + '/' + maxLevel(c) + '</b></span>' +
          '<span>SA <b>' + esc(c.sa) + '/' + target + '</b></span>' +
          '<span>HiPo <b>' + potPct + '%</b></span>'
        : '<span>LV <b>' + esc(c.level) + '/' + maxLevel(c) + '</b></span><span>SA <b>' + esc(c.sa) + '/' + target + '</b></span>' + (potPct ? '<span class="card-hipo">' + potPct + '%</span>' : '');
      return '<button type="button" class="character-card" data-card-id="' + esc(c.id) + '" data-rarity="' + esc(rUp) + '" data-type="' + esc(tUp) + '" data-class="' + esc(cLow) + '" data-ready="' + (ready ? 'true' : 'false') + '">' +
        '<div class="card-art"' + palette(c) + '>' +
          '<span class="card-type type-' + esc(tUp.toLowerCase()) + '">' + esc(c.type || 'UNIT') + '</span>' +
          '<span class="card-rarity rarity-' + esc(rUp.toLowerCase()) + '">' + esc(c.rarity || 'UR') + '</span>' +
          ezaBadge +
          altBadge +
          statusStrip +
          img +
          '<span class="art-initial" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" opacity="0.35"><circle cx="12" cy="8" r="4"/><path d="M6 20v-2a6 6 0 0 1 12 0v2"/></svg></span>' +
        '</div>' +
        '<div class="card-body">' +
          '<div class="card-title" title="' + esc(c.title || 'Character card') + '">' + esc(c.title || 'Character card') + '</div>' +
          '<div class="card-name" title="' + esc(c.name) + '">' + esc(c.name) + '</div>' +
          '<div class="card-meta tabular">' + listMeta + '</div>' +
          '<div class="progress-mini' + (pct >= 100 ? ' is-max' : '') + '"><i style="width:' + pct + '%"></i></div>' +
        '</div>' +
      '</button>';
    }).join('') + '<button type="button" class="card-card-add" id="grid-add"><div><b>+</b><span>Summon / Add unit</span></div></button>';
  }

// --- public/js/03-team-and-synergy.js ---
var detailTab = 'overview';
var modalFlipTimer = null;
var activeBridgePairKey = null;
var swapSourceSlot = null;

function cardFromState(id) {
  var sid = String(id || '');
  return ownedById(sid) || (state.catalog || []).find(function (c) {
    return String(c.id) === sid;
  }) || null;
}

function removeCompatPopover() {
  var pop = document.getElementById('dossier-compat-popover');
  if (pop) pop.remove();
}

function showModal(title, kicker, bodyHtml, wide) {
  var root = $('#modal-root');
  if (!root) return;
  if (modalFlipTimer) { clearTimeout(modalFlipTimer); modalFlipTimer = null; }
  removeCompatPopover();
  root.innerHTML = '<div class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="modal-title-heading">' +
    '<div class="modal-flip-stage">' +
      '<div class="modal' + (wide ? ' wide' : '') + '">' +
        '<div class="modal-head">' +
          '<div><span class="section-kicker">' + esc(kicker || '') + '</span><h2 id="modal-title-heading">' + esc(title || '') + '</h2></div>' +
          '<button type="button" class="modal-close" data-close aria-label="Close">×</button>' +
        '</div>' +
        '<div class="modal-content">' + (bodyHtml || '') + '</div>' +
      '</div>' +
    '</div>' +
  '</div>';

  var backdrop = $('.modal-backdrop', root);
  if (backdrop) {
    backdrop.addEventListener('click', function (e) {
      if (e.target === backdrop) closeModal();
    });
  }
  $$('[data-close]', root).forEach(function (btn) {
    btn.onclick = closeModal;
  });
}

function closeModal() {
  if (modalFlipTimer) { clearTimeout(modalFlipTimer); modalFlipTimer = null; }
  removeCompatPopover();
  if (typeof stopLiveScan === 'function') stopLiveScan(false);
  if (typeof stopFYIScan === 'function') stopFYIScan();
  var tv = document.getElementById('tv-preview-overlay');
  if (tv) tv.remove();
  var root = $('#modal-root');
  if (root) root.innerHTML = '';
}

function fieldInput(label, key, val, type, min, max) {
  return '<label class="edit-field"><span>' + esc(label) + '</span>' +
    '<input type="' + esc(type || 'text') + '" data-edit="' + esc(key) + '" value="' + esc(val == null ? '' : val) + '"' +
    (min != null ? ' min="' + esc(min) + '"' : '') +
    (max != null ? ' max="' + esc(max) + '"' : '') +
    '></label>';
}

function fieldSelect(label, key, val, options) {
  var cur = String(val == null ? '' : val);
  return '<label class="edit-field"><span>' + esc(label) + '</span>' +
    '<select data-edit="' + esc(key) + '">' +
    (options || []).map(function (opt) {
      var ov = String(opt[0]);
      var ol = String(opt[1] != null ? opt[1] : opt[0]);
      return '<option value="' + esc(ov) + '"' + (cur === ov ? ' selected' : '') + '>' + esc(ol) + '</option>';
    }).join('') +
    '</select></label>';
}

function saveDetail(root) {
  var c = ownedById(currentDetails);
  if (!c || !root) return;
  var getVal = function (k) {
    var el = $('[data-edit="' + k + '"]', root);
    return el ? el.value : '';
  };
  var clamp = function (v, lo, hi, fallback) {
    var n = parseInt(v, 10);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(lo, Math.min(hi, n));
  };

  var nextName = getVal('name').trim();
  if (nextName) c.name = nextName;
  c.title = getVal('title').trim();
  c.level = clamp(getVal('level'), 1, maxLevel(c), c.level || 1);
  c.sa = clamp(getVal('sa'), 1, maxSA(c), c.sa || 1);
  c.targetSA = clamp(getVal('targetSA'), 1, maxSA(c), c.targetSA || maxSA(c));
  c.copies = clamp(getVal('copies'), 1, 99, c.copies || 1);
  c.potential = clamp(getVal('potential'), 0, 100, c.potential || 0);
  c.linkLevel = clamp(getVal('linkLevel'), 1, 10, c.linkLevel || 1);
  c.ezaStage = getVal('ezaStage') || 'none';
  c.hasEza = c.ezaStage === 'EZA' || c.ezaStage === 'SEZA';
  c.additional = clamp(getVal('additional'), 0, 30, c.additional || 0);
  c.critical = clamp(getVal('critical'), 0, 30, c.critical || 0);
  c.dodge = clamp(getVal('dodge'), 0, 30, c.dodge || 0);
  c.stats = Object.assign({}, c.stats || {}, {
    hp: getVal('hp').trim(),
    atk: getVal('atk').trim(),
    def: getVal('def').trim()
  });
  c.personalNote = getVal('personalNote').trim();

  save();
  renderBox();
  renderTeam();
  if (activeView === 'training' && typeof renderTraining === 'function') renderTraining();
  renderDetails();
  toast('Card progress saved.', 'ok');
}

var TV_CLIP_STORAGE = 'senzu-tv-clips-v1';

function getTvClipMap() {
  try {
    return JSON.parse(localStorage.getItem(TV_CLIP_STORAGE) || '{}') || {};
  } catch (_) {
    return {};
  }
}

function saveTvClip(cardId, animType, url) {
  try {
    var map = getTvClipMap();
    var key = String(cardId || '') + ':' + String(animType || 'super');
    if (url) map[key] = url;
    else delete map[key];
    localStorage.setItem(TV_CLIP_STORAGE, JSON.stringify(map));
  } catch (_) {}
}

function safeExternalUrl(url) {
  var u = String(url || '').trim();
  if (/^https?:\/\//i.test(u)) return u;
  return '';
}

function youtubeEmbed(url) {
  var u = safeExternalUrl(url);
  if (!u) return '';
  var m = u.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtube-nocookie\.com\/embed\/|youtu\.be\/)([a-zA-Z0-9_-]{6,})/);
  return m ? 'https://www.youtube.com/embed/' + encodeURIComponent(m[1]) + '?autoplay=1&rel=0' : '';
}

var DOKKAN_ANIMATION_REGISTRY = {
  // Bulma (Youth) 1026611 - LR STR
  '1026611:intro': 'https://www.youtube.com/watch?v=AAs_mOB-_mg',
  '1026611:super': 'https://www.youtube.com/watch?v=AAs_mOB-_mg',
  '1026611:ultra': 'https://www.youtube.com/watch?v=AAs_mOB-_mg',
  '1026611:active': 'https://www.youtube.com/watch?v=AAs_mOB-_mg',
  '1026611': 'https://www.youtube.com/watch?v=AAs_mOB-_mg',
  // Goku (Ultra Instinct) 1022631 - LR AGL
  '1022631:super': 'https://www.youtube.com/watch?v=1r0Q706wT7c',
  '1022631:ultra': 'https://www.youtube.com/watch?v=1r0Q706wT7c',
  '1022631:active': 'https://www.youtube.com/watch?v=1r0Q706wT7c',
  '1022631:revival': 'https://www.youtube.com/watch?v=1r0Q706wT7c',
  '1022631': 'https://www.youtube.com/watch?v=1r0Q706wT7c',
  // Super Saiyan God SS Goku & Vegeta / Vegito 1027371 - LR AGL/TEQ
  '1027371:intro': 'https://www.youtube.com/watch?v=68M-x8J5w9U',
  '1027371:super': 'https://www.youtube.com/watch?v=68M-x8J5w9U',
  '1027371:active': 'https://www.youtube.com/watch?v=68M-x8J5w9U',
  '1027371': 'https://www.youtube.com/watch?v=68M-x8J5w9U',
  // Ultimate Gohan (Beast) 1028741 - LR STR
  '1028741:intro': 'https://www.youtube.com/watch?v=Vl31b0uE0pY',
  '1028741:active': 'https://www.youtube.com/watch?v=Vl31b0uE0pY',
  '1028741:super': 'https://www.youtube.com/watch?v=Vl31b0uE0pY',
  '1028741': 'https://www.youtube.com/watch?v=Vl31b0uE0pY'
};

function resolveCardAnimationUrl(c, animType, matched) {
  var customMap = getTvClipMap();
  var clipKey = String(c.id || '') + ':' + String(animType || 'super');
  var customUrl = safeExternalUrl(customMap[clipKey] || '');
  if (customUrl) return { url: customUrl, isCustom: true };
  if (matched && safeExternalUrl(matched.url)) return { url: safeExternalUrl(matched.url), isCustom: false };
  var regKey = String(c.id || '') + ':' + String(animType || 'super');
  if (DOKKAN_ANIMATION_REGISTRY[regKey]) return { url: DOKKAN_ANIMATION_REGISTRY[regKey], isCustom: false };
  if (DOKKAN_ANIMATION_REGISTRY[String(c.id || '')]) return { url: DOKKAN_ANIMATION_REGISTRY[String(c.id || '')], isCustom: false };
  return { url: '', isCustom: false };
}

function openTvPreview(c, animType, animLabel) {
  if (!c) return;
  var existing = document.getElementById('tv-preview-overlay');
  if (existing) existing.remove();

  var labelLower = String(animLabel || animType || '').toLowerCase();
  var anims = Array.isArray(c.animations) ? c.animations : [];
  var matched = anims.find(function (a) {
    return String(a.label || '').toLowerCase().indexOf(labelLower) >= 0 ||
      (animType === 'intro' && /intro|entrance/i.test(a.label || '')) ||
      (animType === 'super' && /super/i.test(a.label || '') && !/ultra/i.test(a.label || '')) ||
      (animType === 'ultra' && /ultra/i.test(a.label || '')) ||
      (animType === 'active' && /active/i.test(a.label || '')) ||
      (animType === 'standby' && /standby/i.test(a.label || '')) ||
      (animType === 'finish' && /finish/i.test(a.label || ''));
  }) || anims[0] || null;

  var excerptMap = {
    super: c.ezaSuperAttack || c.superAttack || '',
    ultra: c.ezaUltraSuperAttack || c.ultraSuperAttack || '',
    unit: c.unitSuperAttack || '',
    intro: c.introSkill || '',
    active: c.ezaActiveSkill || c.activeSkill || '',
    standby: c.standbySkill || '',
    finish: c.finishSkill || '',
    domain: c.domainSkill || '',
    revival: c.revivalSkill || '',
    ko: 'Triggers exclusive victory cinematic frame when landing the finishing blow.'
  };
  var excerpt = excerptMap[animType] || '';
  var aid = typeof cardAssetId === 'function' ? cardAssetId(c.id) : String(c.id || '');
  var hasNumericAid = /^\d{6,8}$/.test(aid);
  var bgImg = hasNumericAid && typeof cardBgUrl === 'function' ? cardBgUrl(c.id) : '';
  var fxImg = hasNumericAid && typeof cardEffectUrl === 'function' ? cardEffectUrl(c.id) : '';
  var charImg = hasNumericAid && typeof cardCharacterArtUrl === 'function' ? cardCharacterArtUrl(c.id) : (typeof fixCardImageUrl === 'function' ? fixCardImageUrl(c.imageURL, c.id) : (c.imageURL || ''));
  var cutinImg = hasNumericAid && typeof cardCutinUrl === 'function' ? cardCutinUrl(c.id) : '';

  var fyiLink = safeExternalUrl(c.sourceUrl) ||
    (/^\d+$/.test(String(c.id || '')) ? 'https://dokkan.fyi/characters/' + encodeURIComponent(c.id) : 'https://dokkan.fyi/characters');

  var resolvedAnim = resolveCardAnimationUrl(c, animType, matched);
  var ytDirectVideo = resolvedAnim.url && /(?:youtube\.com|youtu\.be)/i.test(resolvedAnim.url);
  var ytSearchLink = ytDirectVideo
    ? resolvedAnim.url
    : ('https://www.youtube.com/results?search_query=' + encodeURIComponent('Dokkan Battle ' + c.name + ' ' + animLabel + ' animation'));

  var currentMode = resolvedAnim.url ? 'video' : 'stage';
  var stagePlaying = true;
  var stageSeconds = 2;
  var stageTotalSeconds = 11;
  var stageSpeed = 1;
  var stageTimerInterval = null;

  var getSkillHeaderTitle = function () {
    if (animType === 'intro') return 'PASSIVE SKILL ANIMATION';
    if (animType === 'ultra') return 'ULTRA SUPER ATTACK ANIMATION';
    if (animType === 'super' || animType === 'unit') return 'SUPER ATTACK ANIMATION';
    if (animType === 'active') return 'ACTIVE SKILL ANIMATION';
    if (animType === 'standby' || animType === 'finish') return 'STANDBY SKILL ANIMATION';
    return String(animLabel || 'DOKKAN BATTLE ANIMATION').toUpperCase();
  };

  var buildScreenMarkup = function () {
    resolvedAnim = resolveCardAnimationUrl(c, animType, matched);
    var rawUrl = resolvedAnim.url;
    var yt = rawUrl ? youtubeEmbed(rawUrl) : '';
    var isVideo = rawUrl && /\.(mp4|webm|mov|ogg)(\?|$)/i.test(rawUrl);

    if (currentMode === 'video' && isVideo) {
      return {
        hasVideo: true,
        hasCustom: resolvedAnim.isCustom,
        customValue: resolvedAnim.isCustom ? rawUrl : '',
        html: '<video class="tv-video" src="' + esc(rawUrl) + '" controls autoplay loop playsinline></video>'
      };
    }
    if (currentMode === 'video' && yt) {
      return {
        hasVideo: true,
        hasCustom: resolvedAnim.isCustom,
        customValue: resolvedAnim.isCustom ? rawUrl : '',
        html: '<iframe class="tv-iframe" src="' + esc(yt) + '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen playsinline title="' + esc(c.name + ' — ' + animLabel) + '"></iframe>'
      };
    }

    // Default: Dynamic Dokkan Stage with DOKKAN.FYI-style video playback controls
    var padSec = function (n) { var v = Number(n) || 0; return v < 10 ? '0' + v : String(v); };
    var safeSec = Number(stageSeconds) || 0;
    var safeTot = Number(stageTotalSeconds) || 11;
    var timeDisplay = '0:' + padSec(safeSec) + ' / 0:' + padSec(safeTot);
    var progressPct = Math.min(100, Math.max(0, Math.round((safeSec / safeTot) * 100)));

    return {
      hasVideo: Boolean(rawUrl),
      hasCustom: resolvedAnim.isCustom,
      customValue: resolvedAnim.isCustom ? rawUrl : '',
      html: '<div class="tv-anim-stage ' + (stagePlaying ? 'is-playing' : 'is-paused') + '" id="tv-anim-stage">' +
        (bgImg ? '<img class="tv-stage-bg" src="' + esc(bgImg) + '" alt="" referrerpolicy="no-referrer" onerror="this.remove()">' : '') +
        (fxImg ? '<img class="tv-stage-fx" src="' + esc(fxImg) + '" alt="" referrerpolicy="no-referrer" onerror="this.remove()">' : '') +
        (charImg ? '<img id="tv-anim-artwork" class="tv-stage-art" src="' + esc(charImg) + '"' + (c.imageURL ? ' data-fallback-url="' + esc(c.imageURL) + '"' : '') + ' alt="' + esc(c.name) + '" referrerpolicy="no-referrer" onerror="window.senzuDossierFallback&&window.senzuDossierFallback(this,\'' + esc(aid) + '\')">' : '') +
        (cutinImg ? '<img id="tv-anim-cutin" class="tv-stage-cutin" src="' + esc(cutinImg) + '" alt="" referrerpolicy="no-referrer" onerror="this.remove()">' : '') +
        '<div class="tv-stage-flash"></div>' +
        '<div class="tv-watermark">SENZU · DOKKAN STAGE</div>' +
        '<div class="tv-stage-header-title">' + esc(getSkillHeaderTitle()) + '</div>' +
        '<div class="tv-stage-scrim">' +
          '<div class="tv-stage-toprow">' +
            '<span class="tv-stage-badge" id="tv-stage-badge">● DOKKAN IN-GAME ANIMATION</span>' +
            '<div class="tv-quick-links">' +
              '<a class="tv-chip-link" href="' + esc(ytSearchLink) + '" target="_blank" rel="noopener noreferrer" title="Watch gameplay video on YouTube">▶ YouTube ↗</a>' +
              (fyiLink ? '<a class="tv-chip-link tv-chip-fyi" href="' + esc(fyiLink) + '" target="_blank" rel="noopener noreferrer" title="View interactive player on DOKKAN.FYI">🌐 FYI ↗</a>' : '') +
            '</div>' +
          '</div>' +
          '<b>' + esc(c.name) + ' — ' + esc(animLabel) + '</b>' +
          '<span>' + esc(excerpt || 'High-fidelity cinematic battle animations synthesized directly from game assets.') + '</span>' +
          '<div class="tv-player-control-bar" id="tv-player-control-bar">' +
            '<button type="button" class="tv-ctrl-btn" id="tv-ctrl-speed" title="Toggle playback speed">' + stageSpeed + 'x</button>' +
            '<button type="button" class="tv-ctrl-btn" id="tv-ctrl-prev" title="Step back">|◄</button>' +
            '<button type="button" class="tv-ctrl-playpause" id="tv-ctrl-playpause" title="' + (stagePlaying ? 'Pause' : 'Play') + '">' + (stagePlaying ? '⏸' : '▶') + '</button>' +
            '<button type="button" class="tv-ctrl-btn" id="tv-ctrl-next" title="Step forward">►|</button>' +
            '<button type="button" class="tv-ctrl-btn" id="tv-ctrl-replay" title="Replay animation">↺</button>' +
            '<div class="tv-time-track" id="tv-time-track" title="Animation timeline">' +
              '<div class="tv-time-bar" id="tv-time-bar" style="width:' + progressPct + '%;"></div>' +
            '</div>' +
            '<span class="tv-time-label" id="tv-time-label">' + timeDisplay + '</span>' +
          '</div>' +
        '</div>' +
      '</div>'
    };
  };

  var screenState = buildScreenMarkup();

  var overlay = document.createElement('div');
  overlay.id = 'tv-preview-overlay';
  overlay.className = 'tv-preview-overlay visible';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', animLabel + ' preview');
  overlay.innerHTML = '<div class="tv-bezel-frame">' +
    '<div class="tv-top-status-bar">' +
      '<span class="tv-status-led"><span></span> CH-01 · ' + esc(getSkillHeaderTitle()) + '</span>' +
      '<div class="tv-view-modes">' +
        (screenState.hasVideo ? '<button type="button" class="tv-mode-btn ' + (currentMode === 'video' ? 'active' : '') + '" id="tv-mode-video">▶ Video</button>' : '') +
        '<button type="button" class="tv-mode-btn ' + (currentMode === 'stage' ? 'active' : '') + '" id="tv-mode-stage">📺 Stage</button>' +
      '</div>' +
    '</div>' +
      '<div class="tv-crt-scanlines"></div>' +
      '<div class="tv-crt-glare"></div>' +
      '<div class="tv-screen-content" id="tv-screen-content">' + screenState.html + '</div>' +
    '</div>' +
    '<div class="tv-clip-drawer" id="tv-clip-drawer" style="display:none;">' +
      '<form class="tv-clip-bar" id="tv-clip-form">' +
        '<input type="url" id="tv-clip-input" class="tv-clip-input" value="' + esc(screenState.customValue) + '" placeholder="Paste YouTube or direct .mp4/.webm clip URL...">' +
        '<button type="submit" class="btn btn-primary tv-clip-apply">Play in TV</button>' +
        '<button type="button" class="btn tv-clip-clear" id="tv-clip-clear"' + (screenState.hasCustom ? '' : ' hidden') + '>Reset</button>' +
      '</form>' +
    '</div>' +
    '<div class="tv-monitor-bottom">' +
      '<div class="tv-dock-left">' +
        '<a class="btn btn-tv-yt" href="' + esc(ytSearchLink) + '" target="_blank" rel="noopener noreferrer" title="Watch full animation showcase on YouTube">▶ YouTube ↗</a>' +
        (fyiLink ? '<a class="btn btn-tv-fyi" href="' + esc(fyiLink) + '" target="_blank" rel="noopener noreferrer" title="Open character animations on DOKKAN.FYI">🌐 FYI ↗</a>' : '') +
        '<button type="button" class="btn btn-tv-toggle-clip" id="tv-toggle-clip-btn" title="Paste or edit custom video clip">' + (screenState.hasCustom ? '★ Custom clip active' : '＋ Set clip URL') + '</button>' +
      '</div>' +
      '<button type="button" class="tv-btn-close" id="tv-close-btn">CLOSE TV</button>' +
    '</div>' +
  '</div>';

  document.body.appendChild(overlay);

  var stopTimer = function () {
    if (stageTimerInterval) {
      clearInterval(stageTimerInterval);
      stageTimerInterval = null;
    }
  };

  var startTimer = function () {
    stopTimer();
    if (!stagePlaying || currentMode !== 'stage') return;
    stageTimerInterval = setInterval(function () {
      stageSeconds += stageSpeed;
      if (stageSeconds > stageTotalSeconds) {
        stageSeconds = 0;
      }
      var padSec = function (n) { return n < 10 ? '0' + n : String(n); };
      var timeEl = document.getElementById('tv-time-label');
      var barEl = document.getElementById('tv-time-bar');
      if (timeEl) timeEl.textContent = '0:' + padSec(stageSeconds) + ' / 0:' + padSec(stageTotalSeconds);
      if (barEl) barEl.style.width = Math.min(100, Math.round((stageSeconds / stageTotalSeconds) * 100)) + '%';
    }, 1000);
  };

  var closeTv = function () {
    stopTimer();
    overlay.remove();
  };
  overlay.addEventListener('click', function (e) {
    if (e.target === overlay) closeTv();
  });
  var closeBtn = document.getElementById('tv-close-btn');
  if (closeBtn) closeBtn.onclick = closeTv;

  var bindStageControls = function () {
    var stage = document.getElementById('tv-anim-stage');
    var playpause = document.getElementById('tv-ctrl-playpause');
    var replay = document.getElementById('tv-ctrl-replay');
    var speed = document.getElementById('tv-ctrl-speed');
    var prev = document.getElementById('tv-ctrl-prev');
    var next = document.getElementById('tv-ctrl-next');

    if (playpause && stage) {
      playpause.onclick = function () {
        stagePlaying = !stagePlaying;
        stage.classList.toggle('is-playing', stagePlaying);
        stage.classList.toggle('is-paused', !stagePlaying);
        playpause.textContent = stagePlaying ? '⏸' : '▶';
        playpause.title = stagePlaying ? 'Pause' : 'Play';
        if (stagePlaying) startTimer();
        else stopTimer();
      };
    }

    if (replay && stage) {
      replay.onclick = function () {
        stageSeconds = 0;
        stagePlaying = true;
        stage.classList.remove('is-playing');
        void stage.offsetWidth;
        stage.classList.add('is-playing');
        stage.classList.remove('is-paused');
        if (playpause) {
          playpause.textContent = '⏸';
          playpause.title = 'Pause';
        }
        var barEl = document.getElementById('tv-time-bar');
        var timeEl = document.getElementById('tv-time-label');
        if (barEl) barEl.style.width = '0%';
        if (timeEl) timeEl.textContent = '0:00 / 0:' + (stageTotalSeconds < 10 ? '0' : '') + stageTotalSeconds;
        startTimer();
      };
    }

    if (speed) {
      speed.onclick = function () {
        if (stageSpeed === 1) stageSpeed = 1.5;
        else if (stageSpeed === 1.5) stageSpeed = 2;
        else stageSpeed = 1;
        speed.textContent = stageSpeed + 'x';
        if (stagePlaying) startTimer();
      };
    }

    if (prev) {
      prev.onclick = function () {
        stageSeconds = Math.max(0, stageSeconds - 3);
        var padSec = function (n) { return n < 10 ? '0' + n : String(n); };
        var timeEl = document.getElementById('tv-time-label');
        var barEl = document.getElementById('tv-time-bar');
        if (timeEl) timeEl.textContent = '0:' + padSec(stageSeconds) + ' / 0:' + padSec(stageTotalSeconds);
        if (barEl) barEl.style.width = Math.min(100, Math.round((stageSeconds / stageTotalSeconds) * 100)) + '%';
      };
    }

    if (next) {
      next.onclick = function () {
        stageSeconds = Math.min(stageTotalSeconds, stageSeconds + 3);
        var padSec = function (n) { return n < 10 ? '0' + n : String(n); };
        var timeEl = document.getElementById('tv-time-label');
        var barEl = document.getElementById('tv-time-bar');
        if (timeEl) timeEl.textContent = '0:' + padSec(stageSeconds) + ' / 0:' + padSec(stageTotalSeconds);
        if (barEl) barEl.style.width = Math.min(100, Math.round((stageSeconds / stageTotalSeconds) * 100)) + '%';
      };
    }

    startTimer();
  };

  var refreshScreen = function () {
    var next = buildScreenMarkup();
    var scr = document.getElementById('tv-screen-content');
    var clr = document.getElementById('tv-clip-clear');
    var clipToggle = document.getElementById('tv-toggle-clip-btn');
    var vidBtn = document.getElementById('tv-mode-video');
    var stgBtn = document.getElementById('tv-mode-stage');
    var fyiBtn = document.getElementById('tv-mode-fyi');

    if (scr) scr.innerHTML = next.html;
    if (clr) clr.hidden = !next.hasCustom;
    if (clipToggle) clipToggle.textContent = next.hasCustom ? '★ Custom clip active' : '＋ Set clip URL';
    if (vidBtn) vidBtn.classList.toggle('active', currentMode === 'video');
    if (stgBtn) stgBtn.classList.toggle('active', currentMode === 'stage');
    if (fyiBtn) fyiBtn.classList.toggle('active', currentMode === 'fyi');

    if (currentMode === 'stage') bindStageControls();
    else stopTimer();
  };

  var modeVideoBtn = document.getElementById('tv-mode-video');
  var modeStageBtn = document.getElementById('tv-mode-stage');
  var modeFyiBtn = document.getElementById('tv-mode-fyi');
  if (modeVideoBtn) {
    modeVideoBtn.onclick = function () {
      currentMode = 'video';
      refreshScreen();
    };
  }
  if (modeStageBtn) {
    modeStageBtn.onclick = function () {
      currentMode = 'stage';
      refreshScreen();
    };
  }
  if (modeFyiBtn) {
    modeFyiBtn.onclick = function () {
      currentMode = 'fyi';
      refreshScreen();
    };
  }

  var toggleClipBtn = document.getElementById('tv-toggle-clip-btn');
  var clipDrawer = document.getElementById('tv-clip-drawer');
  if (toggleClipBtn && clipDrawer) {
    toggleClipBtn.onclick = function () {
      var isOpen = clipDrawer.style.display !== 'none';
      clipDrawer.style.display = isOpen ? 'none' : 'block';
    };
  }

  var clipForm = document.getElementById('tv-clip-form');
  var clipInput = document.getElementById('tv-clip-input');
  var clearBtn = document.getElementById('tv-clip-clear');
  if (clipForm && clipInput) {
    clipForm.onsubmit = function (e) {
      e.preventDefault();
      var val = safeExternalUrl(clipInput.value);
      if (!val) {
        toast('Paste a valid YouTube or direct .mp4/.webm video link.', 'error');
        return;
      }
      if (!youtubeEmbed(val) && !/\.(mp4|webm|mov|ogg)(\?|$)/i.test(val)) {
        toast('Use a YouTube URL or direct .mp4/.webm clip link.', 'error');
        return;
      }
      saveTvClip(c.id, animType, val);
      currentMode = 'video';
      refreshScreen();
      toast('Custom animation clip applied.', 'ok');
    };
  }
  if (clearBtn) {
    clearBtn.onclick = function () {
      saveTvClip(c.id, animType, '');
      if (clipInput) clipInput.value = '';
      currentMode = 'stage';
      refreshScreen();
      toast('Custom clip reset to default.', 'ok');
    };
  }

  if (currentMode === 'stage') {
    bindStageControls();
  }
}

function detectCardChances(c) {
  var text = [c.passive, c.ezaPassive, c.superAttack, c.ezaSuperAttack, c.ultraSuperAttack, c.ezaUltraSuperAttack, c.leaderSkill].join(' . ').toLowerCase();
  var tiers = [
    { name: 'Great chance', pct: '70%' },
    { name: 'High chance', pct: '50%' },
    { name: 'Medium chance', pct: '30%' },
    { name: 'Rare chance', pct: '20%' },
    { name: 'Very rare chance', pct: '5%' }
  ];
  var activeMatches = [];
  tiers.forEach(function (tier) {
    var reg = new RegExp(tier.name.toLowerCase() + '\\s+(?:of\\s+)?([a-z\\s]+)', 'i');
    var m = text.match(reg);
    if (m || text.indexOf(tier.name.toLowerCase()) >= 0) {
      var details = m ? m[1].trim() : 'Active effect';
      if (/evad/i.test(details)) details = 'Dodge';
      else if (/launch|addit/i.test(details)) details = 'Additional';
      else details = details.charAt(0).toUpperCase() + details.slice(1);
      activeMatches.push({
        tier: tier.name,
        pct: tier.pct,
        details: details
      });
    }
  });
  return { tiers: tiers, activeMatches: activeMatches };
}

async function enrichCardFromLocalHelper(c) {
  if (!c || !/^\d{5,8}$/.test(String(c.id || '')) || typeof parsePublicFYICard !== 'function') return;
  if (typeof window === 'undefined' || !window.location || window.location.protocol !== 'file:') return;
  try {
    var q = String(c.name || '').trim();
    if (!q) return;
    var res = await fetch('http://127.0.0.1:43871/api/search?q=' + encodeURIComponent(q), { method: 'GET', mode: 'cors', credentials: 'omit' });
    if (!res.ok) return;
    var data = await res.json();
    var match = (Array.isArray(data.cards) ? data.cards : []).find(function (item) {
      return String(item.id) === String(c.id);
    });
    if (!match || !match.markdown) return;
    var parsed = parsePublicFYICard(c.id, match.markdown, match.imageURL || c.imageURL);
    if (!parsed) return;
    var dirty = false;
    if (Array.isArray(parsed.awakeningPath) && parsed.awakeningPath.length) {
      c.awakeningPath = parsed.awakeningPath;
      c._selectedArtIdx = Math.max(0, parsed.awakeningPath.length - 1);
      dirty = true;
    }
    if (Array.isArray(parsed.transformations) && parsed.transformations.length) {
      c.transformations = parsed.transformations;
      dirty = true;
    }
    if (Array.isArray(parsed.animations) && parsed.animations.length && (!c.animations || !c.animations.length)) {
      c.animations = parsed.animations;
      dirty = true;
    }
    ['leaderSkill', 'ezaLeaderSkill', 'superAttack', 'ezaSuperAttack', 'ultraSuperAttack', 'ezaUltraSuperAttack', 'unitSuperAttack', 'passive', 'ezaPassive', 'introSkill', 'activeSkill', 'ezaActiveSkill', 'standbySkill', 'finishSkill', 'domainSkill', 'revivalSkill'].forEach(function (k) {
      if (!c[k] && parsed[k]) { c[k] = parsed[k]; dirty = true; }
    });
    if ((!c.links || !c.links.length) && Array.isArray(parsed.links) && parsed.links.length) { c.links = parsed.links; dirty = true; }
    if ((!c.categories || !c.categories.length) && Array.isArray(parsed.categories) && parsed.categories.length) { c.categories = parsed.categories; dirty = true; }
    if (dirty && typeof save === 'function') save();
    if (dirty && currentDetails === String(c.id) && $('#detail-content')) renderDetails();
  } catch (_) {}
}

function dossierStageLayersHtml(stageAsset, fallbackUrl, name, isInferred, baseFallbackUrl) {
  var inferredAttr = isInferred ? ' data-inferred-stage="1"' : '';
  var fb = String(fallbackUrl || '').trim();
  var baseFb = String(baseFallbackUrl || '').trim();
  var fbAttr = fb ? ' data-fallback-url="' + esc(fb) + '"' : '';
  var baseFbAttr = (baseFb && baseFb !== fb) ? ' data-base-fallback-url="' + esc(baseFb) + '"' : '';
  var onLoadAttr = ' onload="this.parentElement&&this.parentElement.classList.add(\'has-art\')"';
  var placeholder = '<span class="art-initial" aria-hidden="true"><svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.6" opacity="0.4"><circle cx="12" cy="8" r="4"/><path d="M6 20v-2a6 6 0 0 1 12 0v2"/></svg></span>';
  if (/^\d{6,8}$/.test(String(stageAsset || '')) && typeof cardCharacterArtUrl === 'function') {
    return placeholder +
      '<img id="modal-art-bg" class="dokkan-card-layer layer-bg" src="' + esc(cardBgUrl(stageAsset)) + '" alt="" referrerpolicy="no-referrer" onerror="this.remove()">' +
      '<img id="modal-art-fx" class="dokkan-card-layer layer-fx" src="' + esc(cardEffectUrl(stageAsset)) + '" alt="" referrerpolicy="no-referrer" onerror="this.remove()">' +
      '<img id="modal-art-img" class="dokkan-card-layer layer-char" src="' + esc(cardCharacterArtUrl(stageAsset)) + '" alt="' + esc(name) + '"' + inferredAttr + fbAttr + baseFbAttr + onLoadAttr + ' referrerpolicy="no-referrer" onerror="window.senzuDossierFallback?window.senzuDossierFallback(this,\'' + esc(stageAsset) + '\'):this.remove()">';
  }
  var initialSrc = fb || baseFb;
  if (!initialSrc) return placeholder;
  var isFullLayer = /_character\.(?:png|avif|webp)|_cutin\.(?:png|avif|webp)/i.test(initialSrc);
  return placeholder +
    '<img id="modal-art-img" class="dokkan-card-layer layer-char' + (isFullLayer ? '' : ' is-thumb-fallback') + '" src="' + esc(initialSrc) + '" alt="' + esc(name) + '"' + fbAttr + baseFbAttr + onLoadAttr + ' referrerpolicy="no-referrer" onerror="window.senzuDossierFallback?window.senzuDossierFallback(this,\'' + esc(stageAsset || '') + '\'):this.remove()">';
}

function formatKitHtml(raw, isPassive) {
  if (!raw) return '';
  var str = String(raw).replace(/\r\n/g, '\n');
  var lines = str.split('\n');
  var html = '';
  var inList = false;
  var hasOnce = false;
  var hasForever = false;
  var hasBoost = false;
  var hasDebuff = false;

  var assetSrc = function (p) {
    return typeof resolveLocalAsset === 'function' ? resolveLocalAsset(p) : p;
  };
  var renderSymbols = function (text) {
    return text
      .replace(/\[(?:Once|once)\]|!\[once\]\([^)]*\)|\[!1\]|\[!\s*1\]/g, function () {
        hasOnce = true;
        return '<span class="dokkan-pill-badge dokkan-pill-once" title="Only once / 1 time only"><img src="' + esc(assetSrc('assets/dokkan-icons/badge-once.png')) + '" alt="! 1"></span>';
      })
      .replace(/\[(?:Permanent|forever)\]|!\[forever\]\([^)]*\)|\[clock\s*∞\]|\[∞\]/g, function () {
        hasForever = true;
        return '<span class="dokkan-pill-badge dokkan-pill-forever" title="Permanent / active for the rest of battle"><img src="' + esc(assetSrc('assets/dokkan-icons/badge-forever.png')) + '" alt="clock ∞"></span>';
      })
      .replace(/[\u2191↑]|!\[up_[a-z]+\]\([^)]*\)/g, function () {
        hasBoost = true;
        return '<span class="dokkan-stat-arrow up" title="Stat boost"><img src="' + esc(assetSrc('assets/dokkan-icons/arrow-up-green.png')) + '" alt="↑"></span>';
      })
      .replace(/[\u2193↓]|!\[down_[a-z]+\]\([^)]*\)/g, function () {
        hasDebuff = true;
        return '<span class="dokkan-stat-arrow down" title="Debuff"><img src="' + esc(assetSrc('assets/dokkan-icons/arrow-down-yellow.png')) + '" alt="↓"></span>';
      });
  };

  var nonBlankLines = lines.map(function (l) { return l.trim(); }).filter(Boolean);
  var isFirstLineTitle = nonBlankLines.length > 1 &&
    !/^[-*•]\s+/.test(nonBlankLines[0]) &&
    !/^When\b|^Per\b|^Activates?\b|^\*Basic\b|^Basic\b|:$/i.test(nonBlankLines[0]) &&
    nonBlankLines[0].length < 60 &&
    nonBlankLines[0].indexOf('.') < 0;

  lines.forEach(function (line, idx) {
    var trimmed = line.trim();
    if (!trimmed) return;
    var isBullet = /^[-*•]\s+/.test(trimmed);
    if (isBullet) {
      if (!inList) {
        html += '<ul class="kit-bullets-list">';
        inList = true;
      }
      var bulletBody = trimmed.replace(/^[-*•]\s+/, '');
      html += '<li class="kit-bullet-item"><span class="kit-bullet-dot">◆</span><span class="kit-bullet-text">' + renderSymbols(esc(bulletBody)) + '</span></li>';
    } else {
      if (inList) {
        html += '</ul>';
        inList = false;
      }
      var cleanHdr = trimmed.replace(/^\*+|\*+$/g, '').trim();
      var isSubhead = (!isFirstLineTitle || idx > 0)
        ? (/^When\b|^Per\b|^Activates?\b|^\*Basic\b|^Basic\b|:$/i.test(cleanHdr) || (trimmed.charAt(0) === '*' && trimmed.charAt(trimmed.length - 1) === '*'))
        : false;

      if (idx === 0 && isFirstLineTitle) {
        html += '<div class="kit-named-title">' + renderSymbols(esc(cleanHdr)) + '</div>';
      } else if (isSubhead) {
        html += '<div class="kit-condition-subhead">' + renderSymbols(esc(cleanHdr)) + '</div>';
      } else {
        html += '<p class="kit-desc-p">' + renderSymbols(esc(cleanHdr)) + '</p>';
      }
    }
  });
  if (inList) html += '</ul>';

  var legendHtml = '';
  if (isPassive && (hasOnce || hasForever || hasBoost || hasDebuff)) {
    legendHtml = '<div class="kit-pill-legend">' +
      '<span class="legend-title">BATTLE BADGES:</span>' +
      (hasOnce ? '<span class="legend-chip" title="Activates only once per battle"><img src="' + esc(assetSrc('assets/dokkan-icons/badge-once.png')) + '" alt="! 1"> <b>Once only</b></span>' : '') +
      (hasForever ? '<span class="legend-chip" title="Active for the rest of battle with no turn limit"><img src="' + esc(assetSrc('assets/dokkan-icons/badge-forever.png')) + '" alt="clock ∞"> <b>Permanent</b></span>' : '') +
      (hasBoost ? '<span class="legend-chip" title="Stat boost"><img src="' + esc(assetSrc('assets/dokkan-icons/arrow-up-green.png')) + '" alt="↑"> <b>Boost</b></span>' : '') +
      (hasDebuff ? '<span class="legend-chip" title="Stat debuff"><img src="' + esc(assetSrc('assets/dokkan-icons/arrow-down-yellow.png')) + '" alt="↓"> <b>Debuff</b></span>' : '') +
    '</div>';
  }

  return legendHtml + (html || ('<p class="kit-desc-p">' + renderSymbols(esc(raw)) + '</p>'));
}

async function fetchStageKitForCard(c, stage) {
  if (!c || !stage || !stage.id) return;
  var stageId = String(stage.id);
  if (!/^\d{5,8}$/.test(stageId) || stageId === String(c.id)) return;
  c._fetchingStageIds = c._fetchingStageIds || {};
  c._failedStageIds = c._failedStageIds || {};
  if (c._fetchingStageIds[stageId]) return;
  c._fetchingStageIds[stageId] = true;
  delete c._failedStageIds[stageId];

  var mdText = '';
  try {
    var urls = [];
    if (typeof window !== 'undefined' && window.location && /^https?:$/i.test(window.location.protocol)) {
      urls.push('/api/fyi-md/' + encodeURIComponent(stageId));
    }
    urls.push('https://dokkan.fyi/characters/' + encodeURIComponent(stageId) + '.md');

    for (var i = 0; i < urls.length; i++) {
      try {
        var res = await fetch(urls[i], {
          method: 'GET',
          headers: { 'Accept': 'text/markdown, text/plain, */*' },
          signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(12000) : undefined
        });
        if (res && res.ok) {
          var txt = await res.text();
          if (txt && /^#\s*\[/m.test(txt)) {
            mdText = txt;
            break;
          }
        }
      } catch (_) {}
    }

    if (mdText && typeof parsePublicFYICard === 'function') {
      var parsed = typed(parsePublicFYICard(stageId, mdText, stage.imageURL || c.imageURL));
      c.stageKits = c.stageKits || {};
      c.stageKits[stageId] = parsed;
      if (typeof save === 'function') save();
    } else {
      c._failedStageIds[stageId] = true;
    }
  } catch (_) {
    c._failedStageIds[stageId] = true;
  } finally {
    if (c._fetchingStageIds) delete c._fetchingStageIds[stageId];
    if (currentDetails === String(c.id) && $('#detail-content')) {
      renderDetails({ preserveScroll: true });
    }
  }
}

function flipToDetailTab(nextTab) {
  if (!nextTab || nextTab === detailTab) return;
  removeCompatPopover();
  var modal = $('.modal');
  var reduceMotion = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var order = ['overview', 'kit', 'progress', 'categories'];
  var oldIdx = order.indexOf(detailTab);
  var newIdx = order.indexOf(nextTab);
  var isReverse = newIdx >= 0 && oldIdx >= 0 && newIdx < oldIdx;

  if (!modal || reduceMotion) {
    detailTab = nextTab;
    renderDetails();
    return;
  }

  if (modalFlipTimer) { clearTimeout(modalFlipTimer); modalFlipTimer = null; }
  modal.classList.remove('is-flipping-in', 'is-flipping-out', 'flip-reverse');
  void modal.offsetWidth;
  if (isReverse) modal.classList.add('flip-reverse');
  modal.classList.add('is-flipping-out');

  modalFlipTimer = setTimeout(function () {
    detailTab = nextTab;
    renderDetails();
    var m = $('.modal');
    if (m) {
      m.scrollTop = 0;
      m.classList.remove('is-flipping-out');
      if (isReverse) m.classList.add('flip-reverse');
      else m.classList.remove('flip-reverse');
      m.classList.add('is-flipping-in');
      modalFlipTimer = setTimeout(function () {
        var m2 = $('.modal');
        if (m2) m2.classList.remove('is-flipping-in', 'flip-reverse');
        modalFlipTimer = null;
      }, 210);
    } else {
      modalFlipTimer = null;
    }
  }, 150);
}

function openDetails(id) {
  var c = cardFromState(id);
  if (!c) return;
  currentDetails = String(c.id);
  detailTab = 'overview';
  var stages = typeof getCardAwakeningArts === 'function' ? getCardAwakeningArts(c) : [];
  if (stages.length) {
    var finIdx = stages.findIndex(function (st) { return Boolean(st.isFinalStage); });
    c._selectedArtIdx = finIdx >= 0 ? finIdx : Math.max(0, stages.length - 1);
  }
  if (!c._selectedEzaTier) {
    c._selectedEzaTier = c.ezaStage === 'SEZA' || c.seza
      ? 'SEZA'
      : ((c.ezaStage === 'EZA' || c.hasEza) ? 'EZA' : 'base');
  }
  showModal(c.name, 'CHARACTER DOSSIER / ' + esc(c.rarity || 'UR') + ' ' + esc(c.type || ''), '<div id="detail-content" class="polished-modal-wrap"></div>', true);
  renderDetails();
  if (/^\d{5,8}$/.test(String(c.id || '')) && (!Array.isArray(c.awakeningPath) || !c.awakeningPath.length) && !c._mdFetched) {
    c._mdFetched = true;
    enrichCardFromLocalHelper(c);
  }
}

function renderStageAndTierBar(awakeningStages, selectedIdx, ezaTiers, activeTier, isCompact, cardObj) {
  var stageButtonsHtml = awakeningStages.map(function (st, idx) {
    var isSel = idx === selectedIdx;
    var stageLabel = st.stage || (st.isTransformation ? st.label : st.rarity) || 'UR';
    return '<button type="button" class="stage-pill-btn ' + (isSel ? 'active' : '') + '" data-art-idx="' + idx + '" title="Switch to ' + esc(st.label || stageLabel) + '">' + esc(stageLabel) + '</button>';
  }).join('');

  var tierButtonsHtml = '';
  if (ezaTiers.length > 1) {
    tierButtonsHtml = '<div class="tier-switch-block">' +
      '<span class="strip-kicker">KIT TIER</span>' +
      '<div class="strip-pill-group eza-tier-group">' +
        ezaTiers.map(function (t) {
          var isSel = t.key === activeTier;
          var cls = 'eza-tier-btn' + (isSel ? ' active' : '') + (t.key === 'SEZA' ? ' is-seza' : (t.key === 'EZA' ? ' is-eza' : ''));
          return '<button type="button" class="' + cls + '" data-eza-tier="' + esc(t.key) + '" aria-pressed="' + (isSel ? 'true' : 'false') + '">' + esc(t.label) + '</button>';
        }).join('') +
      '</div>' +
    '</div>';
  } else {
    tierButtonsHtml = '<div class="tier-switch-block">' +
      '<span class="strip-kicker">KIT TIER</span>' +
      '<span class="tier-base-only">Base only</span>' +
    '</div>';
  }

  var altArtHtml = (cardObj && cardObj.altArt && cardObj.altArt.id)
    ? '<div class="alt-art-switch-block">' +
        '<span class="strip-kicker">ALTERNATE ART</span>' +
        '<button type="button" class="alt-art-toggle-btn' + (cardObj.useAltArt ? ' active' : '') + '" data-toggle-alt-art aria-pressed="' + (cardObj.useAltArt ? 'true' : 'false') + '" title="Toggle between Standard and Alternate Card Art (ID ' + esc(cardObj.altArt.id) + ')">' +
          (cardObj.useAltArt ? '★ Alt Art: ON' : 'Alt Art: OFF') +
        '</button>' +
      '</div>'
    : '';

  return '<div class="card-awakening-strip' + (isCompact ? ' is-kit-toolbar' : '') + '">' +
    '<div class="stage-switch-block">' +
      '<span class="strip-kicker">RARITY STAGE</span>' +
      '<div class="strip-pill-group">' + stageButtonsHtml + '</div>' +
    '</div>' +
    tierButtonsHtml +
    altArtHtml +
  '</div>';
}

function renderCompatPopover(c, anchorBtn, kind, value) {
  removeCompatPopover();
  var modal = $('.modal');
  if (!c || !anchorBtn || !kind || !value) return;
  var matches = typeof findCompatibleBoxUnits === 'function'
    ? findCompatibleBoxUnits(c, kind, value, state.box)
    : [];

  var pop = document.createElement('div');
  pop.id = 'dossier-compat-popover';
  pop.className = 'dossier-compat-popover';
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-label', 'Compatible box units');

  var kindLabel = kind === 'link' ? 'LINK PARTNER' : 'CATEGORY ALLY';
  var bodyHtml = matches.length
    ? '<div class="compat-unit-list">' + matches.slice(0, 12).map(function (m) {
        var u = m.unit;
        var ratio = m.sharedCount + '/' + m.totalSourceLinks + ' Links';
        var linkNames = m.sharedLinks.slice(0, 3).join(', ') + (m.sharedLinks.length > 3 ? ' +' + (m.sharedLinks.length - 3) : '');
        return '<button type="button" class="compat-unit-row" data-jump-card="' + esc(u.id) + '">' +
          art(u, 'picker-thumb') +
          '<span class="compat-unit-copy">' +
            '<b>' + esc(u.name) + '</b>' +
            '<small>' + esc(u.rarity || 'UR') + ' ' + esc(u.type || '') + (linkNames ? ' · ' + esc(linkNames) : '') + '</small>' +
          '</span>' +
          '<span class="compat-link-ratio tabular ' + (m.sharedCount >= 4 ? 'is-high' : (m.sharedCount >= 2 ? 'is-mid' : '')) + '">' + esc(ratio) + '</span>' +
        '</button>';
      }).join('') + (matches.length > 12 ? '<div class="compat-more-note">+' + (matches.length - 12) + ' more in your box</div>' : '') + '</div>'
    : '<div class="compat-empty">No other units in your box share <b>' + esc(value) + '</b> yet.</div>';

  pop.innerHTML = '<div class="compat-pop-head">' +
    '<div><span class="compat-kicker">' + kindLabel + '</span><b>' + esc(value) + '</b></div>' +
    '<span class="compat-count tabular">' + matches.length + ' in box</span>' +
  '</div>' + bodyHtml;

  document.body.appendChild(pop);

  var rect = anchorBtn.getBoundingClientRect();
  var popRect = pop.getBoundingClientRect();
  var vw = window.innerWidth || 1280;
  var vh = window.innerHeight || 800;
  var left = Math.min(Math.max(12, rect.left), Math.max(12, vw - popRect.width - 12));
  var top = rect.bottom + 8;
  if (top + popRect.height > vh - 12) {
    top = Math.max(12, rect.top - popRect.height - 8);
  }
  pop.style.left = Math.round(left) + 'px';
  pop.style.top = Math.round(top) + 'px';

  var closeTimer = null;
  var keepOpen = function () {
    if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
  };
  var scheduleClose = function () {
    if (closeTimer) clearTimeout(closeTimer);
    closeTimer = setTimeout(removeCompatPopover, 180);
  };
  pop.addEventListener('mouseenter', keepOpen);
  pop.addEventListener('mouseleave', scheduleClose);
  pop._scheduleClose = scheduleClose;
  pop._keepOpen = keepOpen;

  $$('[data-jump-card]', pop).forEach(function (row) {
    row.onclick = function (e) {
      e.stopPropagation();
      var targetId = row.dataset.jumpCard;
      removeCompatPopover();
      if (targetId) openDetails(targetId);
    };
  });
  if (modal && !modal._compatScrollBound) {
    modal._compatScrollBound = true;
    modal.addEventListener('scroll', removeCompatPopover, { passive: true });
  }
}

function renderDetails(opts) {
  var c = cardFromState(currentDetails);
  if (!c) return;
  detailTab = detailTab || 'overview';
  var content = $('#detail-content');
  if (!content) return;
  var modalEl = $('.modal');
  var prevScroll = (opts && opts.preserveScroll && modalEl) ? modalEl.scrollTop : 0;

  var awakeningStages = typeof getCardAwakeningArts === 'function' ? getCardAwakeningArts(c) : [
    { rarity: c.rarity || 'UR', id: c.id, imageURL: c.imageURL || '', isFinalStage: true }
  ];
  if (c._selectedArtIdx == null || c._selectedArtIdx < 0 || c._selectedArtIdx >= awakeningStages.length) {
    var finIdx = awakeningStages.findIndex(function (st) { return Boolean(st.isFinalStage); });
    c._selectedArtIdx = finIdx >= 0 ? finIdx : Math.max(0, awakeningStages.length - 1);
  }
  var activeStage = awakeningStages[c._selectedArtIdx] || awakeningStages[0];
  var ezaTiers = typeof getAvailableEzaTiers === 'function'
    ? getAvailableEzaTiers(c, activeStage)
    : [{ key: 'base', label: 'Base' }];
  var activeTier = c._selectedEzaTier || (c.ezaStage === 'SEZA' || c.seza ? 'SEZA' : ((c.ezaStage === 'EZA' || c.hasEza) ? 'EZA' : 'base'));
  if (!ezaTiers.some(function (t) { return t.key === activeTier; })) {
    activeTier = 'base';
    c._selectedEzaTier = 'base';
  }

  var stageKit = typeof resolveStageKit === 'function'
    ? resolveStageKit(c, activeStage, activeTier)
    : c;

  if (stageKit && stageKit._needsFetch && !stageKit._fetching && !stageKit._failed) {
    fetchStageKitForCard(c, activeStage);
  }

  var stageSrc = typeof getStageSourceRecord === 'function' ? getStageSourceRecord(c, activeStage.id) : c;
  var isMainStage = String(activeStage.id || '') === String(c.id || '');
  var effectiveCard = stageKit._needsFetch
    ? c
    : {
        id: activeStage.id || c.id,
        name: (stageSrc && stageSrc.name) || activeStage.name || c.name,
        title: (stageSrc && stageSrc.title) || activeStage.title || c.title,
        rarity: activeStage.rarity || c.rarity,
        type: (stageSrc && stageSrc.type) || c.type,
        unitClass: (stageSrc && stageSrc.unitClass) || c.unitClass,
        leaderSkill: stageKit.leaderSkill || '',
        superAttack: stageKit.superAttack || '',
        ultraSuperAttack: stageKit.ultraSuperAttack || '',
        unitSuperAttack: stageKit.unitSuperAttack || '',
        passive: stageKit.passive || '',
        introSkill: stageKit.introSkill || '',
        activeSkill: stageKit.activeSkill || '',
        activeSkillCondition: stageKit.activeSkillCondition || '',
        standbySkill: stageKit.standbySkill || '',
        standbyCondition: stageKit.standbyCondition || '',
        finishSkill: stageKit.finishSkill || '',
        domainSkill: stageKit.domainSkill || '',
        revivalSkill: stageKit.revivalSkill || '',
        hasKoScreen: Boolean(stageKit.hasKoScreen),
        transformationCondition: (stageSrc && stageSrc.transformationCondition) || '',
        hasTarget: Boolean(stageSrc && stageSrc.hasTarget),
        hasGuard: Boolean(stageSrc && stageSrc.hasGuard),
        hasDamageReduction: Boolean(stageSrc && stageSrc.hasDamageReduction),
        hasNullify: Boolean(stageSrc && stageSrc.hasNullify),
        hasScouter: Boolean(stageSrc && stageSrc.hasScouter),
        hasActionBreak: Boolean(stageSrc && stageSrc.hasActionBreak),
        hasSurviveKo: Boolean(stageSrc && stageSrc.hasSurviveKo),
        stacksAtk: Boolean(stageSrc && stageSrc.stacksAtk),
        stacksDef: Boolean(stageSrc && stageSrc.stacksDef),
        isOrbChanger: Boolean(stageSrc && stageSrc.isOrbChanger),
        hasStun: Boolean(stageSrc && stageSrc.hasStun),
        hasSeal: Boolean(stageSrc && stageSrc.hasSeal),
        stats: (stageSrc && stageSrc.stats) || c.stats,
        imageURL: activeStage.imageURL || c.imageURL
      };

  if ((!c.altArt || !c.altArt.id) && typeof altArtSignature === 'function' && typeof mergeAltArtPair === 'function') {
    var sig = altArtSignature(c);
    var altCandidate = sig && (state.catalog || []).concat(state.box || []).find(function (cand) {
      return cand && String(cand.id) !== String(c.id) && altArtSignature(cand) === sig;
    });
    if (altCandidate) {
      c.altArt = {
        id: String(altCandidate.id),
        assetId: typeof cardAssetId === 'function' ? cardAssetId(altCandidate.id) : String(altCandidate.id),
        imageURL: typeof cardCharacterArtUrl === 'function' ? (cardCharacterArtUrl(altCandidate.id) || altCandidate.imageURL) : altCandidate.imageURL,
        thumbURL: typeof cardThumbUrl === 'function' ? (cardThumbUrl(altCandidate.id) || altCandidate.imageURL) : altCandidate.imageURL,
        transformations: Array.isArray(altCandidate.transformations) ? altCandidate.transformations : []
      };
    }
  }

  var visualRefArt = (typeof visualRefs !== 'undefined' && visualRefs)
    ? ((visualRefs[String(activeStage.id || '')] && visualRefs[String(activeStage.id || '')].image) || (visualRefs[String(c.id || '')] && visualRefs[String(c.id || '')].image) || '')
    : '';
  var currentArt = activeStage.imageURL || c.imageURL || c.fallbackThumb || visualRefArt || '';
  var baseCardFallback = c.imageURL || c.fallbackThumb || visualRefArt || '';
  var stageAsset = activeStage.assetId || (typeof cardAssetId === 'function' ? cardAssetId(activeStage.id || c.id) : '');
  var altActiveOnStage = false;
  if (c.useAltArt && c.altArt && c.altArt.id) {
    if (isMainStage || activeStage.isFinalStage) {
      stageAsset = c.altArt.assetId || (typeof cardAssetId === 'function' ? cardAssetId(c.altArt.id) : c.altArt.id);
      currentArt = c.altArt.imageURL || c.altArt.thumbURL || currentArt;
      altActiveOnStage = true;
    } else if (activeStage.isTransformation && Array.isArray(c.altArt.transformations) && c.altArt.transformations.length) {
      var trList = Array.isArray(c.transformations) ? c.transformations : [];
      var trIdx = trList.findIndex(function (t) { return String(t.id) === String(activeStage.id); });
      var altTr = trIdx >= 0 ? c.altArt.transformations[trIdx] : c.altArt.transformations[0];
      if (altTr && altTr.id) {
        stageAsset = typeof cardAssetId === 'function' ? cardAssetId(altTr.id) : String(altTr.id);
        currentArt = altTr.imageURL || currentArt;
        altActiveOnStage = true;
      }
    }
  }
  var displayMaxLv = isMainStage ? maxLevel(c) : (Number((stageSrc && stageSrc.maxLevel) || (activeStage.rarity === 'SSR' ? 100 : (activeStage.rarity === 'UR' ? 120 : maxLevel(c)))));
  var displayMaxSA = isMainStage ? maxSA(c) : (Number((stageSrc && stageSrc.maxSALevel) || (activeStage.rarity === 'LR' ? 20 : 10)));
  var displayTitle = (stageSrc && stageSrc.title) || activeStage.title || c.title || 'Character Card';
  var displayName = (stageSrc && stageSrc.name) || activeStage.name || c.name;

  var tvBtn = function (type, label) {
    return '<button type="button" class="tv-preview-btn" data-tv-type="' + esc(type) + '" data-tv-label="' + esc(label) + '" title="Preview ' + esc(label) + ' animation">' +
      '<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M21 3H3c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h5v2h8v-2h5c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 14H3V5h18v12zm-11-2l6-4-6-4v8z"/></svg>' +
      '<span>PREVIEW</span>' +
    '</button>';
  };

  var kitBlocks = [];
  if (stageKit && stageKit._needsFetch) {
    if (stageKit._failed) {
      kitBlocks.push(
        '<div class="kit-block kit-stage-notice">' +
          '<h3>' + esc(activeStage.rarity || 'STAGE') + ' KIT UNAVAILABLE</h3>' +
          '<p>Could not load the individual ' + esc(activeStage.rarity || '') + ' Markdown record (ID ' + esc(stageKit._stageId) + ') from DOKKAN.FYI right now.</p>' +
          '<div style="margin-top:10px"><button type="button" class="btn btn-quiet" data-retry-stage="' + esc(stageKit._stageId) + '">↻ Retry fetch</button></div>' +
        '</div>'
      );
    } else {
      kitBlocks.push(
        '<div class="kit-block kit-stage-notice is-loading">' +
          '<h3>LOADING ' + esc(activeStage.rarity || 'STAGE') + ' KIT</h3>' +
          '<p>Fetching unique Leader Skill, Super Attack, and Passive for ' + esc(activeStage.rarity || 'stage') + ' (ID ' + esc(stageKit._stageId) + ') from DOKKAN.FYI…</p>' +
        '</div>'
      );
    }
  } else {
    if (stageKit.leaderSkill) {
      kitBlocks.push('<div class="kit-block"><h3>LEADER SKILL' + (activeTier !== 'base' ? ' <span class="kit-tier-tag">' + esc(activeTier) + '</span>' : '') + '</h3><div class="kit-block-body">' + formatKitHtml(stageKit.leaderSkill) + '</div></div>');
    }
    if (stageKit.superAttack) {
      kitBlocks.push('<div class="kit-block"><h3>SUPER ATTACK ' + tvBtn('super', 'Super Attack') + '</h3><div class="kit-block-body">' + formatKitHtml(stageKit.superAttack) + '</div></div>');
    }
    if (stageKit.ultraSuperAttack) {
      kitBlocks.push('<div class="kit-block"><h3>ULTRA SUPER ATTACK ' + tvBtn('ultra', 'Ultra Super Attack') + '</h3><div class="kit-block-body">' + formatKitHtml(stageKit.ultraSuperAttack) + '</div></div>');
    }
    if (stageKit.unitSuperAttack) {
      kitBlocks.push('<div class="kit-block"><h3>UNIT SUPER ATTACK ' + tvBtn('unit', 'Unit Super Attack') + '</h3><div class="kit-block-body">' + formatKitHtml(stageKit.unitSuperAttack) + '</div></div>');
    }
    if (stageKit.passive) {
      kitBlocks.push('<div class="kit-block"><h3>PASSIVE SKILL' + (activeTier !== 'base' ? ' <span class="kit-tier-tag">' + esc(activeTier) + '</span>' : '') + '</h3><div class="kit-block-body">' + formatKitHtml(stageKit.passive, true) + '</div></div>');
    }
    if (stageKit.introSkill) {
      kitBlocks.push('<div class="kit-block"><h3>ENTRANCE ANIMATION ' + tvBtn('intro', 'Entrance Animation') + '</h3><div class="kit-block-body">' + formatKitHtml(stageKit.introSkill) + '</div></div>');
    }
    if (stageKit.activeSkill) {
      kitBlocks.push('<div class="kit-block"><h3>ACTIVE SKILL ' + tvBtn('active', 'Active Skill') + '</h3><div class="kit-block-body">' + formatKitHtml(stageKit.activeSkill) + '</div>' + (stageKit.activeSkillCondition ? '<small class="card-back-cond">Condition: ' + esc(stageKit.activeSkillCondition) + '</small>' : '') + '</div>');
    }
    if (stageKit.standbySkill) {
      kitBlocks.push('<div class="kit-block"><h3>STANDBY SKILL ' + tvBtn('standby', 'Standby Skill') + '</h3><div class="kit-block-body">' + formatKitHtml(stageKit.standbySkill) + '</div>' + (stageKit.standbyCondition ? '<small class="card-back-cond">Condition: ' + esc(stageKit.standbyCondition) + '</small>' : '') + '</div>');
    }
    if (stageKit.finishSkill) {
      kitBlocks.push('<div class="kit-block"><h3>FINISH EFFECT ' + tvBtn('finish', 'Finish Attack') + '</h3><div class="kit-block-body">' + formatKitHtml(stageKit.finishSkill) + '</div></div>');
    }
    if (stageKit.domainSkill) {
      kitBlocks.push('<div class="kit-block"><h3>DOMAIN ' + tvBtn('domain', 'Domain Expansion') + '</h3><div class="kit-block-body">' + formatKitHtml(stageKit.domainSkill) + '</div></div>');
    }
    if (stageKit.revivalSkill) {
      kitBlocks.push('<div class="kit-block"><h3>REVIVAL ' + tvBtn('revival', 'Revival Counter') + '</h3><div class="kit-block-body">' + formatKitHtml(stageKit.revivalSkill) + '</div></div>');
    }
    if (stageKit.hasKoScreen) {
      kitBlocks.push('<div class="kit-block"><h3>K.O. SCREEN ' + tvBtn('ko', 'K.O. Screen') + '</h3><p>Triggers exclusive victory cinematic frame when landing the finishing blow.</p></div>');
    }
  }

  var animTags = (!stageKit._needsFetch && typeof getCardAnimationTags === 'function') ? getCardAnimationTags(effectiveCard) : [];
  var animTagsHtml = animTags.length
    ? '<div class="card-back-tags">' + animTags.map(function (t) {
        var iconUrl = typeof dokkanStatusIconUrl === 'function' ? dokkanStatusIconUrl(t) : '';
        return '<span class="' + (iconUrl ? 'has-status-ico' : '') + '">' +
          (iconUrl ? '<img class="status-ico-inline" src="' + esc(iconUrl) + '" alt="">' : '') +
          esc(t) + '</span>';
      }).join('') + '</div>'
    : '';

  var matchIconForDetail = function (details) {
    if (typeof dokkanStatusIconUrl !== 'function') return '';
    var d = String(details || '').toLowerCase();
    if (/dodge|evad/.test(d)) return dokkanStatusIconUrl('EVASION');
    if (/crit/.test(d)) return dokkanStatusIconUrl('CRITICAL');
    if (/addit|launch/.test(d)) return dokkanStatusIconUrl('ADDITIONAL');
    if (/stun/.test(d)) return dokkanStatusIconUrl('STUN');
    if (/seal/.test(d)) return dokkanStatusIconUrl('SEAL');
    if (/effective/.test(d)) return dokkanStatusIconUrl('EFFECTIVE');
    if (/counter/.test(d)) return dokkanStatusIconUrl('COUNTER');
    if (/guard/.test(d)) return dokkanStatusIconUrl('GUARD');
    if (/recover/.test(d)) return dokkanStatusIconUrl('RECOVERY');
    return '';
  };

  var chances = detectCardChances(effectiveCard);
  var chanceRowsHtml = chances.tiers.map(function (t) {
    var match = chances.activeMatches.find(function (m) { return m.tier === t.name; });
    var isActive = Boolean(match);
    return '<div class="chance-tier-row ' + (isActive ? 'active-tier' : '') + '">' +
      '<span class="chance-tier-label">' + esc(t.name) + '</span>' +
      '<span class="chance-tier-rate">' + esc(t.pct) + '</span>' +
      '<span class="chance-tier-state">' + (isActive ? '★ ' + esc(match.details) : '—') + '</span>' +
    '</div>';
  }).join('');

  var detectedSummaryHtml = chances.activeMatches.length
    ? '<div class="cheat-summary-pillbox"><b>★ Detected on ' + esc(activeStage.rarity || c.rarity) + (activeTier !== 'base' ? ' (' + esc(activeTier) + ')' : '') + ':</b> ' + chances.activeMatches.map(function (m) {
        var mIco = matchIconForDetail(m.details);
        return '<span class="summary-chip">' +
          (mIco ? '<img class="status-ico-inline" src="' + esc(mIco) + '" alt="">' : '') +
          esc(m.tier) + ' (' + esc(m.pct) + ' ' + esc(m.details) + ')</span>';
      }).join(' ') + '</div>'
    : '<div class="cheat-summary-pillbox subtle">No percentage passive text on this stage. Evasion/Crit/Additional roll chances rely on Hidden Potential.</div>';

  var statusIcons = (!stageKit._needsFetch && typeof getCardStatusIcons === 'function') ? getCardStatusIcons(effectiveCard) : [];
  var statusWindowHtml = '<div class="cheat-window status-cheat-window">' +
    '<div class="cheat-window-header"><span class="window-title">BATTLE STATUS ICONS</span><span class="window-tag">' + statusIcons.length + ' ACTIVE</span></div>' +
    '<div class="cheat-window-body">' +
      (statusIcons.length
        ? '<div class="dokkan-status-strip">' + statusIcons.map(function (st) {
            return '<span class="dokkan-status-badge" title="' + esc(st.label) + '"><img src="' + esc(st.icon) + '" alt="' + esc(st.label) + '"><span>' + esc(st.label) + '</span></span>';
          }).join('') + '</div>'
        : '<p class="window-desc">No special passive battle status icons detected on this stage.</p>') +
    '</div>' +
  '</div>';

  var tabsNav = '<div class="detail-tabs modal-detail-tabs" role="tablist">' +
    '<button type="button" role="tab" aria-selected="' + (detailTab === 'overview') + '" class="' + (detailTab === 'overview' ? 'active' : '') + '" data-detail-tab="overview">Overview &amp; Cheat Sheet</button>' +
    '<button type="button" role="tab" aria-selected="' + (detailTab === 'kit') + '" class="' + (detailTab === 'kit' ? 'active' : '') + '" data-detail-tab="kit">Full Kit &amp; Animations</button>' +
    '<button type="button" role="tab" aria-selected="' + (detailTab === 'progress') + '" class="' + (detailTab === 'progress' ? 'active' : '') + '" data-detail-tab="progress">My Progress</button>' +
    '<button type="button" role="tab" aria-selected="' + (detailTab === 'categories') + '" class="' + (detailTab === 'categories' ? 'active' : '') + '" data-detail-tab="categories">Links &amp; Categories</button>' +
  '</div>';

  var overviewSwitcher = renderStageAndTierBar(awakeningStages, c._selectedArtIdx, ezaTiers, activeTier, false, c);
  var kitSwitcher = renderStageAndTierBar(awakeningStages, c._selectedArtIdx, ezaTiers, activeTier, true, c);

  var activeCrestText = (activeStage.rarity || c.rarity || 'UR') + (activeTier !== 'base' ? ' · ' + activeTier : '') + (altActiveOnStage ? ' · ALT' : '');

  var overviewPanel = '<div class="detail-tab-content ' + (detailTab === 'overview' ? 'active' : '') + '" data-detail-panel="overview">' +
    '<div class="inspector-grid-2col">' +
      '<div class="inspector-card-column">' +
        '<div class="inspector-card-art-box" id="inspector-card-frame" data-rarity="' + esc(String(activeStage.rarity || c.rarity || 'UR').toUpperCase()) + '"' + palette(c) + '>' +
          '<div class="card-foil-border"></div>' +
          '<div class="card-front-top-orbs">' +
            '<div class="card-type-orb ' + esc(String(c.type || '').toLowerCase()) + '">' +
              '<span class="type-class">' + esc(c.unitClass === 'Extreme' ? 'EXT' : 'SUPER') + '</span>' +
              '<span class="type-name">' + esc(c.type || 'AGL') + '</span>' +
            '</div>' +
            '<div class="card-rarity-crest" id="card-front-rarity">' + esc(activeCrestText) + '</div>' +
          '</div>' +
          dossierStageLayersHtml(stageAsset, currentArt, displayName, activeStage.inferred, baseCardFallback) +
        '</div>' +
        overviewSwitcher +
        '<div class="inspector-nameplate">' +
          '<div class="card-front-title-text">' + esc(displayTitle) + '</div>' +
          '<div class="card-front-name-text">' + esc(displayName) + '</div>' +
          '<div class="card-front-stats-grid">' +
            '<div class="stat-pill"><span>LV</span> <b>' + esc(isMainStage ? c.level : displayMaxLv) + '/' + displayMaxLv + '</b></div>' +
            '<div class="stat-pill"><span>SA</span> <b>' + esc(isMainStage ? c.sa : displayMaxSA) + '/' + esc(isMainStage ? (c.targetSA || displayMaxSA) : displayMaxSA) + '</b></div>' +
            '<div class="stat-pill"><span>HP</span> <b>' + esc((effectiveCard.stats && effectiveCard.stats.hp) || '—') + '</b></div>' +
            '<div class="stat-pill"><span>ATK</span> <b>' + esc((effectiveCard.stats && effectiveCard.stats.atk) || '—') + '</b></div>' +
            '<div class="stat-pill"><span>DEF</span> <b>' + esc((effectiveCard.stats && effectiveCard.stats.def) || '—') + '</b></div>' +
          '</div>' +
        '</div>' +
        statusWindowHtml +
      '</div>' +
      '<div class="inspector-cheat-column">' +
        '<div class="cheat-window">' +
          '<div class="cheat-window-header">' +
            '<span class="window-title">DOKKAN CHANCE TIERS</span>' +
            '<span class="window-tag">' + esc(activeStage.rarity || c.rarity || 'UR') + (activeTier !== 'base' ? ' · ' + esc(activeTier) : '') + '</span>' +
          '</div>' +
          '<div class="cheat-window-body">' +
            '<p class="window-desc">Dokkan probability tiers. Highlighted rows are active on this stage:</p>' +
            '<div class="chance-tiers-list">' + chanceRowsHtml + '</div>' +
            detectedSummaryHtml +
          '</div>' +
        '</div>' +
        '<div class="cheat-window">' +
          '<div class="cheat-window-header">' +
            '<span class="window-title">BATTLE MECHANICS &amp; DEFENSE</span>' +
            '<span class="window-tag">RULES</span>' +
          '</div>' +
          '<div class="cheat-window-body">' +
            '<div class="cheat-mech-grid">' +
              '<div class="mech-cell ' + (effectiveCard.hasGuard || /guards?\s+all\s+attacks/i.test(effectiveCard.passive || '') ? 'active-mech' : '') + '">' +
                '<div class="mech-head"><span class="mech-head-title"><img class="mech-status-ico" src="assets/dokkan-icons/guard.png" alt=""><b>GUARD</b></span>' + ((effectiveCard.hasGuard || /guards?\s+all\s+attacks/i.test(effectiveCard.passive || '')) ? '<span class="mech-active-badge">★ ACTIVE</span>' : '') + '</div>' +
                '<p>Converts incoming attacks to Type Disadvantage (0.5x damage) and blocks critical hits.</p>' +
              '</div>' +
              '<div class="mech-cell ' + (effectiveCard.hasDamageReduction || /damage\s+reduction\s+rate|reduces?\s+damage\s+received/i.test(effectiveCard.passive || '') ? 'active-mech' : '') + '">' +
                '<div class="mech-head"><span class="mech-head-title"><img class="mech-status-ico" src="assets/dokkan-icons/damage-reduction.png" alt=""><b>DAMAGE REDUCTION</b></span>' + ((effectiveCard.hasDamageReduction || /damage\s+reduction\s+rate|reduces?\s+damage\s+received/i.test(effectiveCard.passive || '')) ? '<span class="mech-active-badge">★ ACTIVE</span>' : '') + '</div>' +
                '<p>Percentage deduction before defense calculation. Stacks additively with items.</p>' +
              '</div>' +
              '<div class="mech-cell ' + (effectiveCard.hasTarget || /\btaunt\b|directs?\s+(?:all\s+)?(?:attacks|enemy\s+attacks)\s+to/i.test(effectiveCard.passive || effectiveCard.activeSkill || '') ? 'active-mech' : '') + '">' +
                '<div class="mech-head"><span class="mech-head-title"><img class="mech-status-ico" src="assets/dokkan-icons/target.png" alt=""><b>TARGET / TAUNT</b></span>' + ((effectiveCard.hasTarget || /\btaunt\b|directs?\s+(?:all\s+)?(?:attacks|enemy\s+attacks)\s+to/i.test(effectiveCard.passive || effectiveCard.activeSkill || '')) ? '<span class="mech-active-badge">★ ACTIVE</span>' : '') + '</div>' +
                '<p>Forces single-target enemy attacks onto this unit.</p>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="cheat-window">' +
          '<div class="cheat-window-header">' +
            '<span class="window-title">HIDDEN POTENTIAL ROLL RATES</span>' +
            '<span class="window-tag">POTENTIAL</span>' +
          '</div>' +
          '<div class="cheat-window-body">' +
            '<div class="pot-rates-grid">' +
              '<div class="pot-rate-box"><img class="pot-status-ico" src="assets/dokkan-icons/additional.png" alt=""><span class="pot-label">ADDITIONAL (LV ' + (c.additional || 0) + ')</span><span class="pot-pct">' + ((c.additional || 0) * 2) + '%</span><small>2% per pt</small></div>' +
              '<div class="pot-rate-box"><img class="pot-status-ico" src="assets/dokkan-icons/critical.png" alt=""><span class="pot-label">CRITICAL (LV ' + (c.critical || 0) + ')</span><span class="pot-pct">' + ((c.critical || 0) * 2) + '%</span><small>2% per pt</small></div>' +
              '<div class="pot-rate-box"><img class="pot-status-ico" src="assets/dokkan-icons/evasion.png" alt=""><span class="pot-label">DODGE (LV ' + (c.dodge || 0) + ')</span><span class="pot-pct">' + (c.dodge || 0) + '%</span><small>1% per pt</small></div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>' +
  '</div>';

  var kitPanel = '<div class="detail-tab-content ' + (detailTab === 'kit' ? 'active' : '') + '" data-detail-panel="kit">' +
    '<div class="kit-stage-header">' +
      kitSwitcher +
      '<div class="kit-stage-context">' +
        '<span class="kit-stage-badge">' + esc(activeStage.rarity || c.rarity || 'UR') + '</span>' +
        (activeTier !== 'base' ? '<span class="kit-tier-tag">' + esc(activeTier) + '</span>' : '') +
        '<span class="kit-stage-title">' + esc(displayTitle ? '[' + displayTitle + '] ' + displayName : displayName) + '</span>' +
      '</div>' +
    '</div>' +
    animTagsHtml +
    '<div class="kit-blocks-stack">' + (kitBlocks.length ? kitBlocks.join('') : '<div class="kit-block"><p class="kit-empty">No kit data loaded on this stage yet.</p></div>') + '</div>' +
  '</div>';

  var progressPanel = '<div class="detail-tab-content ' + (detailTab === 'progress' ? 'active' : '') + '" data-detail-panel="progress">' +
    '<div class="stat-editor-grid">' +
      fieldInput('Character name', 'name', c.name, 'text') +
      fieldInput('Card title', 'title', c.title, 'text') +
      fieldInput('Current level', 'level', c.level, 'number', 1, maxLevel(c)) +
      fieldInput('Current SA level', 'sa', c.sa, 'number', 1, maxSA(c)) +
      fieldInput('Target SA level', 'targetSA', c.targetSA || maxSA(c), 'number', 1, maxSA(c)) +
      fieldInput('Copies owned', 'copies', c.copies, 'number', 1, 99) +
      fieldSelect('Hidden Potential', 'potential', c.potential, [['0', 'Not unlocked'], ['55', '55%'], ['69', '69%'], ['79', '79%'], ['90', '90%'], ['100', 'Rainbow']]) +
      fieldInput('Average link level', 'linkLevel', c.linkLevel, 'number', 1, 10) +
      fieldSelect('Awakening', 'ezaStage', c.ezaStage || 'none', [['none', 'No EZA'], ['EZA', 'EZA complete'], ['SEZA', 'Super EZA complete']]) +
      fieldInput('Additional attack', 'additional', c.additional || 0, 'number', 0, 30) +
      fieldInput('Critical hit', 'critical', c.critical || 0, 'number', 0, 30) +
      fieldInput('Dodge', 'dodge', c.dodge || 0, 'number', 0, 30) +
      fieldInput('HP (max)', 'hp', c.stats && c.stats.hp || '', 'text') +
      fieldInput('ATK (max)', 'atk', c.stats && c.stats.atk || '', 'text') +
      fieldInput('DEF (max)', 'def', c.stats && c.stats.def || '', 'text') +
    '</div>' +
    '<div class="edit-field" style="margin-top:10px"><span>MY NOTES</span><input data-edit="personalNote" value="' + esc(c.personalNote || '') + '" placeholder="Farm route, team role, awakening target&hellip;"></div>' +
    '<div class="modal-actions" style="margin-top:14px"><button type="button" class="btn btn-primary" data-save-detail>Save progress</button><button type="button" class="danger-btn" data-remove-card>Remove from box</button></div>' +
  '</div>';

  var buildCompatTags = function (items, kind) {
    if (!items || !items.length) {
      return '<span class="kit-empty">No ' + (kind === 'link' ? 'link-skill' : 'category') + ' data on this record.</span>';
    }
    return items.map(function (item) {
      var partners = typeof findCompatibleBoxUnits === 'function'
        ? findCompatibleBoxUnits(c, kind, item, state.box)
        : [];
      var bonus = kind === 'link' && typeof getLinkSkillBonus === 'function' ? getLinkSkillBonus(item) : null;
      var countChip = partners.length ? '<b class="tag-partner-count tabular">' + partners.length + '</b>' : '';
      return '<button type="button" class="tag tag-compat-trigger' + (partners.length ? ' has-partners' : '') + '" data-compat-kind="' + esc(kind) + '" data-compat-val="' + esc(item) + '"' + (bonus && bonus.label ? ' title="' + esc(bonus.label) + ' — hover to view box partners"' : ' title="Hover to view compatible box units"') + '>' +
        '<span>' + esc(item) + '</span>' + countChip +
      '</button>';
    }).join('');
  };

  var categoriesPanel = '<div class="detail-tab-content ' + (detailTab === 'categories' ? 'active' : '') + '" data-detail-panel="categories">' +
    '<div class="compat-hint-banner">Hover or focus any <b>Link Skill</b> or <b>Category</b> to inspect compatible cards in your box and shared link ratios.</div>' +
    '<div class="kit-block"><h3>LINK SKILLS</h3><div class="tag-cloud">' + buildCompatTags(c.links || [], 'link') + '</div></div>' +
    '<div class="kit-block" style="margin-top:12px"><h3>CATEGORIES</h3><div class="tag-cloud">' + buildCompatTags(c.categories || [], 'category') + '</div></div>' +
  '</div>';

  content.innerHTML = tabsNav + overviewPanel + kitPanel + progressPanel + categoriesPanel;
  if (modalEl && prevScroll) modalEl.scrollTop = prevScroll;

  $$('[data-detail-tab]', content).forEach(function (btn) {
    btn.onclick = function () {
      flipToDetailTab(btn.dataset.detailTab);
    };
  });

  $$('[data-art-idx]', content).forEach(function (btn) {
    btn.onclick = function (e) {
      e.stopPropagation();
      var idx = Number(btn.dataset.artIdx || '0');
      c._selectedArtIdx = idx;
      var chosen = awakeningStages[idx] || awakeningStages[0];
      var tiersForChosen = typeof getAvailableEzaTiers === 'function' ? getAvailableEzaTiers(c, chosen) : [{ key: 'base', label: 'Base' }];
      if (!tiersForChosen.some(function (t) { return t.key === c._selectedEzaTier; })) {
        c._selectedEzaTier = 'base';
      }
      renderDetails({ preserveScroll: true });
    };
  });

  $$('[data-eza-tier]', content).forEach(function (btn) {
    btn.onclick = function (e) {
      e.stopPropagation();
      c._selectedEzaTier = btn.dataset.ezaTier || 'base';
      renderDetails({ preserveScroll: true });
    };
  });

  $$('[data-toggle-alt-art]', content).forEach(function (btn) {
    btn.onclick = function (e) {
      e.stopPropagation();
      c.useAltArt = !c.useAltArt;
      if (typeof save === 'function') save();
      if (typeof renderBox === 'function') renderBox();
      if (typeof renderTeam === 'function') renderTeam();
      if (typeof activeView !== 'undefined' && activeView === 'training' && typeof renderTraining === 'function') renderTraining();
      renderDetails({ preserveScroll: true });
      if (typeof toast === 'function') toast(c.useAltArt ? 'Switched to Alternate Art.' : 'Switched to Standard Art.', 'ok');
    };
  });

  $$('[data-retry-stage]', content).forEach(function (btn) {
    btn.onclick = function (e) {
      e.stopPropagation();
      if (c._failedStageIds) delete c._failedStageIds[String(btn.dataset.retryStage || '')];
      fetchStageKitForCard(c, activeStage);
      renderDetails({ preserveScroll: true });
    };
  });

  $$('.tag-compat-trigger', content).forEach(function (btn) {
    var openForBtn = function () {
      renderCompatPopover(c, btn, btn.dataset.compatKind, btn.dataset.compatVal);
    };
    btn.addEventListener('mouseenter', openForBtn);
    btn.addEventListener('focus', openForBtn);
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      openForBtn();
    });
    btn.addEventListener('mouseleave', function () {
      var pop = document.getElementById('dossier-compat-popover');
      if (pop && pop._scheduleClose) pop._scheduleClose();
    });
    btn.addEventListener('blur', function () {
      var pop = document.getElementById('dossier-compat-popover');
      if (pop && pop._scheduleClose) pop._scheduleClose();
    });
  });

  $$('.tv-preview-btn', content).forEach(function (btn) {
    btn.onclick = function (e) {
      e.stopPropagation();
      var animType = btn.dataset.tvType || 'battle';
      var animLabel = btn.dataset.tvLabel || 'Animation';
      openTvPreview(effectiveCard, animType, animLabel);
    };
  });

  var saveBtn = $('[data-save-detail]', content);
  if (saveBtn) {
    saveBtn.onclick = function () {
      saveDetail(content);
    };
  }
  var rmBtn = $('[data-remove-card]', content);
  if (rmBtn) {
    rmBtn.onclick = function () {
      removeOwned(c.id);
      closeModal();
    };
  }
}

var activeInspectorTab = 'overview';
var showRotationBonuses = false;
var leaderAccordionOpen = { leader: false, second: false };
var activeLinkTooltipEdge = null;
var hoverLinkTooltipEdge = null;

function slotIdByKey(slotKey) {
  if (slotKey === 'lead2') {
    return typeof getEffectiveSecondLeaderId === 'function'
      ? getEffectiveSecondLeaderId(state)
      : (state.teamMode === 'clash' ? (state.subLeader || null) : (state.friend || null));
  }
  var idx = Number(slotKey);
  return Number.isFinite(idx) && idx >= 0 && idx < 6 ? (state.team[idx] || null) : null;
}

function setSlotIdByKey(slotKey, id) {
  var val = id ? String(id) : null;
  if (slotKey === 'lead2') {
    if (state.teamMode === 'clash') state.subLeader = val;
    else state.friend = val;
    return;
  }
  var idx = Number(slotKey);
  if (Number.isFinite(idx) && idx >= 0 && idx < 6) {
    state.team[idx] = val;
  }
}

function isMovableSlotKey(slotKey) {
  var kStr = String(slotKey || '');
  if (kStr === 'lead2') return state.teamMode === 'clash';
  var idx = Number(kStr);
  return Number.isFinite(idx) && idx >= 0 && idx < 6;
}

function swapTeamSlots(srcKey, dstKey) {
  var a = String(srcKey || '');
  var b = String(dstKey || '');
  if (!a || !b || a === b) return false;
  if (!isMovableSlotKey(a) || !isMovableSlotKey(b)) return false;
  var aId = slotIdByKey(a);
  var bId = slotIdByKey(b);
  if (!aId && !bId) return false;
  setSlotIdByKey(a, bId);
  setSlotIdByKey(b, aId);
  return true;
}

function getBoardSlotsMap() {
  var secondId = slotIdByKey('lead2');
  return {
    r1s1: state.team[0] ? cardFromState(state.team[0]) : null,
    r1s2: state.team[1] ? cardFromState(state.team[1]) : null,
    f1: state.team[4] ? cardFromState(state.team[4]) : null,
    f2: state.team[5] ? cardFromState(state.team[5]) : null,
    r2s1: secondId ? cardFromState(secondId) : null,
    r2s2: state.team[2] ? cardFromState(state.team[2]) : null,
    f3: state.team[3] ? cardFromState(state.team[3]) : null
  };
}

function getSlotComparisonPartner(slotKey) {
  var partnerMap = { '0': '1', '1': '0', 'lead2': '2', '2': 'lead2', '4': '1', '5': '1', '3': '2' };
  var pKey = partnerMap[String(slotKey)];
  if (!pKey) return state.team[0] ? cardFromState(state.team[0]) : null;
  var pid = slotIdByKey(pKey);
  if (pid) return cardFromState(pid);
  if (state.team[0] && String(slotKey) !== '0') return cardFromState(state.team[0]);
  return null;
}

function getSlotDisplayMeta(slotKey) {
  var isClash = state.teamMode === 'clash';
  var map = {
    '0': { label: 'LEADER', title: 'Leader (Rotation 1 · Slot 1)', tone: 'leader' },
    '1': { label: 'SLOT 2', title: 'Rotation 1 · Slot 2', tone: 'rot1' },
    '4': { label: 'SLOT 3', title: 'Floater 1 (Rotation 1 · Slot 3)', tone: 'floater' },
    '5': { label: 'SLOT 3', title: 'Floater 2 (Center Floater)', tone: 'floater' },
    'lead2': {
      label: isClash ? 'SUB LEADER' : 'FRIEND',
      title: isClash ? 'Sub-Leader (Rotation 2 · Slot 1)' : 'Friend Leader (Rotation 2 · Slot 1)',
      tone: isClash ? 'sublead' : 'friend'
    },
    '2': { label: 'SLOT 2', title: 'Rotation 2 · Slot 2', tone: 'rot2' },
    '3': { label: 'SLOT 3', title: 'Floater 3 (Rotation 2 · Slot 3)', tone: 'floater' }
  };
  return map[String(slotKey)] || { label: 'SLOT', title: 'Team Slot', tone: 'rot1' };
}

function formatBuffPct(n) {
  var val = Number(n || 0);
  return '+' + val + '%';
}

function slotTileHtml(slotKey, card, leaderCard, secondLeadCard) {
  var meta = getSlotDisplayMeta(slotKey);
  var kStr = String(slotKey);
  var movable = isMovableSlotKey(kStr);
  var canDrag = Boolean(card && movable);
  var isSwapSrc = swapSourceSlot !== null && String(swapSourceSlot) === kStr;
  var swapReady = swapSourceSlot !== null && !isSwapSrc && movable;
  var rarity = card ? String(card.rarity || 'UR').toUpperCase() : '';
  var type = card ? String(card.type || '').toUpperCase() : '';
  var cls = card ? String(card.unitClass || '').toUpperCase() : '';
  var ezaLabel = card ? (card.seza || card.ezaStage === 'SEZA' ? 'SEZA' : (card.hasEza || card.ezaStage === 'EZA' ? 'EZA' : '')) : '';

  var buffs = card && typeof evaluateSlotLeaderBuffs === 'function'
    ? evaluateSlotLeaderBuffs(leaderCard, secondLeadCard, card)
    : { ki: 0, hp: 0, atk: 0, def: 0, coverage: 'none' };

  var actionBtns = '';
  if (card) {
    actionBtns = '<div class="tb-slot-actions" draggable="false">' +
      '<button type="button" class="tb-slot-ico" draggable="false" data-inspect-key="' + esc(kStr) + '" title="Inspect character dossier" aria-label="Inspect ' + esc(card.name) + '">ⓘ</button>' +
      (movable
        ? '<button type="button" class="tb-slot-ico' + (isSwapSrc ? ' active' : '') + '" draggable="false" data-swap-key="' + esc(kStr) + '" title="Swap slot position" aria-label="Swap ' + esc(card.name) + '">⇄</button>'
        : '') +
      '<button type="button" class="tb-slot-ico is-danger" draggable="false" data-remove-key="' + esc(kStr) + '" title="Remove from slot" aria-label="Remove ' + esc(card.name) + '">' +
        '<svg viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M2.5 4.2h11M6 4.2V2.7h4v1.5M4.4 4.2l.7 9h5.8l.7-9"/></svg>' +
      '</button>' +
    '</div>';
  }

  var bodyHtml = '';
  if (!card) {
    bodyHtml = '<div role="button" tabindex="0" class="tb-slot-pick tb-slot-empty" data-pick-slot="' + esc(kStr) + '" aria-label="Choose unit for ' + esc(meta.title) + '">' +
      '<span class="tb-empty-plus">＋</span>' +
      '<span class="tb-empty-copy">' + (swapReady ? 'Drop here' : 'Choose unit') + '</span>' +
    '</div>';
  } else {
    bodyHtml = '<div role="button" tabindex="0" class="tb-slot-pick tb-slot-card-btn" data-pick-slot="' + esc(kStr) + '" aria-label="' + esc(card.name) + ' in ' + esc(meta.title) + '" title="' + esc(card.name) + (canDrag ? ' — drag to move slot or click to change' : ' — click to change unit') + '">' +
      '<div class="tb-card-frame type-' + esc(type.toLowerCase() || 'int') + ' rarity-' + esc(rarity.toLowerCase()) + '">' +
        art(card, 'tb-unit-art') +
        '<span class="tb-crest-top-right">' +
          (cls ? '<small class="tb-class-lbl">' + esc(cls) + '</small>' : '') +
          (type ? '<b class="tb-type-tag type-' + esc(type.toLowerCase()) + '">' + esc(type) + '</b>' : '') +
        '</span>' +
        '<span class="tb-crest-rarity rarity-' + esc(rarity.toLowerCase()) + '">' + esc(rarity) + '</span>' +
        (ezaLabel ? '<span class="tb-crest-eza' + (ezaLabel === 'SEZA' ? ' is-seza' : '') + '">' + esc(ezaLabel) + '</span>' : '') +
        (card.useAltArt && card.altArt && card.altArt.id ? '<span class="tb-crest-alt">ALT</span>' : '') +
      '</div>' +
      '<div class="tb-buff-strip cov-' + esc(buffs.coverage) + '">' +
        '<div><span>KI</span><b class="tabular">+' + buffs.ki + '</b></div>' +
        '<div><span>HP</span><b class="tabular">' + formatBuffPct(buffs.hp) + '</b></div>' +
        '<div><span>ATK</span><b class="tabular">' + formatBuffPct(buffs.atk) + '</b></div>' +
        '<div><span>DEF</span><b class="tabular">' + formatBuffPct(buffs.def) + '</b></div>' +
      '</div>' +
    '</div>';
  }

  return '<div class="tb-slot tone-' + esc(meta.tone) + (card ? ' has-unit' : '') + (canDrag ? ' is-draggable' : '') + (isSwapSrc ? ' is-swap-source' : '') + (swapReady ? ' is-swap-target' : '') + '" data-slot-key="' + esc(kStr) + '"' + (canDrag ? ' draggable="true"' : '') + (movable ? ' data-droppable="1"' : '') + '>' +
    '<div class="tb-slot-head">' +
      '<span class="tb-slot-role">' + esc(meta.label) + '</span>' +
      actionBtns +
    '</div>' +
    bodyHtml +
  '</div>';
}

function supportMemoryTileHtml() {
  var mem = state.supportMemory && state.supportMemory.name ? state.supportMemory : null;
  if (!mem) {
    return '<div class="tb-slot tone-memory tb-memory-tile">' +
      '<div class="tb-slot-head"><span class="tb-slot-role">SUPPORT MEMORY</span></div>' +
      '<button type="button" class="tb-memory-empty" id="tb-memory-slot-btn">' +
        '<span class="tb-film-icon" aria-hidden="true">' +
          '<svg viewBox="0 0 28 24" width="28" height="24" fill="none" stroke="currentColor" stroke-width="1.6">' +
            '<rect x="2" y="3" width="24" height="18" rx="2.5"/>' +
            '<path d="M7 3v18M21 3v18M2 9h5M2 15h5M21 9h5M21 15h5M7 12h14"/>' +
          '</svg>' +
        '</span>' +
        '<span class="tb-memory-choose">Choose memory</span>' +
      '</button>' +
    '</div>';
  }
  var color = String(mem.filmColor || 'yellow').toLowerCase();
  return '<div class="tb-slot tone-memory tb-memory-tile has-memory film-' + esc(color) + '">' +
    '<div class="tb-slot-head">' +
      '<span class="tb-slot-role">SUPPORT MEMORY</span>' +
      '<div class="tb-slot-actions">' +
        '<button type="button" class="tb-slot-ico is-danger" id="tb-memory-clear-btn" title="Remove Support Memory" aria-label="Remove Support Memory">×</button>' +
      '</div>' +
    '</div>' +
    '<button type="button" class="tb-memory-card" id="tb-memory-slot-btn" title="' + esc(mem.effect || '') + '">' +
      '<div class="tb-memory-film-row">' +
        '<span class="tb-film-tag film-' + esc(color) + '">' + esc(color.toUpperCase()) + ' FILM</span>' +
        '<span class="tb-film-cost tabular">' + esc(mem.filmCost || 100) + ' Film</span>' +
      '</div>' +
      '<b class="tb-memory-name">' + esc(mem.name) + '</b>' +
      '<small class="tb-memory-effect">' + esc(mem.effect || mem.condition || '') + '</small>' +
    '</button>' +
  '</div>';
}

var ROTATION_WEB_EDGES = [
  { key: '0-1', a: '0', b: '1', lane: 'rot1', from: 'right', to: 'left', badgeT: 0.5 },
  { key: '1-4', a: '1', b: '4', lane: 'rot1', from: 'right', to: 'left', badgeT: 0.5 },
  { key: '1-5', a: '1', b: '5', lane: 'rot1', from: 'bottomRight', to: 'leftMid', badgeT: 0.38 },
  { key: '1-3', a: '1', b: '3', lane: 'rot1', from: 'bottomCenter', to: 'topLeft', badgeT: 0.34 },
  { key: 'lead2-2', a: 'lead2', b: '2', lane: 'rot2', from: 'right', to: 'left', badgeT: 0.5 },
  { key: '2-3', a: '2', b: '3', lane: 'rot2', from: 'right', to: 'left', badgeT: 0.5 },
  { key: '2-4', a: '2', b: '4', lane: 'rot2', from: 'topCenter', to: 'bottomLeft', badgeT: 0.34 },
  { key: '2-5', a: '2', b: '5', lane: 'rot2', from: 'topRight', to: 'leftLow', badgeT: 0.44 }
];

function anchorPointOnRect(r, anchor) {
  var w = r.right - r.left;
  var h = r.bottom - r.top;
  switch (anchor) {
    case 'right': return { x: r.right, y: r.cy };
    case 'left': return { x: r.left, y: r.cy };
    case 'bottomRight': return { x: r.left + w * 0.78, y: r.bottom };
    case 'bottomCenter': return { x: r.cx + w * 0.08, y: r.bottom };
    case 'topRight': return { x: r.left + w * 0.78, y: r.top };
    case 'topCenter': return { x: r.cx + w * 0.08, y: r.top };
    case 'leftMid': return { x: r.left, y: r.top + h * 0.38 };
    case 'leftLow': return { x: r.left, y: r.top + h * 0.66 };
    case 'topLeft': return { x: r.left + w * 0.22, y: r.top };
    case 'bottomLeft': return { x: r.left + w * 0.22, y: r.bottom };
    default: return { x: r.cx, y: r.cy };
  }
}

function buildLinkTooltipHtml(edgeKey) {
  var edge = ROTATION_WEB_EDGES.find(function (e) { return e.key === edgeKey; });
  if (!edge) return '';
  var idA = slotIdByKey(edge.a);
  var idB = slotIdByKey(edge.b);
  var unitA = idA ? cardFromState(idA) : null;
  var unitB = idB ? cardFromState(idB) : null;
  if (!unitA || !unitB || typeof computePairSynergy !== 'function') return '';
  var syn = computePairSynergy(unitA, unitB);

  var namesHtml = syn.sharedLinks.length
    ? syn.sharedLinks.map(function (ln) {
        return '<div class="tb-tt-link-row">' + esc(ln) + '</div>';
      }).join('')
    : '<div class="tb-tt-link-empty">No shared link skills</div>';

  var chips = [];
  if (syn.atk) chips.push('<span class="tb-tt-stat atk"><i>ATK</i><b>+' + syn.atk + '%</b></span>');
  if (syn.def) chips.push('<span class="tb-tt-stat def"><i>DEF</i><b>+' + syn.def + '%</b></span>');
  if (syn.ki) chips.push('<span class="tb-tt-stat ki"><i>Ki</i><b>+' + syn.ki + '</b></span>');
  if (syn.hp) chips.push('<span class="tb-tt-stat hp"><i>HP</i><b>+' + syn.hp + '%</b></span>');
  if (syn.crit) chips.push('<span class="tb-tt-stat crit"><i>CRIT</i><b>+' + syn.crit + '%</b></span>');
  if (syn.evasion) chips.push('<span class="tb-tt-stat dodge"><i>DODGE</i><b>+' + syn.evasion + '%</b></span>');
  if (syn.dr) chips.push('<span class="tb-tt-stat dr"><i>DR</i><b>+' + syn.dr + '%</b></span>');

  return '<div class="tb-tt-head">' + esc(unitA.name) + ' ↔ ' + esc(unitB.name) + '</div>' +
    '<div class="tb-tt-links">' + namesHtml + '</div>' +
    (chips.length ? '<div class="tb-tt-stats">' + chips.join('') + '</div>' : '');
}

function renderLinkTooltip() {
  var arena = $('#team-slots');
  if (!arena) return;
  var tip = $('#tb-link-tooltip', arena);
  if (!tip) return;
  var activeEdge = hoverLinkTooltipEdge || activeLinkTooltipEdge;
  if (!activeEdge) {
    tip.hidden = true;
    tip.innerHTML = '';
    return;
  }
  var badge = $('.tb-link-badge[data-link-edge="' + activeEdge + '"]', arena);
  var html = buildLinkTooltipHtml(activeEdge);
  if (!badge || !html) {
    tip.hidden = true;
    tip.innerHTML = '';
    return;
  }
  tip.innerHTML = html;
  tip.hidden = false;

  var aRect = arena.getBoundingClientRect();
  var bx = parseFloat(badge.style.left || '0');
  var by = parseFloat(badge.style.top || '0');
  var tw = tip.offsetWidth || 236;
  var th = tip.offsetHeight || 132;
  var left = Math.max(10, Math.min(aRect.width - tw - 10, bx - tw / 2));
  var top = by - th - 18;
  if (top < 8) top = by + 20;
  tip.style.left = Math.round(left) + 'px';
  tip.style.top = Math.round(top) + 'px';
}

function drawRotationSvgLines() {
  var arena = $('#team-slots');
  var svg = $('#rotation-link-svg', arena);
  var nodesLayer = $('#tb-link-nodes', arena);
  if (!arena || !svg || !nodesLayer) return;
  var box = arena.getBoundingClientRect();
  if (!box.width || !box.height) return;

  svg.setAttribute('viewBox', '0 0 ' + Math.round(box.width) + ' ' + Math.round(box.height));
  svg.setAttribute('width', Math.round(box.width));
  svg.setAttribute('height', Math.round(box.height));

  var rectOf = function (slotKey) {
    var el = $('.tb-slot[data-slot-key="' + slotKey + '"]', arena);
    if (!el) return null;
    var r = el.getBoundingClientRect();
    return {
      left: r.left - box.left,
      right: r.right - box.left,
      top: r.top - box.top,
      bottom: r.bottom - box.top,
      cx: r.left - box.left + r.width / 2,
      cy: r.top - box.top + r.height / 2
    };
  };

  var linesHtml = '';
  var nodesHtml = '';
  var activeEdge = hoverLinkTooltipEdge || activeLinkTooltipEdge;

  ROTATION_WEB_EDGES.forEach(function (edge) {
    var idA = slotIdByKey(edge.a);
    var idB = slotIdByKey(edge.b);
    var uA = idA ? cardFromState(idA) : null;
    var uB = idB ? cardFromState(idB) : null;
    if (!uA || !uB || typeof computePairSynergy !== 'function') return;

    var rA = rectOf(edge.a);
    var rB = rectOf(edge.b);
    if (!rA || !rB) return;

    var p1 = anchorPointOnRect(rA, edge.from);
    var p2 = anchorPointOnRect(rB, edge.to);
    var syn = computePairSynergy(uA, uB);
    var isFocus = activeEdge === edge.key;

    var stroke = edge.lane === 'rot1' ? '#63a8ff' : '#b48cff';
    if (isFocus) stroke = '#ffd86b';
    var sw = isFocus ? 2.8 : (syn.totalLinks >= 5 ? 2.2 : 1.7);
    var opacity = isFocus ? '1' : (syn.totalLinks === 0 ? '0.35' : '0.82');

    linesHtml += '<line x1="' + Math.round(p1.x) + '" y1="' + Math.round(p1.y) + '" x2="' + Math.round(p2.x) + '" y2="' + Math.round(p2.y) + '" stroke="' + stroke + '" stroke-width="' + sw + '" opacity="' + opacity + '"/>';

    var bx = Math.round(p1.x + (p2.x - p1.x) * edge.badgeT);
    var by = Math.round(p1.y + (p2.y - p1.y) * edge.badgeT);
    var tierCls = syn.totalLinks >= 5 ? 'is-high' : (syn.totalLinks >= 3 ? 'is-mid' : '');
    nodesHtml += '<button type="button" class="tb-link-badge lane-' + edge.lane + ' ' + tierCls + (isFocus ? ' active' : '') + '" data-link-edge="' + edge.key + '" style="left:' + bx + 'px;top:' + by + 'px" title="' + esc(uA.name) + ' ↔ ' + esc(uB.name) + ': ' + syn.totalLinks + ' shared links">' +
      '<span class="tabular">' + syn.totalLinks + '</span>' +
    '</button>';
  });

  svg.innerHTML = linesHtml;
  nodesLayer.innerHTML = nodesHtml;
  renderLinkTooltip();
}

if (typeof window !== 'undefined' && !window._senzuRotationResizeBound) {
  window._senzuRotationResizeBound = true;
  window.addEventListener('resize', function () {
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(drawRotationSvgLines);
  });
}

function renderInspectorOverview(slotsMap, breakdown) {
  var isClash = state.teamMode === 'clash';
  var secondRoleLabel = isClash ? 'Sub Leader' : 'Friend';
  var ordered = [slotsMap.r1s1, slotsMap.r1s2, slotsMap.f1, slotsMap.f2, slotsMap.r2s1, slotsMap.r2s2, slotsMap.f3].filter(Boolean);
  var totalCost = ordered.reduce(function (sum, u) { return sum + Number(u.cost || 0); }, 0);
  var filledCount = ordered.length;
  var pctCards = Math.round((filledCount / 7) * 100);

  var rarityOrder = ['LR', 'UR', 'SSR', 'SR', 'R', 'N'];
  var rarityMap = {};
  ordered.forEach(function (u) {
    var r = String(u.rarity || 'UR').toUpperCase();
    rarityMap[r] = (rarityMap[r] || 0) + 1;
  });
  var rarityChips = Object.keys(rarityMap).sort(function (a, b) {
    return (rarityOrder.indexOf(a) === -1 ? 99 : rarityOrder.indexOf(a)) - (rarityOrder.indexOf(b) === -1 ? 99 : rarityOrder.indexOf(b));
  }).map(function (r) {
    return '<div class="tb-stat-chip"><span class="tb-chip-tag rarity-' + esc(r.toLowerCase()) + '">' + esc(r) + '</span><b class="tabular">×' + rarityMap[r] + '</b></div>';
  }).join('');

  var typeMap = {};
  ordered.forEach(function (u) {
    var tp = String(u.type || '').toUpperCase();
    var cl = String(u.unitClass || '').toUpperCase();
    var k = (cl ? cl + ' ' : '') + (tp || 'UNIT');
    typeMap[k] = { label: k, type: tp, unitClass: cl, count: (typeMap[k] ? typeMap[k].count : 0) + 1 };
  });
  var typeChips = Object.keys(typeMap).sort().map(function (k) {
    var item = typeMap[k];
    return '<div class="tb-stat-chip"><span class="tb-type-pill type-' + esc(item.type.toLowerCase()) + '">' + esc(item.label) + '</span><b class="tabular">×' + item.count + '</b></div>';
  }).join('');

  var leaderRowHtml = function (key, label, card, coveredCount, uncoveredUnits) {
    if (!card) {
      return '<div class="tb-lead-card is-empty">' +
        '<div class="tb-lead-row"><span class="tb-lead-empty-dot">—</span><div><small>' + esc(label) + '</small><b>No unit selected</b></div><span class="tb-lead-frac tabular">0/0</span></div>' +
      '</div>';
    }
    var isOpen = Boolean(leaderAccordionOpen[key]);
    var skillTxt = typeof activeLeaderSkillText === 'function' ? activeLeaderSkillText(card) : (card.ezaLeaderSkill || card.leaderSkill || '');
    var uncoveredHtml = uncoveredUnits.length
      ? '<div class="tb-lead-uncovered"><span>Uncovered:</span> ' + uncoveredUnits.map(function (u) { return esc(u.name); }).join(' · ') + '</div>'
      : '';
    return '<div class="tb-lead-card' + (isOpen ? ' is-open' : '') + '">' +
      '<button type="button" class="tb-lead-toggle" data-lead-accordion="' + esc(key) + '" aria-expanded="' + (isOpen ? 'true' : 'false') + '">' +
        art(card, 'tb-lead-thumb') +
        '<div class="tb-lead-copy"><small>' + esc(label) + '</small><b>' + esc(card.name) + '</b></div>' +
        '<span class="tb-lead-frac tabular' + (coveredCount < filledCount ? ' is-warn' : ' is-full') + '">' + coveredCount + '/' + filledCount + ' ▾</span>' +
      '</button>' +
      (isOpen ? '<div class="tb-lead-body"><p>' + esc(skillTxt || 'No leader skill text stored on this record.') + '</p>' + uncoveredHtml + '</div>' : '') +
    '</div>';
  };

  var memHtml = '';
  if (state.supportMemory && state.supportMemory.name) {
    memHtml = '<div class="tb-mem-summary">' +
      '<span>SUPPORT MEMORY</span>' +
      '<div><b>' + esc(state.supportMemory.name) + '</b><small>' + esc(state.supportMemory.effect || '') + '</small></div>' +
    '</div>';
  }

  var leaderPct = Math.round((breakdown.leaderScore / 70) * 100);
  var linkPct = Math.round((breakdown.linkScore / 30) * 100);

  return '<div class="tb-ov-stack">' +
    '<section class="tb-ov-section">' +
      '<h3>Team Summary</h3>' +
      '<div class="tb-summary-pair">' +
        '<div class="tb-metric-box">' +
          '<small>Team cost</small>' +
          '<strong class="tabular">' + totalCost + '</strong>' +
          '<span>' + (isClash ? 'Includes Sub-Leader' : 'Includes Friend') + '</span>' +
        '</div>' +
        '<div class="tb-metric-box">' +
          '<small>Cards</small>' +
          '<strong class="tabular">' + filledCount + ' <span class="tb-dim">/ 7</span></strong>' +
          '<div class="tb-progress-track"><i style="width:' + pctCards + '%"></i></div>' +
        '</div>' +
      '</div>' +
      (rarityChips ? '<div class="tb-sub-block"><span class="tb-micro-kicker">RARITY</span><div class="tb-chips-row">' + rarityChips + '</div></div>' : '') +
      (typeChips ? '<div class="tb-sub-block"><span class="tb-micro-kicker">TYPE</span><div class="tb-chips-row">' + typeChips + '</div></div>' : '') +
      memHtml +
    '</section>' +
    '<section class="tb-ov-section">' +
      '<h3>Leader Skills</h3>' +
      '<div class="tb-lead-list">' +
        leaderRowHtml('leader', 'Leader', slotsMap.r1s1, breakdown.leaderCoveredCount, breakdown.uncoveredByLeader) +
        leaderRowHtml('second', secondRoleLabel, slotsMap.r2s1, breakdown.secondCoveredCount, breakdown.uncoveredBySecond) +
      '</div>' +
    '</section>' +
    '<section class="tb-ov-section">' +
      '<h3>Synergy</h3>' +
      '<div class="tb-synergy-card">' +
        '<div class="tb-syn-main">' +
          '<small>Team synergy</small>' +
          '<strong class="tabular">' + breakdown.totalScore + ' <span class="tb-dim">/ 100</span></strong>' +
          '<div class="tb-progress-track is-gold"><i style="width:' + breakdown.totalScore + '%"></i></div>' +
        '</div>' +
        '<div class="tb-syn-sub">' +
          '<div><span>Leader Skills</span><b class="tabular">' + breakdown.leaderScore + '/70</b></div>' +
          '<div class="tb-mini-bar"><i style="width:' + leaderPct + '%"></i></div>' +
          '<div><span>Rotation links</span><b class="tabular">' + breakdown.linkScore + '/30</b></div>' +
          '<div class="tb-mini-bar is-blue"><i style="width:' + linkPct + '%"></i></div>' +
        '</div>' +
      '</div>' +
      '<div class="tb-cov-strip">' +
        '<span class="cov-item is-full">Full <b class="tabular">' + breakdown.fullCount + '</b></span>' +
        '<span class="cov-item is-part">Partial <b class="tabular">' + breakdown.partialCount + '</b></span>' +
        '<span class="cov-item is-none">None <b class="tabular">' + breakdown.noneCount + '</b></span>' +
      '</div>' +
      '<div class="tb-usable-row">' +
        '<span>Usable links</span>' +
        '<b class="tabular">' + breakdown.usableLinks + '/' + breakdown.maxLinks + '</b>' +
      '</div>' +
    '</section>' +
  '</div>';
}

function miniRotationUnitHtml(card) {
  if (!card) {
    return '<div class="tb-rot-unit is-empty"><span>—</span></div>';
  }
  var r = String(card.rarity || 'UR').toUpperCase();
  var t = String(card.type || '').toUpperCase();
  return '<button type="button" class="tb-rot-unit type-' + esc(t.toLowerCase()) + '" data-inspect-id="' + esc(card.id) + '" title="' + esc(card.name) + '">' +
    art(card, 'tb-rot-art') +
    '<span class="tb-rot-rar">' + esc(r) + '</span>' +
    (t ? '<span class="tb-rot-type">' + esc(t) + '</span>' : '') +
  '</button>';
}

function miniBridgeHtml(syn, pairTitle) {
  if (!syn) {
    return '<div class="tb-rot-bridge is-empty"><span class="tb-rot-line"></span><span class="tb-rot-num">—</span><span class="tb-rot-line"></span></div>';
  }
  var statParts = [];
  if (syn.atk) statParts.push('+' + syn.atk + '% ATK');
  if (syn.def) statParts.push('+' + syn.def + '% DEF');
  if (syn.ki) statParts.push('+' + syn.ki + ' Ki');
  var bonusTip = syn.linkDetails.map(function (d) { return d.name + ' (' + d.label + ')'; }).join('\n');
  return '<div class="tb-rot-bridge' + (syn.totalLinks >= 5 ? ' is-high' : '') + '" title="' + esc(pairTitle + ':\n' + (bonusTip || 'No shared links')) + '">' +
    '<div class="tb-rot-bridge-top"><span class="tb-rot-line"></span><span class="tb-rot-num tabular">' + syn.totalLinks + '</span><span class="tb-rot-line"></span></div>' +
    (showRotationBonuses ? '<div class="tb-rot-bonus tabular">' + esc(statParts.length ? statParts.join(' · ') : '0 stats') + '</div>' : '') +
  '</div>';
}

function renderInspectorRotations(slotsMap) {
  var turns = typeof computeAllRotationTurns === 'function' ? computeAllRotationTurns(slotsMap) : [];
  var hasAny = turns.some(function (t) { return t.slots.some(Boolean); });
  var toggleBtn = '<div class="tb-rot-toolbar">' +
    '<button type="button" class="tb-bonus-toggle' + (showRotationBonuses ? ' active' : '') + '" id="tb-toggle-rot-bonuses" aria-pressed="' + (showRotationBonuses ? 'true' : 'false') + '">' +
      '<span class="tb-radio-dot" aria-hidden="true"></span><span>Link bonuses</span>' +
    '</button>' +
  '</div>';

  if (!hasAny) {
    return toggleBtn + '<div class="synergy-empty">Add units to the 3×3 board to preview all 6 rotation turn combinations.</div>';
  }

  return toggleBtn + '<div class="tb-rot-list">' + turns.map(function (turn) {
    var rotTone = turn.rotation === 'ROTATION 1' ? 'is-rot1' : 'is-rot2';
    var u0 = turn.slots[0], u1 = turn.slots[1], u2 = turn.slots[2];
    return '<div class="tb-rot-card">' +
      '<div class="tb-rot-head"><span class="' + rotTone + '">' + esc(turn.rotation) + '</span><span class="tb-rot-floater">' + esc(turn.floaterLabel) + '</span></div>' +
      '<div class="tb-rot-row">' +
        miniRotationUnitHtml(u0) +
        miniBridgeHtml(turn.pair12, (u0 ? u0.name : 'Slot 1') + ' ↔ ' + (u1 ? u1.name : 'Slot 2')) +
        miniRotationUnitHtml(u1) +
        miniBridgeHtml(turn.pair23, (u1 ? u1.name : 'Slot 2') + ' ↔ ' + (u2 ? u2.name : 'Floater')) +
        miniRotationUnitHtml(u2) +
      '</div>' +
    '</div>';
  }).join('') + '</div>';
}

function renderInspectorLinks(slotsMap) {
  var ordered = [slotsMap.r1s1, slotsMap.r1s2, slotsMap.f1, slotsMap.f2, slotsMap.r2s1, slotsMap.r2s2, slotsMap.f3].filter(Boolean);
  if (!ordered.length) {
    return '<div class="synergy-empty">Add units to inspect shared Link Skills across your squad.</div>';
  }
  var groups = {};
  ordered.forEach(function (u) {
    var seen = {};
    (u.links || []).forEach(function (ln) {
      var clean = String(ln || '').trim();
      var key = clean.toLowerCase();
      if (!clean || seen[key]) return;
      seen[key] = true;
      if (!groups[key]) groups[key] = { name: clean, units: [] };
      groups[key].units.push(u);
    });
  });

  var activeList = Object.keys(groups).map(function (k) { return groups[k]; })
    .filter(function (g) { return g.units.length >= 2; })
    .sort(function (a, b) { return (b.units.length - a.units.length) || a.name.localeCompare(b.name); });

  if (!activeList.length) {
    return '<div class="synergy-empty">No Link Skills are shared by 2 or more units on this team yet.</div>';
  }

  return '<div class="tb-group-list">' + activeList.map(function (g) {
    var b = typeof getLinkSkillBonus === 'function' ? getLinkSkillBonus(g.name) : {};
    var bChips = [];
    if (b.atk) bChips.push('<span class="tb-tt-stat atk"><i>ATK</i><b>+' + b.atk + '%</b></span>');
    if (b.def) bChips.push('<span class="tb-tt-stat def"><i>DEF</i><b>+' + b.def + '%</b></span>');
    if (b.ki) bChips.push('<span class="tb-tt-stat ki"><i>Ki</i><b>+' + b.ki + '</b></span>');
    if (b.hp) bChips.push('<span class="tb-tt-stat hp"><i>HP</i><b>+' + b.hp + '%</b></span>');
    if (b.crit) bChips.push('<span class="tb-tt-stat crit"><i>CRIT</i><b>+' + b.crit + '%</b></span>');
    if (b.evasion) bChips.push('<span class="tb-tt-stat dodge"><i>DODGE</i><b>+' + b.evasion + '%</b></span>');
    if (b.dr) bChips.push('<span class="tb-tt-stat dr"><i>DR</i><b>+' + b.dr + '%</b></span>');
    if (!bChips.length && b.label) bChips.push('<span class="tb-tt-stat"><b>' + esc(b.label) + '</b></span>');

    return '<div class="tb-group-card">' +
      '<div class="tb-group-head"><b>' + esc(g.name) + '</b><span class="tb-group-count tabular">' + g.units.length + '</span></div>' +
      (bChips.length ? '<div class="tb-group-bonuses">' + bChips.join('') + '</div>' : '') +
      '<div class="tb-group-thumbs">' + g.units.map(function (u) {
        return miniRotationUnitHtml(u);
      }).join('') + '</div>' +
    '</div>';
  }).join('') + '</div>';
}

function renderInspectorCategories(slotsMap) {
  var ordered = [slotsMap.r1s1, slotsMap.r1s2, slotsMap.f1, slotsMap.f2, slotsMap.r2s1, slotsMap.r2s2, slotsMap.f3].filter(Boolean);
  if (!ordered.length) {
    return '<div class="synergy-empty">Add units to inspect shared Category overlap across your team.</div>';
  }
  var groups = {};
  ordered.forEach(function (u) {
    var seen = {};
    (u.categories || []).forEach(function (cat) {
      var clean = String(cat || '').trim();
      var key = clean.toLowerCase();
      if (!clean || seen[key]) return;
      seen[key] = true;
      if (!groups[key]) groups[key] = { name: clean, units: [] };
      groups[key].units.push(u);
    });
  });

  var list = Object.keys(groups).map(function (k) { return groups[k]; })
    .sort(function (a, b) { return (b.units.length - a.units.length) || a.name.localeCompare(b.name); });

  if (!list.length) {
    return '<div class="synergy-empty">No Category tags found on the current team cards.</div>';
  }

  return '<div class="tb-group-list">' + list.map(function (g) {
    return '<div class="tb-group-card">' +
      '<div class="tb-group-head"><b>' + esc(g.name) + '</b><span class="tb-group-count tabular">' + g.units.length + '</span></div>' +
      '<div class="tb-group-thumbs">' + g.units.map(function (u) {
        return miniRotationUnitHtml(u);
      }).join('') + '</div>' +
    '</div>';
  }).join('') + '</div>';
}

function renderInspectorPanel(slotsMap) {
  var body = $('#tb-inspector-body');
  if (!body) return;
  $$('[data-inspector-tab]').forEach(function (btn) {
    var on = btn.dataset.inspectorTab === activeInspectorTab;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-selected', on ? 'true' : 'false');
  });

  var breakdown = typeof computeTeamSynergyBreakdown === 'function'
    ? computeTeamSynergyBreakdown(slotsMap)
    : { totalScore: 0, leaderScore: 0, linkScore: 0, fullCount: 0, partialCount: 0, noneCount: 0, leaderCoveredCount: 0, secondCoveredCount: 0, uncoveredByLeader: [], uncoveredBySecond: [], usableLinks: 0, maxLinks: 0 };

  if (activeInspectorTab === 'rotations') {
    body.innerHTML = renderInspectorRotations(slotsMap);
  } else if (activeInspectorTab === 'links') {
    body.innerHTML = renderInspectorLinks(slotsMap);
  } else if (activeInspectorTab === 'categories') {
    body.innerHTML = renderInspectorCategories(slotsMap);
  } else {
    body.innerHTML = renderInspectorOverview(slotsMap, breakdown);
  }
}

function openSlotPickerModal(slotKey) {
  var kStr = String(slotKey);
  var meta = getSlotDisplayMeta(kStr);
  var isStandardFriend = kStr === 'lead2' && state.teamMode !== 'clash';
  var partner = getSlotComparisonPartner(kStr);
  var q = '';
  var typeFilter = '';
  var catFilter = '';
  var leadersOnly = (kStr === '0' || kStr === 'lead2') && false;
  var sourceScope = isStandardFriend ? 'all' : 'box';

  var catSet = {};
  var poolForCats = isStandardFriend ? state.box.concat(state.catalog || []) : state.box;
  poolForCats.forEach(function (c) {
    (c.categories || []).forEach(function (x) { if (x) catSet[x] = 1; });
  });
  var allCats = Object.keys(catSet).sort();

  var bodyHtml = '<div class="tb-picker-modal">' +
    (partner
      ? '<div class="tb-picker-partner">' + art(partner, 'tb-picker-partner-art') + '<div><small>LINK PARTNER PREVIEW</small><b>' + esc(partner.name) + '</b></div><span class="tb-picker-partner-note">Units sorted by shared links</span></div>'
      : '') +
    '<div class="tb-picker-controls">' +
      '<input id="tb-modal-picker-search" type="search" placeholder="' + (isStandardFriend ? 'Search your box or catalog…' : 'Search your Character Box…') + '" aria-label="Search units">' +
      '<select id="tb-modal-picker-type" aria-label="Filter by type"><option value="">All types</option><option>AGL</option><option>TEQ</option><option>INT</option><option>STR</option><option>PHY</option></select>' +
      '<select id="tb-modal-picker-cat" aria-label="Filter by category"><option value="">Any category</option>' + allCats.map(function (c) { return '<option value="' + esc(c) + '">' + esc(c) + '</option>'; }).join('') + '</select>' +
    '</div>' +
    (isStandardFriend
      ? '<div class="tb-picker-scope-row"><button type="button" class="filter-chip active" data-picker-scope="all">Box + Catalog</button><button type="button" class="filter-chip" data-picker-scope="box">Your Box Only</button></div>'
      : '<div class="tb-picker-scope-row"><button type="button" class="filter-chip" id="tb-picker-leaders-only">Has Leader Skill</button><span class="tb-picker-count tabular" id="tb-modal-picker-count"></span></div>') +
    '<div class="tb-picker-results" id="tb-modal-picker-list"></div>' +
    '<div class="modal-actions">' +
      (slotIdByKey(kStr) ? '<button type="button" class="btn btn-quiet" id="tb-modal-clear-slot">Clear slot</button>' : '') +
      '<button type="button" class="btn btn-quiet" data-close>Cancel</button>' +
    '</div>' +
  '</div>';

  showModal(meta.title, 'TEAM BUILDER / SLOT SELECTOR', bodyHtml, true);

  function paint() {
    var listEl = $('#tb-modal-picker-list');
    if (!listEl) return;
    var pool = [];
    if (isStandardFriend && sourceScope === 'all') {
      var seenIds = {};
      state.box.concat(state.catalog || []).forEach(function (c) {
        if (!c || !c.id || seenIds[String(c.id)]) return;
        seenIds[String(c.id)] = true;
        pool.push(c);
      });
    } else {
      pool = state.box.slice();
    }

    var shown = pool.filter(function (c) {
      if (typeFilter && String(c.type || '').toUpperCase() !== typeFilter) return false;
      if (catFilter && !(c.categories || []).includes(catFilter)) return false;
      if (leadersOnly && !((typeof activeLeaderSkillText === 'function' ? activeLeaderSkillText(c) : (c.leaderSkill || c.ezaLeaderSkill)))) return false;
      if (q && typeof matchesNameOrTitle === 'function' && !matchesNameOrTitle(c, q)) return false;
      return true;
    });

    if (partner && typeof computePairSynergy === 'function') {
      shown.sort(function (a, b) {
        var sa = String(a.id) === String(partner.id) ? -1 : computePairSynergy(a, partner).totalLinks;
        var sb = String(b.id) === String(partner.id) ? -1 : computePairSynergy(b, partner).totalLinks;
        return (sb - sa) || String(a.name || '').localeCompare(String(b.name || ''));
      });
    } else {
      shown.sort(function (a, b) {
        return Number(b.cost || 0) - Number(a.cost || 0) || String(a.name || '').localeCompare(String(b.name || ''));
      });
    }

    var countEl = $('#tb-modal-picker-count');
    if (countEl) countEl.textContent = shown.length + ' unit' + (shown.length === 1 ? '' : 's');

    var currentSlotId = slotIdByKey(kStr);
    var assignedMap = {};
    for (var i = 0; i < 6; i++) {
      if (String(i) !== kStr && state.team[i]) assignedMap[String(state.team[i])] = true;
    }
    if (state.teamMode === 'clash' && kStr !== 'lead2' && state.subLeader) {
      assignedMap[String(state.subLeader)] = true;
    }

    listEl.innerHTML = shown.slice(0, 120).map(function (c) {
      var cid = String(c.id);
      var isCurrent = currentSlotId && String(currentSlotId) === cid;
      var inOtherSlot = !isStandardFriend && Boolean(assignedMap[cid]);
      var synHtml = '';
      if (partner && cid !== String(partner.id) && typeof computePairSynergy === 'function') {
        var syn = computePairSynergy(c, partner);
        var synCls = syn.totalLinks >= 4 ? 'is-high' : (syn.totalLinks >= 2 ? 'is-mid' : '');
        synHtml = '<span class="picker-link-badge tabular ' + synCls + '" title="' + syn.totalLinks + ' shared links with ' + esc(partner.name) + '">' + syn.totalLinks + 'L</span>';
      }
      var statusLabel = isCurrent ? 'Current' : (inOtherSlot ? 'In team' : 'Select');
      return '<button type="button" class="search-result picker-unit' + (isCurrent ? ' is-current' : '') + (inOtherSlot ? ' in-team' : '') + '" data-pick-card="' + esc(cid) + '"' + (inOtherSlot ? ' disabled' : '') + '>' +
        art(c, 'picker-thumb') +
        '<span class="picker-copy"><b>' + esc(c.name) + '</b><small>' + esc(c.title || '') + ' · ' + esc(c.rarity || 'UR') + ' ' + esc(c.type || '') + (c.cost ? ' · Cost ' + c.cost : '') + '</small></span>' +
        synHtml +
        '<span class="picker-plus">' + statusLabel + '</span>' +
      '</button>';
    }).join('') || '<div class="synergy-empty">' + (state.box.length ? 'No matching units found.' : 'Your Character Box is empty. Add characters in Character Box first.') + '</div>';

    $$('[data-pick-card]', listEl).forEach(function (btn) {
      btn.onclick = function () {
        var cid = String(btn.dataset.pickCard);
        setSlotIdByKey(kStr, cid);
        activeSlot = null;
        swapSourceSlot = null;
        save();
        renderTeam();
        renderBox();
        closeModal();
        toast('Unit assigned to ' + meta.label + '.', 'ok');
      };
    });
  }

  var searchEl = $('#tb-modal-picker-search');
  if (searchEl) {
    searchEl.oninput = function () { q = this.value; paint(); };
    setTimeout(function () { searchEl.focus(); }, 30);
  }
  if ($('#tb-modal-picker-type')) {
    $('#tb-modal-picker-type').onchange = function () { typeFilter = this.value; paint(); };
  }
  if ($('#tb-modal-picker-cat')) {
    $('#tb-modal-picker-cat').onchange = function () { catFilter = this.value; paint(); };
  }
  $$('[data-picker-scope]').forEach(function (btn) {
    btn.onclick = function () {
      sourceScope = btn.dataset.pickerScope || 'all';
      $$('[data-picker-scope]').forEach(function (b) { b.classList.toggle('active', b === btn); });
      paint();
    };
  });
  var leadOnlyBtn = $('#tb-picker-leaders-only');
  if (leadOnlyBtn) {
    leadOnlyBtn.onclick = function () {
      leadersOnly = !leadersOnly;
      leadOnlyBtn.classList.toggle('active', leadersOnly);
      paint();
    };
  }
  var clearSlotBtn = $('#tb-modal-clear-slot');
  if (clearSlotBtn) {
    clearSlotBtn.onclick = function () {
      setSlotIdByKey(kStr, null);
      save();
      renderTeam();
      renderBox();
      closeModal();
    };
  }
  paint();
}

function openSupportMemoryModal() {
  var q = '';
  var filmFilter = '';
  var memories = typeof DOKKAN_SUPPORT_MEMORIES !== 'undefined' && Array.isArray(DOKKAN_SUPPORT_MEMORIES)
    ? DOKKAN_SUPPORT_MEMORIES
    : [];

  var bodyHtml = '<div class="tb-memory-modal">' +
    '<div class="tb-picker-controls">' +
      '<input id="tb-mem-search" type="search" placeholder="Search Support Memories or categories…">' +
      '<div class="tb-film-filters">' +
        '<button type="button" class="filter-chip active" data-film-filter="">All</button>' +
        '<button type="button" class="filter-chip" data-film-filter="yellow">Yellow</button>' +
        '<button type="button" class="filter-chip" data-film-filter="red">Red</button>' +
        '<button type="button" class="filter-chip" data-film-filter="blue">Blue</button>' +
        '<button type="button" class="filter-chip" data-film-filter="green">Green</button>' +
        '<button type="button" class="filter-chip" data-film-filter="orange">Orange</button>' +
      '</div>' +
    '</div>' +
    '<div class="tb-mem-list" id="tb-mem-list"></div>' +
    '<details class="tb-custom-mem-details"><summary>+ Create custom Support Memory</summary>' +
      '<div class="tb-custom-mem-form">' +
        '<input id="tb-cm-name" placeholder="Memory name (e.g. Father-Son Kamehameha)">' +
        '<select id="tb-cm-film"><option value="yellow">Yellow Film</option><option value="red">Red Film</option><option value="blue">Blue Film</option><option value="green">Green Film</option><option value="orange">Orange Film</option></select>' +
        '<input id="tb-cm-cost" type="number" min="50" max="500" value="150" placeholder="Film cost">' +
        '<input id="tb-cm-effect" placeholder="Effect text (e.g. Allies ATK & DEF +15% for 2 turns)">' +
        '<button type="button" class="btn btn-primary" id="tb-cm-save">Equip custom memory</button>' +
      '</div>' +
    '</details>' +
    '<div class="modal-actions">' +
      (state.supportMemory ? '<button type="button" class="btn btn-quiet" id="tb-mem-clear">Clear Support Memory</button>' : '') +
      '<button type="button" class="btn btn-quiet" data-close>Close</button>' +
    '</div>' +
  '</div>';

  showModal('Choose Support Memory', 'TEAM BUILDER / SUPPORT MEMORY', bodyHtml, true);

  function paint() {
    var listEl = $('#tb-mem-list');
    if (!listEl) return;
    var nq = norm(q);
    var shown = memories.filter(function (m) {
      if (filmFilter && String(m.filmColor || '').toLowerCase() !== filmFilter) return false;
      if (nq && norm([m.name, m.effect, m.condition].join(' ')).indexOf(nq) < 0) return false;
      return true;
    });
    listEl.innerHTML = shown.map(function (m) {
      var active = state.supportMemory && state.supportMemory.id === m.id;
      return '<button type="button" class="tb-mem-option film-' + esc(m.filmColor) + (active ? ' active' : '') + '" data-choose-mem="' + esc(m.id) + '">' +
        '<div class="tb-mem-opt-head"><span class="tb-film-tag film-' + esc(m.filmColor) + '">' + esc(String(m.filmColor).toUpperCase()) + ' FILM</span><span class="tb-film-cost tabular">' + esc(m.filmCost) + ' Film</span></div>' +
        '<b>' + esc(m.name) + '</b>' +
        '<small class="tb-mem-cond">' + esc(m.condition) + '</small>' +
        '<p>' + esc(m.effect) + '</p>' +
      '</button>';
    }).join('') || '<div class="synergy-empty">No matching Support Memories found. Try creating a custom entry below.</div>';

    $$('[data-choose-mem]', listEl).forEach(function (btn) {
      btn.onclick = function () {
        var chosen = memories.find(function (m) { return m.id === btn.dataset.chooseMem; });
        if (!chosen) return;
        state.supportMemory = Object.assign({}, chosen);
        save();
        renderTeam();
        closeModal();
        toast('Equipped Support Memory: ' + chosen.name, 'ok');
      };
    });
  }

  $('#tb-mem-search').oninput = function () { q = this.value; paint(); };
  $$('[data-film-filter]').forEach(function (btn) {
    btn.onclick = function () {
      filmFilter = btn.dataset.filmFilter || '';
      $$('[data-film-filter]').forEach(function (b) { b.classList.toggle('active', b === btn); });
      paint();
    };
  });
  if ($('#tb-cm-save')) {
    $('#tb-cm-save').onclick = function () {
      var name = ($('#tb-cm-name').value || '').trim();
      var effect = ($('#tb-cm-effect').value || '').trim();
      if (!name) { toast('Enter a Support Memory name first.', 'error'); return; }
      state.supportMemory = {
        id: 'custom-' + Date.now(),
        name: name,
        filmColor: $('#tb-cm-film').value || 'yellow',
        filmCost: Number($('#tb-cm-cost').value || 150),
        condition: 'Custom Support Memory',
        effect: effect || 'Custom team support buff',
        custom: true
      };
      save();
      renderTeam();
      closeModal();
      toast('Equipped custom Support Memory.', 'ok');
    };
  }
  if ($('#tb-mem-clear')) {
    $('#tb-mem-clear').onclick = function () {
      state.supportMemory = null;
      save();
      renderTeam();
      closeModal();
    };
  }
  paint();
}

function openMyTeamsModal() {
  function buildHtml() {
    var saved = Array.isArray(state.savedTeams) ? state.savedTeams : [];
    if (!saved.length) {
      return '<div class="synergy-empty">No saved teams yet. Build your squad on the 3×3 board and click <b>Save</b>.</div>' +
        '<div class="modal-actions"><button type="button" class="btn btn-quiet" data-close>Close</button></div>';
    }
    var rows = saved.map(function (t, idx) {
      var modeLabel = t.teamMode === 'clash' ? 'ULTIMATE CLASH' : 'STANDARD';
      var ids = (t.team || []).slice(0, 6);
      var secondId = t.teamMode === 'clash' ? t.subLeader : t.friend;
      var portraitIds = [ids[0], ids[1], ids[4], ids[5], secondId, ids[2], ids[3]];
      var thumbsHtml = portraitIds.map(function (uid) {
        var u = uid ? cardFromState(uid) : null;
        return u ? art(u, 'tb-saved-thumb') : '<span class="tb-saved-empty">·</span>';
      }).join('');
      return '<div class="tb-saved-row">' +
        '<div class="tb-saved-meta">' +
          '<div class="tb-saved-title-row"><b>' + esc(t.name || 'Untitled team') + '</b><span class="tb-saved-mode">' + esc(modeLabel) + '</span>' + (t.supportMemory ? '<span class="tb-saved-mem">' + esc(t.supportMemory.name) + '</span>' : '') + '</div>' +
          '<div class="tb-saved-thumbs">' + thumbsHtml + '</div>' +
        '</div>' +
        '<div class="tb-saved-actions">' +
          '<button type="button" class="btn btn-primary" data-modal-load-team="' + idx + '">Load</button>' +
          '<button type="button" class="btn btn-quiet" data-modal-dup-team="' + idx + '">Duplicate</button>' +
          '<button type="button" class="danger-btn" data-modal-del-team="' + idx + '">Delete</button>' +
        '</div>' +
      '</div>';
    }).join('');
    return '<div class="tb-saved-list">' + rows + '</div>' +
      '<div class="modal-actions"><button type="button" class="btn btn-quiet" data-close>Close</button></div>';
  }

  function paint() {
    showModal('My Saved Teams', 'TEAM BUILDER / SAVED FORMATIONS', buildHtml(), true);
    var root = $('#modal-root');
    $$('[data-modal-load-team]', root).forEach(function (btn) {
      btn.onclick = function () {
        var t = state.savedTeams[Number(btn.dataset.modalLoadTeam)];
        if (!t) return;
        state.team = (t.team || []).slice(0, 6);
        while (state.team.length < 6) state.team.push(null);
        state.friend = t.friend || null;
        state.subLeader = t.subLeader || null;
        state.teamMode = t.teamMode === 'clash' ? 'clash' : 'standard';
        state.supportMemory = t.supportMemory || null;
        state.teamName = t.name || 'Untitled team';
        save();
        renderTeam();
        closeModal();
        toast('Loaded team: ' + state.teamName, 'ok');
      };
    });
    $$('[data-modal-dup-team]', root).forEach(function (btn) {
      btn.onclick = function () {
        var t = state.savedTeams[Number(btn.dataset.modalDupTeam)];
        if (!t) return;
        var clone = JSON.parse(JSON.stringify(t));
        clone.name = (clone.name || 'Untitled team') + ' (Copy)';
        clone.savedAt = new Date().toISOString();
        state.savedTeams.push(clone);
        save();
        renderSavedTeams();
        paint();
        toast('Team duplicated.', 'ok');
      };
    });
    $$('[data-modal-del-team]', root).forEach(function (btn) {
      btn.onclick = function () {
        state.savedTeams.splice(Number(btn.dataset.modalDelTeam), 1);
        save();
        renderSavedTeams();
        paint();
      };
    });
  }
  paint();
}

function renderSavedTeams() {
  var btn = $('#team-my-teams');
  var saved = Array.isArray(state.savedTeams) ? state.savedTeams : [];
  if (btn) {
    btn.textContent = saved.length ? 'My Teams (' + saved.length + ')' : 'My Teams';
  }
}

function renderTeam() {
  var nameInput = $('#team-name-input');
  if (nameInput && document.activeElement !== nameInput) {
    nameInput.value = state.teamName === 'Untitled team' ? '' : (state.teamName || '');
  }
  var mode = state.teamMode === 'clash' ? 'clash' : 'standard';
  $$('[data-team-mode]').forEach(function (btn) {
    var on = btn.dataset.teamMode === mode;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  });

  var slotsMap = getBoardSlotsMap();
  var leader = slotsMap.r1s1;
  var secondLead = slotsMap.r2s1;
  var slots = $('#team-slots');

  if (slots) {
    slots.classList.add('tb-arena');
    slots.innerHTML =
      '<svg class="tb-link-svg" id="rotation-link-svg" aria-hidden="true"></svg>' +
      '<div class="tb-link-nodes" id="tb-link-nodes"></div>' +
      '<div class="tb-link-tooltip" id="tb-link-tooltip" hidden></div>' +
      '<div class="tb-grid-stage">' +
        '<div class="tb-lane-rails" aria-hidden="true">' +
          '<div class="tb-rail-label rot1">ROTATION 1</div>' +
          '<div class="tb-rail-spacer"></div>' +
          '<div class="tb-rail-label rot2">ROTATION 2</div>' +
        '</div>' +
        '<div class="tb-board-3x3">' +
          slotTileHtml('0', slotsMap.r1s1, leader, secondLead) +
          slotTileHtml('1', slotsMap.r1s2, leader, secondLead) +
          slotTileHtml('4', slotsMap.f1, leader, secondLead) +
          supportMemoryTileHtml() +
          '<div class="tb-center-emblem" aria-hidden="true">' +
            '<div class="tb-emblem-mark">' +
              '<span class="tb-emblem-main">SENZU</span>' +
              '<span class="tb-emblem-sub">COMMAND DECK</span>' +
            '</div>' +
          '</div>' +
          slotTileHtml('5', slotsMap.f2, leader, secondLead) +
          slotTileHtml('lead2', slotsMap.r2s1, leader, secondLead) +
          slotTileHtml('2', slotsMap.r2s2, leader, secondLead) +
          slotTileHtml('3', slotsMap.f3, leader, secondLead) +
        '</div>' +
        '<div class="tb-floater-rail" aria-hidden="true">' +
          '<div class="tb-rail-label floaters">FLOATERS</div>' +
        '</div>' +
      '</div>';

    var memBtn = $('#tb-memory-slot-btn', slots);
    if (memBtn) memBtn.onclick = openSupportMemoryModal;
    var memClear = $('#tb-memory-clear-btn', slots);
    if (memClear) {
      memClear.onclick = function (e) {
        e.stopPropagation();
        state.supportMemory = null;
        save();
        renderTeam();
      };
    }
  }

  var statTeam = $('#stat-team');
  if (statTeam) statTeam.textContent = state.team.filter(Boolean).length;

  renderSavedTeams();
  renderInspectorPanel(slotsMap);
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(drawRotationSvgLines);
  }
}

function renderPicker() {
  // No-op compatibility hook for callers; unit selection now opens openSlotPickerModal(slotKey)
}

// --- public/js/04-import-ocr-scan.js ---
  async function getOcrWorker() {
  if(!window.Tesseract){
  await new Promise(function(resolve,reject){
  var s=document.createElement('script');
s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
s.onload=resolve;
s.onerror=reject;
document.head.appendChild(s);
});
}
if(!ocrWorkerPromise)ocrWorkerPromise=window.Tesseract.createWorker('eng').catch(function(e){
  ocrWorkerPromise=null;
throw e;
});
return ocrWorkerPromise;
}
function liveCandidates(text) {
  var lines=text.split(/\n/).map(function(x){
  return x.trim();
}).filter(function(x){
  return x.length>2;
}), pool=[], seen={};
state.catalog.concat(state.box).forEach(function(c){
  var id=String(c.id);
if(!seen[id]){
  seen[id]=1;
pool.push(c);
}});
var scores={};
lines.forEach(function(line){
  var best=null,score=0;
pool.forEach(function(c){
  var s=Math.max(similarity(line,c.name),similarity(line,c.title),similarity(line,(c.name||'')+' '+(c.title||'')));
if(s>score){
  score=s;
best=c;
}});
if(best&&score>=.77){
  var key=String(best.id);
if(!scores[key]||scores[key].score<score)scores[key]={
  card:best,score:score};
}
    });
var candidates=Object.keys(scores).map(function(k){
  return scores[k];
}).sort(function(a,b){
  return b.score-a.score;
}).slice(0,12);
var withoutSA=text.replace(/(?:super\s*attack|s\.?\s*a\.?)\s*(?:level|lv\.?)?\s*[:#]?\s*\d{1,2}/ig,' ');
var levelMatch=withoutSA.match(/\b(?:level|lv\.?)\s*[:#]?\s*(\d{1,3})\b/i);
var saMatch=text.match(/\b(?:super\s*attack|s\.?\s*a\.?)\s*(?:level|lv\.?)?\s*[:#]?\s*(\d{1,2})\b/i);
var level=candidates.length===1&&levelMatch?Number(levelMatch[1]):null;
var sa=candidates.length===1&&saMatch?Number(saMatch[1]):null;
if(candidates.length===1){
  candidates[0].level=level;
candidates[0].sa=sa;
}
    return {
  lines:lines,candidates:candidates,level:level,sa:sa};
}
function renderLiveMatches(text) {
  var target=$('#live-scan-results'),stage=$('#live-scan-stage'),readout=$('#scouter-readout');
if(!target)return;
if(stage){
  stage.classList.remove('is-scanning','scan-lock','scan-miss');
}
var result=liveCandidates(text), found=result.candidates;
if(!found.length){
  if(stage)stage.classList.add('scan-miss');
if(readout)readout.textContent='NO LOCK  /  TRY A DETAIL SCREEN';
target.innerHTML='<div class="live-scan-empty">No clear card names found in this frame. The box grid often shows artwork without names;open a character detail screen and capture again.</div>';
return;
}
if(stage)stage.classList.add('scan-lock');
if(readout)readout.textContent='LOCK ACQUIRED  /  REVIEW THE MATCHES';
var details=result.candidates.length===1&&(result.level||result.sa)?'<small class="live-scan-stats">Visible values: '+(result.level?'Level '+result.level:'')+(result.level&&result.sa?' · ':'')+(result.sa?'SA '+result.sa:'')+'</small>':'';
target.innerHTML='<div class="live-scan-detected"><div class="live-scan-detected-head"><b>'+found.length+' likely character match'+(found.length===1?'':'es')+'</b><small>Compare the preview, then confirm</small></div>'+found.map(function(item){
  var c=item.card,owned=Boolean(ownedById(c.id));
return '<label class="live-scan-row"><input type="checkbox" data-live-id="'+esc(c.id)+'"><span class="scout-card-art">'+art(c,'scout-thumb')+'</span><span><b>'+esc(c.name)+'</b><small>'+esc(c.title||'')+' · '+Math.round(item.score*100)+'% text match'+(owned?' · already owned':'')+'</small></span><i>'+(owned?'UPDATE':'ADD')+'</i></label>';
}).join('')+details+'<button class="btn btn-primary live-scan-apply" id="live-scan-apply" disabled>Confirm selected characters</button></div>';
var apply=$('#live-scan-apply');
$$('input[data-live-id]','#live-scan-results').forEach(function(input){
  input.onchange=function(){
  apply.disabled=!$$('input[data-live-id]:checked','#live-scan-results').length;
};
});
apply.onclick=function(){
  var ids=$$('input[data-live-id]:checked','#live-scan-results').map(function(x){
  return x.dataset.liveId;
}), added=0, updated=0;
ids.forEach(function(id){
  var item=found.find(function(x){
  return String(x.card.id)===String(id);
});
if(!item)return;
var own=ownedById(id);
if(own){
  var changed=false;
if(item.level){
  own.level=Math.max(1,Math.min(maxLevel(own),item.level));
changed=true;
}
if(item.sa){
  own.sa=Math.max(1,Math.min(maxSA(own),item.sa));
changed=true;
}
if(changed)updated++;
}
else{
  var c=typed(item.card);
if(item.level)c.level=Math.max(1,Math.min(maxLevel(c),item.level));
if(item.sa)c.sa=Math.max(1,Math.min(maxSA(c),item.sa));
state.box.push(c);
added++;
}
      });
save();
renderBox();
renderTeam();
renderTraining();
toast(added+' character'+(added===1?'':'s')+' added'+(updated?' · '+updated+' already-owned record(s) updated':'')+'.','ok');
apply.disabled=true;
apply.textContent='Confirmed · scan the next screen when ready';
};
}
function stopLiveScan(showMessage) {
  var session=liveScanSession;
if(!session)return;
liveScanSession=null;
if(session.timer)clearInterval(session.timer);
if(session.stream)session.stream.getTracks().forEach(function(track){
  track.stop();
});
if(session.video){
  session.video.pause();
session.video.srcObject=null;
}
var start=$('#live-scan-start'),stop=$('#live-scan-stop'),status=$('#live-scan-status');
if(start){
  start.disabled=false;
start.classList.remove('hidden');
start.textContent='Share mirror window';
}
if(stop)stop.classList.add('hidden');
var capture=$('#live-scan-capture');
if(capture){
  capture.disabled=false;
capture.classList.add('hidden');
}
if(status)status.innerHTML=showMessage?'<span class="scan-dot"></span> Screen share stopped. Start again whenever you are ready.':'Screen share ended.';
}
  async function scanLiveFrame(session) {
  if(liveScanSession!==session||session.busy||session.video.readyState<2)return;
session.busy=true;
var status=$('#live-scan-status'),capture=$('#live-scan-capture'),stage=$('#live-scan-stage'),readout=$('#scouter-readout');
if(capture)capture.disabled=true;
if(status)status.innerHTML='<span class="scan-dot"></span> Capturing this frame and analyzing it locally…';
try{
  var video=session.video,scale=Math.min(1,1500/video.videoWidth),canvas=$('#live-scan-preview');
if(!canvas)throw new Error('The preview is no longer open.');
canvas.width=Math.max(1,Math.round(video.videoWidth*scale));
canvas.height=Math.max(1,Math.round(video.videoHeight*scale));
canvas.getContext('2d',{
  willReadFrequently:true}).drawImage(video,0,0,canvas.width,canvas.height);
if(stage){
  stage.classList.remove('scan-lock','scan-miss');
stage.classList.add('is-scanning');
stage.classList.remove('hidden');
}
if(readout)readout.textContent='SCOUTER ACTIVE  /  ANALYZING';
var worker=await getOcrWorker();
if(liveScanSession!==session)return;
var result=await worker.recognize(canvas),text=result.data&&result.data.text||'';
session.lastText=text;
if(status)status.innerHTML='<span class="scan-dot"></span> Frame analyzed at '+new Date().toLocaleTimeString()+' · compare it with the matches below';
renderLiveMatches(text);
}catch(e){
  if(stage)stage.classList.remove('is-scanning');
if(readout)readout.textContent='SCAN ERROR';
if(status)status.textContent='Could not analyze this frame: '+(e.message||'OCR failed. Reload the page and try again.');
}
    finally{
  session.busy=false;
if(capture)capture.disabled=false;
}
  }
  async function startLiveScan() {
  if(!navigator.mediaDevices||!navigator.mediaDevices.getDisplayMedia){
  toast('This browser does not support live screen sharing. Try a current version of Safari, Chrome, or Edge.','error');
return;
}
if(!window.isSecureContext){
  toast('Live scan needs a secure browser context. Open the app in a current browser.','error');
return;
}
var start=$('#live-scan-start'),status=$('#live-scan-status');
try{
  var streamPromise=navigator.mediaDevices.getDisplayMedia({
  video:true,audio:false});
if(start){
  start.disabled=true;
start.textContent='Waiting for screen selection…';
}
var stream=await streamPromise;
if(!$('#live-scan-status')){
  stream.getTracks().forEach(function(track){
  track.stop();
});
return;
}
var video=document.createElement('video');
video.muted=true;
video.playsInline=true;
video.srcObject=stream;
var session={
  stream:stream,video:video,timer:null,busy:false,lastText:''};
liveScanSession=session;
await video.play();
stream.getVideoTracks()[0].addEventListener('ended',function(){
  if(liveScanSession===session)stopLiveScan(true);
});
if(start)start.classList.add('hidden');
var stop=$('#live-scan-stop'),capture=$('#live-scan-capture');
if(stop)stop.classList.remove('hidden');
if(capture){
  capture.disabled=false;
capture.classList.remove('hidden');
}
if(status)status.innerHTML='<span class="scan-dot"></span> Mirror shared locally · capture whenever you are ready';
}catch(e){
  if(liveScanSession)stopLiveScan(false);
if(start){
  start.disabled=false;
start.classList.remove('hidden');
start.textContent='Share mirror window';
}
if(status)status.textContent=e.name==='NotAllowedError'?'Screen sharing was cancelled. Select your phone mirror window to try again.':'Could not start screen sharing: '+(e.message||e.name||'unknown error');
}
  }
function similarity(a,b) {
  a=norm(a);
b=norm(b);
if(!a||!b)return 0;
if(a===b)return 1;
if(a.indexOf(b)>=0||b.indexOf(a)>=0)return .92;
var prev=Array.from({
  length:b.length+1},function(_,i){
  return i;
});
for(var i=1;
i<=a.length;
i++){
  var cur=[i];
for(var j=1;
j<=b.length;
j++)cur[j]=Math.min(cur[j-1]+1,prev[j]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));
prev=cur;
}
    return 1-prev[b.length]/Math.max(a.length,b.length);
}
function matchRecord(raw) {
  var id=String(raw.id||raw.cardId||raw.card_id||raw.cardID||raw.card_id_num||'');
if(id){
  var byId=state.catalog.find(function(c){
  return String(c.id)===id;
})||state.box.find(function(c){
  return String(c.id)===id;
});
if(byId)return byId;
}
var terms=[raw.name,raw.title,raw.subtitle,raw.characterName,raw.cardName].filter(Boolean);
var best=null, score=0;
state.catalog.forEach(function(c){
  var s=0;
terms.forEach(function(t){
  s=Math.max(s,similarity(t,c.name),similarity(t,c.title),similarity(t,c.name+' '+c.title));
});
if(s>score){
  score=s;
best=c;
}
    });
return score>=.83?best:null;
}
function csvRows(text) {
  var rows=[], row=[], cell='', quote=false;
for(var i=0;
i<text.length;
i++){
  var ch=text[i],next=text[i+1];
if(ch==='"'&&quote&&next==='"'){
  cell+='"';i++;}else if(ch==='"')quote=!quote;
else if(ch===','&&!quote){
  row.push(cell);
cell='';
}
else if((ch==='\n'||ch==='\r')&&!quote){
  if(ch==='\r'&&next==='\n')i++;
row.push(cell);
if(row.some(function(x){
  return x.trim();
}))rows.push(row);
row=[];
cell='';
}
else cell+=ch;
}
    row.push(cell);
if(row.some(function(x){
  return x.trim();
}))rows.push(row);
if(!rows.length)return [];
var keys=rows.shift().map(function(x){
  return norm(x).replace(/\s/g,'');
});
return rows.map(function(r){
  var o={};
keys.forEach(function(k,j){
  o[k]=r[j]||'';
});
return o;
});
}
function importRecords(data) {
  var arr=Array.isArray(data)?data:(data.cards||data.box||data.units||data.characters||data.library||data.myLibrary||data.records||[]);
if(!Array.isArray(arr))throw new Error('Could not find a card list. Expected an array or a cards/box/units field.');
var added=0, extras=0, unmatched=[], partial=0, isBackup=Boolean(data&&!Array.isArray(data)&&data.format==='senzu-ledger');
if(isBackup){
  arr.forEach(function(raw){
  var c=typed(raw),idx=state.box.findIndex(function(x){
  return String(x.id)===String(c.id);
});
if(idx>=0)state.box[idx]=c;
else state.box.push(c);
added++;
});
if(Array.isArray(data.team)){
  state.team=data.team.slice(0,6).map(function(x){
  return x?String(x):null;
});
while(state.team.length<6)state.team.push(null);
}
if(data.teamName)state.teamName=data.teamName;
state.friend=data.friend||null;
if(Array.isArray(data.savedTeams))state.savedTeams=data.savedTeams;
if(data.resources&&typeof data.resources==='object')state.resources=data.resources;
save();
renderBox();
renderTeam();
renderTraining();
return {
  added:added,extras:0,unmatched:[]};
}
    arr.forEach(function(raw){
  if(typeof raw==='string'||typeof raw==='number')raw={
  id:String(raw)};
if(!raw||typeof raw!=='object')return;
var csvMap={'cardid':'id','card_id':'id','cardname':'name','charactername':'name','character':'name','subtitle':'subtitle','cardtitle':'title','title':'title','level':'level','currentlevel':'level','sa':'sa','salevel':'sa','superattacklevel':'sa','type':'type','rarity':'rarity','copies':'copies','potential':'potential','linklevel':'linkLevel'};
var normed={};
Object.keys(raw).forEach(function(k){
  var nk=norm(k).replace(/\s/g,'');
normed[csvMap[nk]||nk]=raw[k];
});
var match=matchRecord(normed);
if(match){
  var own=ownedById(match.id);
if(own){
  own.copies=Number(own.copies||1)+Number(normed.copies||1);
extras++;
}
else{
  var c=typed(Object.assign({},match,normed,{
  id:match.id,name:match.name,title:match.title}));
c.level=Number(normed.level||c.level);
c.sa=Number(normed.sa||c.sa);
c.copies=Number(normed.copies||1);
state.box.push(c);
added++;
}
      }
else {
  var label=String(normed.name||normed.title||normed.subtitle||normed.id||'Unknown card');
if(normed.id||normed.name||normed.title||normed.subtitle){
  var stub=typed(normed),owned=ownedById(stub.id);
if(owned){
  owned.copies=Number(owned.copies||1)+Number(normed.copies||1);
extras++;
}
else{
  stub.level=Number(normed.level||stub.level);
stub.sa=Number(normed.sa||stub.sa);
stub.copies=Number(normed.copies||1);
state.box.push(stub);
added++;
}
          unmatched.push(label);
partial++;
}
else unmatched.push(label);
}
    });
save();
renderBox();
renderTeam();
renderTraining();
return {
  added:added,extras:extras,unmatched:unmatched,partial:partial};
}
function openImport() {
  showModal('Bring in your box','IMPORT / REVIEW', '<div class="import-drop" id="import-drop"><div><span>⇧</span><b>Drop a JSON or CSV backup here</b><small>or choose a file from this device</small><div style="margin-top:11px"><label class="btn btn-quiet file-picker-label" for="import-file">Choose file</label></div></div></div><div class="import-options"><div class="import-option"><b>Screenshot OCR + icon scan</b><p>Reads names when visible. If text cannot identify cards, it compares card tiles against images indexed from DOKKAN.FYI. On the FYI list, choose “Index visible cards”;shift-click an individual + to index only one.</p><label class="text-btn file-picker-label" for="image-file">Choose screenshots ↗</label></div></div><div class="import-note"><b>Privacy:</b> Screenshots are processed locally. Icon scan needs FYI references first and asks you to confirm matches before adding cards.</div><div id="import-preview"></div><div class="modal-actions"><button class="btn btn-quiet" data-close>Cancel</button><button class="btn btn-primary" id="confirm-import" disabled>Import matched cards</button></div>');
var scanPanel=document.createElement('section');
scanPanel.className='live-scan-panel';
scanPanel.innerHTML='<div class="live-scan-heading"><div><span class="section-kicker">LIVE SCREEN ANALYZER</span><b>Scan the mirrored game</b><p>Share a phone mirror window;Senzu checks frames every few seconds for visible character names and progress text. Load the card catalog first for the best matches.</p></div><span class="live-scan-badge">LOCAL OCR</span></div><div class="live-scan-controls"><button class="text-btn" id="live-scan-start">Share mirror window</button><button class="text-btn hidden" id="live-scan-stop">Stop live scan</button><span id="live-scan-status">Waiting for screen selection. Choose your phone mirror window in the browser prompt.</span></div><div id="live-scan-results"></div>';
scanPanel.querySelector('.live-scan-heading p').textContent='Share the MirrorSim or Senzu Android Mirror window, then click Capture & Scan when you are ready. Load the card catalog first for the best matches.';
$('#import-preview').before(scanPanel);
var captureButton=document.createElement('button');
captureButton.type='button';
captureButton.id='live-scan-capture';
captureButton.className='text-btn hidden';
captureButton.textContent='Capture & Scan Now';
$('#live-scan-stop').after(captureButton);
captureButton.onclick=function(){
  if(liveScanSession)scanLiveFrame(liveScanSession);
};
var stage=document.createElement('div');
stage.id='live-scan-stage';
stage.className='live-scan-stage hidden';
stage.innerHTML='<canvas id="live-scan-preview" aria-label="Captured MirrorSim frame preview"></canvas><div class="scouter-overlay"><i class="scouter-corner top-left"></i><i class="scouter-corner top-right"></i><i class="scouter-corner bottom-left"></i><i class="scouter-corner bottom-right"></i><div class="scouter-reticle"><span class="scouter-sweep"></span><b>✦</b></div><div class="scouter-readout" id="scouter-readout">SCOUTER STANDBY</div><div class="scouter-bars"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div></div>';
$('#live-scan-results').before(stage);
var privacy=$('.import-note');
if(privacy)privacy.innerHTML='<b>Privacy:</b> The browser asks before opening a screenshot. OCR and image matching run in this browser;screenshots are not uploaded.';
var file=$('#import-file'), images=$('#image-file');
$('#live-scan-start').onclick=startLiveScan;
$('#live-scan-stop').onclick=function(){
  stopLiveScan(true);
};
$('#import-drop').addEventListener('dragover',function(e){
  e.preventDefault();
this.classList.add('drag');
});
$('#import-drop').addEventListener('dragleave',function(){
  this.classList.remove('drag');
});
$('#import-drop').addEventListener('drop',function(e){
  e.preventDefault();
this.classList.remove('drag');
var f=e.dataTransfer.files[0];
if(f)readImportFile(f);
});
file.onchange=function(){
  if(this.files[0])readImportFile(this.files[0]);
this.value='';
};
images.onchange=function(){
  if(this.files.length)ocrImages(Array.from(this.files));
this.value='';
};
$('#confirm-import').onclick=function(){
  if(!importPreview)return;
if(Array.isArray(importPreview.visual)){
  var selected=$$('#import-preview input[data-visual-id]:checked').map(function(x){
  return x.dataset.visualId;
}),added=0,already=0;
selected.forEach(function(id){
  var found=importPreview.visual.find(function(m){
  return String(m.card.id)===String(id);
});
if(!found)return;
var own=ownedById(id);
if(own){
  already++;
return;
}
var c=typed(found.card);
c.level=1;
c.sa=1;
c.targetSA=c.maxSALevel;
state.box.push(c);
added++;
});
save();
renderBox();
renderTeam();
renderTraining();
closeModal();
toast(added+' visual match'+(added===1?'':'es')+' added'+(already?' · '+already+' already in your box':'')+'.','ok');
importPreview=null;
return;
}
      try{
  var result=importRecords(importPreview.data);
closeModal();
toast(result.added+' cards imported'+(result.extras?', '+result.extras+' extra copies added':'')+(result.partial?' · '+result.partial+' need kit enrichment':'')+'.','ok');
if(result.unmatched.length)showUnmatched(result.unmatched);
}
      catch(e){
  toast(e.message,'error');
}
      importPreview=null;
};
}
  async function readImportFile(file) {
  try {
  var text=await file.text(), data;
if(file.name.toLowerCase().endsWith('.csv')||file.name.toLowerCase().endsWith('.txt'))data=csvRows(text);
else data=JSON.parse(text);
var arr=Array.isArray(data)?data:(data.cards||data.box||data.units||data.characters||data.library||data.myLibrary||data.records||[]);
if(!Array.isArray(arr))throw new Error('This file does not contain a card array.');
var matches=0,identified=0;
arr.forEach(function(x){
  var raw=typeof x==='object'?x:{
  id:String(x)};
if(matchRecord(raw))matches++;
if(raw.id||raw.cardId||raw.card_id||raw.cardID||raw.name||raw.title||raw.subtitle)identified++;
});
importPreview={
  data:data};
$('#import-preview').innerHTML='<div class="import-preview">'+esc(file.name)+' · '+arr.length+' rows · '+matches+' catalog matches'+(identified>matches?' · '+(identified-matches)+' will be added as partial records':'')+(state.catalog.length?'':' · load catalog first for automatic card matching')+'</div>';
$('#confirm-import').disabled=arr.length===0;
$('#confirm-import').textContent='Import '+identified+' identified cards';
} catch(e) {
  toast('Could not read this backup: '+e.message,'error');
}
  }
function showUnmatched(items) {
  showModal('A few cards need kit data','IMPORT REPORT', '<p class="lede">These cards were added to your box, but did not match the current catalog. Their imported names and IDs are saved;open each card to edit it or load a fuller card record later.</p><div class="import-preview">'+items.slice(0,50).map(esc).join('\n')+(items.length>50?'\n… and '+(items.length-50)+' more':'')+'</div><div class="modal-actions"><button class="btn btn-primary" data-close>Done</button></div>');
$('[data-close]').onclick=closeModal;
}
function imageHash(img, sx, sy, sw, sh, canvas, ctx) {
  ctx.clearRect(0,0,9,8);
ctx.drawImage(img,sx,sy,sw,sh,0,0,9,8);
var data=ctx.getImageData(0,0,9,8).data, bits='';
for(var y=0;
y<8;
y++)for(var x=0;
x<8;
x++){
  var a=(y*9+x)*4,b=a+4,ga=data[a]*.299+data[a+1]*.587+data[a+2]*.114,gb=data[b]*.299+data[b+1]*.587+data[b+2]*.114;
bits+=ga>gb?'1':'0';
}
var hex='';
for(var i=0;
i<bits.length;
i+=4)hex+=parseInt(bits.slice(i,i+4),2).toString(16);
return hex;
}
var hashCache={};
function hashDistance(a,b){
  var d=0;
for(var i=0;
i<16;
i++){
  var n=parseInt(a[i],16)^parseInt(b[i],16);
d+=((n&1)+((n>>1)&1)+((n>>2)&1)+((n>>3)&1));
}return d;
}
function loadImage(src){
  return new Promise(function(resolve,reject){
  var im=new Image();
im.onload=function(){
  resolve(im);
};
im.onerror=function(){
  reject(new Error('Could not load a reference image.'));
};
im.src=src;
});
}
  async function visualImageMatches(file){
  var refs=Object.keys(visualRefs).map(function(id){
  return visualRefs[id];
}).filter(function(r){
  return r&&r.image&&r.card;
});
if(!refs.length)return [];
var screen=await loadImage(URL.createObjectURL(file)),scale=Math.min(1,480/screen.naturalWidth),sw=screen.naturalWidth*scale,sh=screen.naturalHeight*scale;
var scan=document.createElement('canvas');
scan.width=Math.round(sw);
scan.height=Math.round(sh);
scan.getContext('2d').drawImage(screen,0,0,scan.width,scan.height);
var work=document.createElement('canvas');
work.width=9;
work.height=8;
var ctx=work.getContext('2d',{
  willReadFrequently:true}),prepared=[];
for(var i=0;
i<refs.length;
i++){
  var ref=refs[i],id=String(ref.card.id),hash=hashCache[id];
if(!hash){
  try{
  var ri=await loadImage(ref.image);
hash=imageHash(ri,0,0,ri.naturalWidth,ri.naturalHeight,work,ctx);
hashCache[id]=hash;
}catch(_){
  continue;
}}
      prepared.push({
  ref:ref,hash:hash});
}
var bestById={}, ratios=[.72,.9,1.08], widths=[.105,.135,.17,.21];
for(var wi=0;
wi<widths.length;
wi++)for(var ri=0;
ri<ratios.length;
ri++){
  var w=Math.max(34,Math.round(scan.width*widths[wi])),h=Math.max(34,Math.round(w/ratios[ri]));
if(w>scan.width||h>scan.height)continue;
var step=Math.max(12,Math.round(w*.42));
for(var y=0;
y<=scan.height-h;
y+=step)for(var x=0;
x<=scan.width-w;
x+=step){
  var cropHash=imageHash(scan,x+w*.08,y+h*.08,w*.84,h*.84,work,ctx);
for(var k=0;
k<prepared.length;
k++){
  var dist=hashDistance(cropHash,prepared[k].hash),score=1-dist/64,key=String(prepared[k].ref.card.id);
if(score>=(bestById[key]?.score||0)&&score>=.66)bestById[key]={
  card:prepared[k].ref.card,score:score};
}
      }
    }
    URL.revokeObjectURL(screen.src);
return Object.keys(bestById).map(function(k){
  return bestById[k];
}).sort(function(a,b){
  return b.score-a.score;
}).slice(0,20);
}
function renderVisualImport(matches,ocrText,ocrLineCount){
  var root=$('#import-preview');
if(!matches.length){
  root.innerHTML='<div class="import-preview">'+(ocrLineCount?'OCR read '+ocrLineCount+' text lines. ':'')+'No icon match was strong enough. For image matching, Shift+click the orange + on DOKKAN.FYI cards first to build the reference set;crop a single card tile if a full box image has too many UI overlays.</div>';
importPreview=null;
$('#confirm-import').disabled=true;
$('#confirm-import').textContent='No matches to import';
return;
}
    importPreview={
  visual:matches};
root.innerHTML='<div class="import-preview">Found '+matches.length+' possible text or image match(es). Review each suggestion;image scores are approximate.</div>'+matches.map(function(m){
  return '<label class="live-scan-row"><input type="checkbox" data-visual-id="'+esc(m.card.id)+'"><span class="scout-card-art">'+art(m.card,'scout-thumb')+'</span><span><b>'+esc(m.card.name)+'</b><small>'+esc(m.card.title||'')+' · '+Math.round(m.score*100)+'% '+esc(m.method||'image')+' match'+(ownedById(m.card.id)?' · already in box':'')+'</small></span><i>REVIEW</i></label>';
}).join('');
$$('#import-preview input[data-visual-id]').forEach(function(input){
  input.onchange=function(){
  var b=$('#confirm-import');
b.disabled=!$$('#import-preview input[data-visual-id]:checked').length;
};
});
$('#confirm-import').disabled=true;
$('#confirm-import').textContent='Add selected visual matches';
}
  async function ocrImages(files) {
  $('#import-preview').innerHTML='<div class="import-preview">Scanning '+files.length+' screenshot(s) for text and card artwork…</div>';
var text='',ocrError='';
try {
  if(!window.Tesseract)await new Promise(function(resolve,reject){
  var s=document.createElement('script');
s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
s.onload=resolve;
s.onerror=reject;
document.head.appendChild(s);
});
var worker=await getOcrWorker();
for(var i=0;
i<files.length;
i++){
  var result=await worker.recognize(files[i]);
text+='\n'+(result.data&&result.data.text||'');
}
    } catch(e){
  ocrError=e.message||'OCR engine unavailable';
}
    try {
  var lines=text.split(/\n/).map(function(x){
  return x.trim();
}).filter(function(x){
  return x.length>2;
});
var found=[];
lines.forEach(function(line){
  var best=null,score=0;
state.catalog.forEach(function(c){
  var s=Math.max(similarity(line,c.name),similarity(line,c.title));
if(s>score){
  score=s;
best=c;
}});
if(best&&score>=.76&&!found.some(function(x){
  return String(x.id)===String(best.id);
}))found.push(best);
});
var visual=[];
for(var fi=0;
fi<Math.min(files.length,3);
fi++)visual=visual.concat(await visualImageMatches(files[fi]));
var unique={};
found.forEach(function(c){
  unique[String(c.id)]={
  card:c,score:.9,method:'OCR'};
});
visual.forEach(function(m){
  var id=String(m.card.id);
if(!unique[id]||unique[id].score<m.score)unique[id]=Object.assign({
  method:'image'},m);
});
renderVisualImport(Object.keys(unique).map(function(id){
  return unique[id];
}).sort(function(a,b){
  return b.score-a.score;
}).slice(0,20),text,lines.length);
if(ocrError)toast('OCR unavailable;used the local image-reference scan.','error');
} catch(e){
  toast('Screenshot scan failed: '+e.message,'error');
$('#import-preview').textContent='Scan failed: '+e.message;
}
  }
function buildPortableSeed(mode, includeCatalog) {
  var useBox = mode === 'box';
  var cleanCard = function (c) {
    if (!c || typeof c !== 'object') return c;
    var copy = Object.assign({}, c);
    delete copy._selectedArtIdx;
    delete copy._selectedEzaTier;
    delete copy._fetchingStageIds;
    delete copy._failedStageIds;
    delete copy._mdFetched;
    delete copy._ownedExplicit;
    return copy;
  };
  var catalogList = includeCatalog && Array.isArray(state.catalog) ? state.catalog.map(cleanCard) : [];
  var payload = {
    exportId: (useBox ? 'box-' : 'clean-') + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    mode: useBox ? 'box' : 'clean',
    exportedAt: new Date().toISOString(),
    seededCatalog: catalogList
  };
  if (useBox) {
    payload.seededBoxState = {
      box: Array.isArray(state.box) ? state.box.map(cleanCard) : [],
      team: Array.isArray(state.team) ? state.team.slice(0, 6) : [null, null, null, null, null, null],
      friend: state.friend || null,
      subLeader: state.subLeader || null,
      teamMode: state.teamMode === 'clash' ? 'clash' : 'standard',
      supportMemory: state.supportMemory || null,
      teamName: state.teamName || 'Shared team',
      savedTeams: Array.isArray(state.savedTeams) ? state.savedTeams.slice() : [],
      resources: state.resources ? Object.assign({}, state.resources) : {}
    };
  }
  return payload;
}

function escapePortableTag(code, tagName) {
  return String(code || '').replace(new RegExp('</(' + tagName + ')', 'gi'), '<\\/$1');
}

function inlineClientCssAssets(cssText, assets) {
  if (!cssText || !assets) return String(cssText || '');
  return String(cssText).replace(/url\(\s*["']?([^"')]+)["']?\s*\)/gi, function (full, rawRef) {
    var clean = String(rawRef || '').replace(/^(\.\.\/|\.\/|\/)+/, '');
    return Object.prototype.hasOwnProperty.call(assets, clean) ? 'url("' + assets[clean] + '")' : full;
  });
}

function assembleClientPortableHtml(manifest, seed) {
  var assetsMap = manifest.assets || {};
  var safeCss = escapePortableTag(inlineClientCssAssets(manifest.cssText || '', assetsMap), 'style');
  var safeAssets = escapePortableTag(JSON.stringify(assetsMap), 'script');
  var safeSeed = escapePortableTag(JSON.stringify(seed || { mode: 'clean', seededCatalog: [] }), 'script');
  var safeJs = escapePortableTag(manifest.jsText || '', 'script');
  var bodyHtml = manifest.bodyHtml || '';
  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    manifest.headMetaHtml || '<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Senzu Ledger</title>',
    '<style id="senzu-portable-styles">',
    safeCss,
    '</style>',
    '</head>',
    '<body>',
    bodyHtml,
    '<template id="senzu-portable-shell">' + bodyHtml + '</template>',
    '<script id="senzu-portable-assets">window.__SENZU_PORTABLE_ASSETS__=' + safeAssets + ';</script>',
    '<script id="senzu-portable-seed" type="application/json">' + safeSeed + '</script>',
    '<script id="senzu-portable-app">',
    safeJs,
    '</script>',
    '</body>',
    '</html>',
    ''
  ].join('\n');
}

async function fetchAsDataUrl(url) {
  var res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error('Asset fetch failed: ' + url);
  var blob = await res.blob();
  return await new Promise(function (resolve, reject) {
    var reader = new FileReader();
    reader.onload = function () { resolve(String(reader.result || '')); };
    reader.onerror = function () { reject(new Error('Failed to encode asset: ' + url)); };
    reader.readAsDataURL(blob);
  });
}

async function collectClientPortableManifest() {
  var styleEl = typeof document !== 'undefined' ? $('#senzu-portable-styles') : null;
  var appEl = typeof document !== 'undefined' ? $('#senzu-portable-app') : null;
  var shellEl = typeof document !== 'undefined' ? $('#senzu-portable-shell') : null;
  if (styleEl && appEl && shellEl) {
    var headClone = document.head ? document.head.cloneNode(true) : null;
    if (headClone) {
      var oldStyle = headClone.querySelector('#senzu-portable-styles');
      if (oldStyle) oldStyle.remove();
    }
    return {
      headMetaHtml: headClone ? headClone.innerHTML : '<meta charset="utf-8"><title>Senzu Ledger</title>',
      bodyHtml: shellEl.innerHTML,
      cssText: styleEl.textContent || '',
      jsText: appEl.textContent || '',
      assets: Object.assign({}, (typeof window !== 'undefined' && window.__SENZU_PORTABLE_ASSETS__) || {})
    };
  }

  if (typeof window !== 'undefined' && window.location && /^https?:$/i.test(window.location.protocol)) {
    try {
      var res = await fetch('/api/portable-manifest', { cache: 'no-store' });
      if (res.ok) {
        var json = await res.json();
        if (json && json.jsText && json.bodyHtml) return json;
      }
    } catch (_) {}
  }

  var cssLinks = $$('link[rel="stylesheet"]').map(function (l) { return l.getAttribute('href'); }).filter(Boolean);
  var cssChunks = await Promise.all(cssLinks.map(function (href) {
    return fetch(href, { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).catch(function () { return ''; });
  }));
  var jsText = await fetch('js/senzu-ledger.bundle.js', { cache: 'no-store' }).then(function (r) {
    if (!r.ok) throw new Error('Could not load app bundle for portable export.');
    return r.text();
  });

  var assetPaths = [];
  if (typeof CURSOR_SKINS === 'object') {
    Object.keys(CURSOR_SKINS).forEach(function (k) {
      if (CURSOR_SKINS[k]) assetPaths.push(CURSOR_SKINS[k]);
    });
  }
  if (typeof DOKKAN_STATUS_ICONS === 'object') {
    Object.keys(DOKKAN_STATUS_ICONS).forEach(function (k) {
      if (DOKKAN_STATUS_ICONS[k] && DOKKAN_STATUS_ICONS[k].icon) assetPaths.push(DOKKAN_STATUS_ICONS[k].icon);
    });
  }
  ['assets/dokkan-icons/badge-once.png', 'assets/dokkan-icons/badge-forever.png', 'assets/dokkan-icons/arrow-up-green.png', 'assets/dokkan-icons/arrow-down-yellow.png'].forEach(function (p) {
    if (assetPaths.indexOf(p) < 0) assetPaths.push(p);
  });

  var assets = {};
  await Promise.all(assetPaths.map(function (rel) {
    return fetchAsDataUrl(rel).then(function (dataUrl) {
      assets[rel] = dataUrl;
    }).catch(function () {});
  }));

  var headTmp = document.head.cloneNode(true);
  Array.prototype.slice.call(headTmp.querySelectorAll('link[rel="stylesheet"],script[src*="@vite"]')).forEach(function (el) { el.remove(); });
  var bodyTmp = document.body.cloneNode(true);
  Array.prototype.slice.call(bodyTmp.querySelectorAll('script')).forEach(function (el) { el.remove(); });
  var mRoot = bodyTmp.querySelector('#modal-root'); if (mRoot) mRoot.innerHTML = '';
  var tStack = bodyTmp.querySelector('#toast-stack'); if (tStack) tStack.innerHTML = '';
  var cGrid = bodyTmp.querySelector('#card-grid'); if (cGrid) cGrid.innerHTML = '';

  return {
    headMetaHtml: headTmp.innerHTML,
    bodyHtml: bodyTmp.innerHTML,
    cssText: cssChunks.filter(Boolean).join('\n\n'),
    jsText: jsText,
    assets: assets
  };
}

function openExport() {
  var portableMode = 'clean';
  var html = '<p class="lede">Save a backup of your box or generate a self-contained portable file anyone can open in a browser.</p>' +
    '<div class="import-options">' +
      '<div class="import-option"><b>JSON backup</b><p>Best for restoring your box, teams, and materials.</p><button class="text-btn" id="export-json">Download JSON backup ↘</button></div>' +
      '<div class="import-option"><b>CSV box list</b><p>Easy to inspect or edit in a spreadsheet.</p><button class="text-btn" id="export-csv">Download CSV ↘</button></div>' +
    '</div>' +
    '<div class="portable-share-panel">' +
      '<div class="portable-share-head"><div><span class="section-kicker">SINGLE-FILE SHAREABLE APP</span><h3>Export Portable HTML App</h3></div><span id="portable-summary-meta" class="portable-summary-meta"></span></div>' +
      '<p class="portable-share-desc">Bundles the live Senzu Ledger app, icons, and styles into one standalone <code>.html</code> file that stays synced with your latest updates.</p>' +
      '<div class="portable-controls-row">' +
        '<div class="portable-mode-group" role="group" aria-label="Included personal data">' +
          '<button type="button" class="filter-chip active" data-portable-mode="clean" aria-pressed="true">Clean App (for friends)</button>' +
          '<button type="button" class="filter-chip" data-portable-mode="box" aria-pressed="false">Include My Box &amp; Teams</button>' +
        '</div>' +
        '<label class="portable-catalog-check"><input type="checkbox" id="portable-bundle-catalog" checked> <span>Bundle Offline Card Catalog</span></label>' +
      '</div>' +
      '<div class="portable-actions-row">' +
        '<button type="button" class="btn btn-primary" id="export-portable-html">Download Portable App (.html)</button>' +
        '<button type="button" class="btn btn-quiet" id="portable-load-catalog" hidden>Load catalog first</button>' +
        '<span class="portable-exe-hint">Windows EXE: run <code>ai_studio_code.ps1</code> on a project ZIP to build <code>Senzu-Ledger-Shareable.exe</code>.</span>' +
      '</div>' +
    '</div>' +
    '<div class="import-note">' + state.box.length + ' card' + (state.box.length === 1 ? '' : 's') + ' · ' + state.savedTeams.length + ' saved team' + (state.savedTeams.length === 1 ? '' : 's') + ' · ' + state.catalog.length + ' catalog card' + (state.catalog.length === 1 ? '' : 's') + ' loaded locally.</div>';

  showModal('Backup & Share App', 'EXPORT / PORTABLE APP', html, true);

  function updatePortableSummary() {
    var includeCat = Boolean($('#portable-bundle-catalog') && $('#portable-bundle-catalog').checked);
    var catCount = includeCat ? state.catalog.length : 0;
    var boxCount = portableMode === 'box' ? state.box.length : 0;
    var metaEl = $('#portable-summary-meta');
    if (metaEl) {
      metaEl.textContent = (portableMode === 'box' ? 'Box + teams included (' + boxCount + ' cards)' : 'Clean empty roster') + ' · ' + catCount.toLocaleString() + ' catalog cards';
    }
    var loadBtn = $('#portable-load-catalog');
    if (loadBtn) loadBtn.hidden = !(includeCat && state.catalog.length === 0);
  }

  $$('[data-portable-mode]').forEach(function (btn) {
    btn.onclick = function () {
      portableMode = btn.dataset.portableMode === 'box' ? 'box' : 'clean';
      $$('[data-portable-mode]').forEach(function (b) {
        var on = b === btn;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      updatePortableSummary();
    };
  });

  if ($('#portable-bundle-catalog')) {
    $('#portable-bundle-catalog').onchange = updatePortableSummary;
  }

  if ($('#portable-load-catalog')) {
    $('#portable-load-catalog').onclick = async function () {
      this.disabled = true;
      this.textContent = 'Loading catalog…';
      await loadCatalog(false);
      this.disabled = false;
      this.textContent = 'Load catalog first';
      updatePortableSummary();
    };
  }

  $('#export-portable-html').onclick = async function () {
    var btn = this;
    var includeCat = Boolean($('#portable-bundle-catalog') && $('#portable-bundle-catalog').checked);
    btn.disabled = true;
    btn.textContent = 'Packaging app…';
    try {
      var manifest = await collectClientPortableManifest();
      var seed = buildPortableSeed(portableMode, includeCat);
      var outHtml = assembleClientPortableHtml(manifest, seed);
      var fileName = portableMode === 'box' ? 'Senzu-Ledger-With-Box.html' : 'Senzu-Ledger-Portable.html';
      download(fileName, outHtml, 'text/html;charset=utf-8');
      toast('Exported ' + fileName + ' (' + Math.round(outHtml.length / 1024) + ' KB).', 'ok');
    } catch (e) {
      toast('Portable export failed: ' + (e && e.message ? e.message : 'unknown error'), 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Download Portable App (.html)';
    }
  };

  $('#export-json').onclick = function () {
    download('senzu-ledger-backup.json', JSON.stringify({
      format: 'senzu-ledger', version: 1, exportedAt: new Date().toISOString(),
      cards: state.box, team: state.team, friend: state.friend, subLeader: state.subLeader,
      teamMode: state.teamMode || 'standard', supportMemory: state.supportMemory || null,
      teamName: state.teamName, savedTeams: state.savedTeams, resources: state.resources
    }, null, 2), 'application/json');
    toast('JSON backup downloaded.', 'ok');
  };

  $('#export-csv').onclick = function () {
    var cols = ['id', 'name', 'title', 'rarity', 'type', 'unitClass', 'level', 'maxLevel', 'sa', 'targetSA', 'copies', 'potential', 'linkLevel'];
    var rows = [cols.join(',')].concat(state.box.map(function (c) {
      return cols.map(function (k) {
        var v = k === 'sa' ? c.sa : k === 'level' ? c.level : (c[k] || '');
        return '"' + String(v).replace(/"/g, '""') + '"';
      }).join(',');
    }));
    download('senzu-ledger-box.csv', '\ufeff' + rows.join('\r\n'), 'text/csv;charset=utf-8');
    toast('CSV downloaded.', 'ok');
  };

  updatePortableSummary();
}

function download(name, content, type) {
  var a = document.createElement('a'), url = URL.createObjectURL(new Blob([content], { type: type }));
  a.href = url; a.download = name; a.click();
  setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
}

function addTeamUnit(id) {
  id = String(id);
  if (activeSlot === 'lead2') {
    if (state.teamMode === 'clash') {
      if (state.team.indexOf(id) >= 0) {
        toast('That card is already assigned to another Clash slot.');
        return;
      }
      state.subLeader = id;
    } else {
      state.friend = id;
    }
    activeSlot = null;
    save(); renderTeam(); renderBox();
    toast(state.teamMode === 'clash' ? 'Sub-Leader assigned.' : 'Friend leader assigned.', 'ok');
    return;
  }
  if (activeSlot === null || activeSlot === undefined) activeSlot = state.team.findIndex(function (x) { return !x; });
  if (activeSlot < 0) {
    toast('Your six team slots are full. Click any slot on the board to replace it.', 'error');
    return;
  }
  var existingIdx = state.team.indexOf(id);
  if (existingIdx >= 0 && existingIdx !== activeSlot) {
    toast('That card is already placed on this team.');
    return;
  }
  if (state.teamMode === 'clash' && state.subLeader && String(state.subLeader) === id) {
    toast('That card is already selected as your Clash Sub-Leader.');
    return;
  }
  state.team[activeSlot] = id;
  activeSlot = null;
  save(); renderTeam(); renderBox();
  toast('Placed in team.', 'ok');
}

function openShare() {
  var payload = {
    name: state.teamName,
    ids: state.team,
    friend: state.friend,
    subLeader: state.subLeader,
    mode: state.teamMode || 'standard',
    supportMemory: state.supportMemory || null
  };
  var url = location.href.split('?')[0] + '?team=' + encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify(payload)))));
  showModal('Share this team', 'TEAM / EXPORT', '<p class="lede">This link contains card IDs, slot order, mode, and Support Memory. It does not include your full box or progress.</p><textarea class="team-share-text" id="share-url" readonly>' + esc(url) + '</textarea><div class="modal-actions"><button class="btn btn-quiet" data-close>Close</button><button class="btn btn-primary" id="copy-share">Copy team link</button></div>');
  $('#copy-share').onclick = function () {
    navigator.clipboard.writeText($('#share-url').value).then(function () {
      toast('Team link copied.', 'ok');
    }).catch(function () {
      $('#share-url').select();
      document.execCommand('copy');
      toast('Team link copied.', 'ok');
    });
  };
}

function openFriendPicker() {
  if (typeof openSlotPickerModal === 'function') {
    openSlotPickerModal('lead2');
    return;
  }
}

function saveTeam() {
  if (!state.team.some(Boolean) && !state.friend && !state.subLeader) {
    toast('Add at least one unit before saving a team.', 'error');
    return;
  }
  var build = {
    name: (state.teamName || '').trim() || 'Untitled team',
    team: state.team.slice(),
    friend: state.friend || null,
    subLeader: state.subLeader || null,
    teamMode: state.teamMode || 'standard',
    supportMemory: state.supportMemory || null,
    savedAt: new Date().toISOString()
  };
  state.savedTeams.push(build);
  save();
  if (typeof renderSavedTeams === 'function') renderSavedTeams();
  toast('Team saved to My Teams.', 'ok');
}

// --- public/js/04a-add-and-catalog.js ---
  var fyiScanController = null, fyiScanPage = 0, fyiScanHasMore = false, fyiScanLegacySinglePage = false, fyiScanSeenIds = {};
  function stopFYIScan() {
    if (fyiScanController) {
      try { fyiScanController.abort(); } catch (_) {}
      fyiScanController = null;
    }
    if (fyiSearchStatus === 'loading' || fyiSearchStatus === 'scanning') {
      fyiSearchStatus = 'stopped';
      renderSearchResults(currentSearch);
    }
  }
  function resumeFYIScan() {
    if (!fyiScanHasMore) return;
    clearTimeout(fyiSearchTimer);
    return requestFYISearch(true);
  }
  function openAddModal() {
  stopFYIScan();
  currentSearch='';
fyiSearchResults=[];
fyiSearchStatus='idle';
fyiScanPage=0;
fyiScanHasMore=false;
fyiScanLegacySinglePage=false;
fyiScanSeenIds={};
fyiSearchType='';
fyiSearchRarity='';
showModal('Add a character','CARD CATALOG', '<div class="fyi-search-note"><span class="fyi-live-dot"></span><span><b>Search all DOKKAN.FYI characters</b><small>Progressively scans every matching page across DOKKAN.FYI and pairs Alternate Art variants automatically.</small></span></div><div class="search-modal-input"><input id="catalog-search-input" placeholder="Search by character name or title..." autocomplete="off"><button class="btn btn-quiet" id="manual-add">Add manually</button></div><div class="catalog-filter-row"><label>TYPE <select id="catalog-type-filter"><option value="">Any type</option><option>AGL</option><option>TEQ</option><option>INT</option><option>STR</option><option>PHY</option></select></label><label>RARITY <select id="catalog-rarity-filter"><option value="">Any rarity</option><option>LR</option><option>UR</option><option>SSR</option><option>SR</option><option>R</option><option>N</option></select></label><span id="fyi-search-status" class="fyi-search-status">Type at least 2 characters to scan the live database.</span><button type="button" class="btn btn-quiet fyi-stop-btn" id="fyi-stop-scan" hidden>Stop scan</button></div><div class="search-results fyi-search-results" id="catalog-results"></div><div class="modal-actions"><button class="text-btn" id="search-load-catalog">Load / refresh offline catalog</button><button class="btn btn-quiet" id="download-latest-catalog">Download latest character list</button></div>',true);
$('#catalog-search-input').focus();
$('#catalog-search-input').oninput=function(){
  currentSearch=this.value;
scheduleFYISearch();
renderSearchResults(currentSearch);
};
$('#catalog-search-input').onkeydown=function(e){
  if(e.key==='Enter'){
  clearTimeout(fyiSearchTimer);
requestFYISearch();
}};
$('#catalog-type-filter').onchange=function(){
  fyiSearchType=this.value;
scheduleFYISearch();
renderSearchResults(currentSearch);
};
$('#catalog-rarity-filter').onchange=function(){
  fyiSearchRarity=this.value;
scheduleFYISearch();
renderSearchResults(currentSearch);
};
$('#fyi-stop-scan').onclick=function(){
  if(this.dataset.action==='resume'){
    resumeFYIScan();
  }else{
    stopFYIScan();
  }
};
$('#manual-add').onclick=openManualAdd;
$('#search-load-catalog').onclick=function(){
  loadCatalog(false);
};
$('#download-latest-catalog').onclick=function(){
  loadCatalog(false,true);
};
renderSearchResults('');
}
function scheduleFYISearch() {
  clearTimeout(fyiSearchTimer);
  if (fyiScanController) {
    try { fyiScanController.abort(); } catch (_) {}
    fyiScanController = null;
  }
if(norm(currentSearch).length<2 && !fyiSearchType && !fyiSearchRarity){
  fyiSearchResults=[];
fyiSearchStatus='idle';
fyiScanPage=0;
fyiScanHasMore=false;
fyiScanLegacySinglePage=false;
fyiScanSeenIds={};
renderSearchResults(currentSearch);
return;
}
    fyiSearchStatus='loading';
fyiScanPage=0;
fyiScanHasMore=false;
fyiScanLegacySinglePage=false;
fyiScanSeenIds={};
renderSearchResults(currentSearch);
fyiSearchTimer=setTimeout(function(){ requestFYISearch(false); },220);
}
function markdownClean(value) {
  return String(value||'')
    .replace(/!\[up_[a-z]+\]\([^)]*\)/gi,' \u2191')
    .replace(/!\[down_[a-z]+\]\([^)]*\)/gi,' \u2193')
    .replace(/!\[once\]\([^)]*\)/gi,'[Once] ')
    .replace(/!\[forever\]\([^)]*\)/gi,'[Permanent] ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g,function(_,alt){
      return /^(?:up|down|once|forever|icon)[_-]?/i.test(alt)?'':alt;
    })
    .replace(/\[([^\]]+)\]\([^)]*\)/g,'$1')
    .replace(/\*\*|__|\*|~~|`/g,'')
    .replace(/\s+/g,' ')
    .trim();
}
function markdownSection(markdown,heading) {
  var md=String(markdown||'').replace(/\r\n/g,'\n');
  var re=new RegExp('^##\\s+'+heading.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\s*$','mi');
  var m=md.match(re);
  if(!m)return '';
  var from=m.index+m[0].length,next=md.slice(from).search(/^##\s+/m);
  return md.slice(from,next<0?md.length:from+next).trim();
}
function markdownSubSection(sectionBody,heading) {
  if(!sectionBody)return '';
  var re=new RegExp('^###\\s+'+heading.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\s*$','mi');
  var m=sectionBody.match(re);
  if(!m)return '';
  var from=m.index+m[0].length,rest=sectionBody.slice(from),next=rest.search(/^(?:##|###)\s+/m);
  return rest.slice(0,next<0?rest.length:next).trim();
}
function markdownPlain(value) {
  return String(value||'').replace(/\r\n/g,'\n').split('\n').map(markdownClean).filter(Boolean).join('\n');
}
function markdownList(value) {
  return String(value||'').replace(/\r\n/g,'\n').split('\n').map(function(line){
    return line.match(/^\s*-\s+(.+)$/);
  }).filter(Boolean).map(function(match){
    return markdownClean(match[1]);
  });
}
function markdownAnimations(markdown,groups) {
  var out=[],seen={};
  groups.forEach(function(group){
    var body=group[1],re=/!?\[([^\]]*)\]\((https?:\/\/[^)]+)\)|\b(https?:\/\/[^\s)]+\.(?:mp4|webm|mov|m3u8)(?:\?[^\s)]*)?)/gi,match;
    while((match=re.exec(body))){
      var url=match[2]||match[3],context=body.slice(Math.max(0,match.index-90),match.index+match[0].length+45);
      if(!/dokkan\.fyi|cdn\.dokkan\.fyi|youtube\.com|youtu\.be/i.test(url)||seen[url])continue;
      if(!/\.(mp4|webm|mov|m3u8)(\?|$)/i.test(url)&&!/animation/i.test(match[1]+' '+context))continue;
      seen[url]=1;
      out.push({
        label:group[0],url:url,kind:/\.(mp4|webm|mov|m3u8)(\?|$)/i.test(url)?'video':'link'});
    }
  });
  return out;
}
function parsePublicFYICard(id,markdown,thumbnailUrl) {
  var md=String(markdown||'').replace(/\r\n/g,'\n');
  var title=md.match(/(?:^|\n)#\s*\[([^\]]+)\]\s*([\s\S]+?)(?=\n\s*\n|\n-\s+|\n##|$)/),rt=md.match(/^- Rarity and Type:\s*(\w+)\s+(Super|Extreme)\s+(AGL|TEQ|INT|STR|PHY)/m);
  if(!title||!rt)throw new Error('DOKKAN.FYI returned an unreadable character Markdown page.');
  var parsedTitle=title[1].replace(/\s+/g,' ').trim();
  var parsedName=title[2].replace(/\s+/g,' ').trim();
  var stats=markdownSection(md,'Stats'),stat=function(name){
    var m=stats.match(new RegExp('^\\| '+name+' \\| \\d+ \\| (\\d+) \\|','m'));
    return m?Number(m[1]):'';
  };
  function matchHeadingBlock(src, pattern) {
    var m = src.match(new RegExp('^(#{2,4})\\s+.*(?:' + pattern + ').*$[\\s\\S]*?(?=^\\1\\s+|\\Z)', 'mi'));
    return m ? m[0] : '';
  }
  function splitSuperEntries(rawSupers) {
    if (!rawSupers) return { normal:'', ultra:'', unit:'', all:'' };
    var blocks = [];
    String(rawSupers).split('\n').forEach(function (line) {
      if (/^\s*-\s+\*\*/.test(line)) blocks.push(line);
      else if (blocks.length && line.trim()) blocks[blocks.length - 1] += '\n' + line;
      else if (line.trim()) blocks.push(line);
    });
    var normList = [], ultraList = [], unitList = [], allList = [];
    blocks.forEach(function (b) {
      var clean = markdownPlain(b);
      if (!clean) return;
      allList.push(clean);
      if (/\(\s*\d*\s*Ki,\s*Ultra\s*\)|ultra\s+super\s+attack/i.test(clean)) ultraList.push(clean);
      else if (/\(\s*\d*\s*Ki,\s*Unit\s*\)|unit\s+super\s+attack/i.test(clean)) unitList.push(clean);
      else normList.push(clean);
    });
    return {
      normal: normList.join('\n') || allList.join('\n'),
      ultra: ultraList.join('\n'),
      unit: unitList.join('\n'),
      all: allList.join('\n')
    };
  }
  var cdnHost = ['https:', '', 'cdn.dokkan.fyi'].join('/');
  var siteHost = ['https:', '', 'dokkan.fyi'].join('/');
  function resolveAssetUrl(u) {
    var s = String(u || '').trim();
    if (!s) return '';
    if (s.startsWith('//')) return 'https:' + s;
    if (s.startsWith('/')) return cdnHost + s;
    return s;
  }
  var leader=markdownSection(md,'Leader Skill');
  var supers=markdownSection(md,'Super Attacks');
  var passive=markdownSection(md,'Passive Skill');
  var active=markdownSection(md,'Active Skill') || markdownSection(md,'Active Skills') || matchHeadingBlock(md,'Active\\s+Skills?');
  var standby=markdownSection(md,'Standby Skill') || markdownSection(md,'Standby Skills') || matchHeadingBlock(md,'Standby\\s+Skills?');
  var finish=markdownSection(md,'Finish Effects') || markdownSection(md,'Finish Effect') || markdownSection(md,'Finish Skill') || matchHeadingBlock(md,'Finish\\s+(?:Effects?|Skills?)');
  var ezaSec=markdownSection(md,'Extreme Z-Awakening');
  var sezaSec=markdownSection(md,'Super Extreme Z-Awakening');
  var ezaLeader=markdownSubSection(ezaSec,'Leader Skill');
  var ezaSupers=markdownSubSection(ezaSec,'Super Attacks');
  var ezaPassive=markdownSubSection(ezaSec,'Passive Skill');
  var ezaActive=markdownSubSection(ezaSec,'Active Skill');
  var sezaLeader=markdownSubSection(sezaSec,'Leader Skill');
  var sezaSupers=markdownSubSection(sezaSec,'Super Attacks');
  var sezaPassive=markdownSubSection(sezaSec,'Passive Skill');
  var sezaActive=markdownSubSection(sezaSec,'Active Skill');
  var introBlock=matchHeadingBlock(passive,'Entrance\\s+Animation|Entrance\\s+Effect|Intro\\b') || matchHeadingBlock(md,'Entrance\\s+Animation|Entrance\\s+Effect|Intro\\b');
  var intro=(introBlock.match(/^#{2,4}\s+.*$/m)||[])[0]||'';

  var mdImages=Array.from(md.matchAll(/!\[([^\]]*)\]\(([^)\s]+)\)/g)).map(function(m){
    return {alt:m[1],url:resolveAssetUrl(m[2])};
  });
  var htmlImages=Array.from(md.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)).map(function(m){
    return {alt:'',url:resolveAssetUrl(m[1])};
  });
  var imageLinks=mdImages.concat(htmlImages).filter(function(x){ return /^https?:\/\//i.test(x.url); });

  var normalizedName=norm(parsedName);
  var art=imageLinks.find(function(x){
    return /_cutin\.(?:png|avif)|_thumb\.(?:png|avif)/i.test(x.url);
  }) || imageLinks.find(function(x){
    return norm(x.alt).indexOf(normalizedName)>=0 && !/cha_rare|cha_type|frame|skill|link|category/i.test(x.alt + ' ' + x.url);
  }) || imageLinks.find(function(x){
    return !/cha_rare|cha_type|frame|skill|link|category|icon-|passive_skill_dialog/i.test(x.alt + ' ' + x.url);
  });

  var baseSa = splitSuperEntries(supers);
  var ezaSa = splitSuperEntries(ezaSupers);
  var sezaSa = splitSuperEntries(sezaSupers);
  var passiveText=markdownPlain(passive),ezaPassiveText=markdownPlain(ezaPassive),sezaPassiveText=markdownPlain(sezaPassive),activeText=markdownPlain(active),ezaActiveText=markdownPlain(ezaActive),sezaActiveText=markdownPlain(sezaActive),standbyText=markdownPlain(standby),finishText=markdownPlain(finish);
  var fullKitText=[passiveText,ezaPassiveText,sezaPassiveText,activeText,ezaActiveText,sezaActiveText,standbyText,finishText,baseSa.all,ezaSa.all,sezaSa.all].join('\n');

  var introText=introBlock ? (markdownPlain(introBlock.replace(/^#{2,4}\s+.*$/m,'')) || markdownPlain(intro)) : '';
  if (!introText && /activates?\s+the\s+entrance\s+animation|entrance\s+animation|upon\s+the\s+character'?s\s+entr(?:y|ance)/i.test(passiveText + '\n' + ezaPassiveText + '\n' + sezaPassiveText)) {
    var introSentence = (passiveText + '\n' + ezaPassiveText + '\n' + sezaPassiveText).match(/[^.\n]*(?:entrance\s+animation|upon\s+the\s+character'?s\s+entr(?:y|ance))[^.\n]*/i);
    introText = introSentence ? introSentence[0].trim() : 'Entrance Animation';
  }
  var cleanActive = activeText.replace(/^Condition:.*$/mi,'').trim();
  if (!cleanActive && /\bactive\s+skill\b/i.test(fullKitText)) {
    cleanActive = 'Active Skill';
  }
  var cleanStandby = standbyText.replace(/^Condition:.*$/mi,'').trim();
  if (!cleanStandby && /\bstandby\s+skill\b|enters?\s+standby/i.test(fullKitText)) {
    cleanStandby = 'Standby Skill';
  }
  var cleanFinish = finishText.replace(/^Condition:.*$/mi,'').trim();
  if (!cleanFinish && /\bfinish\s+(?:effects?|skill)\b/i.test(standbyText + '\n' + md)) {
    cleanFinish = 'Finish Skill';
  }
  var domainMatch = (activeText + '\n' + ezaActiveText + '\n' + sezaActiveText + '\n' + passiveText + '\n' + ezaPassiveText + '\n' + sezaPassiveText).match(/[^\n]*(?:creates?\s+(?:the\s+)?domain|domain\s+effect)[^\n]*/i);
  var revivalMatch = (passiveText + '\n' + ezaPassiveText + '\n' + sezaPassiveText + '\n' + activeText).match(/[^\n]*(?:revival\s+skill|revives?\s+with)[^\n]*/i);

  var awkSection = markdownSection(md, 'Awakening Path');
  var awakeningPath = [];
  if (awkSection) {
    var rawSteps = [];
    var seenStepAsset = {};
    awkSection.split('\n').forEach(function (line) {
      var linkPair = line.match(/\[(?:\\\[([\s\S]*?)\\\]|\[([^\]]*?)\])\s*([^\]]+?)\]\(https?:\/\/[^)]*\/characters\/(\d+)/i);
      if (linkPair) {
        var stepIdRaw = linkPair[4];
        var aid = typeof cardAssetId === 'function' ? cardAssetId(stepIdRaw) : String(stepIdRaw).replace(/\d$/, '0');
        var aTitle = (linkPair[1] || linkPair[2] || '').replace(/\\/g, '').trim();
        var aName = (linkPair[3] || '').replace(/\\/g, '').trim();
        var explicitR = /\((LR|UR|SSR|SR|R|N)\)/i.test(line) ? RegExp.$1.toUpperCase() : '';
        if (seenStepAsset[aid]) {
          // Keep Z-awakened higher stage name/id if same artwork
          var existingStep = rawSteps.find(function (s) { return s.assetId === aid; });
          if (existingStep && /Z-Awakening/i.test(line)) {
            existingStep.id = stepIdRaw;
            if (existingStep.rarity === 'SSR') existingStep.hasZAwaken = true;
          }
          return;
        }
        seenStepAsset[aid] = true;
        rawSteps.push({
          id: stepIdRaw,
          assetId: aid,
          rarity: explicitR,
          title: aTitle,
          name: aName,
          imageURL: typeof cardCharacterArtUrl === 'function' ? (cardCharacterArtUrl(aid) || cardThumbUrl(aid)) : ''
        });
      }
    });
    var finalRar = String(rt[1] || 'UR').toUpperCase();
    var count = rawSteps.length;
    var defaultProgression = [];
    if (finalRar === 'LR') {
      if (count >= 4) defaultProgression = ['SR', 'SSR', 'UR', 'LR'];
      else if (count === 3) defaultProgression = ['SSR', 'UR', 'LR'];
      else if (count === 2) defaultProgression = ['UR', 'LR'];
      else defaultProgression = ['LR'];
    } else if (finalRar === 'UR') {
      defaultProgression = count >= 3 ? ['SR', 'SSR', 'UR'] : (count === 2 ? ['SSR', 'UR'] : ['UR']);
    } else if (finalRar === 'SSR') {
      defaultProgression = count >= 2 ? ['SR', 'SSR'] : ['SSR'];
    } else {
      defaultProgression = [finalRar];
    }
    rawSteps.forEach(function (st, idx) {
      var rGuess = st.rarity || defaultProgression[Math.min(idx, defaultProgression.length - 1)] || finalRar;
      awakeningPath.push({
        id: st.id,
        rarity: rGuess,
        title: st.title,
        name: st.name,
        imageURL: st.imageURL
      });
    });
  }

  var transSection = markdownSection(md, 'Transformation Path');
  var transformations = [];
  if (transSection) {
    transSection.split('\n').forEach(function (line) {
      var tPair = line.match(/\[(?:\\\[([\s\S]*?)\\\]|\[([^\]]*?)\])\s*([^\]]+?)\]\(https?:\/\/[^)]*\/characters\/(\d+)/i);
      var modeM = line.match(/\((Standby Skill|Active Skill|Transformation|Giant Form|Domain|Revival)\)/i);
      if (tPair) {
        var tId = tPair[4];
        transformations.push({
          id: tId,
          rarity: rt[1] || 'UR',
          title: (tPair[1] || tPair[2] || '').replace(/\\/g, '').trim(),
          name: (tPair[3] || '').replace(/\\/g, '').trim(),
          label: modeM ? modeM[1].toUpperCase() : 'TRANSFORMATION',
          imageURL: typeof cardCharacterArtUrl === 'function' ? (cardCharacterArtUrl(tId) || cardThumbUrl(tId)) : (cardCutinUrl(tId) || cardThumbUrl(tId))
        });
      }
    });
  }

  var hasKoScreen = /k\.?o\.?\s*(?:screen|animation|finish)/i.test(fullKitText + '\n' + md);
  var hasTarget = /\btaunt\b|directs?\s+(?:all\s+)?(?:attacks|enemy\s+attacks)\s+to/i.test(fullKitText);
  var hasGuard = /guards?\s+all\s+attacks/i.test(fullKitText);
  var hasDamageReduction = /damage\s+reduction\s+rate|reduces?\s+damage\s+received/i.test(fullKitText);
  var hasNullify = /nullif(?:ies|y|ication)/i.test(fullKitText);
  var hasScouter = /foresees?\s+(?:enemy\s+)?super\s+attacks?/i.test(fullKitText);
  var hasActionBreak = /disables?\s+enemy'?s\s+actions?/i.test(fullKitText);
  var hasSurviveKo = /survives?\s+(?:a\s+)?fatal\s+attack|survives?\s+k\.?o/i.test(fullKitText);
  var stacksAtk = /raises\s+atk(?!\s+for\s+\d+\s+turn)|greatly\s+raises\s+atk(?!\s+for\s+\d+\s+turn)/i.test(baseSa.all + '\n' + ezaSa.all);
  var stacksDef = /raises\s+def(?!\s+for\s+\d+\s+turn)|greatly\s+raises\s+def(?!\s+for\s+\d+\s+turn)/i.test(baseSa.all + '\n' + ezaSa.all);
  var isOrbChanger = /changes?\s+ki\s+spheres?|randomly\s+changes/i.test(fullKitText);
  var hasStun = /stuns?\s+the\s+enemy|chance\s+of\s+stunning/i.test(fullKitText);
  var hasSeal = /seals?\s+(?:enemy\s+)?super\s+attack/i.test(fullKitText);

  var safeId = encodeURIComponent(String(id).trim());
  var defaultThumb = typeof cardThumbUrl === 'function'
    ? cardThumbUrl(id)
    : [cdnHost, 'assets', 'en', 'character', 'thumb', 'card_' + encodeURIComponent(String(id).replace(/\d$/, '0')) + '_thumb', 'card_' + encodeURIComponent(String(id).replace(/\d$/, '0')) + '_thumb.png'].join('/');
  var rawImg = resolveAssetUrl(thumbnailUrl) || (art ? art.url : '') || defaultThumb;
  var resolvedImg = typeof fixCardImageUrl === 'function' ? fixCardImageUrl(rawImg, id) : rawImg;

  return {
    id:String(id),name:parsedName,title:parsedTitle,rarity:rt[1],class:rt[2],type:rt[3],
    cost:Number((md.match(/^- Cost: (\d+)/m)||[])[1]||0),
    maxLevel:Number((md.match(/^- Max Level: (\d+)/m)||[])[1]||120),
    maxSALevel:Number((md.match(/^- Max Super Attack Level: (\d+)/m)||[])[1]||10),
    hasEza:Boolean(ezaSec || sezaSec),seza:Boolean(sezaSec),ezaStage:sezaSec?'SEZA':(ezaSec?'EZA':'none'),
    leaderSkill:markdownPlain(leader),ezaLeaderSkill:markdownPlain(ezaLeader),sezaLeaderSkill:markdownPlain(sezaLeader),
    superAttack:baseSa.normal,ezaSuperAttack:ezaSa.normal,sezaSuperAttack:sezaSa.normal,
    ultraSuperAttack:baseSa.ultra,ezaUltraSuperAttack:ezaSa.ultra,sezaUltraSuperAttack:sezaSa.ultra,
    unitSuperAttack:sezaSa.unit || ezaSa.unit || baseSa.unit,
    passive:passiveText,ezaPassive:ezaPassiveText,sezaPassive:sezaPassiveText,
    activeSkill:cleanActive,activeSkillCondition:(activeText.match(/^Condition:\s*(.*)$/mi)||[])[1]||'',
    ezaActiveSkill:ezaActiveText.replace(/^Condition:.*$/mi,'').trim(),
    ezaActiveSkillCondition:(ezaActiveText.match(/^Condition:\s*(.*)$/mi)||[])[1]||'',
    sezaActiveSkill:sezaActiveText.replace(/^Condition:.*$/mi,'').trim(),
    sezaActiveSkillCondition:(sezaActiveText.match(/^Condition:\s*(.*)$/mi)||[])[1]||'',
    standbySkill:cleanStandby,standbyCondition:(standbyText.match(/^Condition:\s*(.*)$/mi)||[])[1]||'',
    finishSkill:cleanFinish,
    domainSkill:domainMatch?domainMatch[0].trim():'',
    revivalSkill:revivalMatch?revivalMatch[0].trim():'',
    hasKoScreen:hasKoScreen,
    hasTarget:hasTarget,
    hasGuard:hasGuard,
    hasDamageReduction:hasDamageReduction,
    hasNullify:hasNullify,
    hasScouter:hasScouter,
    hasActionBreak:hasActionBreak,
    hasSurviveKo:hasSurviveKo,
    stacksAtk:stacksAtk,
    stacksDef:stacksDef,
    isOrbChanger:isOrbChanger,
    hasStun:hasStun,
    hasSeal:hasSeal,
    introSkill:introText,
    awakeningPath:awakeningPath,
    transformations:transformations,
    transformationCondition:markdownPlain(markdownSection(md,'Transformation Path')),
    links:Array.from(markdownSection(md,'Link Skills').matchAll(/^- \*\*(.+?)\*\*/gm),function(m){
      return m[1];
    }),
    categories:markdownList(markdownSection(md,'Categories')).map(function(x){
      return x.replace(/\s+\(.*$/,'');
    }),
    maxLevelHP:stat('HP'),maxLevelAttack:stat('ATK'),maxDefence:stat('DEF'),
    imageURL:resolvedImg||defaultThumb,
    animations:markdownAnimations(md,[['Intro',introBlock],['Super Attack',supers],['Passive',passive],['Active Skill',active],['Standby Skill',standby],['Finish Effects',finish]]),
    sourceUrl:[siteHost, 'characters', safeId].join('/')
  };
}
function extractDirectFYIId(query) {
  var q = String(query || '').trim();
  if (/^\d{6,8}$/.test(q)) return q;
  var m = q.match(/dokkan\.fyi\/characters\/(\d{6,8})/i);
  return m ? m[1] : '';
}
if(!window.senzuCatalogHeartbeat && typeof window.location !== 'undefined' && !/^https?:$/i.test(window.location.protocol)){
  window.senzuCatalogHeartbeat=window.setInterval(function(){
  if(document.visibilityState==='visible')fetch('http://127.0.0.1:43871/api/health',{
  mode:'cors',credentials:'omit',cache:'no-store'}).catch(function(){});
},60000);
}
  async function requestFYISearch(resumeMode) {
  var raw=String(currentSearch||'').trim(), id=++fyiSearchRequest;
  var directId = extractDirectFYIId(raw);
  if(norm(raw).length<2 && !fyiSearchType && !fyiSearchRarity && !directId){
    fyiSearchStatus='idle';
    fyiScanPage=0;
    fyiScanHasMore=false;
    fyiScanLegacySinglePage=false;
    fyiScanSeenIds={};
    renderSearchResults(raw);
    return;
  }
  var isResume = Boolean(resumeMode) && fyiScanHasMore && fyiScanPage >= 0;
  if (fyiScanController) {
    try { fyiScanController.abort(); } catch (_) {}
  }
  fyiScanController = typeof AbortController !== 'undefined' ? new AbortController() : null;
  var sig = fyiScanController ? fyiScanController.signal : undefined;

  if (!isResume) {
    fyiSearchResults = [];
    fyiScanSeenIds = {};
    fyiScanPage = 0;
    fyiScanHasMore = true;
    fyiScanLegacySinglePage = false;
    fyiSearchStatus = 'loading';
  } else {
    fyiSearchStatus = fyiScanPage > 0 ? 'scanning' : 'loading';
  }
  renderSearchResults(raw);

  var startPage = isResume ? (fyiScanPage + 1) : 1;
  var maxPages = isResume ? Math.max(35, fyiScanPage + 35) : 35;
  var page = startPage;
  var seenRawIds = fyiScanSeenIds;
  var anySuccess = isResume && fyiSearchResults.length > 0;

  try {
    while (page <= maxPages && id === fyiSearchRequest && (!sig || !sig.aborted)) {
      var params = new URLSearchParams({
        q: raw,
        type: fyiSearchType,
        rarity: fyiSearchRarity,
        page: String(page)
      });
      var data = null;
      var hitLocalHelper = false;

      var isHttpOrigin = typeof window !== 'undefined' && window.location && /^https?:$/i.test(window.location.protocol);
      if (isHttpOrigin) {
        var webRes = await fetch('/api/fyi-search?' + params.toString(), {
          method: 'GET',
          cache: 'no-store',
          signal: sig
        });
        data = await webRes.json();
        if (!webRes.ok) throw new Error((data && data.error) || 'Catalog search failed.');
      } else {
        var localHost = ['http:', '', '127.0.0.1:43871', 'api', 'search'].join('/') + '?' + params.toString();
        try {
          var timeoutSig = (typeof AbortSignal !== 'undefined' && AbortSignal.timeout) ? AbortSignal.timeout(15000) : undefined;
          var reqSig = sig || timeoutSig;
          var response = await fetch(localHost, {
            method: 'GET',
            mode: 'cors',
            credentials: 'omit',
            cache: 'no-store',
            signal: reqSig
          });
          data = await response.json();
          if (!response.ok) throw new Error((data && data.error) || 'Catalog search failed.');
          hitLocalHelper = true;
        } catch (localErr) {
          if (sig && sig.aborted) break;
          if (directId) {
            try {
              var directRes = await fetch('https://dokkan.fyi/characters/' + encodeURIComponent(directId) + '.md', {
                method: 'GET',
                headers: { 'Accept': 'text/markdown, text/plain, */*' },
                signal: sig
              });
              if (directRes && directRes.ok) {
                var directMd = await directRes.text();
                if (directMd && /^#\s*\[/m.test(directMd)) {
                  data = { page: 1, hasMore: false, idsCount: 1, cards: [{ id: directId, markdown: directMd }] };
                }
              }
            } catch (_) {}
          }
          if (!data) {
            fyiSearchStatus = 'offline';
            renderSearchResults(currentSearch);
            return;
          }
        }
      }

      if (id !== fyiSearchRequest || (sig && sig.aborted)) return;
      if (!$('#catalog-results')) {
        stopFYIScan();
        return;
      }

      anySuccess = true;
      var pageCards = (Array.isArray(data.cards) ? data.cards : []).map(function (item) {
        try {
          return typed(parsePublicFYICard(item.id, item.markdown, item.imageURL));
        } catch (_) {
          return null;
        }
      }).filter(Boolean);

      var addedThisPage = 0;
      pageCards.forEach(function (cardObj) {
        var cid = String(cardObj.id || '');
        if (!cid || seenRawIds[cid]) return;
        seenRawIds[cid] = true;
        fyiSearchResults.push(cardObj);
        addedThisPage++;
      });

      var hasPaginationField = typeof data.hasMore === 'boolean';
      if (hitLocalHelper && !hasPaginationField && !directId) {
        fyiScanLegacySinglePage = true;
      }

      fyiScanPage = page;
      fyiScanHasMore = hasPaginationField && Boolean(data.hasMore) && (addedThisPage > 0 || (data.idsCount || 0) > 0);

      if (!fyiScanHasMore || page >= maxPages) {
        fyiSearchStatus = 'ready';
        renderSearchResults(currentSearch);
        break;
      }

      fyiSearchStatus = 'scanning';
      renderSearchResults(currentSearch);
      page++;
      await new Promise(function (resolve) { setTimeout(resolve, 40); });
    }
  } catch (error) {
    if (id !== fyiSearchRequest) return;
    if (sig && sig.aborted) {
      fyiSearchStatus = 'stopped';
    } else if (anySuccess || fyiSearchResults.length) {
      fyiSearchStatus = 'ready';
    } else {
      fyiSearchResults = [];
      fyiSearchStatus = (typeof window !== 'undefined' && window.location && !/^https?:$/i.test(window.location.protocol)) ? 'offline' : 'error';
    }
  } finally {
    if (id === fyiSearchRequest && fyiScanController && (!sig || !sig.aborted) && fyiSearchStatus === 'scanning') {
      fyiSearchStatus = 'ready';
    }
    if (id === fyiSearchRequest && $('#catalog-results')) {
      renderSearchResults(currentSearch);
    }
  }
}
function renderSearchResults(q) {
  var resultsEl=$('#catalog-results');
  if(!resultsEl)return;
  var n=norm(q), directId=extractDirectFYIId(q), typeFilter=fyiSearchType, rarityFilter=fyiSearchRarity;
  var matchesSearchItem = function (c) {
    if (directId) {
      return String(c.id || '') === directId || (c.altArt && String(c.altArt.id || '') === directId);
    }
    return !n || matchesNameOrTitle(c, q);
  };
  var local=state.catalog.filter(function(c){
    var cType=String(c.type||'').toUpperCase();
    var cRar=String(c.rarity||'').toUpperCase();
    var matchQuery=matchesSearchItem(c);
    var matchType=!typeFilter||cType===typeFilter||cType.indexOf(typeFilter)>=0;
    var matchRar=!rarityFilter||cRar===rarityFilter;
    return matchQuery&&matchType&&matchRar;
  });

  var seenIds={}, rawMatches=[];
  fyiSearchResults.concat(local).sort(function(a,b){
    return (ownedById(a.id)?1:0)-(ownedById(b.id)?1:0);
  }).forEach(function(c){
    var id=String(c.id);
    var cType=String(c.type||'').toUpperCase();
    var cRar=String(c.rarity||'').toUpperCase();
    if(!matchesSearchItem(c))return;
    if(typeFilter&&cType!==typeFilter&&cType.indexOf(typeFilter)<0)return;
    if(rarityFilter&&cRar!==rarityFilter)return;
    if(seenIds[id])return;
    seenIds[id]=1;
    rawMatches.push(c);
  });

  var altMergeRes = typeof mergeAltArtList === 'function'
    ? mergeAltArtList(rawMatches, false)
    : { merged: rawMatches, altMerges: 0 };
  var results = altMergeRes.merged.slice(0, 1000);
  var altMerges = altMergeRes.altMerges || 0;

  var stopBtn = $('#fyi-stop-scan');
  if (stopBtn) {
    var isActiveScan = (fyiSearchStatus === 'loading' || fyiSearchStatus === 'scanning');
    var canResumeScan = !isActiveScan && fyiScanHasMore && (fyiSearchStatus === 'stopped' || fyiSearchStatus === 'ready' || fyiSearchStatus === 'offline' || fyiSearchStatus === 'error');
    stopBtn.hidden = !(isActiveScan || canResumeScan);
    if (isActiveScan) {
      stopBtn.dataset.action = 'stop';
      stopBtn.textContent = 'Stop scan';
      if (stopBtn.classList) stopBtn.classList.remove('is-resume');
    } else if (canResumeScan) {
      stopBtn.dataset.action = 'resume';
      stopBtn.textContent = (fyiSearchStatus === 'ready' ? 'Continue' : 'Resume') + ' (page ' + (fyiScanPage + 1) + ')';
      if (stopBtn.classList) stopBtn.classList.add('is-resume');
    } else {
      stopBtn.dataset.action = 'stop';
      if (stopBtn.classList) stopBtn.classList.remove('is-resume');
    }
  }

  var status=$('#fyi-search-status');
  if(status){
    var statusText='';
    if(fyiSearchStatus==='loading'){
      statusText='Scanning DOKKAN.FYI page ' + (fyiScanPage + 1) + '…';
    }else if(fyiSearchStatus==='scanning'){
      statusText='Scanning page ' + Math.max(1, fyiScanPage) + ' · ' + results.length + ' unit' + (results.length === 1 ? '' : 's') + ' found' + (altMerges > 0 ? ' · ' + altMerges + ' alt-art merged' : '') + '…';
    }else if(fyiSearchStatus==='stopped'){
      var stoppedPrefix = fyiScanPage > 0 ? ('Scan stopped at page ' + fyiScanPage) : 'Scan paused before page 1';
      statusText=stoppedPrefix + ' · ' + results.length + ' unit' + (results.length === 1 ? '' : 's') + (altMerges > 0 ? ' · ' + altMerges + ' alt-art merged' : '');
    }else if(fyiSearchStatus==='ready'){
      if(results.length>0){
        if(fyiScanLegacySinglePage){
          statusText=results.length+' unit'+(results.length===1?'':'s')+' (stale port-43871 helper running — re-run ai_studio_code.ps1 to restart it, or launch Senzu-Ledger-Shareable.exe)'+(altMerges>0?' · '+altMerges+' alt-art merged':'');
        }else{
          statusText=results.length+' unit'+(results.length===1?'':'s')+' found across '+Math.max(1,fyiScanPage)+' page'+(fyiScanPage===1?'':'s')+(altMerges>0?' · '+altMerges+' alt-art merged':'')+(fyiScanHasMore?' · more available':'');
        }
      }else{
        statusText='No matching characters for "'+(q||(typeFilter+' '+rarityFilter).trim())+'" with current filters.';
      }
    }else if(fyiSearchStatus==='offline'){
      statusText=results.length
        ? results.length+' offline catalog match'+(results.length===1?'':'es')+' · Paste a DOKKAN.FYI URL/ID or run via EXE for live scan'
        : 'Offline catalog mode · Load catalog below, paste a DOKKAN.FYI card ID/URL, or run via EXE for live scan';
    }else if(fyiSearchStatus==='error'){
      statusText=results.length?results.length+' offline catalog matches found':'Could not reach DOKKAN.FYI right now. Showing offline catalog matches.';
    }else{
      statusText='Type at least 2 characters or paste a DOKKAN.FYI card ID/URL to search.';
    }
    status.textContent=statusText;
    status.dataset.state=fyiSearchStatus;
  }
  if(!results.length){
    resultsEl.innerHTML='<div class="fyi-search-empty"><b>'+(fyiSearchStatus==='loading'||fyiSearchStatus==='scanning'?'Scanning DOKKAN.FYI…':'No matching characters yet')+'</b><span>'+(fyiSearchStatus==='error'?'Check your connection and retry.':'Try a shorter name or choose another type / rarity.')+'</span></div>';
    return;
  }
  resultsEl.innerHTML=results.map(function(c){
    var owned=ownedById(c.id), skill=c.ezaPassive||c.passive||c.standbySkill||c.activeSkill||c.ezaActiveSkill||c.ezaSuperAttack||c.superAttack||'';
    var animTags=typeof getCardAnimationTags==='function'?getCardAnimationTags(c):[];
    var altBadgeHtml=(c.altArt&&c.altArt.id)?'<i class="fyi-alt-tag" title="Includes Alternate Art (ID '+esc(c.altArt.id)+')">ALT ART</i>':'';
    var tagHtml=altBadgeHtml+animTags.map(function(tag){ return '<i>'+esc(tag)+'</i>'; }).join('')+((c.animations||[]).length?'<i>'+c.animations.length+' VIDEOS</i>':'');
    return '<button class="search-result fyi-search-card" data-catalog-id="'+esc(c.id)+'">'+art(c,'picker-thumb')+'<span class="fyi-result-copy"><b title="'+esc(c.name)+'">'+esc(c.name)+'</b><small>'+esc(c.title||'Character')+' &middot; '+esc(c.rarity)+' '+esc(c.type)+' &middot; '+esc(c.unitClass||'')+' &middot; ID '+esc(c.id)+(c.altArt&&c.altArt.id?' / '+esc(c.altArt.id):'')+'</small>'+(skill?'<span class="fyi-result-preview">'+esc(skill.slice(0,145))+(skill.length>145?'...':'')+'</span>':'')+(tagHtml?'<span class="fyi-result-tags">'+tagHtml+'</span>':'')+'</span><span class="result-add">'+(owned?'Owned &middot; + copy':'&#43; Add')+'</span></button>';
  }).join('');
  $$('[data-catalog-id]').forEach(function(b){
    b.onclick=function(){
      var c=results.find(function(x){
        return String(x.id)===String(b.dataset.catalogId);
      });
      addOwned(c||cardFromState(b.dataset.catalogId));
    };
  });
}
function addOwned(raw) {
  if(!raw)return;
var c=typed(raw), existing=ownedById(c.id);
if(existing){
  existing.copies=Number(existing.copies||1)+1;
save();
renderBox();
renderTeam();
toast('Extra copy added to '+existing.name+'.','ok');
}
else {
  c.level=Number(raw.level||1);
c.sa=Number(raw.sa||1);
c.targetSA=Number(raw.targetSA||c.maxSALevel);
state.box.push(c);
save();
renderBox();
renderTeam();
toast(c.name+' added to your box.','ok');
}
if(activeView==='training')renderTraining();
renderSearchResults(currentSearch);
}
function openManualAdd() {
  showModal('Add a card manually','CUSTOM CARD', '<div class="stat-editor-grid">'+fieldInput('Character name','manualName','','text')+fieldInput('Card title','manualTitle','','text')+fieldSelect('Type','manualType','AGL',[['AGL','AGL'],['TEQ','TEQ'],['INT','INT'],['STR','STR'],['PHY','PHY']])+fieldSelect('Rarity','manualRarity','UR',[['LR','LR'],['UR','UR'],['SSR','SSR'],['SR','SR']])+fieldInput('Max level','manualMaxLevel',120,'number',1,999)+fieldInput('Max SA','manualMaxSA',10,'number',1,99)+'</div><div class="import-note">Manual records stay editable. Add a catalog import later to fill in the full kit and image.</div><div class="modal-actions"><button class="btn btn-primary" id="manual-save">Add to my box</button></div>');
$('#manual-save').onclick=function(){
  var root=$('#modal-root'), obj={
  id:'custom-'+Date.now(),name:$('[data-edit="manualName"]',root).value.trim(),title:$('[data-edit="manualTitle"]',root).value,type:$('[data-edit="manualType"]',root).value,rarity:$('[data-edit="manualRarity"]',root).value,maxLevel:Number($('[data-edit="manualMaxLevel"]',root).value),maxSALevel:Number($('[data-edit="manualMaxSA"]',root).value)};
if(!obj.name){
  toast('Add a character name first.','error');
return;
}
      addOwned(obj);
closeModal();
};
}
function downloadCatalogJson(records) {
  var payload={
  source:'Senzu Ledger community card catalog',updatedAt:new Date().toISOString(),count:records.length,characters:records};
var blob=new Blob([JSON.stringify(payload,null,2)],{
  type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
a.href=url;
a.download='dokkan-character-list-'+new Date().toISOString().slice(0,10)+'.json';
document.body.appendChild(a);
a.click();
a.remove();
setTimeout(function(){
  URL.revokeObjectURL(url);
},1000);
toast('Downloaded '+records.length.toLocaleString()+' catalog entries. Search above to add only the cards you own.','ok');
}
  async function loadCatalog(fromStartup,downloadAfter) {
  if(catalogLoading){
  toast('The catalog is already loading.');
return;
}
    catalogLoading=true;
var btn=$('#catalog-load');
if(btn){
  btn.disabled=true;
btn.textContent='Loading catalog…';
}
if(!fromStartup)toast('Connecting to the community card catalog…');
try {
  var query='query {characters { '+FIELDS+' } }';
var response=await fetch(API,{
  method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({
  query:query}),signal:AbortSignal.timeout(25000)});
if(!response.ok)throw new Error('Catalog returned HTTP '+response.status);
var json=await response.json();
if(json.errors && json.errors.length)throw new Error(json.errors[0].message||'Catalog query failed');
var records=json.data&&json.data.characters;
if(!Array.isArray(records)||!records.length)throw new Error('The catalog returned no character records.');
state.catalog=records.map(normalizeCatalog);
enrichBoxFromCatalog();
var existingIds={};
state.box.forEach(function(c){
  existingIds[String(c.id)]=1;
});
save();
renderBox();
renderTeam();
$('#data-ribbon').hidden=false;
$('#data-ribbon').innerHTML='<span class="ribbon-icon">✓</span><span><b>'+state.catalog.length.toLocaleString()+' catalog records loaded.</b> This community feed covers UR/LR cards;keep any other records in your imported box. Card images and kits are sourced from the feed.</span><button id="ribbon-dismiss" aria-label="Dismiss">×</button>';
$('#ribbon-dismiss').onclick=function(){
  state.dismissRibbon=true;
$('#data-ribbon').hidden=true;
save();
};
if($('#catalog-results'))renderSearchResults(currentSearch);
toast(state.catalog.length.toLocaleString()+' card records ready.','ok');
if(downloadAfter)downloadCatalogJson(state.catalog);
} catch(e) {
  if(downloadAfter) {
  var liveUrl='https://dokkan.fyi/characters?direction=desc%2Cdesc&order=released%2Crarity&page=1';
try {
  window.open(liveUrl,'_blank','noopener');
} catch (_) {}
        toast('The in-app feed is unavailable. Opened the live character database;use Add manually to enter a new card.','error');
}
else {
  toast('Could not load the community catalog: '+(e.message||'network or CORS issue')+'. Import a backup or add cards manually.', 'error');
}
if(!fromStartup) $('#data-ribbon').hidden=false;
} finally {
  catalogLoading=false;
if(btn){
  btn.disabled=false;
btn.innerHTML='<span>↻</span> Load card catalog';
}
    }
  }
function removeOwned(id) {
  state.box=state.box.filter(function(c){
  return String(c.id)!==String(id);
});
state.team=state.team.map(function(x){
  return String(x)===String(id)?null:x;
});
if(String(state.friend)===String(id))state.friend=null;
save();
renderBox();
renderTeam();
renderTraining();
toast('Character removed from your box.');
}

// --- public/js/04b-live-intel.js ---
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

// --- public/js/05-training-and-init.js ---
  function renderTraining() {
  var queue=state.box.filter(needsWork);
var totalLevels=queue.reduce(function(n,c){
  return n+Math.max(0,maxLevel(c)-Number(c.level));
},0);
var totalSA=queue.reduce(function(n,c){
  return n+Math.max(0,Number(c.targetSA||maxSA(c))-Number(c.sa));
},0);
$('#training-summary').innerHTML='<div class="summary-tile"><span class="summary-icon">↗</span><span class="summary-copy"><small>CARDS TO TRAIN</small><b>'+queue.length+'</b></span></div><div class="summary-tile"><span class="summary-icon mint">⚑</span><span class="summary-copy"><small>LEVELS LEFT</small><b>'+totalLevels.toLocaleString()+'</b></span></div><div class="summary-tile"><span class="summary-icon amber">✦</span><span class="summary-copy"><small>SA LEVELS LEFT</small><b>'+totalSA.toLocaleString()+'</b></span></div>';
var sort=$('#training-sort').value;
queue.sort(function(a,b){
  if(sort==='level')return (maxLevel(b)-b.level)-(maxLevel(a)-a.level);
if(sort==='sa')return (Number(b.targetSA||maxSA(b))-b.sa)-(Number(a.targetSA||maxSA(a))-a.sa);
var pa=(maxLevel(a)-a.level)/maxLevel(a)+(Number(a.targetSA||maxSA(a))-a.sa)/maxSA(a);
var pb=(maxLevel(b)-b.level)/maxLevel(b)+(Number(b.targetSA||maxSA(b))-b.sa)/maxSA(b);
return pb-pa;
});
$('#upgrade-list').innerHTML=queue.map(function(c){
  var ll=Math.max(0,maxLevel(c)-Number(c.level)),sa=Math.max(0,Number(c.targetSA||maxSA(c))-Number(c.sa));
var farmUrl='https://www.google.com/search?q='+encodeURIComponent('Dokkan Battle '+c.name+' farmable Super Attack stage');
return '<div class="upgrade-row">'+art(c,'upgrade-unit-art')+'<div class="upgrade-copy"><b>'+esc(c.name)+'</b><small>'+esc(c.title||c.rarity+' '+c.type)+' · '+esc(c.rarity)+' '+esc(c.type)+'</small><div class="upgrade-progress"><i style="width:'+progress(c)+'%"></i></div></div><div class="upgrade-metric">LEVELS LEFT<b>'+ll+'</b></div><div class="upgrade-metric">SA LEFT<b>'+sa+'</b></div><div class="upgrade-metric">TARGET<b>LV '+maxLevel(c)+' / SA '+esc(c.targetSA||maxSA(c))+'</b></div><a class="queue-action" href="'+farmUrl+'" target="_blank" rel="noreferrer">Find SA source ↗</a><button class="queue-action" data-open-card="'+esc(c.id)+'">Edit plan</button></div>';
}).join('') || '<div class="synergy-empty">Your box is empty or every card has reached its level and SA target.</div>';
$('#materials-list').innerHTML=materialRows();
}
function materialRows() {
  var items=[['trainingItems','Training items','Level targets in your queue'],['trainingLocations','Training locations','Training area items / Zeni'],['grandKais','Grand Kais','For levels that cannot be farmed'],['awakeningMedals','Awakening medals','Set a count for your next awakenings']];
return items.map(function(x){
  var v=Number(state.resources[x[0]]||0);
return '<div class="material-row"><span class="material-icon">'+({'trainingItems':'◈','trainingLocations':'⌖','grandKais':'✦','awakeningMedals':'◇'}[x[0]])+'</span><span><b>'+esc(x[1])+'</b><small>'+esc(x[2])+'</small></span><input class="material-qty" type="number" min="0" value="'+v+'" data-resource="'+x[0]+'" aria-label="'+esc(x[1])+' quantity"></div>';
}).join('');
}
function initTeamFromUrl() {
  var params = new URLSearchParams(location.search), encoded = params.get('team');
  if (!encoded) return;
  try {
    var d = JSON.parse(decodeURIComponent(escape(atob(encoded))));
    var ids = d.ids || d.team || [];
    state.team = ids.map(function (id) {
      return id ? String(id) : null;
    }).slice(0, 6);
    while (state.team.length < 6) state.team.push(null);
    state.teamName = d.name || 'Shared team';
    state.friend = d.friend || null;
    state.subLeader = d.subLeader || null;
    state.teamMode = d.mode === 'clash' ? 'clash' : 'standard';
    state.supportMemory = d.supportMemory || null;
    toast('Team slots loaded from the shared link.');
  } catch (_) {
    toast('Could not read that team link.', 'error');
  }
}
function initSenzuAddFromUrl() {
  var params=new URLSearchParams(location.search),refMode=params.has('senzuRef'),encoded=params.get(refMode?'senzuRef':'senzuAdd');
if(!encoded)return;
try {
  var raw=JSON.parse(decodeURIComponent(escape(atob(encoded.replace(/-/g,'+').replace(/_/g,'/'))))),card=typed(raw),existing=ownedById(card.id);
if(raw.visualRef){
  visualRefs[String(card.id)]={
  card:raw,image:raw.visualRef};
var refIds=Object.keys(visualRefs);
while(refIds.length>250)delete visualRefs[refIds.shift()];
localStorage.setItem(VISUAL_STORAGE,JSON.stringify(visualRefs));
}
var ci=state.catalog.findIndex(function(x){
  return String(x.id)===String(card.id);
});
if(ci>=0)state.catalog[ci]=card;
else state.catalog.unshift(card);
if(refMode){
  save();
toast(card.name+' image reference saved.','ok');
}
else {
  if(existing) {
  var keep={
  level:existing.level,sa:existing.sa,targetSA:existing.targetSA,copies:existing.copies,potential:existing.potential,linkLevel:existing.linkLevel,additional:existing.additional,critical:existing.critical,dodge:existing.dodge,personalNote:existing.personalNote};
Object.assign(existing,card,keep);
}
else {
  card.level=1;
card.sa=1;
card.targetSA=card.maxSALevel;
card.copies=1;
state.box.push(card);
}
      save();
renderBox();
renderTeam();
renderTraining();
toast(existing?card.name+' data refreshed;your progress was kept.':card.name+' added to your box from DOKKAN.FYI.','ok');
}
      params.delete('senzuAdd');
params.delete('senzuRef');
var clean=location.pathname+(params.toString()?'?'+params.toString():'')+location.hash;
history.replaceState(null,document.title,clean);
} catch(e) {
  toast('Could not import that DOKKAN.FYI card: '+(e.message||'invalid card data'),'error');
}
  }
function initSenzuRefsFromUrl(){
  var params=new URLSearchParams(location.search),encoded=params.get('senzuRefs');
if(!encoded)return;
try{
  var records=JSON.parse(decodeURIComponent(escape(atob(encoded.replace(/-/g,'+').replace(/_/g,'/'))))),added=0;
records.forEach(function(raw){
  if(!raw||!raw.id)return;
var id=String(raw.id);
if(raw.visualRef)visualRefs[id]={
  card:raw,image:raw.visualRef};
var card=typed(raw),i=state.catalog.findIndex(function(x){
  return String(x.id)===id;
});
if(i>=0)state.catalog[i]=card;
else state.catalog.unshift(card);
added++;
});
var ids=Object.keys(visualRefs);
while(ids.length>250)delete visualRefs[ids.shift()];
localStorage.setItem(VISUAL_STORAGE,JSON.stringify(visualRefs));
save();
toast(added+' visible character cards indexed for image scans.','ok');
params.delete('senzuRefs');
history.replaceState(null,document.title,location.pathname+(params.toString()?'?'+params.toString():'')+location.hash);
}catch(e){
  toast('Could not index these character images: '+(e.message||'invalid reference data'),'error');
}
  }
function init() {
  initTeamFromUrl();
initSenzuRefsFromUrl();
initSenzuAddFromUrl();
if(!new URLSearchParams(location.search).has('senzuAdd')&&!new URLSearchParams(location.search).has('senzuRef')){
  state.catalog=state.catalog||[];
Object.keys(visualRefs).forEach(function(id){
  if(visualRefs[id]&&visualRefs[id].card&&!state.catalog.some(function(c){
  return String(c.id)===String(id);
}))state.catalog.push(typed(visualRefs[id].card));
});
}
var portableSeedStatus=(typeof hydrateFromPortableSeed==='function')?hydrateFromPortableSeed():{applied:false,pending:false};
if(state.dismissRibbon)$('#data-ribbon').hidden=true;
enrichBoxFromCatalog();
save();
renderBox();
if(portableSeedStatus.applied){
  toast('Loaded '+portableSeedStatus.boxAdded+' character'+(portableSeedStatus.boxAdded===1?'':'s')+' from this shared Senzu file.','ok');
}else if(portableSeedStatus.pending&&window.__SENZU_PENDING_PORTABLE_SEED__){
  var pendingSeed=window.__SENZU_PENDING_PORTABLE_SEED__;
  var sb=pendingSeed.seededBoxState||{};
  var seedBox=Array.isArray(sb.box)?sb.box:[];
  var banner=document.createElement('div');
  banner.className='data-ribbon portable-seed-banner';
  banner.id='portable-seed-banner';
  banner.innerHTML='<span class="ribbon-icon">◈</span><span><b>Shared Senzu snapshot detected.</b> This file includes '+seedBox.length+' character'+(seedBox.length===1?'':'s')+(Array.isArray(sb.savedTeams)&&sb.savedTeams.length?' and '+sb.savedTeams.length+' saved team'+(sb.savedTeams.length===1?'':'s'):'')+'. Keep your local box, merge new cards, or load the shared box?</span><span class="seed-banner-actions"><button type="button" class="btn btn-quiet" id="seed-merge-btn">Merge new</button><button type="button" class="btn btn-primary" id="seed-replace-btn">Load shared</button><button type="button" class="icon-btn" id="seed-dismiss-btn" aria-label="Dismiss">×</button></span>';
  var boxView=$('#view-box');
  if(boxView)boxView.insertBefore(banner,boxView.querySelector('.stats-row'));
  var markSeedHandled=function(){
    state._appliedPortableExports=Array.isArray(state._appliedPortableExports)?state._appliedPortableExports:[];
    if(pendingSeed.exportId&&state._appliedPortableExports.indexOf(pendingSeed.exportId)<0)state._appliedPortableExports.push(pendingSeed.exportId);
    banner.remove();
  };
  $('#seed-merge-btn').onclick=function(){
    var added=0;
    seedBox.forEach(function(raw){
      var c=typed(raw);
      if(!ownedById(c.id)){state.box.push(c);added++;}
    });
    if(Array.isArray(sb.savedTeams)){
      sb.savedTeams.forEach(function(t){
        if(t&&!state.savedTeams.some(function(x){return x.name===t.name&&x.savedAt===t.savedAt;}))state.savedTeams.push(t);
      });
    }
    markSeedHandled();
    enrichBoxFromCatalog();
    save();
    renderBox();
    toast('Merged '+added+' new card'+(added===1?'':'s')+' from shared snapshot.','ok');
  };
  $('#seed-replace-btn').onclick=function(){
    state.box=seedBox.map(typed);
    state.team=Array.isArray(sb.team)?sb.team.slice(0,6):[null,null,null,null,null,null];
    while(state.team.length<6)state.team.push(null);
    state.friend=sb.friend||null;
    state.subLeader=sb.subLeader||null;
    state.teamMode=sb.teamMode==='clash'?'clash':'standard';
    state.supportMemory=sb.supportMemory||null;
    state.teamName=sb.teamName||'Shared team';
    state.savedTeams=Array.isArray(sb.savedTeams)?sb.savedTeams.slice():[];
    state.resources=sb.resources?Object.assign({},sb.resources):{};
    markSeedHandled();
    enrichBoxFromCatalog();
    save();
    renderBox();
    renderTeam();
    toast('Loaded shared Senzu box and teams.','ok');
  };
  $('#seed-dismiss-btn').onclick=function(){
    markSeedHandled();
    save();
  };
}
$$('.nav-item[data-view]').forEach(function(b){
  b.onclick=function(){
  setView(b.dataset.view);
};
});
$('#add-unit').onclick=openAddModal;
    // These optional empty-state actions are not present in the current HTML.
    // Guard them so one missing optional element cannot abort app initialization.
    var emptyImport=$('#empty-import');
if(emptyImport)emptyImport.onclick=openImport;
$('#import-nav').onclick=openImport;
$('#export-nav').onclick=openExport;
var emptyCatalog=$('#empty-catalog');
if(emptyCatalog)emptyCatalog.onclick=function(){
  loadCatalog(false);
};
$('#catalog-load').onclick=function(){
  loadCatalog(false);
};
$('#ribbon-dismiss').onclick=function(){
  state.dismissRibbon=true;
$('#data-ribbon').hidden=true;
save();
};
$('#box-search').oninput=renderBox;
$('#box-sort').onchange=renderBox;
$$('[data-filter-type]').forEach(function(b){
  b.onclick=function(){
    state.filters.type=b.dataset.filterType||'';
    renderBox();
    save();
  };
});
$$('[data-filter-rarity]').forEach(function(b){
  b.onclick=function(){
    state.filters.rarity=b.dataset.filterRarity||'';
    renderBox();
    save();
  };
});
['class','progress'].forEach(function(k){
  var sel=$('#filter-'+k);
  if(sel){
    sel.onchange=function(){
      state.filters[k]=this.value;
      renderBox();
      save();
    };
  }
});
$('#filter-clear').onclick=function(){
  state.filters={
  type:'',class:'',rarity:'',progress:''};
renderBox();
save();
};
$$('.view-toggle button').forEach(function(b){
  b.onclick=function(){
  state.layout=b.dataset.layout;
$$('.view-toggle button').forEach(function(x){
  x.classList.toggle('selected',x===b);
});
renderBox();
save();
};
});
$('#card-grid').addEventListener('click',function(e){
  var add=e.target.closest('#grid-add');
if(add){
  openAddModal();
return;
}
var card=e.target.closest('[data-card-id]');
if(card){
  if(teamSelectMode){
  addTeamUnit(card.dataset.cardId);
}
else openDetails(card.dataset.cardId);
}});
$('#select-team-mode').onclick=function(){
  teamSelectMode=!teamSelectMode;
this.innerHTML=teamSelectMode?'Done selecting <span>✓</span>':'Select for team <span>↗</span>';
toast(teamSelectMode?'Select a box card to place it in the next open team slot.':'Team selection mode closed.');
};
var nameInput = $('#team-name-input');
if (nameInput) {
  nameInput.addEventListener('input', function () {
    state.teamName = this.value.trim() || 'Untitled team';
    save();
  });
}

$$('[data-team-mode]').forEach(function (btn) {
  btn.onclick = function () {
    var nextMode = btn.dataset.teamMode === 'clash' ? 'clash' : 'standard';
    if (state.teamMode === nextMode) return;
    state.teamMode = nextMode;
    swapSourceSlot = null;
    activeLinkTooltipEdge = null;
    hoverLinkTooltipEdge = null;
    save();
    renderTeam();
    toast(nextMode === 'clash' ? 'Switched to Ultimate Clash mode (Sub-Leader).' : 'Switched to Standard mode (Friend Lead).', 'ok');
  };
});

$$('[data-inspector-tab]').forEach(function (btn) {
  btn.onclick = function () {
    activeInspectorTab = btn.dataset.inspectorTab || 'overview';
    renderInspectorPanel(getBoardSlotsMap());
  };
});

var inspBody = $('#tb-inspector-body');
if (inspBody) {
  inspBody.addEventListener('click', function (e) {
    var toggleRot = e.target.closest('#tb-toggle-rot-bonuses');
    if (toggleRot) {
      showRotationBonuses = !showRotationBonuses;
      renderInspectorPanel(getBoardSlotsMap());
      return;
    }
    var leadAcc = e.target.closest('[data-lead-accordion]');
    if (leadAcc) {
      var k = leadAcc.dataset.leadAccordion;
      leaderAccordionOpen[k] = !leaderAccordionOpen[k];
      renderInspectorPanel(getBoardSlotsMap());
      return;
    }
    var inspUnit = e.target.closest('[data-inspect-id]');
    if (inspUnit) {
      openDetails(inspUnit.dataset.inspectId);
    }
  });
}

var teamSlotsEl = $('#team-slots');
if (teamSlotsEl) {
  var dragSourceSlot = null;
  var dragMouseDownInActions = false;
  var suppressPickClickUntil = 0;
  var touchDragState = null;

  var clearDragVisuals = function () {
    teamSlotsEl.classList.remove('is-dragging-active');
    $$('.tb-slot.is-dragging, .tb-slot.is-drag-over', teamSlotsEl).forEach(function (el) {
      el.classList.remove('is-dragging', 'is-drag-over');
    });
  };

  var highlightDropSlot = function (targetSlotEl) {
    $$('.tb-slot.is-drag-over', teamSlotsEl).forEach(function (el) {
      if (el !== targetSlotEl) el.classList.remove('is-drag-over');
    });
    if (targetSlotEl && dragSourceSlot !== null && targetSlotEl.dataset.slotKey !== dragSourceSlot) {
      targetSlotEl.classList.add('is-drag-over');
    }
  };

  var commitSlotMove = function (srcKey, targetKey) {
    if (!srcKey || !targetKey || srcKey === targetKey) return false;
    var hadTargetUnit = Boolean(slotIdByKey(targetKey));
    if (typeof swapTeamSlots === 'function' ? !swapTeamSlots(srcKey, targetKey) : false) return false;
    swapSourceSlot = null;
    activeLinkTooltipEdge = null;
    hoverLinkTooltipEdge = null;
    suppressPickClickUntil = Date.now() + 260;
    save();
    renderTeam();
    toast(hadTargetUnit ? 'Swapped slot positions.' : 'Moved unit to slot.', 'ok');
    return true;
  };

  teamSlotsEl.addEventListener('mousedown', function (e) {
    dragMouseDownInActions = Boolean(e.target.closest('.tb-slot-actions, [data-link-edge]'));
  });

  teamSlotsEl.addEventListener('dragstart', function (e) {
    if (dragMouseDownInActions || e.target.closest('.tb-slot-actions, [data-link-edge]')) {
      e.preventDefault();
      return;
    }
    var slotEl = e.target.closest('.tb-slot[data-slot-key][draggable="true"]');
    if (!slotEl) {
      e.preventDefault();
      return;
    }
    var k = slotEl.dataset.slotKey;
    if (!k || !slotIdByKey(k)) {
      e.preventDefault();
      return;
    }
    dragSourceSlot = k;
    swapSourceSlot = null;
    activeLinkTooltipEdge = null;
    hoverLinkTooltipEdge = null;
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', k);
      if (typeof e.dataTransfer.setDragImage === 'function') {
        var rect = slotEl.getBoundingClientRect();
        e.dataTransfer.setDragImage(slotEl, Math.round(rect.width / 2), Math.round(rect.height / 2));
      }
    }
    teamSlotsEl.classList.add('is-dragging-active');
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(function () {
        if (dragSourceSlot === k) slotEl.classList.add('is-dragging');
      });
    } else {
      slotEl.classList.add('is-dragging');
    }
  });

  teamSlotsEl.addEventListener('dragover', function (e) {
    var activeSrc = dragSourceSlot;
    if (!activeSrc) return;
    var targetSlot = e.target.closest('.tb-slot[data-slot-key][data-droppable="1"]');
    if (!targetSlot || targetSlot.dataset.slotKey === activeSrc) {
      $$('.tb-slot.is-drag-over', teamSlotsEl).forEach(function (el) { el.classList.remove('is-drag-over'); });
      return;
    }
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
    highlightDropSlot(targetSlot);
  });

  teamSlotsEl.addEventListener('dragleave', function (e) {
    var slotEl = e.target.closest('.tb-slot[data-slot-key]');
    if (!slotEl) return;
    var rel = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest('.tb-slot[data-slot-key]') : null;
    if (rel !== slotEl) slotEl.classList.remove('is-drag-over');
  });

  teamSlotsEl.addEventListener('drop', function (e) {
    var targetSlot = e.target.closest('.tb-slot[data-slot-key][data-droppable="1"]');
    var transferred = e.dataTransfer ? e.dataTransfer.getData('text/plain') : '';
    var srcKey = dragSourceSlot || transferred;
    clearDragVisuals();
    dragSourceSlot = null;
    if (!targetSlot || !srcKey) return;
    var dstKey = targetSlot.dataset.slotKey;
    if (srcKey === dstKey) return;
    e.preventDefault();
    e.stopPropagation();
    commitSlotMove(srcKey, dstKey);
  });

  teamSlotsEl.addEventListener('dragend', function () {
    if (dragSourceSlot !== null) suppressPickClickUntil = Date.now() + 180;
    dragSourceSlot = null;
    dragMouseDownInActions = false;
    clearDragVisuals();
  });

  teamSlotsEl.addEventListener('touchstart', function (e) {
    if (!e.touches || e.touches.length !== 1) return;
    if (e.target.closest('.tb-slot-actions, [data-link-edge]')) return;
    var slotEl = e.target.closest('.tb-slot[data-slot-key][draggable="true"]');
    if (!slotEl) return;
    var t = e.touches[0];
    touchDragState = {
      srcKey: slotEl.dataset.slotKey,
      slotEl: slotEl,
      startX: t.clientX,
      startY: t.clientY,
      active: false,
      targetKey: null
    };
  }, { passive: true });

  teamSlotsEl.addEventListener('touchmove', function (e) {
    if (!touchDragState || !e.touches || !e.touches.length) return;
    var t = e.touches[0];
    var dx = t.clientX - touchDragState.startX;
    var dy = t.clientY - touchDragState.startY;
    if (!touchDragState.active) {
      if (Math.hypot(dx, dy) < 12) return;
      touchDragState.active = true;
      dragSourceSlot = touchDragState.srcKey;
      teamSlotsEl.classList.add('is-dragging-active');
      touchDragState.slotEl.classList.add('is-dragging');
    }
    e.preventDefault();
    var under = document.elementFromPoint(t.clientX, t.clientY);
    var targetSlot = under && under.closest ? under.closest('.tb-slot[data-slot-key][data-droppable="1"]') : null;
    touchDragState.targetKey = targetSlot && targetSlot.dataset.slotKey !== touchDragState.srcKey ? targetSlot.dataset.slotKey : null;
    highlightDropSlot(targetSlot);
  }, { passive: false });

  teamSlotsEl.addEventListener('touchend', function () {
    if (!touchDragState) return;
    var wasActive = touchDragState.active;
    var srcKey = touchDragState.srcKey;
    var dstKey = touchDragState.targetKey;
    touchDragState = null;
    dragSourceSlot = null;
    clearDragVisuals();
    if (wasActive) {
      suppressPickClickUntil = Date.now() + 260;
      if (dstKey) commitSlotMove(srcKey, dstKey);
    }
  });

  teamSlotsEl.addEventListener('touchcancel', function () {
    touchDragState = null;
    dragSourceSlot = null;
    clearDragVisuals();
  });

  teamSlotsEl.addEventListener('mouseover', function (e) {
    var node = e.target.closest('[data-link-edge]');
    if (node) {
      var edge = node.dataset.linkEdge;
      if (hoverLinkTooltipEdge !== edge) {
        hoverLinkTooltipEdge = edge;
        renderLinkTooltip();
      }
    }
  });
  teamSlotsEl.addEventListener('mouseout', function (e) {
    var node = e.target.closest('[data-link-edge]');
    if (node) {
      var rel = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest('[data-link-edge]') : null;
      if (!rel || rel !== node) {
        hoverLinkTooltipEdge = null;
        renderLinkTooltip();
      }
    }
  });
  teamSlotsEl.addEventListener('click', function (e) {
    var edgeBtn = e.target.closest('[data-link-edge]');
    if (edgeBtn) {
      e.stopPropagation();
      var ek = edgeBtn.dataset.linkEdge;
      activeLinkTooltipEdge = (activeLinkTooltipEdge === ek) ? null : ek;
      drawRotationSvgLines();
      return;
    }

    var rm = e.target.closest('[data-remove-key]');
    if (rm) {
      e.stopPropagation();
      var rk = rm.dataset.removeKey;
      setSlotIdByKey(rk, null);
      if (String(swapSourceSlot) === rk) swapSourceSlot = null;
      activeLinkTooltipEdge = null;
      save();
      renderTeam();
      renderBox();
      return;
    }

    var insp = e.target.closest('[data-inspect-key]');
    if (insp) {
      e.stopPropagation();
      var iid = slotIdByKey(insp.dataset.inspectKey);
      if (iid) openDetails(iid);
      return;
    }

    var swp = e.target.closest('[data-swap-key]');
    if (swp) {
      e.stopPropagation();
      var sk = swp.dataset.swapKey;
      if (swapSourceSlot === null) {
        swapSourceSlot = sk;
        toast('Select another slot on the board to swap positions.');
      } else if (String(swapSourceSlot) === sk) {
        swapSourceSlot = null;
      } else {
        swapTeamSlots(swapSourceSlot, sk);
        swapSourceSlot = null;
        save();
        toast('Rotation slots swapped.', 'ok');
      }
      renderTeam();
      return;
    }

    var pick = e.target.closest('[data-pick-slot]');
    if (pick) {
      if (Date.now() < suppressPickClickUntil) return;
      var pk = pick.dataset.pickSlot;
      if (swapSourceSlot !== null && String(swapSourceSlot) !== pk && (pk !== 'lead2' || state.teamMode === 'clash')) {
        swapTeamSlots(swapSourceSlot, pk);
        swapSourceSlot = null;
        save();
        renderTeam();
        toast('Rotation slots swapped.', 'ok');
        return;
      }
      swapSourceSlot = null;
      activeLinkTooltipEdge = null;
      openSlotPickerModal(pk);
      return;
    }

    if (activeLinkTooltipEdge && !e.target.closest('#tb-link-tooltip')) {
      activeLinkTooltipEdge = null;
      drawRotationSvgLines();
    }
  });

  teamSlotsEl.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var pick = e.target.closest('[data-pick-slot]');
    if (!pick || e.target !== pick) return;
    e.preventDefault();
    pick.click();
  });

  teamSlotsEl.addEventListener('contextmenu', function (e) {
    var slotEl = e.target.closest('[data-slot-key]');
    if (!slotEl) return;
    e.preventDefault();
    var id = slotIdByKey(slotEl.dataset.slotKey);
    if (id) openDetails(id);
  });
}

var moreBtn = $('#team-more-btn');
var moreMenu = $('#team-more-menu');
if (moreBtn && moreMenu) {
  moreBtn.onclick = function (e) {
    e.stopPropagation();
    var open = moreMenu.hidden;
    moreMenu.hidden = !open;
    moreBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  };
  document.addEventListener('click', function (e) {
    if (!moreMenu.hidden && !e.target.closest('.tb-more-wrap')) {
      moreMenu.hidden = true;
      moreBtn.setAttribute('aria-expanded', 'false');
    }
    if (activeLinkTooltipEdge && !e.target.closest('[data-link-edge]') && !e.target.closest('#tb-link-tooltip')) {
      activeLinkTooltipEdge = null;
      drawRotationSvgLines();
    }
  });
}

var closeMoreMenu = function () {
  if (moreMenu && moreBtn) {
    moreMenu.hidden = true;
    moreBtn.setAttribute('aria-expanded', 'false');
  }
};

if ($('#team-clear')) {
  $('#team-clear').onclick = function () {
    closeMoreMenu();
    state.team = [null, null, null, null, null, null];
    state.friend = null;
    state.subLeader = null;
    state.supportMemory = null;
    activeSlot = null;
    swapSourceSlot = null;
    activeLinkTooltipEdge = null;
    save();
    renderTeam();
    toast('Team board cleared.');
  };
}
if ($('#team-friend')) {
  $('#team-friend').onclick = function () {
    closeMoreMenu();
    openSlotPickerModal('lead2');
  };
}
if ($('#team-save')) $('#team-save').onclick = saveTeam;
if ($('#team-export')) $('#team-export').onclick = openShare;
if ($('#team-my-teams')) $('#team-my-teams').onclick = openMyTeamsModal;
if ($('#team-suggest')) {
  $('#team-suggest').onclick = function () {
    closeMoreMenu();
    if (!state.box.length) {
      toast('Add cards to your box first.', 'error');
      return;
    }
    var leaders = state.box.filter(function (c) {
      return c.leaderSkill || c.ezaLeaderSkill || c.sezaLeaderSkill;
    }).sort(function (a, b) {
      return Number(b.cost || 0) - Number(a.cost || 0);
    });
    if (!leaders.length) {
      toast('No leader-skill text is loaded yet.', 'error');
      return;
    }
    var c = leaders[0];
    state.team[0] = String(c.id);
    if (state.teamMode !== 'clash' && !state.friend) state.friend = String(c.id);
    save();
    renderTeam();
    toast('Suggested ' + c.name + ' as leader.', 'ok');
  };
}

$('#training-sort').onchange=renderTraining;
$('#refresh-plan').onclick=function(){
  renderTraining();
toast('Training queue refreshed.');
};
$('#materials-list').addEventListener('input',function(e){
  var el=e.target.closest('[data-resource]');
if(!el)return;
state.resources[el.dataset.resource]=Number(el.value||0);
save();
});
$('#upgrade-list').addEventListener('click',function(e){
  var b=e.target.closest('[data-open-card]');
if(b)openDetails(b.dataset.openCard);
});
var cursorSelect=$('#cursor-skin');
if(cursorSelect){
  cursorSelect.value=state.cursorSkin;
cursorSelect.addEventListener('change',function(){
  state.cursorSkin=Object.prototype.hasOwnProperty.call(CURSOR_SKINS,cursorSelect.value)?cursorSelect.value:'orange';
applyCursorSkin(state.cursorSkin);
save();
toast('Cursor skin changed.','ok');
});
}
    $('#help-open').onclick=function(){
  showModal('How to use your box','QUICK GUIDE', '<div class="kit-block"><h3>1 · BRING IN YOUR BOX</h3><p>Import a JSON/CSV card list, or load the community catalog and add owned characters by name. A screenshot OCR assist can read visible names. Most in-game box grids show art without a readable name, so for those use a visual matcher that exports card IDs.</p></div><div class="kit-block"><h3>2 · REVIEW EVERY CARD</h3><p>Open a card to edit level, SA target, copies, Hidden Potential, link level, stats, notes, and EZA state. The character-kit tab displays any kit fields in the imported record.</p></div><div class="kit-block"><h3>3 · BUILD AND TRAIN</h3><p>Click any slot on the 3×3 Rotation Board to choose a unit, compare Link Web badges across floaters, switch between Standard and Ultimate Clash modes, and inspect Leader coverage on the right panel.</p></div><div class="import-note">The bundled community catalog is an optional UR/LR card feed; it is not a complete game dump. Your imported cards and progress remain in this browser. Export backups regularly.</div>');
};
document.addEventListener('keydown',function(e){
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){
  e.preventDefault();
openAddModal();
}
if(e.key==='Escape'){
  closeMoreMenu();
  if(activeLinkTooltipEdge){activeLinkTooltipEdge=null;drawRotationSvgLines();}
  closeModal();
}
});
renderStats();
if(cursorSettingFromUrl)save();
if(typeof initLiveIntelState==='function')initLiveIntelState();
if(typeof updateIntelBadges==='function')updateIntelBadges();
if(typeof wireLiveIntelEvents==='function')wireLiveIntelEvents();
}
  init();
})();
