// Master screen: pick a course, then load lib.js + courses/<id>.js + engine.js for it.
{const f=document.getElementById('fonts');if(f)f.rel='stylesheet'}   // the page never waits for the fonts: with a weak signal it used to stay blank until they came
// COURSES is written into index.html by build.py. Switching to another course reloads the page,
// because each course's code defines the same globals (T, STR, DAYS, VZ.*).
const HUB=(()=>{
const PICK='trainer-hub-course',DAY=864e5,$h=s=>document.querySelector(s);
const ls={get(k){try{const v=localStorage.getItem(k);if(v!=null)return v}catch(e){}try{return sessionStorage.getItem(k)}catch(e){return null}},
  set(k,v){try{localStorage.setItem(k,v)}catch(e){}try{sessionStorage.setItem(k,v)}catch(e){}}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const byId=Object.fromEntries(COURSES.map(c=>[c.id,c]));
const when=iso=>{const d=new Date(iso);return d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'})+', '+d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})};
const remote={},mocks={};let loaded=null;
function stateOf(c){let l=null;try{l=JSON.parse(localStorage.getItem(c.key)||'null')}catch(e){}
  const r=remote[c.id];return r&&(!l||(r.updated||0)>=(l.updated||0))?r:l}
function summary(c,S){let n=0,due=0;const now=Date.now(),d=(c.exam?new Date(c.exam).getTime()-now:0)/DAY,cap=d>0?Math.max(1,d/2):Infinity;   // same gaps as engine.js Ivl
  for(const x of Object.values(S&&S.t||{}))if(x.st==='learned'){n++;const iv=Math.min(cap,(c.ivl||1)*2**(Math.max(0,x.rep||0)-1));if((x.mem||0)*.5**((now-(x.last||0))/DAY/iv)<.5)due++}
  return {n,due}}
function card(c,next){const d=new Date(c.exam)-Date.now(),past=d<=0;
  const w=!c.exam?(c.pace?esc(c.pace):`${esc(c.what)} date to be confirmed`):past?`${esc(c.what)} was <b>${when(c.exam)}</b>`:`${esc(c.what)} <b>${when(c.exam)}</b> · in ${Math.ceil(d/DAY)} d`;
  const head=`<span class="code">${esc(c.code)}</span><span class="nm">${esc(c.name)}</span><span class="when">${w}</span>`;
  if(c.planned)return `<button class="cc" disabled>${head}<span class="ft"><span>Not built yet: ask Claude Code to build its trainer</span></span></button>`;
  if(c.kind==='mock'){const m=mocks[c.id];return `<button class="cc${c===next?' next':''}" data-c="${c.id}">${c===next?'<span class="tag">Next exam</span>':''}${head}<span class="ft"><span>${m&&m.n?`${m.n} mock paper${m.n>1?'s':''} marked · best ${m.best}/${m.max}`:'Timed mock papers, marked by Claude'}</span><span>${m&&m.open?'Paper in progress':''}</span></span></button>`}
  const s=summary(c,stateOf(c)),pct=c.total?Math.round(s.n/c.total*100):0;
  return `<button class="cc${c===next?' next':''}" data-c="${c.id}">${c===next?'<span class="tag">Next exam</span>':''}${head}<div class="ubar" aria-hidden="true"><i style="width:${pct}%"></i></div><span class="ft"><span>${s.n} of ${c.total} topics mastered</span><span>${s.due?s.due+' review'+(s.due>1?'s':'')+' due':loaded===c.id?'Open now':''}</span></span></button>`}
function render(){const now=Date.now(),t=c=>c.exam?new Date(c.exam).getTime():9e15,past=c=>t(c)<=now;
  const up=COURSES.filter(c=>!past(c)).sort((a,b)=>t(a)-t(b)),old=COURSES.filter(past).sort((a,b)=>t(b)-t(a)),next=up.find(c=>!c.planned&&c.exam);
  const open=$h('#hub details.arch')?$h('#hub details.arch').open:false;
  $h('#hub').innerHTML=`<h2>Your courses</h2><p class="note">Pick a course to revise. Each keeps its own progress, synced to your account, and all of them share one engine.</p>`+
   (up.length?`<div class="cgrid">${up.map(c=>card(c,next)).join('')}</div>`:'<p class="note">No upcoming exams.</p>')+
   (old.length?`<details class="arch"${open?' open':''} style="margin-top:28px"><summary style="cursor:pointer;min-height:44px;display:flex;align-items:center"><h3 class="sec" style="margin:0"><span class="chev" aria-hidden="true">${open?'▾':'▸'}</span> Archived · ${old.length} past ${old.length>1?'exams':'exam'}</h3></summary><p class="note">Exams that have already happened move here automatically. Their progress is kept and they still open.</p><div class="cgrid">${old.map(c=>card(c,null)).join('')}</div></details>`:'')+`<p style="margin-top:28px"><button class="btn ghost" id="hubnew">What's new</button></p>`}
// move a course to Archived as soon as its exam time passes, without a reload
setInterval(()=>{const v=$h('#v-courses');if(v&&!v.hidden)render()},60000);
// CODEV: the phone apps put their version in each code file's address (build.py codev). Without it iOS reuses the old code from memory after an update
function load(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src+(typeof CODEV==='string'?CODEV:'');s.async=false;s.onload=ok;s.onerror=()=>no(src);document.body.appendChild(s)})}
async function start(id){loaded=id;ls.set(PICK,id);document.body.classList.remove('hubonly');
  try{if(byId[id].kind==='mock')await load(byId[id].file);else await Promise.all(['lib.js',byId[id].file,'engine.js'].map(load))}   // fetched together, run in this order
  catch(src){document.body.classList.add('hubonly');showHub();$h('#hub').insertAdjacentHTML('afterbegin',`<div class="fb no" role="alert">Couldn't load ${esc(src)}. Reload the page to try again.</div>`)}}
function open(id){if(loaded===id){location.hash='learn';return}
  ls.set(PICK,id);if(!loaded){location.replace('#learn');start(id);return}
  location.hash='learn';location.reload();
  setTimeout(()=>{const n=$h('#hub .note');if(n)n.innerHTML='<b>Reload the page to open the course you picked.</b>'},1500)}
// What's new: the list is written into index.html by build.py (CHANGELOG), or is changelog.json beside the page (phone apps). Newest first: [{v, date, notes:[…]}]
const news=()=>typeof CHANGELOG!=='undefined'?Promise.resolve(CHANGELOG):fetch('changelog.json',{cache:'no-cache'}).then(r=>r.json()).catch(()=>[]);
async function openNews(){const L=await news();let d=$h('#newslog');if(d)d.remove();
  document.body.insertAdjacentHTML('beforeend',`<dialog id="newslog" aria-labelledby="newsh" style="max-width:600px;width:92vw;max-height:85vh;border:1px solid var(--line);border-radius:10px;background:var(--bg,#15171c);color:inherit;padding:18px">
  <div style="display:flex;justify-content:space-between;align-items:center"><h3 id="newsh" style="margin:0">What's new</h3><button type="button" class="btn ghost" id="newsx" aria-label="Close" style="padding:2px 16px">×</button></div>
  ${L.length?(H=>H.slice(0,3).join('')+(H.length>3?`<details style="margin-top:1em"><summary style="cursor:pointer;min-height:44px;display:flex;align-items:center">Older</summary>${H.slice(3).join('')}</details>`:''))(L.map(e=>`<h4 style="margin:1.1em 0 .3em">${esc(e.v||e.date)}${e.v&&e.date?` <span class="note" style="font-weight:400">· ${esc(e.date)}</span>`:''}</h4><ul style="margin:0;padding-left:1.2em">${e.notes.map(n=>`<li style="margin:.25em 0">${esc(n)}</li>`).join('')}</ul>`)):'<p class="note">The list of changes needs a connection the first time.</p>'}</dialog>`);
  d=$h('#newslog');$h('#newsx').onclick=()=>d.close();d.addEventListener('close',()=>d.remove());d.showModal()}
document.addEventListener('click',e=>{if(e.target.closest('#t-new,#hubnew'))openNews()});
function showHub(){for(const m of document.querySelectorAll('body>main,#v-map'))m.hidden=m.id!=='v-courses';show()}
$h('#hub').addEventListener('toggle',e=>{const c=e.target.querySelector&&e.target.querySelector('.chev');if(c)c.textContent=e.target.open?'▾':'▸'},true);
$h('#hub').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(b)open(b.dataset.c)});
$h('#theme').addEventListener('click',()=>{if(loaded)return;const d=document.documentElement.dataset.theme!=='light';document.documentElement.dataset.theme=d?'light':'dark';ls.set('trainer-hub-theme',d?'light':'dark');$h('#theme').textContent=d?'☾':'☀︎'});
{const th=ls.get('trainer-hub-theme');if(th){document.documentElement.dataset.theme=th;$h('#theme').textContent=th==='light'?'☾':'☀︎'}}
// progress for the cards, from each course's db doc: read when this screen is shown, or by the engine once a course has been open and still for a moment
let pulled=null;const pull=()=>{if(typeof SOLO!=='undefined')return;return pulled||(pulled=(async()=>{let bad=0;try{if(!window.claude||!window.claude.use)return;const db=await window.claude.use('db');if(!db)return;
  await Promise.all(COURSES.filter(c=>c.kind==='mock').map(async c=>{try{const q=await db.collection(c.ns+'attempts').get(),a=q.docs.map(d=>d.data()),k=a.filter(x=>x.status==='marked');mocks[c.id]={n:k.length,best:k.length?Math.max(...k.map(x=>x.total||0)):0,max:k[0]?.max||60,open:a.some(x=>/writing|upload|marking/.test(x.status))}}catch(e){bad=1}}));
  await Promise.all(COURSES.filter(c=>!c.planned&&c.kind!=='mock').map(async c=>{try{const s=await db.doc(c.doc).get();const r=s.exists?s.data():null;if(r&&r.state)remote[c.id]=r.state}catch(e){bad=1}}));
  const v=$h('#v-courses');if(v&&!v.hidden)render()}catch(e){bad=1}if(bad)pulled=null})())};
const show=()=>{render();pull()};
// boot: #<course-id> opens that course; otherwise the last one picked; otherwise this screen
const h=location.hash.slice(1),ok=id=>byId[id]&&!byId[id].planned;
let pick=typeof SOLO!=='undefined'?COURSES[0].id:ok(h)?h:null;if(!pick&&h!=='courses'&&ok(ls.get(PICK)))pick=ls.get(PICK);
if(pick){if(pick===h||(typeof SOLO!=='undefined'&&(!h||h==='courses')))location.replace('#learn');start(pick)}else{document.body.classList.add('hubonly');showHub()}
return {render:show,pull,open,news,esc};
})();
