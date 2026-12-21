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

