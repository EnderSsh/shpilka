'use strict';
(function(){
var REPO='EnderSsh/shpilka',API='https://api.github.com/repos/'+REPO;
var projects=(window.SHPILKA_PROJECTS||[]).map(function(p){return JSON.parse(JSON.stringify(p))});
var token='', connected=false, changed=false, busy=false, importMode=false, importedZip=null;
var DRAFTKEY='shpilka-admin-local-draft-v1',draftRestored=false;
try{var saved=JSON.parse(localStorage.getItem(DRAFTKEY)||'null');if(saved&&Array.isArray(saved.projects)){projects=saved.projects;changed=true;draftRestored=true}}catch(e){console.warn('Unable to restore local draft',e)}
function saveLocalDraft(){try{if(pending.size){localStorage.removeItem(DRAFTKEY);return false}localStorage.setItem(DRAFTKEY,JSON.stringify({projects:projects,storedAt:Date.now(),baseSha:remoteBaseSha}));return true}catch(e){console.warn('Local draft storage failed',e);return false}}
var pending=new Map(), previews=new Map(), uploadedCache=new Map(), editIndex=-1, editPhotos=[], editCover='', showAllPhotos=false;
var remoteBaseSha=draftRestored&&saved.baseSha||null, comparisonBase=null, connecting=false, photosProcessing=false, editorSubmitting=false, editorOpen=false;
var $=function(id){return document.getElementById(id)};
function msg(s){$('message').textContent=s; if($('listStatus'))$('listStatus').textContent=s}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c]})}
function slug(s){return String(s||'projekt').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,70)||'projekt'}
function uniqueID(t){var base=slug(t), id=base, i=2;while(projects.some(function(p){return p.id===id})){id=base+'-'+i++}return id}
function imagePath(item) {
  var src=typeof item==='string'?item:item&&item.src;
  return String(src||'').replace(/^\//,'');
}
function photoRefs(list) {
  var refs=new Map();
  list.forEach(function(project){
    var items=(project.images||[]).slice();
    if(project.cover)items.push(project.cover);
    items.forEach(function(item,index){
      var path=imagePath(item);
      if(!path.startsWith('realizacie/foto/'))return;
      if(path.includes('\\')||path.split('/').some(s=>!s||s==='..'||s==='.')||/[?#]/.test(path))
        throw new Error('Neplatná cesta fotografie v projekte '+project.title+'.');
      if(!refs.has(path))refs.set(path,project.title+' ('+(project.area||project.location||project.id)+'), '+
        (index===(project.images||[]).length?'titulná fotografia':'foto '+(index+1))+' – '+path.split('/').pop());
    });
  });
  return refs;
}
var sourceCache=new Map();
function managedPhoto(entry){
  // Limit deletion to ordinary image files in managed project directories.
  return entry.type==='blob'&&entry.mode==='100644'&&
    /^realizacie\/foto\/[a-z0-9_-][a-z0-9_.-]*\/[a-z0-9_-][a-z0-9_.-]*\.(?:jpe?g|png|webp)$/i.test(entry.path);
}
async function cleanupPlan(listing,previous,keep){
  if(listing.truncated)throw new Error('Zoznam súborov z GitHubu nie je úplný.');
  var candidates=listing.tree.filter(entry=>managedPhoto(entry)&&!keep.has(entry.path));
  var plan={removed:[],archived:[],protected:[]};
  if(!candidates.length)return plan;
  // Inspect the exact version we are updating, including service images,
  // portfolio fallback covers, structured data and social sharing images.
  // The new selection replaces projects.js, so do not scan the old one.
  var sources=listing.tree.filter(entry=>entry.type==='blob'&&
    !entry.path.startsWith('admin/')&&entry.path!=='realizacie/projects.js'&&
    /\.(?:html?|js|mjs|css|json|xml|md|txt|svg|webmanifest|yaml|yml)$/i.test(entry.path));
  var used=new Set(),cursor=0;
  async function inspect(){
    while(cursor<sources.length){
      var entry=sources[cursor++];
      var copy=sourceCache.get(entry.sha);
      if(copy===undefined){
        var response=await api('/git/blobs/'+entry.sha);
        if(response.truncated||response.sha!==entry.sha)throw new Error('Neúplný súbor: '+entry.path);
        copy=entry.size===0?'':decodeGithubText(response);
        copy=copy.replace(/\\\//g,'/').replace(/%[\da-f]{2}/ig,m=>String.fromCharCode(parseInt(m.slice(1),16)));
        sourceCache.set(entry.sha,copy);
      }
      for(var file of candidates){
        var suffix=file.path.slice('realizacie/foto/'.length);
        if(copy.includes(suffix))used.add(file.path);
      }
    }
  }
  await Promise.all([inspect(),inspect(),inspect()]);
  candidates.forEach(function(entry){
    if(used.has(entry.path))plan.protected.push(entry);
    else if(previous.has(entry.path))plan.removed.push(entry);
    else plan.archived.push(entry);
  });
  return plan;
}
function reviewRemoval(plan,description,cleanupOnly){
  var dialog=$('removeReview'),toggle=$('includeArchive'),apply=$('deleteConfirm');
  var preview=$('deleteFiles');
  $('deleteNote').textContent=description;
  $('archiveChoice').hidden=cleanupOnly||!plan.archived.length;
  $('archiveLabel').textContent='Zahrnúť aj staršie nepoužívané fotografie ('+plan.archived.length+')';
  $('protectedNote').textContent=plan.protected.length?
    'Na iných stránkach webu zostávajú použité fotografie ('+plan.protected.length+'). Tieto súbory sa zachovajú.':'';
  toggle.checked=true;
  $('deletePreview').open=false;
  var selection=[];
  function refresh(){
    selection=plan.removed.concat(toggle.checked?plan.archived:[]);
    var mb=selection.reduce((s,f)=>s+f.size,0)/1048576;
    $('deleteCount').textContent='Súbory na odstránenie: '+selection.length+' ('+mb.toLocaleString('sk-SK',{maximumFractionDigits:1})+' MB)';
    apply.textContent=selection.length?(cleanupOnly?'Odstrániť súbory ('+selection.length+')':'Publikovať a odstrániť súbory ('+selection.length+')'):'Publikovať bez čistenia';
    $('deletePreview').hidden=!selection.length;
    preview.replaceChildren();
    if($('deletePreview').open)renderPreview();
  }
  function renderPreview(){
    preview.replaceChildren();
    var groups=new Map();
    selection.forEach(function(file){
      var folder=file.path.split('/')[2],box=groups.get(folder);
      if(!box){
        var title=document.createElement('h3');title.textContent=folder;preview.appendChild(title);
        box=document.createElement('div');box.className='deleteThumbs';preview.appendChild(box);groups.set(folder,box);
      }
      var link=document.createElement('a');link.href='/'+file.path;link.target='_blank';link.rel='noopener';
      var picture=document.createElement('img');picture.alt=file.path.split('/').pop();picture.loading='lazy';picture.src=link.href;
      link.appendChild(picture);link.appendChild(document.createTextNode(picture.alt));box.appendChild(link);
    });
  }
  $('deletePreview').ontoggle=()=>{if($('deletePreview').open)renderPreview()};
  toggle.onchange=refresh;refresh();
  return new Promise(function(resolve){
    dialog.onclose=function(){
      var result=dialog.returnValue==='delete'?selection:null;
      preview.replaceChildren();dialog.onclose=null;resolve(result);
    };
    $('deleteCancel').onclick=()=>dialog.close('cancel');
    apply.onclick=()=>dialog.close('delete');
    dialog.returnValue='cancel';
    dialog.showModal();
  });
}

function countImages(list){return list.reduce((n,p)=>n+(p.images||[]).length,0)}
function changesBetween(before,after) {
  var changes=[];
  var old=new Map(before.map(p=>[p.id,p]));
  var current=new Map(after.map(p=>[p.id,p]));
  var ids=new Set([...old.keys(),...current.keys()]);
  for(var id of ids){
    var a=old.get(id), b=current.get(id), p=b||a;
    var paths=x=>x?(x.images||[]).map(imagePath):[];
    var left=paths(a),right=paths(b);
    // Compare occurrences so repeated photos and changes to their order are explicit.
    function difference(items,other){
      var rest=other.slice();
      return items.filter(function(item){
        var index=rest.indexOf(item);
        if(index<0)return true;
        rest.splice(index,1);
        return false;
      });
    }
    if(JSON.stringify(a)===JSON.stringify(b))continue;
    changes.push({name:p.title+' · '+(p.area||p.location||id), added:difference(right,left),
      removed:difference(left,right), cover:b&&imagePath(a&&a.cover)!==imagePath(b.cover)?imagePath(b.cover):''});
  }
  return changes;
}
function describeChanges(before,after,changes){
  var add=changes.reduce((n,c)=>n+c.added.length,0),remove=changes.reduce((n,c)=>n+c.removed.length,0);
  return 'Na webe: '+countImages(before)+' fotografií. Koncept: '+countImages(after)+'. Pribudne: '+add+'. Ubúda: '+remove+'.';
}
function renderComparison(){
  var box=$('compareBox'),body=$('compareBody');
  box.hidden=!connected||!changed||!comparisonBase;
  body.replaceChildren();
  if(box.hidden)return;
  var changes=changesBetween(comparisonBase,projects);
  $('compareTitle').textContent=describeChanges(comparisonBase,projects,changes);
  function line(parent,tag,value){
    var node=document.createElement(tag);node.textContent=value;parent.appendChild(node);return node;
  }
  changes.forEach(function(c){
    line(body,'strong',c.name);
    var row=line(body,'div','');row.className='diffPhotos';
    function group(label,paths){
      paths.slice(0,8).forEach(function(path){
        var card=line(row,'div','');
        if(/^realizacie\/foto\//.test(path)&&!path.includes('..')&&!path.includes('\\')){
          var img=document.createElement('img');img.loading='lazy';img.alt=label;
          img.src=previewFor(path)||'/'+path;card.appendChild(img);thumb(path,img);
        }
        line(card,'span',label+' · '+path.split('/').pop());
      });
      if(paths.length>8)line(row,'span',label+' · ďalších '+(paths.length-8));
    }
    group('Pridať',c.added);group('Odobrať',c.removed);
    if(c.cover)group('Titulná',[c.cover]);
    if(!c.added.length&&!c.removed.length&&!c.cover)line(row,'span','Zmena údajov, poradia alebo etáp.');
  });
  if(!changes.length)line(body,'span','Fotografie sa nemenia.');
}
// Galleries are selections. The repository also contains unlisted photos.
// Resolve the draft, covers and uploads against one immutable main commit.
async function verifyPhotos(referenced,treeSha,head){
  var existing=new Set();
  var listing=await api('/git/trees/'+treeSha+'?recursive=1');
  if(!Array.isArray(listing.tree))throw new Error('Nepodarilo sa overiť súbory na GitHube. Skúste znova.');
  listing.tree.forEach(function(entry){
    if(entry.type==='blob'&&entry.mode!=='120000'&&entry.size!==0)existing.add(entry.path);
  });
  var missing=[];
  for(var [path,label] of referenced){
    if(pending.has(path)||existing.has(path))continue;
    if(listing.truncated){
      try{
        var item=await api('/contents/'+path.split('/').map(encodeURIComponent).join('/')+'?ref='+head);
        if(item.type==='file'&&item.size>0)continue;
      }catch(e){if(e.status!==404)throw e}
    }
    missing.push(label);
  }
  if(!missing.length)return listing;
  throw new Error('Chýbajúce fotografie: '+missing.length+'.\n'+missing.slice(0,8).join('\n')+
    (missing.length>8?'\nĎalšie: '+(missing.length-8):'')+
    '\nV časti Upraviť skontrolujte označené zábery a prípadne doplňte chýbajúce súbory. Ostatné fotografie nechajte v koncepte.');
}
async function downloadDraft(){
  if(busy||photosProcessing||editorOpen)return msg('Najprv uložte otvorený projekt do konceptu.');
  try{
    if(!window.JSZip)throw new Error('Knižnica ZIP sa nenačítala.');
    var zip=new window.JSZip(),files=photoRefs(projects);
    zip.file('realizacie/projects.js','window.SHPILKA_PROJECTS = '+JSON.stringify(projects,null,2)+';\n');
    for(var [path,file] of pending){
      if(files.has(path))zip.file(path,typeof file.async==='function'?await file.async('uint8array'):file);
    }
    var url=URL.createObjectURL(await zip.generateAsync({type:'blob'}));
    var link=document.createElement('a');link.download='shpilka-koncept-'+Date.now()+'.zip';link.href=url;
    document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
    msg('Koncept je pripravený na stiahnutie. Obnovíte ho cez Import pripraveného balíka ZIP. Fotografie uložené na GitHube zostávajú v repozitári.');
  }catch(e){msg('Koncept sa nepodarilo stiahnuť. '+e.message)}
}

function render(){
 $('list').innerHTML='';
 projects.forEach(function(p,i){
  var box=document.createElement('div');box.className='item';
  var im=document.createElement('img');im.alt='';im.loading='lazy';im.src=previewFor(p.cover)||p.cover||'/favicon.png';box.appendChild(im);thumb(p.cover,im);
  var info=document.createElement('div');info.className='itemmain';info.innerHTML='<strong>'+esc(p.title)+'</strong><small>'+esc(p.location)+' · '+esc(p.area)+' · '+(p.images||[]).length+' fotografií</small>';box.appendChild(info);
  var actions=document.createElement('div');actions.className='controls';
  var b=document.createElement('button');b.className='admbtn';b.textContent='Upraviť';b.onclick=function(){openEdit(i)};actions.appendChild(b);
  var d=document.createElement('button');d.className='admbtn warn';d.textContent=connected?'Odstrániť z webu':'Odstrániť (koncept)';d.disabled=busy;d.onclick=function(){if(busy)return;var prompt=connected?'Naozaj odstrániť „'+p.title+'“ zo živého webu shpilka.sk?':'Odstrániť „'+p.title+'“ iba z miestneho konceptu? Bez pripojenia GitHub sa web nezmení.';if(!confirm(prompt))return;projects.splice(i,1);changed=true;saveLocalDraft();render();msg(connected?'Odstraňujem realizáciu zo živého webu…':'Odstránené len z konceptu. Po pripojení GitHub kliknite na „Publikovať na webe“.');if(connected)publish(true)};actions.appendChild(d);
  box.appendChild(actions);$('list').appendChild(box);
 });
 if(!projects.length)$('list').innerHTML='<p>Žiadne realizácie.</p>';
 renderComparison();summary();
}
function summary(){
 var images=projects.reduce(function(n,p){return n+(p.images||[]).length},0);
 $('summary').textContent=projects.length+' realizácií · '+images+' fotografií. '+(changed?'Máte neprenesené zmeny.':'Zatiaľ bez zmien.');
 $('publishBtn').disabled=!connected||!changed||busy||editorOpen;
 $('downloadDraft').disabled=busy||editorOpen||photosProcessing;
 $('cleanBtn').disabled=!connected||changed||busy||editorOpen||photosProcessing;
 $('newBtn').disabled=busy;$('zipInput').disabled=busy;
 $('refreshBtn').disabled=busy;$('disconnect').disabled=busy||!connected;$('connect').disabled=busy||connected||connecting;
 $('saveBtn').disabled=busy||photosProcessing;$('savePublishBtn').disabled=busy||photosProcessing;
}
function previewFor(src){return previews.get((src||'').replace(/^\//,''))||''}
async function thumb(src,img){
 var key=(src||'').replace(/^\//,'');
 if(previews.has(key)){img.src=previews.get(key);return}
 var f=pending.get(key);
 if(!f)return;
 try{var blob=(f&&typeof f.async==='function')?await f.async('blob'):f;
 var u=URL.createObjectURL(blob);previews.set(key,u);if(img.isConnected)img.src=u}catch(e){console.error(e)}
}
function renderThumbs(){
 var root=$('photoGrid');root.innerHTML='';
 var list=showAllPhotos?editPhotos:editPhotos.slice(0,36);
 list.forEach(function(p,i){
  var div=document.createElement('div');div.className='photoTile';
  var im=document.createElement('img');im.loading='lazy';im.alt='Fotografia '+(i+1);im.src=previewFor(p.src)||p.src||'/favicon.png';div.appendChild(im);thumb(p.src,im);
  var c=document.createElement('div');c.style.fontSize='11px';c.textContent=(i+1)+' / '+editPhotos.length;div.appendChild(c);
  var sel=document.createElement('select');['Pred rekonštrukciou','Priebeh rekonštrukcie','Výsledok','Galéria'].forEach(function(s){var o=document.createElement('option');o.text=s;o.value=s;sel.add(o)});sel.value=p.stage||'Galéria';sel.onchange=function(){p.stage=sel.value};div.appendChild(sel);
  var buttons=document.createElement('div');buttons.className='mini';
  function but(label,fn){var b=document.createElement('button');b.className='admbtn tiny';b.textContent=label;b.onclick=fn;buttons.appendChild(b)}
  but(editCover===p.src?'★':'☆',function(){editCover=p.src;renderThumbs()});
  but('←',function(){if(i>0){var t=editPhotos[i-1];editPhotos[i-1]=editPhotos[i];editPhotos[i]=t;renderThumbs()}});
  but('→',function(){if(i+1<editPhotos.length){var t=editPhotos[i+1];editPhotos[i+1]=editPhotos[i];editPhotos[i]=t;renderThumbs()}});
  but('×',function(){editPhotos=editPhotos.filter(function(x){return x!==p});if(editCover===p.src)editCover=editPhotos[0]?editPhotos[0].src:'';renderThumbs()});
  div.appendChild(buttons);root.appendChild(div)
 });
 if(!showAllPhotos&&editPhotos.length>36){var b=document.createElement('button');b.className='admbtn';b.textContent='Zobraziť ďalších '+(editPhotos.length-36)+' fotografií';b.onclick=function(){showAllPhotos=true;renderThumbs()};root.appendChild(b)}
}
function field(id,v){$(id).value=v||''}
function openEdit(i){
 if(busy){msg('Práve prebieha publikovanie. Počkajte na jeho dokončenie.');return}
 editorOpen=true;summary();editIndex=i;var p=i<0?{title:'',location:'',area:'',duration:'',description:'',result:'',note:'',services:[],images:[],type:'Rekonštrukcia bytu'}:projects[i];
 field('fTitle',p.title);field('fLocation',p.location);field('fType',p.type);field('fArea',p.area);field('fDuration',p.duration);
 field('fDescription',p.description);field('fResult',p.result);field('fNote',p.note);field('fServices',(p.services||[]).join(', '));
 editPhotos=(p.images||[]).map(function(img){return typeof img==='string'?{src:img,stage:'Galéria'}:Object.assign({},img)});
 editCover=p.cover||(editPhotos[0]&&editPhotos[0].src)||'';showAllPhotos=false;
 $('editorTitle').textContent=i<0?'Nová realizácia':'Upraviť realizáciu';$('editor').classList.remove('hide');renderThumbs();$('editor').scrollIntoView({behavior:'smooth'})
}
function closeEdit(){editorOpen=false;$('editor').classList.add('hide');$('photosInput').value='';editIndex=-1;summary()}
function saveEdit(publishNow){
 if(!editorOpen||editorSubmitting||busy)return;
 if(photosProcessing){msg('Počkajte na dokončenie spracovania fotografií.');return}
 if(publishNow&&!connected){msg('Najprv vložte GitHub token a kliknite na Pripojiť. Projekt zatiaľ nie je publikovaný.');return}
 editorSubmitting=true;
 var title=$('fTitle').value.trim();if(!title){editorSubmitting=false;alert('Zadajte názov realizácie.');return}
 var p=editIndex<0?{id:uniqueID(title)}:Object.assign({},projects[editIndex]);
 p.title=title;p.location=$('fLocation').value.trim();p.type=$('fType').value;p.area=$('fArea').value.trim();p.duration=$('fDuration').value.trim();
 p.description=$('fDescription').value.trim();p.result=$('fResult').value.trim();p.note=$('fNote').value.trim();
 p.services=$('fServices').value.split(',').map(function(x){return x.trim()}).filter(Boolean);
 p.images=editPhotos.slice();p.cover=editCover||(p.images[0]&&p.images[0].src)||'';
 if(editIndex<0)projects.push(p);else projects[editIndex]=p;
 changed=true;var offlineSaved=saveLocalDraft();closeEdit();render();editorSubmitting=false;
 if(publishNow){msg('Publikujem zmeny na shpilka.sk…');publish(true);return}
 msg(offlineSaved?'Koncept uložený v tomto prehliadači. Na webe ešte NIE JE zverejnený.':'Koncept pripravený len v otvorenej karte. Nové fotografie sa po jej zatvorení stratia. Publikujte zmeny pred zatvorením.')
}
async function resize(file){
 return new Promise(function(resolve,reject){var u=URL.createObjectURL(file),im=new Image();
 im.onload=function(){try{var k=Math.min(1,1800/Math.max(im.width,im.height));var can=document.createElement('canvas');can.width=Math.max(1,Math.round(im.width*k));can.height=Math.max(1,Math.round(im.height*k));
 can.getContext('2d').drawImage(im,0,0,can.width,can.height);URL.revokeObjectURL(u);can.toBlob(function(b){b?resolve(b):reject(new Error('Konverzia fotografie zlyhala'))},'image/jpeg',.8)}catch(e){URL.revokeObjectURL(u);reject(e)}};
 im.onerror=function(){URL.revokeObjectURL(u);reject(new Error('Fotografia sa nedá otvoriť'))};im.src=u})
}
async function onPhotos(ev){
 if(photosProcessing)return;
 var files=Array.from(ev.target.files||[]);ev.target.value='';if(!files.length)return;
 photosProcessing=true;$('saveBtn').disabled=true;$('savePublishBtn').disabled=true;
 var p=editIndex<0?null:projects[editIndex],id=p?p.id:uniqueID($('fTitle').value||'nova-realizacia');
 for(var i=0;i<files.length;i++){
  if(!files[i].type.startsWith('image/'))continue;
  msg('Spracovanie fotiek '+(i+1)+' / '+files.length);
  try{var blob=await resize(files[i]),path='realizacie/foto/'+id+'/'+Date.now()+'-'+i+'-'+Math.random().toString(36).slice(2,7)+'.jpg';
  pending.set(path,blob);editPhotos.push({src:'/'+path,stage:'Galéria',original:files[i].name});if(!editCover)editCover='/'+path}
  catch(e){msg('Fotografia '+files[i].name+': '+e.message)}
 }
 renderThumbs();photosProcessing=false;$('saveBtn').disabled=false;$('savePublishBtn').disabled=false;msg('Pridaných fotografií: '+files.length+'. Zmeny ešte nie sú publikované.')
}
function decodeGithubText(file){
 if(!file||file.encoding!=='base64'||!file.content)throw new Error('GitHub nevrátil obsah zoznamu projektov');
 var binary=atob(file.content.replace(/\s/g,'')),bytes=new Uint8Array(binary.length);
 for(var i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
 return new TextDecoder().decode(bytes)
}
async function fetchRemoteProjects(){
 if(connected){
  var result=await api('/contents/realizacie/projects.js?ref=main&t='+Date.now());
  var current=parseProjects(decodeGithubText(result));
  remoteBaseSha=result.sha; comparisonBase=current;
  return JSON.parse(JSON.stringify(current))
 }
 var result=await fetch('/realizacie/projects.js?admin_refresh='+Date.now(),{cache:'no-store'});
 if(!result.ok)throw new Error('Nepodarilo sa načítať web: HTTP '+result.status);
 return parseProjects(await result.text())
}
async function refreshProjects(){
 if(busy){msg('Práve prebieha publikovanie. Počkajte na jeho dokončenie.');return}
 if(changed&&!confirm('Zahodiť miestne nepublikované zmeny a načítať skutočný stav zo stránky?'))return;
 try{
  msg('Načítavam aktuálny zoznam…');
  var actual=await fetchRemoteProjects();
  projects=actual;changed=false;draftRestored=false;if(!connected){remoteBaseSha=null;comparisonBase=null}pending.clear();uploadedCache.clear();importMode=false;
  localStorage.removeItem(DRAFTKEY);
  previews.forEach(function(u){URL.revokeObjectURL(u)});previews.clear();closeEdit();render();
  msg('Načítaný aktuálny zoznam: '+projects.length+' realizácií. Staré miestne koncepty boli odstránené.');
 }catch(e){console.error(e);msg('Obnovenie sa nepodarilo: '+e.message+'. Miestny koncept nebol vymazaný.')}
}
function parseProjects(s){
 var clean=s.replace(/^\uFEFF/,'').trim().replace(/^window\.SHPILKA_PROJECTS\s*=\s*/,'').replace(/;\s*$/,'');
 var p=JSON.parse(clean);if(!Array.isArray(p)||p.some(function(x){return !x.id||!x.title}))throw new Error('Neplatný zoznam projektov');
 return p
}
async function onZip(ev){
 var file=ev.target.files&&ev.target.files[0];ev.target.value='';if(!file)return;
 if(!window.JSZip){msg('Knižnica ZIP sa nenačítala. Skontrolujte internetové pripojenie.');return}
 try{
 msg('Načítavam ZIP…');var zip=await window.JSZip.loadAsync(file),pf=zip.file('realizacie/projects.js');
 if(!pf)throw new Error('V ZIP chýba realizacie/projects.js');
 var newProjects=parseProjects(await pf.async('string')),assets=new Map();
 zip.forEach(function(path,entry){if(!entry.dir&&/^realizacie\/foto\/.+\.(jpg|jpeg|png|webp)$/i.test(path))assets.set(path,entry)});
 // The repository may contain originals currently hidden from the gallery.
 photoRefs(newProjects);
 if(!confirm('Nahradiť pracovný zoznam '+projects.length+' realizácií novým balíkom ('+newProjects.length+' realizácií, '+assets.size+' fotografií)? Na živom webe sa ešte nič nezmení.'))return;
 previews.forEach(function(u){URL.revokeObjectURL(u)});previews.clear();pending=assets;uploadedCache.clear();importedZip=zip;projects=newProjects;changed=true;importMode=true;localStorage.removeItem(DRAFTKEY);closeEdit();render();
 msg('ZIP pripravený: '+projects.length+' realizácií a '+assets.size+' fotografií. Po pripojení GitHub kliknite na „Publikovať na webe“.');
 }catch(e){console.error(e);msg('Import zlyhal: '+e.message)}
}
function toB64(buffer){var bytes=new Uint8Array(buffer),result='',chunk=0x8000;for(var i=0;i<bytes.length;i+=chunk)result+=String.fromCharCode.apply(null,bytes.subarray(i,i+chunk));return btoa(result)}
async function api(path,opts){
 opts=opts||{};var res=await fetch(API+path,{method:opts.method||'GET',headers:{'Accept':'application/vnd.github+json','Authorization':'Bearer '+token,'X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/json'},body:opts.body?JSON.stringify(opts.body):undefined});
 var body=await res.text(),data;try{data=JSON.parse(body)}catch(e){data={message:body.slice(0,150)}}
 if(!res.ok){var err=new Error('GitHub '+res.status+': '+(data.message||'Neznáma chyba'));err.status=res.status;err.retryAfter=Number(res.headers.get('retry-after')||0);throw err}
 return data
}
async function connect(){
 if(connecting||connected||busy)return;
 var t=$('token').value.trim();if(!t)return msg('Vložte GitHub token.');
 token=t;connecting=true;summary();msg('Overujem prístup…');
 try{
  var live=await api('/contents/realizacie/projects.js?ref=main&t='+Date.now());
  var current=parseProjects(decodeGithubText(live));
  comparisonBase=current;
  if(!changed&&!editorOpen){projects=JSON.parse(JSON.stringify(current));remoteBaseSha=live.sha}
  else if(!remoteBaseSha)remoteBaseSha=live.sha;
  connected=true;$('token').value='';render();
  if(remoteBaseSha!==live.sha)msg('Od uloženia konceptu sa zmenila galéria na webe. Koncept zostal zachovaný. Pred ďalším postupom si stiahnite jeho zálohu.');
  else msg(changed?'GitHub pripojený. Koncept zostal zachovaný. Skontrolujte porovnanie s webom a potom kliknite na „Publikovať na webe“.':'GitHub pripojený. Zobrazuje sa skutočný stav z GitHubu: '+projects.length+' realizácií.');
 }catch(e){token='';connected=false;msg('Pripojenie sa nepodarilo: '+e.message+'. Skontrolujte oprávnenie Contents: Read and write.')}
 finally{connecting=false;summary()}
}
async function sleep(ms){return new Promise(function(resolve){setTimeout(resolve,ms)})}
async function makeBlob(entry){
 var base64=typeof entry.async==='function'?await entry.async('base64'):toB64(await entry.arrayBuffer());
 return await api('/git/blobs',{method:'POST',body:{content:base64,encoding:'base64'}})
}
async function uploadRetry(path,entry,n){
 if(uploadedCache.has(path))return {sha:uploadedCache.get(path)};
 for(var k=0;k<6;k++){
  try{var result=await makeBlob(entry);uploadedCache.set(path,result.sha);return result}
  catch(e){if(!(e.status===429||e.status===403||e.status===502||e.status===503)||k===5)throw e;
   msg('GitHub obmedzil nahrávanie. Opakujem fotografiu '+n+' (pokus '+(k+2)+').');await sleep(Math.max(e.retryAfter*1000,10000*(k+1)))}
 }
}
async function publish(skipConfirm,cleanupOnly){
 if(!connected||busy||(cleanupOnly?changed:!changed))return;
 if(photosProcessing){msg('Počkajte na dokončenie spracovania fotografií.');return}
 if(editorOpen)return msg('Najprv uložte úpravy v otvorenom projekte.');
 busy=true;summary();
 try{
  msg('Kontrolujem zoznam aj uložené fotografie na GitHube…');
  var ref=await api('/git/ref/heads/main'),head=ref.object.sha;
  var currentFile=await api('/contents/realizacie/projects.js?ref='+head);
  if(remoteBaseSha&&currentFile.sha!==remoteBaseSha)throw new Error('Galéria sa medzičasom zmenila. Neprepísal som ju. Stiahnite si zálohu konceptu a skontrolujte zmeny.');
  var remoteList=parseProjects(decodeGithubText(currentFile));
  var commit=await api('/git/commits/'+head),tree=[];
  var referenced=photoRefs(projects);
  var listing=await verifyPhotos(referenced,commit.tree.sha,head);
  var diff=changesBetween(remoteList,projects);
  if(cleanupOnly&&JSON.stringify(remoteList)!==JSON.stringify(projects))throw new Error('Načítajte aktuálny zoznam, aby sa zachovali všetky zmeny.');
  var description=cleanupOnly?'Zverejnené realizácie sa nezmenia.':describeChanges(remoteList,projects,diff);
  var plan=null,remove=[];
  msg('Kontrolujem použitie fotografií na stránkach webu…');
  try{plan=await cleanupPlan(listing,photoRefs(remoteList),referenced)}
  catch(e){
    if(cleanupOnly)throw e;
    if(!confirm('Použitie fotografií sa nepodarilo overiť. Žiadne súbory sa neodstránia.\n'+description+'\nPublikovať len zmeny galérie bez čistenia?')){
      msg('Publikovanie zrušené. Koncept zostal zachovaný.');return;
    }
  }
  if(plan&&(plan.removed.length||plan.archived.length)){
    remove=await reviewRemoval(plan,description,cleanupOnly);
    if(remove===null){msg('Zrušené. Web ani súbory sa nezmenili.');return}
  }else if(cleanupOnly){
    msg('Na webe nie sú žiadne nepoužívané fotografie na odstránenie.');return;
  }else if(plan&&(skipConfirm!==true||draftRestored||importMode||plan.protected.length)&&!confirm(description+
      (plan.protected.length?'\nFotografie použité na iných stránkach zostanú zachované ('+plan.protected.length+').':'')+
      '\nPublikovať tieto zmeny na shpilka.sk?')){
    msg('Publikovanie zrušené. Koncept zostal zachovaný.');return;
  }
  var queue=Array.from(pending.entries()).filter(function(kv){return referenced.has(kv[0])}),total=queue.length,done=0,next=0,uploaded=[];
  msg('Nahrávam '+total+' nových fotografií…');
  async function worker(){
   while(next<queue.length){var ix=next++,pair=queue[ix],r=await uploadRetry(pair[0],pair[1],ix+1);
    uploaded.push({path:pair[0],mode:'100644',type:'blob',sha:r.sha});done++;msg('Nahrávam fotografie: '+done+' / '+total+'. Nezatvárajte túto kartu.');await sleep(900)}
  }
  await Promise.all([worker(),worker()]);
  // One non-forced commit for the selection, uploads and reviewed deletions.
  tree=uploaded.concat(remove.map(entry=>({path:entry.path,mode:entry.mode,type:'blob',sha:null})));
  if(!cleanupOnly)tree.push({path:'realizacie/projects.js',mode:'100644',type:'blob',content:'window.SHPILKA_PROJECTS = '+JSON.stringify(projects,null,2)+';\n'});
  if(!tree.length)return;
  msg('Zapisujem zmeny do GitHub…');
  var newTree=await api('/git/trees',{method:'POST',body:{base_tree:commit.tree.sha,tree:tree}});
  var newCommit=await api('/git/commits',{method:'POST',body:{message:(cleanupOnly?'Clean unused portfolio photos':'Update Shpilka portfolio')+' ('+projects.length+' projects, '+remove.length+' removed files)',tree:newTree.sha,parents:[head]}});
  await api('/git/refs/heads/main',{method:'PATCH',body:{sha:newCommit.sha,force:false}});
  var index=(newTree.tree||[]).find(item=>item.path==='realizacie/projects.js');
  remoteBaseSha=index?index.sha:(cleanupOnly?currentFile.sha:null);comparisonBase=JSON.parse(JSON.stringify(projects));
  changed=false;draftRestored=false;importMode=false;pending.clear();uploadedCache.clear();importedZip=null;
  try{
    var lastDraft=JSON.parse(localStorage.getItem(DRAFTKEY)||'null');
    if(!cleanupOnly&&lastDraft&&JSON.stringify(lastDraft.projects)===JSON.stringify(projects))localStorage.removeItem(DRAFTKEY);
  }catch(e){console.warn('Cannot clear local draft',e)}
  renderComparison();
  msg('Hotovo. Realizácie: '+projects.length+'. Nové fotografie: '+total+'. Odstránené súbory: '+remove.length+'. Zmeny sa prejavia po aktualizácii GitHub Pages.');
 }catch(e){console.error(e);msg('Publikovanie nebolo dokončené: '+e.message+'. Koncept zostal v tejto karte.')}
 finally{busy=false;summary()}
}
$('connect').onclick=connect;$('disconnect').onclick=function(){token='';connected=false;$('connect').disabled=false;$('disconnect').disabled=true;msg('Odpojené.');renderComparison();summary()};
$('newBtn').onclick=function(){openEdit(-1)};
$('cancelBtn').onclick=closeEdit;$('cancelBtn2').onclick=closeEdit;
$('saveBtn').onclick=function(){saveEdit(false)};$('savePublishBtn').onclick=function(){saveEdit(true)};$('photosInput').onchange=onPhotos;
$('zipInput').onchange=onZip;$('publishBtn').onclick=()=>publish(false);
$('downloadDraft').onclick=downloadDraft;
$('cleanBtn').onclick=()=>publish(false,true);
$('refreshBtn').onclick=refreshProjects;
window.addEventListener('beforeunload',function(e){if(changed){e.preventDefault();e.returnValue=''}});
if(window.setupRates)window.setupRates({api,decodeGithubText,isConnected:()=>connected,isBusy:()=>busy});
render();if(draftRestored)msg('Obnovený koncept z tohto prehliadača. Pred publikovaním si môžete stiahnuť zálohu. Po pripojení porovnajte fotografie s webom.');else fetchRemoteProjects().then(function(actual){if(!changed&&!connected&&!connecting&&!editorOpen&&!busy){projects=actual;render();msg('Zoznam aktuálny: '+projects.length+' realizácií.')}}).catch(function(e){console.warn('Live site refresh failed',e)});
})();