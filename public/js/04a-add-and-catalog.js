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

