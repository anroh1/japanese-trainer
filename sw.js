// Offline cache for a phone app, shared by all of them. The app's build fills in the version and the file list. The version changes whenever any file changes.
const V='ja-c89d8e27ed',FILES=["./", "changelog.json", "courses/japanese.js", "engine.js", "gistsync.js", "hub.js", "icon-180.png", "icon-192.png", "icon-512.png", "index.html", "lib.js", "manifest.webmanifest", "clips.json"];   // the app's own files. Its clips are listed in clips.json, read only when a clip is wanted: with thousands of them in here, every opening of the app waited for the list
const PRE=V.slice(0,V.indexOf('-')+1);   // the trainers share one web address: only ever touch this app's own caches
// clips carry a content hash (?h=), so an unchanged clip is moved over from the last version instead of downloaded
const at=f=>new URL(f,self.registration.scope),isA=u=>u.href.startsWith(at('audio/').href);
let CL=null;const clips=()=>CL=CL||caches.open(V).then(c=>c.match(at('clips.json').href)).then(r=>r.json()).then(L=>({L,by:new Map(L.map(f=>[at(f).pathname,f]))})).catch(e=>{CL=null;throw e});
const isF=q=>/^https:\/\/fonts\.g/.test(q.url);
const olds=async()=>(await caches.keys()).filter(k=>k.startsWith(PRE)&&k!==V).reverse();
// 30 Dec 2026: an update installs with the app files ONLY. Copying thousands of clips here as well held back the Reload button, and iOS
// drops an install that is cut short, so a phone could stay on an old version for days. Clips move after the switch (fill).
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>Promise.all(FILES.map(f=>c.add(new Request(f,{cache:'reload'}))))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));   // older caches stay until fill has emptied them
// move the clips that haven't changed, download the rest, then drop the older caches. The page asks on every open, so an interrupted fill resumes
let filling=null;
const fill=()=>filling=filling||(async()=>{
  const c=await caches.open(V),FULL=at('clips-all-here').href;if(await c.match(FULL))return;   // every clip is in already: don't go through thousands of them each time the app is opened
  const AUD=(await clips()).L,have=new Set((await c.keys()).map(r=>{const u=new URL(r.url);return u.pathname+u.search})),miss=AUD.filter(f=>{const u=at(f);return !have.has(u.pathname+u.search)});
  const ks=await olds(),old=await Promise.all(ks.map(k=>caches.open(k)));let left=0;
  const one=async f=>{for(const o of old){const r=await o.match(f);if(r){await c.put(f,r);await o.delete(f);return}}await c.add(new Request(f,{cache:'reload'}))};
  for(let i=0;i<miss.length;i+=6){if(self.registration.installing||self.registration.waiting)return;await Promise.all(miss.slice(i,i+6).map(f=>one(f).catch(()=>{left++})))}
  for(const o of old)for(const q of await o.keys())if(isF(q)&&!await c.match(q))await c.put(q,await o.match(q));   // the fonts, which the page fetched itself
  if(!left){await Promise.all(ks.map(k=>caches.delete(k)));await c.put(FULL,new Response(''))}})().catch(()=>{}).finally(()=>{filling=null});
self.addEventListener('message',e=>{if(e.data==='fill')e.waitUntil(fill());else if(e.data==='ver'&&e.source)e.source.postMessage({ver:V})});
// this version's files first; a clip not moved yet is found in the older cache, if it is the same recording
const find=async q=>{const c=await caches.open(V),u=new URL(q.url);if(u.searchParams.has('v')&&u.href.startsWith(at('./').href)){const r=await c.match(u.origin+u.pathname);if(r)return r}   // a code file: its address carries the version (build.py codev)
  const f=isA(u)&&(await clips().catch(()=>null))?.by.get(u.pathname);
  if(f){let r=await c.match(f);if(r)return r;for(const k of await olds()){r=await (await caches.open(k)).match(f);if(r)return r}
    r=await c.match(f)||await c.match(q,{ignoreSearch:true});return r}   // once more: fill may have moved it meanwhile
  if(isF(q)){let r=await c.match(q);for(const k of r?[]:await olds())r=r||await (await caches.open(k)).match(q);return r}
  return await c.match(q)||(u.href.startsWith(at('./').href)?c.match(q,{ignoreSearch:true}):undefined)};   // the exact address first: ignoring the ?… part means going through every clip
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||e.request.url.startsWith('https://api.github.com/')||e.request.url.includes('gist.githubusercontent.com')||e.request.url.includes('generativelanguage.googleapis.com'))return;  // sync calls always go to the network
  e.respondWith(find(e.request).then(r=>r||fetch(e.request).then(res=>{if(res.ok||res.type==='opaque'){const c=res.clone();caches.open(V).then(x=>x.put(e.request,c)).catch(()=>{})}return res}).catch(async()=>e.request.mode==='navigate'&&await (await caches.open(V)).match('./')||Response.error())))});
