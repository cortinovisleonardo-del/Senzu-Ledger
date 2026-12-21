/* Generated from the ordered Ledger source fragments. Edit the numbered source files, then run Build-Ledger-JavaScript.ps1. */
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



  function cardFromState(id) {
  return state.box.find(function(c){
  return String(c.id)===String(id);
}) || state.catalog.find(function(c){
  return String(c.id)===String(id);
});
}
function slotHtml(i) {
  var id=state.team[i], c=id?cardFromState(id):null, labels=['LEADER','UNIT 02','UNIT 03','UNIT 04','UNIT 05','UNIT 06'];
if (!c) return '<button class="team-slot '+(activeSlot===i?'active-slot':'')+'" data-slot="'+i+'"><div class="slot-empty"><b>ï¼‹</b><span>'+(activeSlot===i?'SELECT A UNIT':'ADD '+labels[i])+'</span></div></button>';
return '<div class="team-slot '+(activeSlot===i?'active-slot':'')+'" data-slot="'+i+'">'+art(c,'slot-art')+'<div class="slot-copy"><span class="slot-label">'+labels[i]+'</span><div class="slot-name">'+esc(c.name)+'</div><div class="slot-sub">'+esc(c.type)+' Â· LV '+esc(c.level)+'</div></div><button class="slot-remove" data-remove-slot="'+i+'" title="Remove">Ã—</button></div>';
}
function renderTeam() {
  $('#team-name-heading').textContent=state.teamName||'Untitled team';
$('#team-slots').innerHTML=state.team.map(function(_,i){
  return slotHtml(i);
}).join('');
var team=state.team.map(function(id){
  return id?cardFromState(id):null;
}).filter(Boolean);
var cost=team.reduce(function(n,c){
  return n+Number(c.cost||0);
},0);
$('#team-cost').textContent='COST '+(team.length?cost:'â€”');
var friend=state.friend?cardFromState(state.friend):null;
$('#team-friend').textContent=friend?'Friend: '+friend.name+' Ã—':'ï¼‹ Add friend leader';
$('#picker-count').textContent=state.box.length+' units';
renderPicker();
renderSynergy(team);
renderSavedTeams();
renderStats();
}
function renderSavedTeams() {
  var list=$('#saved-team-list'), count=$('#saved-team-count');
if(!list||!count)return;
count.textContent=state.savedTeams.length+' team'+(state.savedTeams.length===1?'':'s');
list.innerHTML=state.savedTeams.map(function(t,i){
  var n=(t.team||[]).filter(Boolean).length;
return '<div style="display:flex;align-items:center;border-bottom:1px solid #242f42"><button class="picker-unit" data-load-saved="'+i+'" style="flex:1;border:0"><span class="picker-thumb"><span class="art-initial">âŒ˜</span></span><span class="picker-copy"><b>'+esc(t.name||'Untitled team')+'</b><small>'+n+' / 6 units Â· '+new Date(t.savedAt||Date.now()).toLocaleDateString()+'</small></span><span class="picker-plus">â†—</span></button><button class="icon-btn" data-delete-saved="'+i+'" title="Delete saved team">Ã—</button></div>';
}).join('')||'<div class="synergy-empty">Saved teams will appear here. Use â€œSave teamâ€ above.</div>';
}
function renderPicker() {
  var q=norm($('#picker-search').value), type=$('#picker-type').value, cat=$('#picker-category').value;
var allcats=[];
state.box.forEach(function(c){(c.categories||[]).forEach(function(x){
  if(allcats.indexOf(x)<0)allcats.push(x);
});
});
var catSel=$('#picker-category'), old=catSel.value;
catSel.innerHTML='<option value="">Any category</option>'+allcats.sort().map(function(x){
  return '<option>'+esc(x)+'</option>';
}).join('');
if (allcats.indexOf(old)>=0) catSel.value=old;
var list=state.box.filter(function(c){
  var h=norm(c.name+' '+c.title+' '+(c.categories||[]).join(' '));
return (!q||h.indexOf(q)>=0)&&(!type||String(c.type).toUpperCase()===type)&&(!cat||c.categories.indexOf(cat)>=0);
});
$('#picker-list').innerHTML=list.map(function(c){
  var already=state.team.indexOf(String(c.id))>=0;
return '<button class="picker-unit '+(already?'in-team':'')+'" data-pick-id="'+esc(c.id)+'">'+art(c,'picker-thumb')+'<span class="picker-copy"><b>'+esc(c.name)+'</b><small>'+esc(c.type)+' Â· '+esc(c.rarity)+' Â· LV '+esc(c.level)+'</small></span><span class="picker-plus">'+(already?'âœ“':'ï¼‹')+'</span></button>';
}).join('') || '<div class="synergy-empty">No matching characters in your box yet.</div>';
}
function renderSynergy(team) {
  var box=$('#synergy-content'), chip=$('#synergy-chip');
if (!team.length) {
  chip.textContent='Add units to begin';
box.innerHTML='<div class="synergy-empty">Your team links, categories, and leader coverage will show here.</div>';
return;
}
var linkCounts={}, catCounts={};
team.forEach(function(c){(c.links||[]).forEach(function(x){
  linkCounts[x]=(linkCounts[x]||0)+1;
});(c.categories||[]).forEach(function(x){
  catCounts[x]=(catCounts[x]||0)+1;
});
});
var commonLinks=Object.keys(linkCounts).filter(function(k){
  return linkCounts[k]>1;
}).sort(function(a,b){
  return linkCounts[b]-linkCounts[a]||a.localeCompare(b);
});
var commonCats=Object.keys(catCounts).filter(function(k){
  return catCounts[k]===team.length&&team.length>1;
}).sort();
var leader=team[0], friend=state.friend?cardFromState(state.friend):null;
var leaderText=(String(leader.leaderSkill||'')+' '+String(friend&&(friend.ezaLeaderSkill||friend.leaderSkill)||'')).toLowerCase();
var covered=team.slice(1).filter(function(c){
  return (c.categories||[]).some(function(cat){
  return leaderText.indexOf(String(cat).toLowerCase())>=0;
});
}).length;
chip.textContent=covered+'/'+Math.max(0,team.length-1)+' covered';
box.innerHTML='<div class="synergy-grid"><div class="synergy-box"><h3>SHARED LINK SKILLS</h3><div class="tag-cloud">'+(commonLinks.length?commonLinks.slice(0,14).map(function(x){
  return '<span class="tag good">'+esc(x)+' Â· '+linkCounts[x]+'</span>';
}).join(''):'<span class="kit-empty">No shared links recorded yet.</span>')+'</div></div>'+
      '<div class="synergy-box"><h3>FULL-TEAM CATEGORIES</h3><div class="tag-cloud">'+(commonCats.length?commonCats.slice(0,12).map(function(x){
  return '<span class="tag">'+esc(x)+'</span>';
}).join(''):'<span class="kit-empty">No category is shared by every selected unit.</span>')+'</div></div></div>'+
      '<div class="leader-note"><b>'+esc(leader.name)+'</b> is in the leader slot'+(friend?' with friend leader <b>'+esc(friend.name)+'</b>':'')+'. '+(leader.leaderSkill?esc(leader.leaderSkill):'Add leader skill data to this card to review its coverage.')+'</div>';
}
function formatField(label,value) {
  if(!value)return '';
return '<article class="kit-block kit-skill-card"><h3>'+esc(label)+'</h3><p>'+esc(value)+'</p></article>';
}
function safeExternalUrl(value) {
  try {
  var u=new URL(String(value||''));
return u.protocol==='https:'&&(/(^|\.)dokkan\.fyi$|(^|\.)youtube\.com$|(^|\.)youtu\.be$/.test(u.hostname))?u.href:'';
} catch (_) {
  return '';
}
  }
function youtubeEmbed(value) {
  try {
  var u=new URL(String(value||'')), id=u.hostname==='youtu.be'?u.pathname.slice(1):u.searchParams.get('v')||((u.pathname.match(/\/embed\/([^/]+)/)||[])[1]);
return id?'https://www.youtube-nocookie.com/embed/'+encodeURIComponent(id):'';
} catch (_) {
  return '';
}
  }
function renderAnimations(c) {
  var items=(c.animations||[]).map(function(item){
  var url=safeExternalUrl(item.url);
if(!url)return '';
if(item.kind==='video'&&/\.(mp4|webm|mov|m3u8)(\?|$)/i.test(url))return '<div class="kit-animation"><b>'+esc(item.label||'Animation')+'</b><video controls preload="none" playsinline src="'+esc(url)+'"></video></div>';
var embed=youtubeEmbed(url);
if(embed)return '<div class="kit-animation"><b>'+esc(item.label||'Animation')+'</b><iframe loading="lazy" src="'+esc(embed)+'" title="'+esc(item.label||'Dokkan animation')+'" allow="accelerometer;autoplay;clipboard-write;encrypted-media;gyroscope;picture-in-picture;web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>';
return '<a class="kit-animation-link" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer"><span>'+esc(item.label||'Animation')+'</span><b>View &#8599;</b></a>';
}).filter(Boolean).join('');
if(!items){
  var source=safeExternalUrl(c.sourceUrl);
items=source?'<a class="kit-animation-link kit-source-link" href="'+esc(source)+'" target="_blank" rel="noopener noreferrer"><span>Open the DOKKAN.FYI character page for available animation previews</span><b>Open &#8599;</b></a>':'<div class="kit-empty">No public animation link is included in this record.</div>';
}
    return '<section class="kit-media-panel"><div class="kit-media-heading"><span class="section-kicker">BATTLE MOTION</span><h3>Animations &amp;special skills</h3></div><div class="kit-animation-list">'+items+'</div></section>';
}
function openDetails(id) {
  var c=cardFromState(id);
if(!c)return;
currentDetails=String(c.id);
detailTab='progress';
var root=$('#modal-root');
root.innerHTML='<div class="modal-backdrop" data-backdrop><section class="modal wide" role="dialog" aria-modal="true"><div class="modal-head"><div><span class="section-kicker">CARD DETAILS / '+esc(c.id)+'</span><h2>'+esc(c.name)+'</h2></div><button class="modal-close" data-close>Ã—</button></div><div class="modal-content" id="detail-content"></div></section></div>';
renderDetails();
root.querySelector('[data-close]').onclick=closeModal;
root.querySelector('[data-backdrop]').addEventListener('click',function(e){
  if(e.target===e.currentTarget)closeModal();
});
}
function renderDetails() {
  var c=cardFromState(currentDetails);
if(!c)return;
var content=$('#detail-content');
content.innerHTML='<div class="detail-hero"><div class="detail-art"'+palette(c)+'>'+(c.imageURL?'<img src="'+esc(c.imageURL)+'" alt="" referrerpolicy="no-referrer" onerror="this.remove()">':'')+'<span class="art-initial">'+esc(initials(c.name))+'</span></div><div><div class="detail-name">'+esc(c.name)+'</div><div class="detail-title">'+esc(c.title||'Card '+c.id)+'</div><div class="badges"><span class="badge">'+esc(c.type||'TYPE?')+'</span><span class="badge">'+esc(c.unitClass||'CLASS?')+'</span><span class="badge gold">'+esc(c.rarity||'RARITY?')+'</span>'+(c.hasEza?'<span class="badge">'+esc(c.ezaStage==='SEZA'?'SEZA':'EZA')+'</span>':'')+'</div><div class="detail-levelbar"><span>LEVEL '+esc(c.level)+' / '+maxLevel(c)+'</span><progress max="'+maxLevel(c)+'" value="'+Math.min(c.level,maxLevel(c))+'"></progress><span>SA '+esc(c.sa)+' / '+esc(c.targetSA||maxSA(c))+'</span></div></div></div>'+
      '<div class="detail-tabs"><button class="'+(detailTab==='progress'?'active':'')+'" data-tab="progress">My progress</button><button class="'+(detailTab==='kit'?'active':'')+'" data-tab="kit">Character kit</button><button class="'+(detailTab==='categories'?'active':'')+'" data-tab="categories">Links & categories</button></div>'+
      '<div class="detail-tab-panel '+(detailTab==='progress'?'active':'')+'" data-panel="progress"><div class="stat-editor-grid">'+fieldInput('Character name','name',c.name,'text')+fieldInput('Card title','title',c.title,'text')+fieldInput('Current level','level',c.level,'number',1,maxLevel(c))+fieldInput('Current SA level','sa',c.sa,'number',1,maxSA(c))+fieldInput('Target SA level','targetSA',c.targetSA||maxSA(c),'number',1,maxSA(c))+fieldInput('Copies owned','copies',c.copies,'number',1,99)+fieldSelect('Hidden Potential','potential',c.potential,[['0','Not unlocked'],['55','55%'],['69','69%'],['79','79%'],['90','90%'],['100','Rainbow']])+fieldInput('Average link level','linkLevel',c.linkLevel,'number',1,10)+fieldSelect('Awakening','ezaStage',c.ezaStage||'none',[['none','No EZA'],['EZA','EZA complete'],['SEZA','Super EZA complete']])+fieldInput('Additional attack','additional',c.additional||0,'number',0,30)+fieldInput('Critical hit','critical',c.critical||0,'number',0,30)+fieldInput('Dodge','dodge',c.dodge||0,'number',0,30)+fieldInput('HP (max)','hp',c.stats&&c.stats.hp||'','text')+fieldInput('ATK (max)','atk',c.stats&&c.stats.atk||'','text')+fieldInput('DEF (max)','def',c.stats&&c.stats.def||'','text')+fieldInput('Bronze skill orb','bronzeOrb',c.bronzeOrb||'','text')+fieldInput('Silver skill orb','silverOrb',c.silverOrb||'','text')+fieldInput('Gold skill orb','goldOrb',c.goldOrb||'','text')+'</div><div class="edit-field" style="margin-top:9px"><span>MY NOTES</span><input data-edit="personalNote" value="'+esc(c.personalNote||'')+'" placeholder="Farm route, team role, awakening targetâ€¦"></div><div class="modal-actions"><button class="btn btn-primary" data-save-detail>Save progress</button></div></div>'+
      '<div class="detail-tab-panel '+(detailTab==='kit'?'active':'')+'" data-panel="kit"><div class="kit-section-heading"><span class="section-kicker">FIELD GUIDE</span><h3>Character kit</h3><p>Full kit text and documented conditions for this card.</p></div><div class="kit-skill-grid">'+formatField('LEADER SKILL',c.ezaLeaderSkill||c.leaderSkill)+formatField('SUPER ATTACK',c.ezaSuperAttack||c.superAttack)+formatField('ULTRA SUPER ATTACK',c.ezaUltraSuperAttack||c.ultraSuperAttack)+formatField('PASSIVE SKILL',c.ezaPassive||c.passive)+formatField('INTRO / ENTRANCE',c.introSkill)+formatField('ACTIVE SKILL',c.ezaActiveSkill||c.activeSkill)+formatField('ACTIVE SKILL CONDITION',c.ezaActiveSkillCondition||c.activeSkillCondition)+formatField('STANDBY SKILL',c.standbySkill)+formatField('STANDBY CONDITION',c.standbyCondition)+formatField('TRANSFORMATION CONDITION',c.transformationCondition)+'</div>'+renderAnimations(c)+'<div class="kit-block kit-stats"><h3>MAX STATS</h3><p>HP '+esc(c.stats&&c.stats.hp||'--')+' &middot;ATK '+esc(c.stats&&c.stats.atk||'--')+' &middot;DEF '+esc(c.stats&&c.stats.def||'--')+' &middot;Ki multiplier '+esc(c.kiMultiplier||'--')+'</p></div></div>'+      '<div class="detail-tab-panel '+(detailTab==='categories'?'active':'')+'" data-panel="categories"><div class="kit-block"><h3>LINK SKILLS</h3><div class="tag-cloud">'+((c.links||[]).length?c.links.map(function(x){
  return '<span class="tag">'+esc(x)+'</span>';
}).join(''):'<span class="kit-empty">No link-skill data on this record.</span>')+'</div></div><div class="kit-block"><h3>CATEGORIES</h3><div class="tag-cloud">'+((c.categories||[]).length?c.categories.map(function(x){
  return '<span class="tag">'+esc(x)+'</span>';
}).join(''):'<span class="kit-empty">No category data on this record.</span>')+'</div></div></div>'+
      '<div class="detail-footer"><button class="danger-btn" data-remove-card>Remove from box</button><span class="subtle">Progress autosaves in this browser.</span></div>';
$$('.detail-tabs button',content).forEach(function(b){
  b.onclick=function(){
  detailTab=b.dataset.tab;
renderDetails();
};
});
$('[data-save-detail]',content).onclick=function(){
  saveDetail(content);
};
$('[data-remove-card]',content).onclick=function(){
  removeOwned(c.id);
closeModal();
};
}
function fieldInput(label,key,val,type,min,max) {
  var attr=type==='number'?' type="number" min="'+(min||1)+'" max="'+(max||999)+'"':' type="text"';
var value=key==='hp'||key==='atk'||key==='def'?' value="'+esc(val||'')+'"':' value="'+esc(val)+'"';
return '<label class="edit-field"><span>'+esc(label.toUpperCase())+'</span><input data-edit="'+esc(key)+'"'+attr+value+'></label>';
}
function fieldSelect(label,key,val,options) {
  return '<label class="edit-field"><span>'+esc(label.toUpperCase())+'</span><select data-edit="'+esc(key)+'">'+options.map(function(o){
  return '<option value="'+esc(o[0])+'"'+(String(o[0])===String(val)?' selected':'')+'>'+esc(o[1])+'</option>';
}).join('')+'</select></label>';
}
function saveDetail(root) {
  var c=ownedById(currentDetails);
if(!c)return;
$$('[data-edit]',root).forEach(function(input){
  var k=input.dataset.edit,v=input.value;
if(k==='hp'||k==='atk'||k==='def'){
  c.stats=c.stats||{};
c.stats[k]=v;
}
else if(['level','sa','targetSA','copies','potential','linkLevel','additional','critical','dodge'].indexOf(k)>=0)c[k]=Number(v||0);
else if(k==='hasEza')c.hasEza=v==='1';
else if(k==='ezaStage'){
  c.ezaStage=v;
c.hasEza=v!=='none';
}
else c[k]=v;
});
c.level=Math.max(1,Math.min(maxLevel(c),c.level));
c.sa=Math.max(1,Math.min(maxSA(c),c.sa));
c.targetSA=Math.max(1,Math.min(maxSA(c),c.targetSA));
save();
renderBox();
renderTeam();
renderTraining();
renderDetails();
toast('Character progress saved.','ok');
}
function closeModal() {
  stopLiveScan(false);
$('#modal-root').innerHTML='';
currentDetails=null;
}
function showModal(title,kicker,body,wide) {
  $('#modal-root').innerHTML='<div class="modal-backdrop" data-backdrop><section class="modal '+(wide?'wide':'')+'" role="dialog" aria-modal="true"><div class="modal-head"><div><span class="section-kicker">'+esc(kicker||'SENZU LEDGER')+'</span><h2>'+esc(title)+'</h2></div><button class="modal-close" data-close>Ã—</button></div><div class="modal-content">'+body+'</div></section></div>';
$('[data-close]').onclick=closeModal;
$('[data-backdrop]').addEventListener('click',function(e){
  if(e.target===e.currentTarget)closeModal();
});
}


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
$('#import-preview').before(scanPanel);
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
function openExport() {
  showModal('Backup your box','EXPORT / BACKUP', '<p class="lede">Save a portable copy of your box, progress, saved teams, and material counts.</p><div class="import-options"><div class="import-option"><b>JSON backup</b><p>Best for restoring everything in Senzu Ledger.</p><button class="text-btn" id="export-json">Download JSON backup ↘</button></div><div class="import-option"><b>CSV box list</b><p>Easy to inspect or edit in a spreadsheet.</p><button class="text-btn" id="export-csv">Download CSV ↘</button></div></div><div class="import-note">'+state.box.length+' cards · '+state.savedTeams.length+' saved teams · stored locally on this browser.</div>');
$('#export-json').onclick=function(){
  download('senzu-ledger-backup.json',JSON.stringify({
  format:'senzu-ledger',version:1,exportedAt:new Date().toISOString(),cards:state.box,team:state.team,friend:state.friend,teamName:state.teamName,savedTeams:state.savedTeams,resources:state.resources},null,2),'application/json');
toast('JSON backup downloaded.','ok');
};
$('#export-csv').onclick=function(){
  var cols=['id','name','title','rarity','type','unitClass','level','maxLevel','sa','targetSA','copies','potential','linkLevel'];
var rows=[cols.join(',')].concat(state.box.map(function(c){
  return cols.map(function(k){
  var v=k==='sa'?c.sa:k==='level'?c.level:(c[k]||'');
return '"'+String(v).replace(/"/g,'""')+'"';}).join(',');}));download('senzu-ledger-box.csv','\ufeff'+rows.join('\r\n'),'text/csv;charset=utf-8');toast('CSV downloaded.','ok');};}function download(name,content,type) {var a=document.createElement('a'),url=URL.createObjectURL(new Blob([content],{type:type}));a.href=url;a.download=name;a.click();setTimeout(function(){URL.revokeObjectURL(url);},1000);}function addTeamUnit(id) {id=String(id);if(activeSlot===null)activeSlot=state.team.findIndex(function(x){return !x;});if(activeSlot<0){toast('Your six team slots are full. Select a slot first.','error');return;}state.team[activeSlot]=id;activeSlot=null;save();renderTeam();renderBox();toast('Placed in team.','ok');}function openShare() {var payload={name:state.teamName,ids:state.team,friend:state.friend};var url=location.href.split('?')[0]+'?team='+encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify(payload)))));showModal('Share this team','TEAM / EXPORT', '<p class="lede">This link contains card IDs and slot order. It does not include your full box or progress.</p><textarea class="team-share-text" id="share-url" readonly>'+esc(url)+'</textarea><div class="modal-actions"><button class="btn btn-quiet" data-close>Close</button><button class="btn btn-primary" id="copy-share">Copy team link</button></div>');$('#copy-share').onclick=function(){navigator.clipboard.writeText($('#share-url').value).then(function(){toast('Team link copied.','ok');}).catch(function(){$('#share-url').select();document.execCommand('copy');toast('Team link copied.','ok');});};}function openFriendPicker() {var q='';function paint() {var search=norm(q), all=state.box.concat(state.catalog.filter(function(c){return !state.box.some(function(x){return String(x.id)===String(c.id);});}));var shown=all.filter(function(c){return !search||norm(c.name+' '+c.title+' '+c.id).indexOf(search)>=0;}).slice(0,60);var list=$('#friend-results');if(!list)return;list.innerHTML=shown.map(function(c){return '<button class="search-result" data-friend-id="'+esc(c.id)+'">'+art(c,'picker-thumb')+'<span><b>'+esc(c.name)+'</b><small>'+esc(c.title)+' · '+esc(c.rarity)+' '+esc(c.type)+'</small></span><span class="result-add">Choose</span></button>';}).join('')||'<div class="synergy-empty">No matching card. Load the catalog or add a card first.</div>';$$('[data-friend-id]',list).forEach(function(b){b.onclick=function(){state.friend=String(b.dataset.friendId);save();renderTeam();closeModal();toast('Friend leader selected.','ok');};});}showModal('Choose a friend leader','TEAM / FRIEND SLOT','<div class="search-modal-input"><input id="friend-search" placeholder="Search your box or catalog…"></div><div class="search-results" id="friend-results"></div><div class="modal-actions"><button class="btn btn-quiet" id="remove-friend">Clear friend slot</button></div>',true);$('#friend-search').oninput=function(){q=this.value;paint();};$('#remove-friend').onclick=function(){state.friend=null;save();renderTeam();closeModal();};paint();}function saveTeam() {if(!state.team.some(Boolean)){toast('Add at least one unit before saving a team.','error');return;}var build={name:state.teamName,team:state.team.slice(),friend:state.friend,savedAt:new Date().toISOString()};state.savedTeams.push(build);save();renderSavedTeams();toast('Team saved in your backup.','ok');}
  function openAddModal() {
  currentSearch='';
fyiSearchResults=[];
fyiSearchStatus='idle';
fyiSearchType='';
fyiSearchRarity='';
showModal('Add a character','CARD CATALOG', '<div class="fyi-search-note"><span class="fyi-live-dot"></span><span><b>Search all DOKKAN.FYI characters</b><small>Live results include current cards beyond your saved box and the limited offline catalog.</small></span></div><div class="search-modal-input"><input id="catalog-search-input" placeholder="Search name, title, ID, type, rarity, or category..." autocomplete="off"><button class="btn btn-quiet" id="manual-add">Add manually</button></div><div class="catalog-filter-row"><label>TYPE <select id="catalog-type-filter"><option value="">Any type</option><option>AGL</option><option>TEQ</option><option>INT</option><option>STR</option><option>PHY</option></select></label><label>RARITY <select id="catalog-rarity-filter"><option value="">Any rarity</option><option>LR</option><option>UR</option><option>SSR</option><option>SR</option><option>R</option><option>N</option></select></label><span id="fyi-search-status" class="fyi-search-status">Type at least 2 characters to search the live database.</span></div><div class="search-results fyi-search-results" id="catalog-results"></div><div class="modal-actions"><button class="text-btn" id="search-load-catalog">Load / refresh offline catalog</button><button class="btn btn-quiet" id="download-latest-catalog">Download latest character list</button></div>',true);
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
if(norm(currentSearch).length<2 && !fyiSearchType && !fyiSearchRarity){
  fyiSearchResults=[];
fyiSearchStatus='idle';
renderSearchResults(currentSearch);
return;
}
    fyiSearchStatus='loading';
renderSearchResults(currentSearch);
fyiSearchTimer=setTimeout(requestFYISearch,220);
}
function markdownClean(value) {
  return String(value||'').replace(/!\[([^\]]*)\]\([^)]*\)/g,'$1').replace(/\[([^\]]+)\]\([^)]*\)/g,'$1').replace(/\*\*|__|\*|~~|`/g,'').trim();
}
function markdownSection(markdown,heading) {
  var at=markdown.indexOf('## '+heading);
if(at<0)return '';
var from=markdown.indexOf('\n',at)+1,next=markdown.slice(from).search(/^##\s+/m);
return markdown.slice(from,next<0?markdown.length:from+next).trim();
}
function markdownPlain(value) {
  return String(value||'').split('\n').map(markdownClean).filter(Boolean).join('\n');
}
function markdownList(value) {
  return String(value||'').split('\n').map(function(line){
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
  var title=markdown.match(/^# \[(.+?)\] (.+)$/m),rt=markdown.match(/^- Rarity and Type: (\w+) (Super|Extreme) (AGL|TEQ|INT|STR|PHY)/m);
  if(!title||!rt)throw new Error('DOKKAN.FYI returned an unreadable character Markdown page.');
  var stats=markdownSection(markdown,'Stats'),stat=function(name){
    var m=stats.match(new RegExp('^\\| '+name+' \\| \\d+ \\| (\\d+) \\|','m'));
    return m?Number(m[1]):'';
  };
  function matchHeadingBlock(md, pattern) {
    var m = md.match(new RegExp('^(#{2,4})\\s+.*(?:' + pattern + ').*$[\\s\\S]*?(?=^\\1\\s+|\\Z)', 'mi'));
    return m ? m[0] : '';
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
  var supers=markdownSection(markdown,'Super Attacks');
  var passive=markdownSection(markdown,'Passive Skill');
  var active=markdownSection(markdown,'Active Skill') || markdownSection(markdown,'Active Skills') || matchHeadingBlock(markdown,'Active\\s+Skills?');
  var standby=markdownSection(markdown,'Standby Skill') || markdownSection(markdown,'Standby Skills') || matchHeadingBlock(markdown,'(?:Standby|Finish)\\s+Skills?');
  var introBlock=matchHeadingBlock(passive,'Entrance\\s+Animation|Entrance\\s+Effect|Intro\\b') || matchHeadingBlock(markdown,'Entrance\\s+Animation|Entrance\\s+Effect|Intro\\b');
  var intro=(introBlock.match(/^#{2,4}\s+.*$/m)||[])[0]||'';

  var mdImages=Array.from(markdown.matchAll(/!\[([^\]]*)\]\(([^)\s]+)\)/g)).map(function(m){
    return {alt:m[1],url:resolveAssetUrl(m[2])};
  });
  var htmlImages=Array.from(markdown.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)).map(function(m){
    return {alt:'',url:resolveAssetUrl(m[1])};
  });
  var imageLinks=mdImages.concat(htmlImages).filter(function(x){ return /^https?:\/\//i.test(x.url); });

  var normalizedName=norm(title[2]);
  var art=imageLinks.find(function(x){
    return /_cutin\.png|_thumb\.png/i.test(x.url);
  }) || imageLinks.find(function(x){
    return norm(x.alt).indexOf(normalizedName)>=0 && !/cha_rare|cha_type|frame|skill|link|category/i.test(x.alt + ' ' + x.url);
  }) || imageLinks.find(function(x){
    return !/cha_rare|cha_type|frame|skill|link|category|icon-/i.test(x.alt + ' ' + x.url);
  });

  var ultra=supers.split(/^###\s+/m).filter(function(x){
    return /Ultra Super Attack/i.test(x.slice(0,180));
  }).join('\n');
  var passiveText=markdownPlain(passive),activeText=markdownPlain(active),standbyText=markdownPlain(standby);
  var fullKitText=[passiveText,activeText,standbyText,markdownPlain(supers)].join('\n');

  var introText=introBlock ? (markdownPlain(introBlock.replace(/^#{2,4}\s+.*$/m,'')) || markdownPlain(intro)) : '';
  if (!introText && /entrance\s+animation|upon\s+the\s+character'?s\s+entrance/i.test(passiveText)) {
    var introSentence = passiveText.match(/[^.\n]*(?:entrance\s+animation|upon\s+the\s+character'?s\s+entrance)[^.\n]*/i);
    introText = introSentence ? introSentence[0].trim() : 'Entrance Animation';
  }
  var cleanActive = activeText.replace(/^Condition:.*$/mi,'').trim();
  if (!cleanActive && /\bactive\s+skill\b/i.test(fullKitText)) {
    cleanActive = 'Active Skill';
  }
  var cleanStandby = standbyText.replace(/^Condition:.*$/mi,'').trim();
  if (!cleanStandby && /\b(?:standby|finish)\s+skill\b|enters?\s+standby/i.test(fullKitText)) {
    cleanStandby = 'Standby Skill';
  }

  var safeId = encodeURIComponent(String(id).trim());
  var defaultCutin = [cdnHost, 'assets', 'en', 'character', 'card', safeId, 'card_' + safeId + '_cutin.png'].join('/');
  var resolvedImg = resolveAssetUrl(thumbnailUrl) || (art ? art.url : '') || defaultCutin;

  return {
    id:String(id),name:title[2].trim(),title:title[1].trim(),rarity:rt[1],class:rt[2],type:rt[3],cost:Number((markdown.match(/^- Cost: (\d+)/m)||[])[1]||0),maxLevel:Number((markdown.match(/^- Max Level: (\d+)/m)||[])[1]||120),maxSALevel:Number((markdown.match(/^- Max Super Attack Level: (\d+)/m)||[])[1]||10),leaderSkill:markdownPlain(markdownSection(markdown,'Leader Skill')),superAttack:markdownPlain(supers),ultraSuperAttack:markdownPlain(ultra),passive:passiveText,activeSkill:cleanActive,activeSkillCondition:(activeText.match(/^Condition:\s*(.*)$/mi)||[])[1]||'',standbySkill:cleanStandby,hasKoScreen:/k\.?o\.?\s*(?:screen|animation)/i.test(fullKitText+'\n'+markdown),standbyCondition:(standbyText.match(/^Condition:\s*(.*)$/mi)||[])[1]||'',introSkill:introText,transformationCondition:markdownPlain(markdownSection(markdown,'Transformation Path')),links:Array.from(markdownSection(markdown,'Link Skills').matchAll(/^- \*\*(.+?)\*\*/gm),function(m){
      return m[1];
    }),categories:markdownList(markdownSection(markdown,'Categories')).map(function(x){
      return x.replace(/\s+\(.*$/,'');
    }),maxLevelHP:stat('HP'),maxLevelAttack:stat('ATK'),maxDefence:stat('DEF'),imageURL:resolvedImg,animations:markdownAnimations(markdown,[['Intro',introBlock],['Super Attack',supers],['Passive',passive],['Active Skill',active],['Standby Skill',standby]]),sourceUrl:[siteHost, 'characters', safeId].join('/')
  };
}
if(!window.senzuCatalogHeartbeat){
  window.senzuCatalogHeartbeat=window.setInterval(function(){
  if(document.visibilityState==='visible')fetch('http://127.0.0.1:43871/api/health',{
  mode:'cors',credentials:'omit',cache:'no-store'}).catch(function(){});
},60000);
}
  async function requestFYISearch() {
  var raw=String(currentSearch||'').trim(), id=++fyiSearchRequest;
  if(norm(raw).length<2 && !fyiSearchType && !fyiSearchRarity){
    fyiSearchStatus='idle';
    renderSearchResults(raw);
    return;
  }
  fyiSearchStatus='loading';
  renderSearchResults(raw);
  var params=new URLSearchParams({
    q:raw,type:fyiSearchType,rarity:fyiSearchRarity});
  var localHost = ['http:', '', '127.0.0.1:43871', 'api', 'search'].join('/') + '?' + params.toString();
  try {
    var response=await fetch(localHost,{
      method:'GET',mode:'cors',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(45000)});
    var data=await response.json();
    if(!response.ok)throw new Error(data.error||'Local catalog request failed.');
    if(id!==fyiSearchRequest)return;
    fyiSearchResults=(Array.isArray(data.cards)?data.cards:[]).map(function(item){
      try{
        return typed(parsePublicFYICard(item.id,item.markdown,item.imageURL));
      }catch(_){
        return null;
      }}).filter(Boolean);
    fyiSearchStatus='ready';
  } catch(error) {
    if(id!==fyiSearchRequest)return;
    fyiSearchResults=[];
    fyiSearchStatus='error';
  }
  if($('#catalog-results'))renderSearchResults(currentSearch);
}
function renderSearchResults(q) {
  var n=norm(q), typeFilter=fyiSearchType, rarityFilter=fyiSearchRarity, local=state.catalog.filter(function(c){
  return (!n||norm(c.name+' '+c.title+' '+c.id).indexOf(n)>=0)&&(!typeFilter||String(c.type).toUpperCase()===typeFilter)&&(!rarityFilter||String(c.rarity).toUpperCase()===rarityFilter);
}), seenIds={}, seenCards={}, results=[];
fyiSearchResults.concat(local).sort(function(a,b){return (ownedById(a.id)?1:0)-(ownedById(b.id)?1:0);}).forEach(function(c){
  var id=String(c.id),identity=[norm(c.name),norm(c.title),String(c.rarity).toUpperCase(),String(c.type).toUpperCase(),norm(c.leaderSkill),norm(c.superAttack),norm(c.passive),norm(c.activeSkill),norm(c.standbySkill),norm(c.transformationCondition)].join('|');
if(seenIds[id]||(n&&norm(c.name+' '+c.title+' '+c.id).indexOf(n)<0)||!(!typeFilter||String(c.type).toUpperCase()===typeFilter)||!(!rarityFilter||String(c.rarity).toUpperCase()===rarityFilter))return;
seenIds[id]=1;
if(seenCards[identity])return;
seenCards[identity]=1;
results.push(c);
});
results=results.slice(0,40);
var status=$('#fyi-search-status');
if(status){
  var hiddenDuplicates=Math.max(0,fyiSearchResults.length-results.length);
status.textContent=fyiSearchStatus==='loading'?'Searching the full public character database...':fyiSearchStatus==='ready'?(fyiSearchResults.length?results.length+' live results'+(hiddenDuplicates?' Â· '+hiddenDuplicates+' duplicate entries merged':''):'No live matches - showing saved catalog matches'):fyiSearchStatus==='error'?'The local catalog service could not reach DOKKAN.FYI. Open the Ledger from Senzu Command Deck and retry.':'Type at least 2 characters to search the live database.';
status.dataset.state=fyiSearchStatus;
}
if(!results.length){
  $('#catalog-results').innerHTML='<div class="fyi-search-empty"><b>'+(fyiSearchStatus==='loading'?'Searching DOKKAN.FYI...':'No matching characters yet')+'</b><span>'+(fyiSearchStatus==='error'?'Check your connection, open the Ledger from Senzu Command Deck, and retry.':'Try a shorter name or choose another type / rarity.')+'</span></div>';
return;
}
    $('#catalog-results').innerHTML=results.map(function(c){
  var owned=ownedById(c.id), skill=c.passive||c.standbySkill||c.activeSkill||c.superAttack||'';
return '<button class="search-result fyi-search-card" data-catalog-id="'+esc(c.id)+'">'+art(c,'picker-thumb')+'<span class="fyi-result-copy"><b>'+esc(c.name)+'</b><small>'+esc(c.title||'Character')+' &middot; '+esc(c.rarity)+' '+esc(c.type)+' &middot; '+esc(c.unitClass||'')+' &middot;ID '+esc(c.id)+'</small>'+(skill?'<span class="fyi-result-preview">'+esc(skill.slice(0,145))+(skill.length>145?'...':'')+'</span>':'')+'<span class="fyi-result-tags">'+(c.introSkill?'<i>INTRO</i>':'')+(c.standbySkill?'<i>STANDBY</i>':'')+(c.activeSkill?'<i>ACTIVE</i>':'')+(c.hasKoScreen?'<i>KO SCREEN</i>':'')+(c.hasKoScreen?'<i>KO SCREEN</i>':'')+((c.animations||[]).length?'<i>'+c.animations.length+' ANIMATIONS</i>':'')+'</span></span><span class="result-add">'+(owned?'Owned &middot; + copy':'&#43;Add')+'</span></button>';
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
btn.textContent='Loading catalogâ€¦';
}
if(!fromStartup)toast('Connecting to the community card catalogâ€¦');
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
$('#data-ribbon').innerHTML='<span class="ribbon-icon">âœ“</span><span><b>'+state.catalog.length.toLocaleString()+' catalog records loaded.</b> This community feed covers UR/LR cards;keep any other records in your imported box. Card images and kits are sourced from the feed.</span><button id="ribbon-dismiss" aria-label="Dismiss">Ã—</button>';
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
btn.innerHTML='<span>â†»</span> Load card catalog';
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
  var params=new URLSearchParams(location.search), encoded=params.get('team');
if(!encoded)return;
try{
  var d=JSON.parse(decodeURIComponent(escape(atob(encoded))));
var ids=d.ids||d.team||[];
state.team=ids.map(function(id){
  return id?String(id):null;
}).slice(0,6);
while(state.team.length<6)state.team.push(null);
state.teamName=d.name||'Shared team';
state.friend=d.friend||null;
toast('Team slots loaded from the shared link.');
}
    catch(_){
  toast('Could not read that team link.','error');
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
if(state.dismissRibbon)$('#data-ribbon').hidden=true;
save();
renderBox();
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
$('#filters-toggle').onclick=function(){
  $('#filter-panel').hidden=!$('#filter-panel').hidden;
};
    ['type','class','rarity','progress'].forEach(function(k){
  $('#filter-'+k).onchange=function(){
  state.filters[k]=this.value;
renderBox();
save();
};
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
$('#team-slots').addEventListener('click',function(e){
  var rm=e.target.closest('[data-remove-slot]');
if(rm){
  e.stopPropagation();
state.team[Number(rm.dataset.removeSlot)]=null;
save();
renderTeam();
return;
}
var slot=e.target.closest('[data-slot]');
if(slot){
  activeSlot=Number(slot.dataset.slot);
renderTeam();
}
    });
$('#picker-list').addEventListener('click',function(e){
  var b=e.target.closest('[data-pick-id]');
if(!b)return;
var id=String(b.dataset.pickId);
if(state.team.indexOf(id)>=0){
  toast('That card is already in this team.');
return;
}addTeamUnit(id);
});
$('#picker-search').oninput=renderPicker;
$('#picker-type').onchange=renderPicker;
$('#picker-category').onchange=renderPicker;
$('#team-clear').onclick=function(){
  state.team=[null,null,null,null,null,null];
activeSlot=null;
save();
renderTeam();
};
$('#team-friend').onclick=openFriendPicker;
$('#team-save').onclick=saveTeam;
$('#team-export').onclick=openShare;
$('#team-rename').onclick=function(){
  var name=prompt('Name this team',state.teamName||'Untitled team');
if(name&&name.trim()){
  state.teamName=name.trim();
save();
renderTeam();
}};
$('#team-suggest').onclick=function(){
  if(!state.box.length){
  toast('Add cards to your box first.','error');
return;
}
var leaders=state.box.filter(function(c){
  return c.leaderSkill||c.ezaLeaderSkill;
}).sort(function(a,b){
  return Number(b.cost)-Number(a.cost);
});
if(!leaders.length){
  toast('No leader-skill text is loaded yet.','error');
return;
}
var c=leaders[0];
state.team[0]=String(c.id);
activeSlot=1;
save();
renderTeam();
toast('Suggested '+c.name+' as leader. Check its coverage in the readout.','ok');
};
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
  showModal('How to use your box','QUICK GUIDE', '<div class="kit-block"><h3>1 · BRING IN YOUR BOX</h3><p>Import a JSON/CSV card list, or load the community catalog and add owned characters by name. A screenshot OCR assist can read visible names. Most in-game box grids show art without a readable name, so for those use a visual matcher that exports card IDs.</p></div><div class="kit-block"><h3>2 · REVIEW EVERY CARD</h3><p>Open a card to edit level, SA target, copies, Hidden Potential, link level, stats, notes, and EZA state. The character-kit tab displays any kit fields in the imported record.</p></div><div class="kit-block"><h3>3 · BUILD AND TRAIN</h3><p>Choose six units, tap a slot to target it, then select a unit. The Training Lab sorts cards by levels and SA still needed and links out to current item/event references.</p></div><div class="import-note">The bundled community catalog is an optional UR/LR card feed;it is not a complete game dump. Your imported cards and progress remain in this browser. Export backups regularly.</div>');
};
$('#team-name-heading').ondblclick=$('#team-rename').onclick;
$('#team-slots').addEventListener('contextmenu',function(e){
  var s=e.target.closest('[data-slot]');
if(!s)return;
e.preventDefault();
var id=state.team[Number(s.dataset.slot)];
if(id)openDetails(id);
});
$('#saved-team-list').addEventListener('click',function(e){
  var del=e.target.closest('[data-delete-saved]');
if(del){
  e.stopPropagation();
state.savedTeams.splice(Number(del.dataset.deleteSaved),1);
save();
renderSavedTeams();
return;
}
var load=e.target.closest('[data-load-saved]');
if(load){
  var t=state.savedTeams[Number(load.dataset.loadSaved)];
if(!t)return;
state.team=(t.team||[]).slice(0,6);
while(state.team.length<6)state.team.push(null);
state.friend=t.friend||null;
state.teamName=t.name||'Untitled team';
save();
renderTeam();
toast('Saved team loaded.','ok');
}
    });
document.addEventListener('keydown',function(e){
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){
  e.preventDefault();
openAddModal();
}
if(e.key==='Escape')closeModal();
});
renderStats();
if(cursorSettingFromUrl)save();
}
  init();
})();

