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

