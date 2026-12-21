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

