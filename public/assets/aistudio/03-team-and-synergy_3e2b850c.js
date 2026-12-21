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

