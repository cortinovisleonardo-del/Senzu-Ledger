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