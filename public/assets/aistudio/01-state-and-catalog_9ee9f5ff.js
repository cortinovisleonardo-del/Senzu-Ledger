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
var blankState = function () {
  return {
  box: [], catalog: [], team: [null,null,null,null,null,null], friend: null, teamName: 'Untitled team', savedTeams: [], resources: {}, filters: {
  type:'',class:'',rarity:'',progress:''}, layout:'grid', dismissRibbon:false, cursorSkin:'orange'};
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
function applyCursorSkin(skin) {
  var colors = {'orange':['#ff9d35','#ffe27a'],'capsule-blue':['#43b9ff','#b6f1ff'],'namek-green':['#53dc83','#d5ff7d'],'saiyan-gold':['#ffc343','#fff0a1'],'frieza-purple':['#a987ff','#ead5ff'],'majin-pink':['#ff72b9','#ffd2eb'],'kai-teal':['#42d8c8','#bafff4']};
var palette = colors[skin], cursor = 'auto';
if (palette) {
  var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" shape-rendering="crispEdges"><path fill="#111827" d="M3 2h5v5h5v5h5v5h5v5h5v5h-8v5h-5v-5h-5v-5H5v-5H3z"/><path fill="' + palette[0] + '" d="M5 5h2v5h5v5h5v5h5v5h4v2h-7v5h-2v-5h-5v-5H7v-5H5z"/><path fill="' + palette[1] + '" d="M8 8h3v3h3v3h-3v-3H8z"/><path fill="#fff" d="M24 2h2v3h3v2h-3v3h-2V7h-3V5h3z"/><path fill="' + palette[1] + '" d="M25 3h1v2h2v1h-2v2h-1V6h-2V5h2z"/></svg>';
cursor = 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '") 5 5, auto';
}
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
function ownedById(id) {
  return state.box.find(function (c) {
  return String(c.id) === String(id);
});
}
function typed(raw) {
  var c = raw || {};
var id = c.id || c.cardId || c.card_id || c.cardID || c.card_id_num || c.unitId || '';
var name = c.name || c.characterName || c.cardName || c.unitName || c.subtitle || c.character || '';
var title = c.title || c.cardTitle || c.subtitle || c.card_title || '';
if (!name && c.subtitle) name = c.subtitle;
if (!name && c.title) name = c.title;
var rar = c.rarity || c.Rarity || 'UR';
var num = function (v, d) {
  var n = parseInt(v,10);
return Number.isFinite(n) ? n : d;
};
var art = c.imageURL || c.imageUrl || c.image_url || c.image || c.img || '';
return {
  id: String(id || ('custom-' + Date.now() + '-' + Math.random().toString(36).slice(2,6))),
      name: String(name || 'Custom character'), title: String(title || ''),
      rarity: String(rar).toUpperCase(), type: String(c.type || c.characterType || c.Type || '').toUpperCase(),
      unitClass: String(c.class || c.unitClass || c.characterClass || c.Class || ''),
      cost: num(c.cost,0), maxLevel: num(c.maxLevel || c.max_level, (String(rar).toUpperCase()==='LR' ? 150 : 120)),
      maxSALevel: num(c.maxSALevel || c.maxSa || c.max_sa_level, (String(rar).toUpperCase()==='LR' ? 20 : 10)),
      imageURL: String(art), leaderSkill: String(c.leaderSkill || c.leader_skill || ''),
      ezaLeaderSkill: String(c.ezaLeaderSkill || c.eza_leader_skill || ''),
      superAttack: String(c.superAttack || c.super_attack || c.sa || ''),
      ezaSuperAttack: String(c.ezaSuperAttack || c.eza_super_attack || ''),
      ultraSuperAttack: String(c.ultraSuperAttack || c.ultra_super_attack || ''),
      ezaUltraSuperAttack: String(c.ezaUltraSuperAttack || c.eza_ultra_super_attack || ''),
      passive: String(c.passive || c.passiveSkill || c.passive_skill || ''),
      ezaPassive: String(c.ezaPassive || c.eza_passive || ''),
      activeSkill: String(c.activeSkill || c.active_skill || ''),
      activeSkillCondition: String(c.activeSkillCondition || c.active_skill_condition || ''),
      ezaActiveSkill: String(c.ezaActiveSkill || c.eza_active_skill || ''),
      ezaActiveSkillCondition: String(c.ezaActiveSkillCondition || c.eza_active_skill_condition || ''),
      transformationCondition: String(c.transformationCondition || c.transformation_condition || ''),
      introSkill: String(c.introSkill || c.intro_skill || c.entranceAnimation || ''),
      standbySkill: String(c.standbySkill || c.standby_skill || ''),
      standbyCondition: String(c.standbyCondition || c.standby_condition || ''),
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
      linkLevel: num(c.linkLevel || c.linksLevel, 1), hasEza: Boolean(c.hasEza || c.eza || c.isEza || c.ezaLeaderSkill || c.ezaPassive || c.seza),
      ezaStage: String(c.ezaStage || (c.seza ? 'SEZA' : (c.hasEza || c.eza || c.isEza || c.ezaLeaderSkill || c.ezaPassive ? 'EZA' : 'none'))),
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
  var progressKeys=['level','sa','targetSA','copies','potential','linkLevel','hasEza','ezaStage','additional','critical','dodge','bronzeOrb','silverOrb','goldOrb','personalNote'];
state.box=state.box.map(function(old){
  var meta=state.catalog.find(function(c){
  return String(c.id)===String(old.id);
});
if(!meta)return old;
var merged=Object.assign({},meta);
progressKeys.forEach(function(k){
  if(old[k]!==undefined)merged[k]=old[k];
});
merged.stats=Object.assign({},meta.stats||{},old.stats||{});
return merged;
});
}

