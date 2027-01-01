// Gist sync for the offline phone/laptop app (GitHub Pages build only; make_pwa.py injects it before hub.js).
// The engine syncs through window.claude.use('db') → db.doc(DOC).get()/set(). Outside claude.ai that doesn't exist, so this
// provides the same interface backed by one private GitHub Gist. The engine's own merge() combines the devices, so the
// engine code is unchanged: it loads + merges on open and pushes after every save. On top of that, this file re-syncs
// when the app comes back to the foreground or back online, and every set() is read-merge-write so two devices never
// overwrite each other.
(()=>{
const CFG_KEY='ja-gist-sync',FILE='japanese-progress.json',DESC='Japanese Trainer progress (synced by the app)',API='https://api.github.com';
const cfg=()=>{try{return JSON.parse(localStorage.getItem(CFG_KEY))||{}}catch(e){return {}}};
const setCfg=c=>localStorage.setItem(CFG_KEY,JSON.stringify(c));
// opt.tag {etag}: ask GitHub only for what is new since that reading. SAME = nothing is
const SAME={};
// every request can be dropped (after 20 s, or when the app comes back from the background)
const LIVE=new Set,lim=()=>{const c=new AbortController();LIVE.add(c);setTimeout(()=>{LIVE.delete(c);c.abort()},2e4);return c.signal};
// a file over 1 MB comes from its own address. A failed or empty answer there is an error, never "nothing saved yet": writing after that would drop another device's work
async function raw(u){const r=await fetch(u,{cache:'no-store',signal:lim()}),t=r.ok?await r.text():'';if(!t)throw Object.assign(new Error('raw '+r.status),{code:'github '+r.status});return t}
async function gh(path,opt={}){const c=cfg();const r=await fetch(API+path,{...opt,signal:lim(),cache:'no-store',headers:{'Accept':'application/vnd.github+json','Authorization':'Bearer '+c.token,'X-GitHub-Api-Version':'2022-11-28',...(opt.tag?.etag?{'If-None-Match':opt.tag.etag}:{}),...(opt.body?{'Content-Type':'application/json'}:{})}});
  if(r.status===304)return SAME;if(!r.ok){const e=new Error('GitHub '+r.status);e.code=r.status===401?'bad token':r.status===403||r.status===404?'no gist access':'github '+r.status;throw e}if(opt.tag)opt.tag.etag=r.headers.get('etag');return r.status===204?null:r.json()}
// find (or create) the progress gist; remembers its id
async function gistId(create){const c=cfg();if(c.id)return c.id;
  for(let page=1;page<=5;page++){const l=await gh(`/gists?per_page=100&page=${page}`);const g=l.find(x=>x.files&&x.files[FILE]);if(g){setCfg({...cfg(),id:g.id});return g.id}if(l.length<100)break}
  if(!create)return null;const g=await gh('/gists',{method:'POST',body:JSON.stringify({description:DESC,public:false,files:{[FILE]:{content:'{}'}}})});setCfg({...cfg(),id:g.id});return g.id}
// Words known in Anki (one way: anki_to_trainer.py writes this file each night, the app only reads it). lang.js asks LG_EXT whether a word is
// known outside the app. A word counts until 2 days after Anki wants it reviewed (our choice), so a lapsed or neglected word is taught as usual.
// Off unless switched on under Sync settings; the choice sits in the Gist too, so it holds on every device.
const ANKI='anki-words.json',AKEY='ja-anki',SETF='trainer-settings.json',SKEY='ja-settings';let SET=(()=>{try{return JSON.parse(localStorage.getItem(SKEY))||{}}catch(e){return {}}})();
function setIn(f){if(!f)return;try{const d=JSON.parse(f.content);if((d.at||0)<=(SET.at||0))return;SET=d;localStorage.setItem(SKEY,JSON.stringify(d));if(typeof S!=='undefined'&&!cur)route()}catch(e){}}
async function setAnki(v){const n={...SET,anki:v,at:Date.now()};await gh('/gists/'+await gistId(true),{method:'PATCH',body:JSON.stringify({files:{[SETF]:{content:JSON.stringify(n)}}})});SET=n;localStorage.setItem(SKEY,JSON.stringify(n));if(!cur)route()}
let AW=(()=>{try{return JSON.parse(localStorage.getItem(AKEY))}catch(e){return null}})();
async function ankiIn(f){if(!f)return;try{const d=JSON.parse(f.truncated?await raw(f.raw_url):f.content);if(!d||!d.w||d.at===AW?.at)return;AW=d;localStorage.setItem(AKEY,JSON.stringify(d));if(typeof S!=='undefined'&&!cur)route()}catch(e){}}
window.LG_EXT=(w,m)=>{const x=SET.anki===true&&AW?.w?.[w.replace(/\s+/g,'')];return !!x&&x[1]+2*864e5>Date.now()&&lgSame(m,x[0])};
let seen=null;   // the last copy read, with its tag: asked again, GitHub answers "unchanged" instead of sending the whole file
async function readRemote(){const id=await gistId(false);if(!id)return null;const tag={etag:seen?.id===id?seen.etag:null},g=await gh('/gists/'+id,{tag});if(g===SAME)return seen.d;seen=null;setIn(g.files?.[SETF]);await ankiIn(g.files?.[ANKI]);const f=g.files&&g.files[FILE];if(!f)return null;
  let txt=f.content;if(f.truncated)txt=await raw(f.raw_url);if(!txt)return null;let d;try{d=JSON.parse(txt)}catch(e){throw Object.assign(new Error('unreadable'),{code:'unreadable progress file'})}if(!d||!d.state)return null;if(tag.etag)seen={id,etag:tag.etag,d};return d}   // unreadable is not empty: never write over it
async function writeRemote(d){const id=await gistId(true);await gh('/gists/'+id,{method:'PATCH',body:JSON.stringify({files:{[FILE]:{content:JSON.stringify(d)}}})})}
const on=()=>!!cfg().token;
// the engine-facing interface
let setQ=Promise.resolve();   // one save at a time: a slow one and its retry must not overlap
const GDB={merges:true,doc:()=>({
  async get(){const d=await readRemote();return {exists:!!d,data:()=>d}},
  set(obj){const p=setQ.then(()=>this.put(obj));setQ=p.catch(()=>{});return p},
  async put(obj){let st=obj.state;const r=await readRemote();if(r&&r.state){st=merge(normalize(JSON.parse(JSON.stringify(r.state))),st);
      if(typeof S!=='undefined'&&sig(st)!==sig(S)){S=merge(S,st);keepS();if(!cur)route();else header()}}   // a failed read stops the save: writing blind could drop another device's work
    await writeRemote({state:st,updated:Date.now()});const c=cfg();setCfg({...c,last:Date.now()})}})};
window.claude=window.claude||{use:async n=>n==='db'&&on()?GDB:null};
// pull + merge now (foreground, back online, after setup); also makes the engine start pushing if it was offline at launch
// One-time repair: days that had already dropped out of the 500-entry log are read back from the Gist's own older versions.
// Each older log overlaps the next, so a few of them laid end to end give the full history; S.dx then keeps the daily totals.
async function backfill(){if(S.dxv||!S.log.length)return;let from=logFrom(S);
  if(from){const id=await gistId(false);if(!id)return;const C=[];for(let p=1;p<=60;p++){const l=await gh(`/gists/${id}/commits?per_page=100&page=${p}`);C.push(...l.map(c=>[Date.parse(c.committed_at),c.version]));if(l.length<100)break}
    C.sort((x,y)=>x[0]-y[0]);const all=new Map(S.log.map(l=>[l.t+'|'+l.k+'|'+l.id,l]));let i=C.length;
    for(let n=0;n<40&&from;n++){let j=C.findIndex(c=>c[0]>=from);if(j<0||j>=i)j=i-1;if(j<0)break;i=j;
      const f=(await gh(`/gists/${id}/${C[j][1]}`)).files?.[FILE];if(!f)break;let d;try{d=JSON.parse(f.truncated?await raw(f.raw_url):f.content)}catch(e){break}
      if(!d||!d.state||!(d.state.log||[]).length)break;const o=normalize(d.state);for(const l of o.log)if(l.t>=(S.reset||0)&&!all.has(l.t+'|'+l.k+'|'+l.id))all.set(l.t+'|'+l.k+'|'+l.id,l);
      const g=logFrom(o);if(g&&g>=from)continue;from=g}
    const m=daySum(all.values());const c=dayT(dk(logFrom(S)));for(const k in m)if(dayT(k)<=c)S.dx[k]=dxMax(S.dx[k],m[k])}
  S.dxv=1;save();if(!cur)route();else header()}
let busy=false;
async function resync(){if(!on()||busy||typeof S==='undefined')return false;let ok=false,stop=false;if(!navigator.onLine){again(false);syncMsg('Offline: progress is saved on this device and will sync when you\'re back online.');return false}
  busy=true;at=Date.now();try{const r=await readRemote();if(r&&r.state){const remote=normalize(JSON.parse(JSON.stringify(r.state)));const m=merge(S,remote);const changedLocal=sig(m)!==sig(S),changedRemote=sig(m)!==sig(remote);
      S=m;keepS();if(changedLocal){if(!cur)route();else header()}db_on();if(changedRemote){dirty=true;push()}}
    else{db_on();if(S.updated){dirty=true;push()}}
    try{await backfill()}catch(e){}  // tries again at the next sync
    setCfg({...cfg(),last:Date.now()});ok=true;syncMsg(`Synced with GitHub at ${hhmm(Date.now())}.`)}
  catch(e){stop=e.code==='bad token';syncMsg(stop?'Sync stopped: GitHub rejected the token. Tap "Sync settings" to enter a new one.':`Couldn't reach GitHub (${e.code||'network'}); progress is saved on this device and will sync later.`)}
  busy=false;footer();again(ok||stop);return ok}
// engine globals (top-level let in engine.js, shared across classic scripts)
function db_on(){db_set(GDB)}
function db_set(x){db=x;syncState=x?'ok':'local'}
// When to sync. A request cut off by locking the phone is dropped on return, so it can't hold up the next one; a failed try is repeated within seconds; an open window looks every minute (GitHub answers "unchanged").
let hid=0,rt=0,rn=0,at=0;
function again(ok){clearTimeout(rt);if(ok){rn=0;return}if(on()&&!document.hidden)rt=setTimeout(resync,[2e3,5e3,15e3,3e4][Math.min(rn++,3)])}
document.addEventListener('visibilitychange',()=>{if(document.hidden){hid=Date.now();clearTimeout(rt);return}if(hid&&Date.now()-hid>3000){for(const c of LIVE)c.abort();LIVE.clear()}rn=0;setTimeout(resync,50)});
addEventListener('online',()=>{rn=0;resync()});addEventListener('focus',()=>{if(Date.now()-at>15e3)resync()});
setInterval(()=>{if(!document.hidden&&typeof writing!=='undefined'&&!writing&&!inTask())resync()},6e4);
// ---- UI: a "Sync settings" button in the footer, and a small dialog ----
function footer(){const f=document.querySelector('footer.conly');if(!f||f.querySelector('#gjsync'))return;
  f.insertAdjacentHTML('beforeend',` <button type="button" class="btn ghost" id="gjsync" style="margin-left:8px;min-height:44px;padding:4px 10px">Sync settings</button>`);
  f.querySelector('#gjsync').onclick=openDlg;
  if(typeof APP_VER!=='undefined')f.insertAdjacentHTML('beforeend',` <span class="note" id="gjver" style="margin-left:8px">App version ${APP_VER}</span>`);}
// a new version has downloaded and taken over: say so, with a button to load it
window.jaUpdateReady=function(){if(document.getElementById('gjupd'))return;
  document.body.insertAdjacentHTML('beforeend',`<div id="gjupd" role="status" style="position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:50;display:flex;gap:12px;align-items:flex-start;width:min(560px,92vw);box-sizing:border-box;padding:10px 14px;border-radius:10px;background:#1f3a2a;border:1px solid #4caf7a;color:#e9e9ec;box-shadow:0 4px 18px rgba(0,0,0,.35);max-width:92vw">
  <div style="flex:1;min-width:0"><div>A new version of the app is ready<span id="gjupdn"></span>.</div><div id="gjupdl"></div></div><div style="display:flex;gap:8px;flex-shrink:0"><button type="button" class="btn go" id="gjupdgo" style="min-height:44px;padding:4px 12px">Reload</button><button type="button" class="btn ghost" id="gjupdx" style="min-height:44px;padding:4px 10px">Later</button></div></div>`);
  HUB.news().then(L=>{const e=L[0],n=document.getElementById('gjupdn');if(e&&n){n.textContent=` (${e.v})`;document.getElementById('gjupdl').insertAdjacentHTML('beforeend',`<ul style="margin:6px 0 0;padding-left:1.2em;font-size:.92em;max-height:40vh;overflow:auto">${e.notes.slice(0,3).map(x=>`<li>${HUB.esc(x)}</li>`).join('')}</ul>`)}});
  document.getElementById('gjupdgo').onclick=()=>location.reload();document.getElementById('gjupdx').onclick=()=>document.getElementById('gjupd').remove()};
function openDlg(){let d=document.getElementById('gjdlg');if(d)d.remove();const c=cfg();
  document.body.insertAdjacentHTML('beforeend',`<dialog id="gjdlg" style="max-width:520px;width:92vw;border:1px solid var(--line);border-radius:10px;background:var(--bg,#15171c);color:inherit;padding:18px">
  <h3 style="margin-top:0">Sync between your devices</h3>
  <p class="note">Progress syncs through one private Gist in your GitHub account. Each device needs a GitHub token that can only read and write Gists (nothing else in your account).</p>
  ${c.token?`<p>Sync is <b>on</b>${c.last?`, last synced ${new Date(c.last).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}`:''}.</p>`:'<p>Sync is <b>off</b> on this device.</p>'}
  <label style="display:block;margin:10px 0 4px">GitHub token</label>
  <input id="gjtok" type="password" autocomplete="off" spellcheck="false" placeholder="github_pat_… or ghp_…" style="width:100%;padding:8px;font:inherit" value="">
  <p class="note" style="margin-top:6px">Make one at github.com → Settings → Developer settings → Fine-grained tokens: "Account permissions → Gists: Read and write", nothing else. Paste it here once on each device.</p>
  ${c.token?`<label style="display:flex;gap:10px;align-items:center;margin:14px 0 4px;cursor:pointer"><input type="checkbox" id="gjanki" ${SET.anki===true?'checked':''} style="width:20px;height:20px"> Skip words I already know in Anki</label>`:''}
  <p id="gjmsg" class="note" role="status"></p>
  <div class="row" style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn go" id="gjsave">${c.token?'Replace token':'Turn on sync'}</button>${c.token?'<button class="btn" id="gjnow">Sync now</button><button class="btn ghost" id="gjoff">Turn off on this device</button>':''}<button class="btn ghost" id="gjclose">Close</button></div></dialog>`);
  d=document.getElementById('gjdlg');d.showModal();const msg=x=>d.querySelector('#gjmsg').textContent=x;
  d.querySelector('#gjclose').onclick=()=>d.close();
  d.querySelector('#gjsave').onclick=async()=>{const t=d.querySelector('#gjtok').value.trim();if(!t){msg('Paste the token first.');return}
    const old=cfg();setCfg({token:t});msg('Checking the token…');
    try{await gh('/gists?per_page=1');await gistId(true);msg('Sync is on. Merging your progress…');const up=await resync('setup');msg(up?'Sync is on, and this device is up to date.':'Sync is on. This device will catch up at the next sync.');setTimeout(()=>{d.close();openDlg()},900)}
    catch(e){setCfg(old);msg(e.code==='bad token'?'GitHub rejected that token. Check you copied all of it.':e.code==='no gist access'?'That token can\'t use Gists: give it "Gists: Read and write".':'Couldn\'t reach GitHub. Are you online?')}};
  const ak=d.querySelector('#gjanki');if(ak)ak.onchange=async()=>{const v=ak.checked;ak.disabled=true;try{await setAnki(v);msg(v?'On for all your devices.':'Off for all your devices.')}catch(e){ak.checked=!v;msg('Couldn\'t reach GitHub. Try again when you\'re online.')}ak.disabled=false};
  const now=d.querySelector('#gjnow');if(now)now.onclick=async()=>{msg('Syncing…');await resync('manual');msg(document.getElementById('sync').textContent)};
  const offb=d.querySelector('#gjoff');if(offb)offb.onclick=()=>{localStorage.removeItem(CFG_KEY);db_set(null);msg('Sync is off on this device. Your progress here is kept.');syncMsg('Sync is off: progress is saved on this device only.')}}
// the engine's banner for the offline app: point at sync instead of copy/paste. The engine calls this just before it first draws
window.onEngine=patchWarn;
function patchWarn(){{const orig=syncWarn;syncWarn=function(){if(syncState!=='local')return orig();
  return on()?`<div class="fb ok" role="status"><h4>Sync is on</h4><p style="margin:.3em 0">This device couldn't reach GitHub just now. Your progress is saved here and will sync automatically when you're back online.</p></div>`
   :localStorage.getItem(CFG_KEY+'-hide')?'':`<div class="fb ok" role="status" style="position:relative"><button type="button" aria-label="Hide this" title="Hide this (Sync settings stays in the footer)" onclick="gjSync.hide()" style="position:absolute;top:6px;right:8px;background:none;border:0;color:inherit;font-size:22px;line-height:1;cursor:pointer;padding:4px 8px;min-height:0">×</button><h4 style="padding-right:28px">Sync is off on this device</h4><p style="margin:.3em 0">Progress is saved here and works with no internet. To keep your phone and laptop in step, turn on sync (once per device).</p><button type="button" class="btn go" onclick="gjSync.openDlg()">Sync settings</button><p class="note" style="margin:.5em 0 0">You can always find this later under "Sync settings" at the bottom of the page.</p></div>`}}}
document.addEventListener('DOMContentLoaded',()=>{footer();setTimeout(()=>{if(!on()&&typeof syncMsg==='function')syncMsg('Sync is off: progress is saved on this device only. Tap "Sync settings" to sync with your other devices.')},1500)});
// dismissing the sync-off panel is remembered on this device (turning sync on or off later doesn't bring it back)
function hide(){localStorage.setItem(CFG_KEY+'-hide','1');if(!cur)renderNext()}
window.gjSync={resync,cfg,openDlg,hide};
})();
