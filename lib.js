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

const num=(q,ans,steps,o={})=>fitSteps(showPrec({q,kind:'dec',ans,steps,show:String(o.showAs??(o.dp!=null&&!Number.isInteger(ans)?(r=>Math.abs(r-ans)<1e-9?+r:r)((+ans).toFixed(o.dp)):ans)),...o},q));
const bits=(q,ans,steps,o={})=>({q,kind:'bin',ans,steps,show:ans,...o});
const hexq=(q,ans,steps,o={})=>({q,kind:'hex',ans,steps,show:'0x'+ans,...o});
const txt=(q,ans,steps,o={})=>({q,kind:'txt',ans,steps,show:ans,...o});
const mcq=(q,c,wrong,steps,o={})=>{const ch=shuf([c,...wrong]);return {q,kind:'mcq',ch,ans:ch.indexOf(c),steps,show:c,...o}};
const bank=items=>()=>{const it=pick(items);return mcq(it[0],it[1],it[2],[it[3]])};
const P=(label,kind,ans,o={})=>({label,kind,ans,show:kind==='hex'?'0x'+ans:String(ans),...o});
const multi=(q,parts,steps,o={})=>fitSteps({q,kind:'multi',parts:parts=parts.map(p=>{const n=showPrec({...p,steps},q+' '+(p.label||''),q);steps=n.steps;return {...n,steps:p.steps}}),steps,show:parts.map(p=>p.label+' '+p.show).join('   '),...o});

// Produced answers (lang.js lgProd): typed in the script or in romanised letters. Accents, vowel length and doubled letters are forgiven;
// lgProd only makes such a question when no wrong option would then pass as the answer. Plain data only, so a paused task can be saved.
// Hindi's everyday spellings: यहां for यहाँ, खुश for ख़ुश (the dot on क ख ग ज फ and ँ/ं are interchangeable in ordinary writing; ड़ and ढ़ are different letters)
// Hindi has two standard ways to write some words: हिन्दी/हिंदी, चाहिये/चाहिए, गयी/गई. Both count.
const yeFold=s=>s.replace(/([गनािुोआप])ये/g,'$1ए').replace(/([गनािुोआ])यी/g,'$1ई');
const dvFold=s=>yeFold(s).replace(/ङ्(?=[कखगघ])|ञ्(?=[चछजझ])|ण्(?=[टठडढ])|न्(?=[तथदध])|म्(?=[पफबभ])/g,'ं').replace(/ँ/g,'ं').replace(/([कखगजफ])़/g,'$1').replace(/([ਖਗਜਫ])਼/g,'$1');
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

// A typed number, or NaN if it can't be read. The question's own unit after it is fine ("540 s"); a comma is a thousands comma only in front of three digits, else a decimal point ("1,5").
// ("5,40" used to be read as 540 and "1,5" as 15: 1 Jan 2027.)
const unitOf=s=>String(s??'').replace(/<[^>]+>/g,'').normalize('NFKC').replace(/[\s\u200b\u00a0]/g,'').replace(/^[^\d]*[\d.,]+(e[-+]?\d+|×10[-−+\d]*)?/i,'').replace(/\.$/,'').replace(/ohms?$/i,'Ω').replace(/^u(?=[A-ZΩs])/,'μ');
function decOf(q,s){s=s.replace(/^\+?-(?=\.|\d)/,'-').replace(/^(-?)([1-9]\d{0,2}(?:,\d{3})+)(?=$|[^\d,])/,(m,a,b)=>a+b.replace(/,/g,'')).replace(/^([-+]?\d*),(\d+)(?![\d,])/,'$1.$2').replace(/[×x*·]10\^?(?=[-+]?\d)/i,'e').replace(/e10(?:\^(?=[-+]?\d)|(?=[-+]\d))/i,'e');   // 5e10-2 and 5e10^-2 can only mean 5 × 10⁻²
  const m=/^([-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)(.*)$/i.exec(s);if(!m)return NaN;return !m[2]||unitOf(q.show)&&unitOf('1'+m[2])===unitOf(q.show)?+m[1]:NaN}
const normNum=raw=>String(raw??'').normalize('NFKC').replace(/^\s*[¥£€$]/,'').replace(/[−–—]/g,'-').replace(/[\s_\u200b\u00a0]/g,'').replace(/\.$/,'');
// typed with a number in it, but not readable as one (another unit, a fraction): the page says so and doesn't mark it
const unread=(q,raw)=>q.kind==='multi'?q.parts.findIndex((p,i)=>unread(p,(raw||[])[i])===0):q.kind==='dec'&&/\d/.test(raw??'')&&Number.isNaN(decOf(q,normNum(raw)))?0:-1;
function ok1(q,raw){
  if(q.kind==='mcq')return raw!==''&&raw!=null&&Number(raw)===q.ans;
  if(q.kind==='txt'&&q.prod)return prodOk(q,raw);
  if(q.kind==='txt'&&q.loose){const n=x=>String(x??'').normalize('NFC').replace(/[\s?!.,।'"\u200b-\u200d]/g,'');const m=n(q.ans).length>2?x=>dvFold(n(x)):x=>yeFold(n(x));return !!n(raw)&&[q.ans,...(q.alt||[])].some(a=>m(raw)===m(a))}
  if(q.kind==='txt'&&q.digits)return String(raw??'').normalize('NFKC').replace(/[\s\-‐-―−ー().]/g,'')===String(q.ans);   // a phone number, with or without its dash
  if(q.kind==='txt'&&q.exact)return String(raw??'').trim().replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/^["']|["']$/g,'')===String(q.ans);
  let s=String(raw??'').trim().replace(/(₂|₁₆|₁₀)$/,'').normalize('NFKC').replace(/[−–—]/g,'-').replace(/[\s_\u200b\u00a0]/g,'').replace(/(₂|₁₆|₁₀|\((2|16|10)\))$/,'').replace(/\.$/,'');
  if(!s)return false;
  if(q.kind==='bin'){s=s.replace(/^0b/i,'').replace(/b$/i,'');if(!/^[01]+$/.test(s))return false;return q.w?s===q.ans:parseInt(s,2)===parseInt(q.ans,2)}
  if(q.kind==='hex'){s=s.replace(/^0x/i,'').replace(/h$/i,'');if(!/^[0-9a-f]+$/i.test(s))return false;return parseInt(s,16)===parseInt(q.ans,16)}
  if(q.kind==='dec')s=s.replace(/^[¥£€$]/,'');
  if(q.kind==='txt')s=s.replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/^(["'])(.*)\1$/,(m,a,b)=>/^["']/.test(q.ans)?m:b);
  if(q.kind==='txt'&&/^[A-Z]{1,8}$/.test(q.ans))s=s.replace(/,/g,'');   // "C, D" for CD
  if(q.kind==='txt')return s.toUpperCase()===String(q.ans).replace(/\s/g,'').toUpperCase();
  const v=decOf(q,s);if(Number.isNaN(v))return false;
  if(q.dp!=null)return Math.abs(v-q.ans)<=.5*10**-q.dp*(1+1e-6)+1e-12;
  return Math.abs(v-q.ans)<=(q.tol||0)*Math.abs(q.ans)+1e-9;
}
function grade(q,raw){if(q.kind==='multi'){const r=q.parts.map((p,i)=>ok1(p,(raw||[])[i]));return {ok:r.every(Boolean),parts:r}}return {ok:ok1(q,raw)}}

// How precisely to give a numeric answer: d.p. if the question sets it, else the fewest s.f. (3 or more) whose rounding error always fits
// the marking tolerance. A tolerance tighter than 6 s.f. means the exact value; no tolerance (counts) says nothing.
const precSf=t=>[3,4,5,6].find(n=>.5*10**(1-n)<=t);
const precOf=q=>q.kind!=='dec'?'':q.dp!=null?q.dp+' d.p.':q.tol?(n=>n?n+' s.f.':'exact')(precSf(q.tol)):'';
// No s.f. or d.p. hint on a kind of question whose answer is always a whole number ("Which digit does a blue band stand for?"). A kind = its words with the
// numbers and bold parts blanked out; the build finds them (precompute.js, WHOLE). One answer that happens to be whole keeps its hint, so the hint gives nothing away.
const kindKey=(q,p)=>{const w=s=>String(s||'').replace(/<svg[\s\S]*?<\/svg>/g,'').replace(/<b>[^<]*<\/b>/g,'#').replace(/<[^>]+>/g,'').replace(/[-−+]?\d[\d.,]*/g,'#').replace(/\s+/g,' ');let h=7;for(const c of w(q.q)+'|'+(p===q?'':w(p.label)))h=h*31+c.charCodeAt(0)|0;return h};
const hintOf=(q,p=q)=>WHOLE&&Number.isInteger(p.ans)&&WHOLE.has(kindKey(q,p))?'':precOf(p);
// how to type a power of ten, shown before answering, only where the question is about them: it has one in it, or the answer is very small or large (user, 1 Jan 2027)
const EG_NUM='e.g. 0.03 or 3e-2',egOf=q=>{const P=(q.kind==='multi'?q.parts:[q]).filter(p=>p.kind==='dec');return P.length&&!/e\.g\./.test(q.q)&&(/10<sup>/.test(q.q)||P.some(p=>p.ans&&(Math.abs(p.ans)<.001||Math.abs(p.ans)>=1e9)))?EG_NUM:''};
const precSaid=s=>/\bs\.f\.|\bd\.p\.|decimal place|significant fig/i.test(s||'');
// The rounding a part asks for on screen: its hint, or the question's (or the part label's) own words.
const askPrec=(q,p=q)=>{const t=p===q?[q.q]:[p.label,q.q],w=p.dp==null||p!==q?t.find(precSaid):null;if(!w)return hintOf(q,p);const m=/(\d+)\s*(s\.f\.|d\.p\.|decimal places?|significant fig)/i.exec(w);return m?m[1]+(/^d/i.test(m[2])?' d.p.':' s.f.'):''};
// More digits typed than asked for (10.62 under "3 s.f."): the page asks for the rounding before it marks, whether the value is right or not, so it gives nothing away. Fewer digits are fine (11 for 11.0).
function overLong(q,raw,p=q){if(q.kind==='multi'&&p===q){for(let i=0;i<q.parts.length;i++){const r=overLong(q,(raw||[])[i],q.parts[i]);if(r)return {...r,i}}return null}
  if(p.kind!=='dec')return null;const h=askPrec(q,p),k=parseInt(h);if(!k)return null;const s=normNum(raw);if(Number.isNaN(decOf(p,s)))return null;
  const n=s.replace(/^[-+]/,'').replace(/^([1-9]\d{0,2}(?:,\d{3})+)(?=$|[^\d,])/,m=>m.replace(/,/g,'')).replace(',','.'),x=/^\d*\.?\d*/.exec(n)[0];
  if(/d/.test(h)&&/^(e|[×x*·]10)/i.test(n.slice(x.length)))return null;
  const d=/d/.test(h)?(x.split('.')[1]||'').length:(x.includes('.')?x.replace('.',''):x.replace(/0+$/,'')).replace(/^0+/,'').length;return d>k?{i:0,h}:null}

// The answer shown is rounded as the hint (or the question's own words) asks, and so is the last line of the working that gives it.
// The rest of the working is fitSteps' job. Rounded from the true answer, not from the shown one, so nothing is rounded twice.
// Too few digits get their zeros (11 under "3 s.f." is shown as 11.0), except where no hint is shown (whole-number kinds) and for fractions.
function showPrec(p,txt,of){if(p.kind!=='dec')return p;const m=/(\d+)\s*(s\.f\.|d\.p\.|decimal places?|significant fig)/i.exec(txt||''),h=m&&p.dp==null?m[1]+(/^d/i.test(m[2])?' d.p.':' s.f.'):precOf(p),k=parseInt(h),x=/\d[\d,]*(\.\d+)?/.exec(p.show);
  if(!k||!x||x[0].includes(','))return p;   // 2,008.4 was written with commas by hand: leave it as it is
 const old=x[0],a=Math.abs(+p.ans),s=+old,t=a&&s?a*10**Math.round(Math.log10(s/a)):s,v=(Math.abs(t-s)<=.01*s?t:s)*(1+1e-12),dp=/d/.test(h);
  const have=dp?(old.split('.')[1]||'').length:old.replace('.','').replace(/^0+/,'').length;
  if(have===k||!dp&&have>k&&!old.includes('.')&&+(+old).toPrecision(k)===+old)return p;
  if(have<k&&(!s||/^\s*[/^√π]/.test(p.show.slice(x.index+old.length))||Math.abs(t-s)>.01*s||WHOLE&&Number.isInteger(p.ans)&&WHOLE.has(of==null?kindKey(p,p):kindKey({q:of},p))))return p;
  const r=dp?v.toFixed(k):v>=10**k?String(+v.toPrecision(k)):(z=>/e/.test(z)?String(+z):z)(v.toPrecision(k)),q={...p,show:p.show.replace(old,r)};
  if(have>k&&!dp){q._r=[old,r];return q}
  if(Array.isArray(p.steps)){const re=new RegExp('(?<![\\d.])'+old.replace('.','\\.')+'(?![\\d]|\\.\\d|[^<]*>)','g'),i=p.steps.findLastIndex(z=>typeof z==='string'&&z.search(re)>=0);
    if(i>=0){const z=p.steps[i],ms=[...z.matchAll(re)].map(y=>y.index),at=ms.findLast(y=>/[=≈→:] ?[-−]?$/.test(z.slice(0,y)))??ms.pop();q.steps=p.steps.slice();q.steps[i]=z.slice(0,at)+r+z.slice(at+old.length)}}
  return q}

// The whole working to the answer's s.f. (user, 1 Jan 2027: 0.001376 on one line, 0.00138 on the next). A calculated number is rounded wherever it stands, so it always
// reads the same. If the sum as printed would then no longer give the result printed after it, the numbers going into it keep their digits, again everywhere.
// Left alone: numbers from the question, constants, powers, and what goes into a function (sin, ln, log).
const NUMRE=/(?<![\d.,A-Za-z])\d+(?:\.\d+)?(?![\d]|\.\d|,\d)/g,sfOf=s=>s.replace('.','').replace(/^0+/,'').length,FIXED=new Set(['273.15','298.15','0.7071','1.4142','3.1416','6.2832']);
const sfTo=(s,k)=>{const z=(+s*(1+1e-12)).toPrecision(k);return /e/.test(z)?String(+z):z};
function calc(s){let i=0;const t=s.match(/\d+\.?\d*|[-+*/^()]/g)||[],at=()=>{const x=t[i++];if(x==='('){const v=sum();i++;return v}if(x==='-')return -pw();return x===undefined?NaN:+x},
  pw=()=>{const a=at();return t[i]==='^'?(i++,a**pw()):a},mul=()=>{let a=pw();while(t[i]==='*'||t[i]==='/')a=t[i++]==='*'?a*pw():a/pw();return a},sum=()=>{let a=mul();while(t[i]==='+'||t[i]==='-')a=t[i++]==='+'?a+mul():a-mul();return a};
  const v=sum();return i>=t.length?v:NaN}
// every "sum = number" in a line: [does it hold as printed (any power of ten apart, for mA and kΩ), the numbers going in]
function sumsOf(z){const out=[];for(const y of z.replace(/(\d)<sup>\s*([-−]?\d+)\s*<\/sup>/g,'$1^($2)').replace(/<[^>]+>/g,' ').replace(/−/g,'-').replace(/×/g,'*').replace(/√(\d+)/g,(m,n,i,t)=>(/\d\s*$/.test(t.slice(0,i))?'*':'')+Math.sqrt(n).toFixed(9)).replace(/(\d)\s*π/g,'$1*3.14159265').replace(/π/g,'3.14159265').split(/[.;:,](?=\s|$)/)){
  const g=y.split(/[=≈]/);for(let i=0;i+1<g.length;i++){const a=g[i].replace(/(\d)\s*[GMkmµnp]?(Ω|V|A|W|F|C|J|s|Hz|K)\b|(\d)\s*[kM]?Ω/g,'$1$3').replace(/^[\s\S]*[^-\d.+*/^()\s]/,'').trim(),m=/^\s*(-?\d+(?:\.\d+)?)(?:\s*\*\s*10\^\((-?\d+)\))?/.exec(g[i+1]);
   if(!m||!/\d\s*[-+*/^)]/.test(a)||/^[*/^+)]/.test(a))continue;const v=Math.abs(calc(a)),w=Math.abs(+m[1]);if(!v||!w||!isFinite(v))continue;
   const u=v*10**Math.round(Math.log10(w/v)),d=(m[1].split('.')[1]||'').length,half=.5*10**-d;
   const whole=!d&&/0$/.test(m[1])?.5*10**(Math.ceil(Math.log10(w+.5))-3):half;out.push([Math.abs(u-w)<=Math.max(half,whole)*1.02,g[i]])}}return out}
function fitSteps(q){const P=(q.parts||[q]).filter(p=>p.kind==='dec'),rs=P.map(p=>p._r).filter(Boolean);P.forEach(p=>delete p._r);
  if(!P.length||!Array.isArray(q.steps))return q;const hs=P.map(precOf);const sh=hs.filter(h=>/s\.f/.test(h)),dps=hs.some(h=>/d\.p/.test(h));if(!sh.length)return q;
  const k=Math.max(...sh.map(h=>parseInt(h))),own=new Map(rs),long=n=>!dps&&n.includes('.')&&sfOf(n)>k,ask=new Set(String(q.q).replace(/<[^>]+>/g,' ').match(/\d+(?:\.\d+)?/g)||[]);
  const cut=z=>typeof z==='string'?z.split(/(<svg[\s\S]*?<\/svg>|<pre[\s\S]*?<\/pre>|<sup>[\s\S]*?<\/sup>|<[^>]+>)/):[z],all=q.steps.map(cut),keep=new Set([...ask,...FIXED,...P.flatMap((p,i)=>hs[i]==='exact'?p.show.match(/\d+\.\d+/g)||[]:[])]);
  for(const z of q.steps)if(typeof z==='string')for(const m of z.replace(/<svg[\s\S]*?<\/svg>/g,'').matchAll(/<sup>([\s\S]*?)<\/sup>|(?:sin|cos|tan|ln|log(?:<sub>10<\/sub>)?)\s*\(([^()]*)\)/g))for(const n of (m[1]||m[2]||'').match(NUMRE)||[])keep.add(n);
  const put=()=>all.map(a=>typeof a[0]!=='string'?a[0]:a.map((x,i)=>i%2?x:x.replace(NUMRE,n=>keep.has(n)?n:own.get(n)||(long(n)?sfTo(n,k):n))).join(''));
  const before=q.steps.map(z=>typeof z==='string'?sumsOf(z.replace(/<svg[\s\S]*?<\/svg>/g,'')):[]);let out=put();
  for(let t=0;t<6;t++){let more=0;out.forEach((z,i)=>{if(!before[i].length)return;sumsOf(z.replace(/<svg[\s\S]*?<\/svg>/g,'')).forEach(([ok],j)=>{const b=before[i][j];if(ok||!b||!b[0])return;const L=b[1].match(NUMRE)||[];for(const n of L)if(!keep.has(n)&&(own.has(n)||long(n))){keep.add(n);more=1}})});if(!more)break;out=put()}
  return {...q,steps:out}}

const VZ={};

// How many right answers a lesson part needs (its best case). A coverage part (items + gi): every item `cover` times.
// Any other part: kp.need if set, else sized by how much the part can ask. Its generator is sampled 60 times with a fixed seed
// (so every device and build agrees): D distinct questions → ceil(D/2.5) right answers, between 3 and 6; 20 or more distinct
// questions (an open-ended generator) → 3. A 7-word vocabulary part gets 6 questions, not 2.
const mb32=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
// Worked out once by the build (scripts/precompute.js) instead of on every opening, which was a third of the wait (30 Dec 2026): KPN = the counts D below in the order
// the course asks for them while it loads (the build checks they give exactly the same lessons), MAPX = the skill map's positions. Without them both are worked out here.
let KPN=null,KPI=0,KPLOG=null,MAPX=null,PRODS=null,WHOLE=null;   // PRODS = the lessons whose answers can be typed (engine.js canProd)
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

// Skill map: where each lesson sits (engine.js draws it). Broad, low branches from a narrow start, like Math Academy's own maps (the user's examples, 31 Dec 2026):
// the parts of a topic sit side by side, rows are no wider than need be, and every arrow points up or along.
const LINKW=60,LINKMAX=500;   // for the arrows: how much each one a lesson already has counts against it, and the longest second one
const wrapName=s=>{const w=s.split(' '),out=[];let c='';for(const x of w){if(c&&(c+' '+x).length>15){out.push(c);c=x}else c=(c+' '+x).trim()}out.push(c);return out};
const mapBox=t=>{const lines=wrapName(t.n);return {lines,rx:Math.max(...lines.map(l=>l.length))*3.5+18,ry:9+lines.length*7}};
const mapKey=T=>{let h=T.length;for(const t of T)for(const c of t.id+t.n+t.pre.length)h=Math.imul(h,31)+c.charCodeAt(0)|0;return h};
// a topic's parts and its word lessons share a name: "Words for R4 Signs · Shops (2/3)" → "R4 Signs"
const mapFam=t=>t.n.replace(/^Words for /,'').split(' · ')[0].replace(/ \(\d+(\/| of )\d+\)$/,'').replace(/^([A-Z]+\d\w*) .*/,'$1');
// a course in stages (MOD.stages) has a map for each: the lessons of every stage, in order
const stageNo=(t,G)=>Math.max(0,(G||[]).findIndex(g=>g.t&&g.t.includes(mapFam(t)))),stageSplit=(T,G)=>(G||[0]).map((g,i)=>T.filter(t=>stageNo(t,G)===i));
function mapGrid(T,STR){
  const WRAP=4,PG=16,LG=14,BG=44,RG=62,ASPECT=1.5;   // parts to a line; gaps between parts, lines, topics and rows; the shape aimed for (width to height)
  const n=T.length,I=new Map(T.map((t,i)=>[t.id,i])),B=T.map(mapBox),A=[],up=[],at=[],K=[],last=new Map;
  // direct needs only: what a chain of others already gives is left out
  T.forEach((t,i)=>{const ps=[...new Set(t.pre)].map(p=>I.get(p)).filter(p=>p!=null),via=new Set;ps.forEach(p=>A[p].forEach(x=>via.add(x)));A[i]=new Set([...via,...ps]);up[i]=ps.filter(p=>!via.has(p));
    // K = blocks: the parts of a topic sit together in one row, as long as nothing outside it has to come between them
    const f=mapFam(t),k=last.get(f),r=ps.reduce((a,p)=>at[p]===k?a:Math.max(a,K[at[p]].r+1),0);
    if(k!=null&&K[k].r>=r){K[k].v.push(i);at[i]=k}else{at[i]=K.length;last.set(f,K.length);K.push({v:[i],r,s:t.s,up:new Set,dn:new Set})}});
  T.forEach((t,i)=>{for(const p of up[i])if(at[p]!==at[i]){K[at[i]].up.add(at[p]);K[at[p]].dn.add(at[i])}});
  // inside a block: lines of up to WRAP, first part at the bottom left
  for(const b of K){b.L=[];const per=b.v.length<=WRAP?WRAP:Math.ceil(b.v.length/Math.ceil(b.v.length/WRAP));for(let i=0;i<b.v.length;i+=per)b.L.push(b.v.slice(i,i+per));
    b.w=Math.max(...b.L.map(l=>l.reduce((a,i)=>a+2*B[i].rx+PG,-PG)))/2;b.h=b.L.map(l=>Math.max(...l.map(i=>B[i].ry)));b.H=b.h.reduce((a,h)=>a+2*h+LG,-LG)}
  // rows: the blocks with the longest climb above them first, and no row wider than it need be; of a few widths, the one that fills a screen best.
  // Then a block moves up towards what it leads to when that makes its links shorter and there is room
  const hi=[],top=i=>hi[i]??(hi[i]=1+Math.max(-1,...[...K[i].dn].map(top))),ids=K.map((b,i)=>i).sort((a,b)=>top(b)-top(a)),W=i=>2*K[i].w+BG;
  const lay=cap=>{const r=[],w=[],h=[];let left=ids;for(let y=0;left.length;y++){w[y]=0;const go=left.filter(i=>[...K[i].up].every(u=>r[u]<y)&&(!w[y]||w[y]+W(i)<=cap)&&((w[y]+=W(i)),r[i]=y,true));left=left.filter(i=>!go.includes(i))}
    for(let k=0,mv=1;mv&&k<50;k++){mv=0;for(const i of [...ids].reverse()){const b=K[i];if(b.dn.size<=b.up.size)continue;for(let y=Math.min(...[...b.dn].map(c=>r[c]))-1;y>r[i];y--)if(w[y]+W(i)<=cap){w[r[i]]-=W(i);w[y]+=W(i);r[i]=y;mv=1;break}}}
    K.forEach((b,i)=>h[r[i]]=Math.max(h[r[i]]||0,b.H));return {r,s:Math.max(Math.max(...w)/ASPECT,h.reduce((a,x)=>a+x+RG,0))}};
  const best=[900,1200,1600,2100,2800,3700,4900,1e9].map(lay).reduce((a,b)=>b.s<a.s?b:a);{const used=[...new Set(best.r)].sort((a,b)=>a-b);K.forEach((b,i)=>b.r=used.indexOf(best.r[i]))}
  const rows=Array.from({length:Math.max(...K.map(b=>b.r))+1},()=>[]),so=Object.keys(STR).join('');K.forEach((b,i)=>rows[b.r].push(i));rows.forEach(L=>L.sort((a,b)=>so.indexOf(K[a].s)-so.indexOf(K[b].s)));
  // the spacing closest to where a row's blocks want to be, in their order: pushed apart evenly, so no row drifts to one side
  const place=(L,W)=>{const o=[0];for(let i=1;i<L.length;i++)o[i]=o[i-1]+K[L[i-1]].w+BG+K[L[i]].w;const Q=[];
    L.forEach((v,i)=>{let b={s:W[i]-o[i],n:1};while(Q.length&&Q[Q.length-1].s/Q[Q.length-1].n>b.s/b.n){const a=Q.pop();b={s:a.s+b.s,n:a.n+b.n}}Q.push(b)});let i=0;for(const b of Q)for(let k=0;k<b.n;k++,i++)K[L[i]].x=b.s/b.n+o[i]};
  rows.forEach(L=>place(L,L.map(()=>0)));
  const want=(i,N)=>{let s=0,w=0;for(const x of N){const k=1/Math.abs(K[i].r-K[x].r);s+=K[x].x*k;w+=k}return w?s/w:K[i].x};
  for(let it=0;it<40;it++){const u=it%2===0,o=[...rows.keys()];if(!u)o.reverse();for(const r of o){const L=rows[r],b=new Map(L.map(i=>[i,want(i,u?K[i].up:K[i].dn)]));L.sort((a,c)=>b.get(a)-b.get(c));place(L,L.map(i=>b.get(i)))}}
  for(let it=0;it<60;it++){const o=[...rows.keys()];if(it%2)o.reverse();for(const r of o)place(rows[r],rows[r].map(i=>K[i].x+(want(i,[...K[i].up,...K[i].dn])-K[i].x)*.6))}
  const X=[],Y=[];let y=0;rows.forEach(L=>{const h=Math.max(...L.map(i=>K[i].H));for(const i of L){const b=K[i];let z=y;b.L.forEach((l,j)=>{let x=b.x-l.reduce((a,i)=>a+2*B[i].rx+PG,-PG)/2;for(const i of l){X[i]=x+B[i].rx;Y[i]=z+b.h[j];x+=2*B[i].rx+PG}z+=2*b.h[j]+LG})}y+=h+RG});
  const x0=Math.min(...X.map((x,i)=>x-B[i].rx)),x1=Math.max(...X.map((x,i)=>x+B[i].rx)),out=T.map(()=>0),m=[],l=[],H=y-RG+100;
  // arrows: from the part before it, or else the nearest skill it needs; and one more where that is short
  T.forEach((t,i)=>{const far=p=>(at[p]===at[i]?0:Math.hypot(X[p]-X[i],Y[i]-Y[p])+out[p]*LINKW),c=[...up[i]].sort((a,b)=>far(a)-far(b));m[i]=c[0]??-1;l[i]=c.length>1&&far(c[1])<LINKMAX?c[1]:-1;for(const p of [m[i],l[i]])if(p>=0)out[p]++});
  return {k:mapKey(T),w:Math.round(x1-x0+80),h:Math.round(H),x:X.map(v=>Math.round((v+40-x0)*10)/10),y:Y.map(v=>Math.round((H-50-v)*10)/10),m,l}}
