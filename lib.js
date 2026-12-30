// Shared builders and grading. Loaded before a course file; the course's core uses these.
const R=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const B=(n,w)=>{const md=2**w;n=((n%md)+md)%md;return n.toString(2).padStart(w,'0')};
const H=(n,w=1)=>n.toString(16).toUpperCase().padStart(w,'0');
const m=s=>`<span class="m">${s}</span>`;
const nib=s=>s.replace(/\B(?=(\d{4})+(?!\d))/g,' ');
const sv=(n,w)=>{const v=n&(2**w-1);return v>=2**(w-1)?v-2**w:v};
const rd=(x,d)=>Math.round(x*10**d)/10**d;
const inv=s=>s.replace(/./g,c=>c==='1'?'0':'1');
const fF=hz=>hz>=1e6?`${+(hz/1e6).toFixed(4)} MHz`:hz>=1e3?`${+(hz/1e3).toFixed(4)} kHz`:`${+hz.toFixed(4)} Hz`;
const grid=rows=>`<pre>${rows.map(([l,v])=>l.padEnd(7)+v.split('').join(' ')).join('\n')}</pre>`;

const num=(q,ans,steps,o={})=>showPrec({q,kind:'dec',ans,steps,show:String(o.showAs??(o.dp!=null&&!Number.isInteger(ans)?(r=>Math.abs(r-ans)<1e-9?+r:r)((+ans).toFixed(o.dp)):ans)),...o},q);
const bits=(q,ans,steps,o={})=>({q,kind:'bin',ans,steps,show:ans,...o});
const hexq=(q,ans,steps,o={})=>({q,kind:'hex',ans,steps,show:'0x'+ans,...o});
const txt=(q,ans,steps,o={})=>({q,kind:'txt',ans,steps,show:ans,...o});
const mcq=(q,c,wrong,steps,o={})=>{const ch=shuf([c,...wrong]);return {q,kind:'mcq',ch,ans:ch.indexOf(c),steps,show:c,...o}};
const bank=items=>()=>{const it=pick(items);return mcq(it[0],it[1],it[2],[it[3]])};
const P=(label,kind,ans,o={})=>({label,kind,ans,show:kind==='hex'?'0x'+ans:String(ans),...o});
const multi=(q,parts,steps,o={})=>({q,kind:'multi',parts:parts=parts.map(p=>{const n=showPrec({...p,steps},q+' '+(p.label||''));steps=n.steps;return {...n,steps:p.steps}}),steps,show:parts.map(p=>p.label+' '+p.show).join('   '),...o});

// Produced answers (lang.js lgProd): typed in the script or in romanised letters. Accents, vowel length and doubled letters are forgiven;
// lgProd only makes such a question when no wrong option would then pass as the answer. Plain data only, so a paused task can be saved.
// Hindi's everyday spellings: यहां for यहाँ, खुश for ख़ुश (the dot on क ख ग ज फ and ँ/ं are interchangeable in ordinary writing; ड़ and ढ़ are different letters)
const dvFold=s=>s.replace(/ँ/g,'ं').replace(/([कखगजफ])़/g,'$1').replace(/([ਖਗਜਫ])਼/g,'$1');
const prodNat=s=>dvFold(String(s??'').normalize('NFC')).replace(/[\s?!.,।;:'"“”‘’()\-–—…\u200b-\u200d]/g,'');
const prodL1=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z]/g,'').replace(/a+/g,'a').replace(/ee|ii/g,'i').replace(/oo|uu/g,'u').replace(/w/g,'v').replace(/f/g,'ph').replace(/z/g,'j').replace(/chh/g,'ch').replace(/([b-df-hj-np-tv-z])\1/g,'$1').replace(/iy(?=[aeiou])/g,'i').replace(/([au])y(?=[ie])/g,'$1');
const prodLat=s=>String(s??'').trim().split(/\s+/).map(prodL1).join('');
const prodIsLat=s=>/[a-z]/i.test(String(s??'').normalize('NFD'));
// romanised target → pattern: a nasal vowel may be typed with or without its n/m, and a flapped ṛ as r or d
const prodRe=r=>'^'+String(r).trim().split(/\s+/).map(w=>w.normalize('NFD').replace(/r\u0323/g,'\u0001').split(/(\u0303|\u0001)/).map((x,i)=>i%2?(x==='\u0303'?'[nm]?':'[rd]'):prodL1(x)).join('')).join('')+'$';
// the short a that writing leaves out may be typed or not (aapane / āpṇe); used only when no wrong option differs by that alone (q.sk)
const prodSk=s=>String(s??'').trim().split(/\s+/).map(w=>prodL1(w).replace(/(?<=[a-z])a(?=[a-z])/g,'')).join('');
function prodOk(q,raw){const n=prodNat(raw);if(!n)return false;if(prodIsLat(raw)){const l=prodLat(raw);return q.res.some(r=>new RegExp(r).test(l))||!!q.sk&&q.sk.includes(prodSk(raw))}return q.nats.includes(n)}
// a wrong answer over several gaps with some of it right: the typed words to fix
function prodWrong(q,raw){const w=x=>String(x??'').trim().split(/\s+/),a=w(raw),b=w(q.ans),r=w(q.rom);if(b.length<2||a.length!==b.length||r.length!==b.length)return [];
  const w1=a.filter((x,i)=>!(prodIsLat(x)?new RegExp(prodRe(r[i])).test(prodLat(x)):prodNat(x)===prodNat(b[i])));return w1.length<a.length?w1:[]}
// a slip in the stem with every ending right (romanised only): worth one "check the spelling", not a miss
function prodNear(q,raw){if(!prodIsLat(raw))return false;const w=s=>String(s).trim().split(/\s+/).map(prodL1),a=w(raw),b=w(q.rom);if(a.length!==b.length)return false;
  let d=0;for(let i=0;i<a.length;i++){if(a[i]===b[i])continue;if(b[i].length<4||a[i].slice(-2)!==b[i].slice(-2)||Math.abs(a[i].length-b[i].length)>1)return false;d++}return d===1}

function ok1(q,raw){
  if(q.kind==='mcq')return raw!==''&&raw!=null&&Number(raw)===q.ans;
  if(q.kind==='txt'&&q.prod)return prodOk(q,raw);
  if(q.kind==='txt'&&q.loose){const n=x=>String(x??'').normalize('NFC').replace(/[\s?!.,।'"\u200b-\u200d]/g,'');const m=n(q.ans).length>2?x=>dvFold(n(x)):n;return !!n(raw)&&[q.ans,...(q.alt||[])].some(a=>m(raw)===m(a))}
  if(q.kind==='txt'&&q.exact)return String(raw??'').trim().replace(/^["']|["']$/g,'')===String(q.ans);
  let s=String(raw??'').trim().replace(/(₂|₁₆|₁₀)$/,'').normalize('NFKC').replace(/[−–—]/g,'-').replace(/[\s_\u200b\u00a0]/g,'').replace(/(₂|₁₆|₁₀|\((2|16|10)\))$/,'').replace(/\.$/,'');
  if(!s)return false;
  if(q.kind==='bin'){s=s.replace(/^0b/i,'').replace(/b$/i,'');if(!/^[01]+$/.test(s))return false;return q.w?s===q.ans:parseInt(s,2)===parseInt(q.ans,2)}
  if(q.kind==='hex'){s=s.replace(/^0x/i,'').replace(/h$/i,'');if(!/^[0-9a-f]+$/i.test(s))return false;return parseInt(s,16)===parseInt(q.ans,16)}
  if(q.kind==='txt')return s.toUpperCase()===String(q.ans).replace(/\s/g,'').toUpperCase();
  s=s.replace(/,/g,'').replace(/[×x*·]10\^?(?=[-+]?\d)/i,'e');if(!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s))return false;const v=+s;
  if(q.dp!=null)return Math.abs(v-q.ans)<=.5*10**-q.dp*(1+1e-6)+1e-12;
  return Math.abs(v-q.ans)<=(q.tol||0)*Math.abs(q.ans)+1e-9;
}
function grade(q,raw){if(q.kind==='multi'){const r=q.parts.map((p,i)=>ok1(p,(raw||[])[i]));return {ok:r.every(Boolean),parts:r}}return {ok:ok1(q,raw)}}

// How precisely to give a numeric answer: d.p. if the question sets it, else the fewest s.f. (3 or more) whose rounding error always fits
// the marking tolerance. A tolerance tighter than 6 s.f. means the exact value; no tolerance (counts) says nothing.
const precSf=t=>[3,4,5,6].find(n=>.5*10**(1-n)<=t);
const precOf=q=>q.kind!=='dec'?'':q.dp!=null?q.dp+' d.p.':q.tol?(n=>n?n+' s.f.':'exact')(precSf(q.tol)):'';
const precSaid=s=>/\bs\.f\.|\bd\.p\.|decimal place|significant fig/i.test(s||'');

// The answer shown is rounded as the hint (or the question's own words) asks, and so is the last line of the working that gives it.
// Earlier lines keep their extra digits. Rounded from the true answer, not from the shown one, so nothing is rounded twice.
function showPrec(p,txt){if(p.kind!=='dec')return p;const m=/(\d+)\s*(s\.f\.|d\.p\.|decimal places?|significant fig)/i.exec(txt||''),h=m&&p.dp==null?m[1]+(/^d/i.test(m[2])?' d.p.':' s.f.'):precOf(p),k=parseInt(h),x=/\d+(\.\d+)?/.exec(p.show);
  if(!k||!x)return p;const old=x[0],a=Math.abs(+p.ans),s=+old,t=a&&s?a*10**Math.round(Math.log10(s/a)):s,v=(Math.abs(t-s)<=.01*s?t:s)*(1+1e-12),dp=/d/.test(h);
  if(dp?(old.split('.')[1]||'').length<=k:old.replace('.','').replace(/^0+/,'').length<=k||(!old.includes('.')&&+(+old).toPrecision(k)===+old))return p;
  const r=dp?v.toFixed(k):v>=10**k?String(+v.toPrecision(k)):(z=>/e/.test(z)?String(+z):z)(v.toPrecision(k)),q={...p,show:p.show.replace(old,r)};
  if(Array.isArray(p.steps)){const re=new RegExp('(?<![\\d.])'+old.replace('.','\\.')+'(?![\\d]|\\.\\d|[^<]*>)','g'),i=p.steps.findLastIndex(z=>typeof z==='string'&&z.search(re)>=0);
    if(i>=0){const z=p.steps[i],ms=[...z.matchAll(re)].map(y=>y.index),at=ms.findLast(y=>/[=≈→:] ?[-−]?$/.test(z.slice(0,y)))??ms.pop();q.steps=p.steps.slice();q.steps[i]=z.slice(0,at)+r+z.slice(at+old.length)}}
  return q}

const VZ={};

// How many right answers a lesson part needs (its best case). A coverage part (items + gi): every item `cover` times.
// Any other part: kp.need if set, else sized by how much the part can ask. Its generator is sampled 60 times with a fixed seed
// (so every device and build agrees): D distinct questions → ceil(D/2.5) right answers, between 3 and 6; 20 or more distinct
// questions (an open-ended generator) → 3. A 7-word vocabulary part gets 6 questions, not 2.
const mb32=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
// Worked out once by the build (scripts/precompute.js) instead of on every opening, which was a third of the wait (30 Dec 2026): KPN = the counts D below in the order
// the course asks for them while it loads (the build checks they give exactly the same lessons), MAPX = the skill map's positions. Without them both are worked out here.
let KPN=null,KPI=0,KPLOG=null,MAPX=null,PRODS=null;   // PRODS = the lessons whose answers can be typed (engine.js canProd)
const REQ_CACHE=new WeakMap;
const VAR_CACHE=new WeakMap;
function kpVar(k){kpReq({g:k.g});return VAR_CACHE.get(k.g)||0}   // how many different questions a plain part has (up to 60)
function kpReq(k,cover){const it=k.items||(k.g&&k.g.items);if(it)return it.length*(k.cover??(k.g&&k.g.cover)??cover??2);if(k.need)return k.need;
  const key=k.g||k;if(REQ_CACHE.has(key))return REQ_CACHE.get(key);let D=KPN?KPN[KPI++]:undefined;
  if(D===undefined){const r0=Math.random,sn=new Set;Math.random=mb32(7);try{for(let i=0;i<60;i++){try{sn.add(String(k.g().q))}catch(e){}}}finally{Math.random=r0}D=sn.size}
  if(KPLOG)KPLOG.push(D);VAR_CACHE.set(key,D);const v=D>=20?3:Math.min(6,Math.max(3,Math.ceil(D/2.5)));REQ_CACHE.set(key,v);return v}

// Lesson size cap: split any topic whose best case (kpReq summed over its parts) is over `cap` into the fewest lessons
// of ≤ cap, as evenly as possible, keeping parts in order. A single part over the cap is a lesson on its own; a coverage
// part over twice the cap is first cut into equal runs of its items (24 letter questions → 8 + 8 + 8). The first lesson keeps the
// topic's id (so progress stays with it); later ones get id_2, id_3… Anything built on the topic now builds on its last
// lesson. A part marked mix:true (not the first) makes every part of its topic a lesson of its own. TS/TA (the course's TSPLIT/TSPLIT_AT)
// record the new ids so the engine copies over progress made before `at`.
// prev {cap,v,at}: the rules the course split by before (v1 = every non-coverage part cost 2, coverage cut above cap). Each new
// lesson that the old split had inside a different lesson gets a carry [oldLesson,newLesson,prev.at] in SPLIT_CARRY, so a topic
// mastered under the old split stays mastered under the new one. Change the rules again → pass the old ones as prev.
const SPLIT_CARRY=[];
// the topic a lesson was split from: r4_2p3 → r4, r6p2 → r6
const baseId=id=>String(id).replace(/p\d+$/,'').split('_')[0];
function capPlan(t,cap,cost,cutAt){const cv=k=>k.cover??2;
 const cut=k=>{const it=k.items;if(!it||!k.gi||k.chunk||it.length*cv(k)<=cutAt)return [k];const m=Math.ceil(it.length*cv(k)/cap),sz=Math.ceil(it.length/m),out=[];
   for(let j=0;j<it.length;j+=sz){const sub=it.slice(j,j+sz);out.push({...k,n:`${k.n} (${out.length+1} of ${m})`,items:sub,g:()=>k.gi(pick(sub),R(0,cv(k)-1)),_o:k._o})}return out};
 const kp=t.kp.map((k,o)=>({...k,_o:o})).flatMap(cut),c=kp.map(cost),sep=kp.some((k,j)=>j&&k.mix);
 if(!sep&&c.reduce((a,b)=>a+b,0)<=cap)return {kp,r:[kp.length]};
 let best=sep?{r:c.map((_,j)=>j+1)}:null;
 for(let n=2;n<=c.length&&!best;n++){const go=(j,left,cur)=>{if(left===1){const r=[...cur,c.length],sz=r.map((e,x)=>c.slice(x?r[x-1]:0,e).reduce((a,b)=>a+b,0)),ln=r.map((e,x)=>e-(x?r[x-1]:0));
     if(sz.every((z,x)=>z<=cap||ln[x]===1)&&(!best||Math.max(...sz)<best.m))best={r,m:Math.max(...sz)};return}for(let e=j+1;e<=c.length-left+1;e++)go(e,left-1,[...cur,e])};go(0,n,[])}
 return {kp,r:best?best.r:[kp.length]}}
function capSplit(T,cap,at,TS,TA,prev){const last={},cost=k=>kpReq(k);
 for(let i=0;i<T.length;i++){const t=T[i],P=capPlan(t,cap,cost,2*cap);
  // where the old rules put each original part: old lesson id per original part index
  let oldOf=null;if(prev){const O=capPlan(t,prev.cap,prev.v===1?(k=>{const it=k.items||(k.g&&k.g.items);return it?it.length*(k.cover??2):2}):cost,prev.v===1?prev.cap:2*prev.cap);oldOf={};
    O.r.forEach((e,x)=>{for(const k of O.kp.slice(x?O.r[x-1]:0,e))if(!(k._o in oldOf))oldOf[k._o]=x?t.id+'_'+(x+1):t.id})}
  const parts=P.r.map((e,x)=>P.kp.slice(x?P.r[x-1]:0,e)),ids=parts.map((_,x)=>x?t.id+'_'+(x+1):t.id);
  if(oldOf)parts.forEach((kp,x)=>{const o=oldOf[kp[0]._o];if(x&&o&&o!==ids[x])SPLIT_CARRY.push([o,ids[x],prev.at])});
  if(parts.length===1){if(P.kp.length!==t.kp.length)T[i]={...t,kp0:t.kp0||t.kp.length,kp:P.kp};continue}
  // encompassing weight of a later piece on an earlier one = the share of the earlier piece's items it practises
  // (a mixed piece holding all the letters → 1, a piece with different letters → 0). Pieces without item lists: .5 on the one before, as before.
  const its=kp=>{const a=kp.map(k=>k.items||(k.g&&k.g.items));return a.every(Boolean)?new Set(a.flat().map(v=>JSON.stringify(v))):null},IT=parts.map(its);
  const encOf=x=>{const e={};for(let y=0;y<x;y++){if(IT[x]&&IT[y]){const f=[...IT[y]].filter(v=>IT[x].has(v)).length/IT[y].size;if(f>=.05)e[ids[y]]=Math.round(f*100)/100}else if(y===x-1)e[ids[y]]=.5}return e};
  const L=parts.map((kp,x)=>({...t,id:ids[x],n:t.n+' · '+kp[0].n,kp,pre:x?[ids[x-1]]:t.pre,_in:!!x,enc:x?encOf(x):t.enc,chk:x===parts.length-1?t.chk:undefined,_xp:x?kp.flatMap(k=>k.pre||[]):0,kp0:x?undefined:t.kp0||t.kp.length}));
  T.splice(i,1,...L);i+=L.length-1;last[t.id]=ids[ids.length-1];TS[t.id]=ids.slice(1);TA[t.id]=at}
 const m=id=>last[id]||id;for(const t of T){const xp=(t._xp||[]).map(m);delete t._xp;if(t._in){delete t._in;t.pre=[...new Set([...t.pre,...xp])];continue}t.pre=t.pre.map(m);const e={};for(const[k,v]of Object.entries(t.enc||{}))e[m(k)]=Math.max(e[m(k)]||0,v);t.enc=e}
 chunkSplit(T,TS,TA,prev&&prev.chunkAt||at);
 return id=>[id,...(TS[id]||[])]}
// A part marked chunk:n (a bank of texts, each with its own new words) becomes one lesson per n texts, so the words a lesson needs first are only its own
// (our choice: about 30 new words at most in front of one lesson). The first keeps the id; the rest are idp2, idp3…, each built on the one before. Its reviews
// also draw on the earlier ones, and a lesson with fewer than 3 texts of its own asks earlier ones again to make 3. The worked example (eg) is an earlier text, so it doesn't give away a question about to be asked. A part can also carry pre:[ids]: what the lesson holding it needs on top (not for a topic's first lesson).
function chunkSplit(T,TS,TA,at){
 for(let i=0;i<T.length;i++){const t=T[i],k=t.kp.find(k=>k.chunk);if(!k)continue;if(t.kp.length>1)throw Error('chunk: '+t.id+' has other parts in the same lesson');
  const it=k.items||k.g.items,gi=k.gi||k.g.gi,cv=k.cover??k.g.cover??2,m=Math.ceil(it.length/k.chunk);if(m<2)continue;const sz=k.even===false?k.chunk:Math.ceil(it.length/m),L=[];
  for(let x=0;x<m;x++){const items=it.slice(Math.max(0,Math.min(x*sz,(x+1)*sz-3,it.length-3)),(x+1)*sz),sofar=it.slice(0,(x+1)*sz);if(x*sz>=it.length)break;const id=x?t.id+'p'+(x+1):t.id;
   L.push({...t,id,n:`${t.n} (${x+1}/${m})`,pre:x?[L[x-1].id]:t.pre,enc:x?{[L[x-1].id]:.5}:t.enc,chk:undefined,kp0:x?undefined:t.kp0,kp:[{...k,chunk:0,items,gi,cover:cv,g:()=>gi(pick(sofar),R(0,cv-1)),eg:x?()=>gi(pick(it.slice(0,x*sz)),0):null}]})}
  const end=L[L.length-1];end.chk=t.chk;const ids=L.slice(1).map(l=>l.id);
  for(const y of T){if(y===t)continue;y.pre=y.pre.map(p=>p===t.id?end.id:p);if(y.enc&&y.enc[t.id]){const e={...y.enc};e[end.id]=e[t.id];delete e[t.id];y.enc=e}}
  const root=Object.keys(TS).find(r=>r===t.id||TS[r].includes(t.id));
  if(root)TS[root].splice(root===t.id?0:TS[root].indexOf(t.id)+1,0,...ids);else{TS[t.id]=ids;TA[t.id]=at}
  for(const p of ids)SPLIT_CARRY.push([t.id,p,at]);T.splice(i,1,...L);i+=L.length-1}}

// Skill map: where each lesson sits, in layers by depth (engine.js draws it)
const GAP=20;
const wrapName=s=>{const w=s.split(' '),out=[];let c='';for(const x of w){if(c&&(c+' '+x).length>15){out.push(c);c=x}else c=(c+' '+x).trim()}out.push(c);return out};
const mapBox=t=>{const lines=wrapName(t.n);return {lines,rx:Math.max(...lines.map(l=>l.length))*3.5+18,ry:9+lines.length*7}};
const mapKey=T=>{let h=T.length;for(const t of T)for(const c of t.id+t.n+t.pre.length)h=Math.imul(h,31)+c.charCodeAt(0)|0;return h};
// Each lesson grows from one lesson in the row below (its own strand first, then the one with least on it) and sits above it: branches side by side, closed up as far as they go.
// Then branches change places while that shortens the other links. m: that lesson's index; l: one more link, where a short one is there to show.
const clampM=(v,c)=>Math.max(-c,Math.min(c,v));
function mapGrid(T,STR){const I=new Map(T.map((t,i)=>[t.id,i])),so=Object.keys(STR).join(''),D=[],A=[],own=[],m=[],K=T.map(()=>[]),B=T.map(mapBox);
  T.forEach((t,i)=>{const ps=[...new Set(t.pre)].map(p=>I.get(p)),via=new Set;D[i]=ps.length?1+Math.max(...ps.map(p=>D[p])):0;ps.forEach(p=>A[p].forEach(x=>via.add(x)));A[i]=new Set([...via,...ps]);own[i]=ps.filter(p=>!via.has(p));
    let b=-1,c=1/0;for(const p of ps)if(D[p]===D[i]-1){const k=K[p].length+(T[p].s===t.s?0:4);if(k<c){c=k;b=p}}m[i]=b;if(b>=0)K[b].push(i)});
  const N=T.map(()=>[]);T.forEach((t,i)=>own[i].forEach(p=>{if(p!==m[i]){N[i].push(p);N[p].push(i)}}));
  const roots=T.map((_,i)=>i).filter(i=>m[i]<0),byS=(a,b)=>so.indexOf(T[a].s)-so.indexOf(T[b].s)||a-b;roots.sort(byS);K.forEach(k=>k.sort(byS));
  const place=()=>{const off=[],x=[];
    const join=(ks)=>{const L=[],R=[];ks.forEach((k,n)=>{const c=tree(k);let s=0;if(n){s=-1/0;for(const d in c.L)if(R[d]!==undefined)s=Math.max(s,R[d]+GAP-c.L[d])}off[k]=s;for(const d in c.L){if(L[d]===undefined)L[d]=c.L[d]+s;else L[d]=Math.min(L[d],c.L[d]+s);R[d]=Math.max(R[d]??-1/0,c.R[d]+s)}});return {L,R}};
    const tree=i=>{const c=join(K[i]),k=K[i],mid=k.length?(off[k[0]]+off[k[k.length-1]])/2:0;k.forEach(j=>off[j]-=mid);for(const d in c.L){c.L[d]-=mid;c.R[d]-=mid}c.L[D[i]]=-B[i].rx;c.R[D[i]]=B[i].rx;return c};
    join(roots);const go=(i,b)=>{x[i]=b+off[i];K[i].forEach(j=>go(j,x[i]))};roots.forEach(r=>go(r,0));return x};
  const cost=x=>{let c=0;own.forEach((o,i)=>o.forEach(p=>c+=Math.abs(x[p]-x[i])));return c};
  let x=place(),best=cost(x),keep=x;
  for(let it=0;it<24;it++){const pull=i=>{let s=0,n=0;const st=[i];while(st.length){const j=st.pop();for(const q of N[j]){s+=x[q];n++}st.push(...K[j])}return n?.5*s/n+.5*x[i]:x[i]},o=(a)=>{const w=new Map(a.map(i=>[i,pull(i)]));a.sort((p,q)=>w.get(p)-w.get(q))};
    o(roots);K.forEach(k=>{if(k.length>1)o(k)});x=place();const c=cost(x);if(c<best-1){best=c;keep=x}}
  x=keep;
  // From there the skills settle like balls on springs: linked ones draw together, all push apart, and a skill stays above what it grows from. No rows, so it flows.
  const n=T.length,y=D.map(d=>-d*70),sp=[];x=x.map(v=>v*.8);own.forEach((o,i)=>o.forEach(p=>sp.push([p,i,p===m[i]?.14:.004])));
  const R=900;for(let it=0;it<R;it++){const h=1-it/R,pull=Math.min(1,h*3),fx=new Float64Array(n),fy=new Float64Array(n);   // the springs let go near the end, so nothing is left overlapping
    for(const [p,i,w] of sp){const dx=x[i]-x[p],dy=y[i]-y[p],d=Math.hypot(dx,dy)||1,L=80+Math.min(K[p].length,16)*7,f=pull*w*(d-L)/d*(d>L?1:.5);fx[i]-=f*dx;fy[i]-=f*dy;fx[p]+=f*dx;fy[p]+=f*dy;
      const up=44+dy;if(up>0){fy[i]-=up*.4;fy[p]+=up*.4}}
    for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const dx=x[j]-x[i],dy=y[j]-y[i];if(dx>330||dx<-330||dy>190||dy<-190)continue;
      const a=B[i].rx+B[j].rx+18,b=B[i].ry+B[j].ry+20,u=dx/a,v=dy/b,q=Math.hypot(u,v)||.01;if(q>1.7)continue;const f=(q<1?(1-q)*.5:0)+(1.7-q)*.03*pull,g=(u/q||(i%2?.1:-.1))*f*a,k=v/q*f*b;fx[i]-=g;fx[j]+=g;fy[i]-=k;fy[j]+=k}
    // draw everything in towards the middle, the longer side more, so long chains fold into one rounded shape and don't trail off
    const lo=a=>Math.min(...a),hi=a=>Math.max(...a),X0=lo(x),X1=hi(x),Y0=lo(y),Y1=hi(y),w=X1-X0,t=Y1-Y0,cx=(X0+X1)/2,cy=(Y0+Y1)/2,q=pull*.012,g=pull*Math.min(.02,n/9000);
    const c=34*h+8;for(let i=0;i<n;i++){x[i]+=clampM(fx[i],c)-(x[i]-cx)*(g+(w>t*1.5?q:0));y[i]+=clampM(fy[i],c)-(y[i]-cy)*(g+(t>w*.8?q:0))}}
  for(let it=0,hit=1;hit&&it<400;it++){hit=0;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const dx=x[j]-x[i],dy=y[j]-y[i],a=B[i].rx+B[j].rx+8,b=B[i].ry+B[j].ry+8;if(dx>a||dx<-a||dy>b||dy<-b)continue;const u=dx/a,v=dy/b,q=Math.hypot(u,v)||.01;if(q>=1)continue;hit=1;const f=(1-q)*.52/q;x[i]-=u*f*a;x[j]+=u*f*a;y[i]-=v*f*b;y[j]+=v*f*b}}
  let y0=1/0,y1=-1/0;T.forEach((_,i)=>{y0=Math.min(y0,y[i]-B[i].ry);y1=Math.max(y1,y[i]+B[i].ry)});
  let x0=1/0,x1=-1/0;T.forEach((_,i)=>{x0=Math.min(x0,x[i]-B[i].rx);x1=Math.max(x1,x[i]+B[i].rx)});
  const l=T.map((_,i)=>{let b=-1,c=420;for(const p of own[i])if(p!==m[i]&&y[p]-y[i]>30){const k=Math.hypot(x[p]-x[i],y[p]-y[i]);if(k<c){c=k;b=p}}return b});
  return {k:mapKey(T),w:Math.round(x1-x0+80),h:Math.round(y1-y0+80),y:y.map(v=>Math.round((v+40-y0)*10)/10),x:x.map(v=>Math.round((v+40-x0)*10)/10),m,l}}
