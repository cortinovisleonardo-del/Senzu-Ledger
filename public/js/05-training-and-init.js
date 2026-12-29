  function renderTraining() {
  var queue=state.box.filter(needsWork);
var totalLevels=queue.reduce(function(n,c){
  return n+Math.max(0,maxLevel(c)-Number(c.level));
},0);
var totalSA=queue.reduce(function(n,c){
  return n+Math.max(0,Number(c.targetSA||maxSA(c))-Number(c.sa));
},0);
$('#training-summary').innerHTML=queue.length
  ? '<b>'+queue.length+'</b> '+(queue.length===1?'card':'cards')+' below target. <b>'+totalLevels.toLocaleString()+'</b> levels and <b>'+totalSA.toLocaleString()+'</b> Super Attack levels to go.'
  : '';
var sort=$('#training-sort').value;
queue.sort(function(a,b){
  if(sort==='name')return String(a.name).localeCompare(String(b.name));
  if(sort==='level')return (maxLevel(b)-b.level)-(maxLevel(a)-a.level);
if(sort==='sa')return (Number(b.targetSA||maxSA(b))-b.sa)-(Number(a.targetSA||maxSA(a))-a.sa);
var pa=(maxLevel(a)-a.level)/maxLevel(a)+(Number(a.targetSA||maxSA(a))-a.sa)/maxSA(a);
var pb=(maxLevel(b)-b.level)/maxLevel(b)+(Number(b.targetSA||maxSA(b))-b.sa)/maxSA(b);
return pb-pa;
});
$('#upgrade-list').innerHTML=queue.map(function(c){
  var ll=Math.max(0,maxLevel(c)-Number(c.level)),sa=Math.max(0,Number(c.targetSA||maxSA(c))-Number(c.sa));
var farmUrl='https://www.google.com/search?q='+encodeURIComponent('Dokkan Battle '+c.name+' farmable Super Attack stage');
var goals=[];
if(ll)goals.push('<b>'+ll+'</b> '+(ll===1?'level':'levels'));
if(sa)goals.push('<b>'+sa+'</b> SA '+(sa===1?'level':'levels'));
return '<div class="upgrade-row">'+art(c,'upgrade-unit-art')+'<div class="upgrade-copy"><b>'+esc(c.name)+'</b><small>'+esc(c.title||'')+'</small><small class="upgrade-type type-'+esc(String(c.type).toLowerCase())+'">'+esc(c.rarity)+' '+esc(c.type)+'</small></div><div class="upgrade-metric tabular"><span>'+goals.join(', ')+' left</span><div class="upgrade-progress"><i style="width:'+progress(c)+'%"></i></div></div><div class="upgrade-actions"><button type="button" class="btn btn-quiet" data-open-card="'+esc(c.id)+'">Update</button><a class="text-btn" href="'+farmUrl+'" target="_blank" rel="noopener noreferrer">Find SA stage '+icon('external-link')+'</a></div></div>';
}).join('') || (state.box.length
  ? '<div class="synergy-empty"><b>Nothing left to train.</b><p>Every card has reached its level and Super Attack target.</p></div>'
  : '<div class="synergy-empty"><b>Your box is empty.</b><p>Add cards on the Box page and they will queue up here.</p></div>');
$('#materials-list').innerHTML=materialRows();
}
function materialRows() {
  var items=[['trainingItems','Training items'],['trainingLocations','Training locations'],['grandKais','Grand Kais'],['awakeningMedals','Awakening medals']];
  return items.map(function(x){
    var v=Number(state.resources[x[0]]||0);
    return '<label class="material-row"><span>'+esc(x[1])+'</span><input class="material-qty" type="number" min="0" value="'+v+'" data-resource="'+x[0]+'"></label>';
  }).join('');
}
function initTeamFromUrl() {
  var params = new URLSearchParams(location.search), encoded = params.get('team');
  if (!encoded) return;
  try {
    var d = JSON.parse(decodeURIComponent(escape(atob(encoded))));
    var ids = d.ids || d.team || [];
    // The link replaces the board, so keep what was on it.
    if (state.team.some(Boolean) || state.friend || state.subLeader) {
      state.savedTeams.push({
        name: (state.teamName || 'Untitled team') + ' (before shared link)',
        team: state.team.slice(), friend: state.friend, subLeader: state.subLeader,
        teamMode: state.teamMode, supportMemory: state.supportMemory, savedAt: new Date().toISOString()
      });
    }
    state.team = ids.map(function (id) {
      return id ? String(id) : null;
    }).slice(0, 6);
    while (state.team.length < 6) state.team.push(null);
    state.teamName = d.name || 'Shared team';
    state.friend = d.friend || null;
    state.subLeader = d.subLeader || null;
    state.teamMode = d.mode === 'clash' ? 'clash' : 'standard';
    state.supportMemory = d.supportMemory || null;
    state.view = 'team';
    toast('Shared team loaded. Your previous team is in Saved teams.', 'ok');
  } catch (_) {
    toast('That team link could not be read.', 'error');
  }
  // Drop the parameter, or every reload would overwrite the board again.
  params.delete('team');
  history.replaceState(null, document.title, location.pathname + (params.toString() ? '?' + params.toString() : ''));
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
  // Wired first so the update buttons work even if something later in startup fails.
  initLiveIntelState();
  wireLiveIntelEvents();
  if (storedStateUnreadable) toast('Your saved box could not be read. The original text was kept in browser storage, and nothing was deleted.', 'error');
  var hashView = location.hash.slice(1);
  if (VIEW_TITLES[hashView]) state.view = hashView;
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
if(state.dismissRibbon||state.box.length)$('#data-ribbon').hidden=true;
enrichBoxFromCatalog();
save();
renderBox();
if(portableSeedStatus.applied){
  toast('Loaded '+portableSeedStatus.boxAdded+' character'+(portableSeedStatus.boxAdded===1?'':'s')+'.','ok');
}else if(portableSeedStatus.pending&&window.__SENZU_PENDING_PORTABLE_SEED__){
  var pendingSeed=window.__SENZU_PENDING_PORTABLE_SEED__;
  var sb=pendingSeed.seededBoxState||{};
  var seedBox=Array.isArray(sb.box)?sb.box:[];
  var banner=document.createElement('div');
  banner.className='data-ribbon portable-seed-banner';
  banner.id='portable-seed-banner';
  banner.innerHTML='<span><b>Another box came with this page.</b> It holds '+seedBox.length+' character'+(seedBox.length===1?'':'s')+(Array.isArray(sb.savedTeams)&&sb.savedTeams.length?' and '+sb.savedTeams.length+' saved team'+(sb.savedTeams.length===1?'':'s'):'')+'. Your own box is untouched so far.</span><span class="seed-banner-actions"><button type="button" class="btn btn-quiet" id="seed-merge-btn">Add the missing cards</button><button type="button" class="btn btn-primary" id="seed-replace-btn">Replace my box</button><button type="button" class="icon-btn" id="seed-dismiss-btn" aria-label="Dismiss">'+icon('x')+'</button></span>';
  var boxView=$('#view-box');
  if(boxView)boxView.insertBefore(banner,boxView.firstChild);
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
    toast('Merged '+added+' new card'+(added===1?'':'s')+'.','ok');
  };
  $('#seed-replace-btn').onclick=function(){
    withUndo('Shared box loaded.',function(){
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
    });
    renderBox();
    renderTeam();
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
var bindAll=function(sel,ev,fn){
  $$(sel).forEach(function(el){ el.addEventListener(ev,fn); });
};
bindAll('#add-unit','click',openAddModal);
bindAll('#import-nav,#empty-import,#box-import','click',openImport);
bindAll('#export-nav,#box-export','click',openExport);
bindAll('#catalog-load','click',function(){ loadCatalog(false); });
bindAll('#ribbon-dismiss','click',function(){
  state.dismissRibbon=true;
  $('#data-ribbon').hidden=true;
  save();
});
var radarEl=$('#box-radar');
if(radarEl)radarEl.addEventListener('click',function(e){
  var blip=e.target.closest('[data-card-id]');
  if(blip){ openDetails(blip.dataset.cardId); return; }
  var sector=e.target.closest('[data-radar-type]');
  if(!sector)return;
  state.filters.type=state.filters.type===sector.dataset.radarType?'':sector.dataset.radarType;
  renderBox();
  save();
});
bindAll('#box-search','input',renderBox);
bindAll('#box-sort','change',renderBox);
$$('[data-filter-type]').forEach(function(b){
  b.onclick=function(){
    state.filters.type=state.filters.type===b.dataset.filterType?'':(b.dataset.filterType||'');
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
bindAll('#filter-clear','click',function(){
  state.filters={
  type:'',class:'',rarity:'',progress:''};
var search=$('#box-search');
if(search)search.value='';
renderBox();
save();
});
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
bindAll('#select-team-mode','click',function(){
  teamSelectMode=!teamSelectMode;
this.textContent=teamSelectMode?'Done':'Pick for team';
this.setAttribute('aria-pressed',String(teamSelectMode));
$('#card-grid').classList.toggle('is-picking',teamSelectMode);
if(teamSelectMode)toast('Click a card to put it in the next open team slot.');
});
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
    toast(nextMode === 'clash' ? 'Ultimate Clash: the second leader is your own card.' : 'Standard: the second leader is a friend.', 'ok');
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
    toast(hadTargetUnit ? 'Cards swapped.' : 'Card moved.', 'ok');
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
        toast('Now pick the slot to swap it with.');
      } else if (String(swapSourceSlot) === sk) {
        swapSourceSlot = null;
      } else {
        swapTeamSlots(swapSourceSlot, sk);
        swapSourceSlot = null;
        save();
        toast('Cards swapped.', 'ok');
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
        toast('Cards swapped.', 'ok');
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
    if (!state.team.some(Boolean) && !state.friend && !state.subLeader && !state.supportMemory) return;
    withUndo('Team cleared.', function () {
      state.team = [null, null, null, null, null, null];
      state.friend = null;
      state.subLeader = null;
      state.supportMemory = null;
    });
    activeSlot = null;
    swapSourceSlot = null;
    activeLinkTooltipEdge = null;
    renderTeam();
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
      toast('No leader skills are loaded yet. Load the card catalog on the Box page.', 'error');
      return;
    }
    var c = leaders[0];
    var already = state.team.indexOf(String(c.id));
    if (already > 0) state.team[already] = state.team[0];
    state.team[0] = String(c.id);
    if (state.teamMode !== 'clash' && !state.friend) state.friend = String(c.id);
    save();
    renderTeam();
    toast(c.name + ' set as leader: the highest-cost card you own with a leader skill.', 'ok');
  };
}

bindAll('#training-sort','change',renderTraining);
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
});
}
bindAll('#help-open','click',function(){
  showModal('How it works','','<ol class="help-steps">'+
    '<li><b>Fill your box.</b> Add cards by name, import a backup, or read them from screenshots. Loading the card catalog fills in kits and art.</li>'+
    '<li><b>Set each card\'s progress.</b> Open a card and choose My progress. The radar shows what is left: dots at the centre are done.</li>'+
    '<li><b>Build a team.</b> Click a slot to fill it. Numbers between slots are shared link skills.</li>'+
    '<li><b>Update events, summons and news.</b> Nothing is fetched until you press Update.</li></ol>'+
    '<p class="import-note">Everything is saved in this browser only, and the app never asks for your game login. Download a backup now and then.</p>'+
    '<p class="help-keys"><kbd>/</kbd> search <kbd>N</kbd> add a card <kbd>Esc</kbd> close</p>');
});
document.addEventListener('keydown',function(e){
  var typing=/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName||'');
  if(!typing&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!$('#modal-root').firstChild){
    if(e.key==='/'){
      var search=$('.view.active input[type="search"]');
      if(search){ e.preventDefault(); search.focus(); }
    }
    if(e.key==='n'||e.key==='N'){ e.preventDefault(); openAddModal(); }
  }
  if((e.key==='Enter'||e.key===' ')&&e.target.classList&&e.target.classList.contains('file-picker-label')){
    e.preventDefault();
    e.target.click();
  }
  // Escape closes only the top layer.
  if(e.key!=='Escape')return;
  if(document.getElementById('tv-preview-overlay')){ closeTvPreview(); return; }
  if(document.getElementById('dossier-compat-popover')){ removeCompatPopover(); return; }
  if($('#modal-root').firstChild){ closeModal(); return; }
  closeMoreMenu();
  if(activeLinkTooltipEdge){activeLinkTooltipEdge=null;drawRotationSvgLines();}
});
// One place that makes every dialog behave: page behind is inert, focus moves in, then back to the opener.
var dialogOpener=null;
new MutationObserver(function(){
  var root=$('#modal-root'), shell=$('.app-shell'), open=Boolean(root.firstChild);
  if(open&&!shell.inert){
    dialogOpener=document.activeElement;
    shell.inert=true;
    document.documentElement.classList.add('has-dialog');
  }else if(!open&&shell.inert){
    shell.inert=false;
    document.documentElement.classList.remove('has-dialog');
    var id=dialogOpener&&dialogOpener.dataset&&dialogOpener.dataset.cardId;
    var back=dialogOpener&&dialogOpener.isConnected?dialogOpener:(id&&$('.character-card[data-card-id="'+(window.CSS?CSS.escape(id):id)+'"]'));
    if(back)back.focus({preventScroll:true});
  }
  if(open&&!root.contains(document.activeElement)){
    var first=$('[data-detail-tab].active, .modal-content input, .modal-close, button',root);
    if(first)first.focus({preventScroll:true});
  }
}).observe($('#modal-root'),{childList:true});
window.addEventListener('hashchange',function(){
  var next=location.hash.slice(1);
  if(VIEW_TITLES[next]&&next!==activeView)setView(next);
});
if(cursorSettingFromUrl)save();
updateIntelBadges();
renderIntelStatus();
var startView=VIEW_TITLES[state.view]?state.view:'box';
history.replaceState(null,'',location.pathname+location.search+'#'+startView);
setView(startView);
if(typeof EventSource!=='undefined'&&location.protocol==='http:'&&location.hostname==='127.0.0.1'){
  var untilQuit=new EventSource('/api/until-quit');
  untilQuit.onopen=function(){ inWindowsApp=true; };
  untilQuit.onmessage=function(e){
    if(e.data!=='quit')return;
    untilQuit.close();
    window.close();
    // Still here: the browser keeps tabs that have visited other pages.
    document.body.innerHTML='<main class="quit-note"><h1>Senzu Ledger is closed</h1><p>Your box is saved. You can close this tab.</p></main>';
  };
}
}
  init();
})();
