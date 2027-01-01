/* 1단계 복사본(공룡나라·따라 쓰기·블록)이 그때그때 조립해서 말하는 문장 모으기 (19차, 2026-12-21)
   예전: 문자열 그대로인 문장만 모아서, 조립하는 문장(이름·숫자·공룡 이름이 끼는 말)은 고급 목소리 파일이 없어 기계 목소리로 나왔음.
   지금: 복사본 페이지를 헤드리스 엣지에서 열고, 게임 안의 데이터·도우미 함수(공룡 목록·jo·sayLen …)로 말할 수 있는 문장을 모두 만들어 봄.
   → scripts/legacy-lines.json (문장 + 문장마다 · 쉼표 마디마다 — 게임방 useVoice 가 문장·마디 단위로도 찾음)
   아이 이름 자리는 ⓝ 로 만들고, ⓝ 가 든 마디는 뺌 (이름은 소리로 읽지 않음)
   실행: node scripts/collect-legacy.mjs  (npm run voices 가 이 결과를 씀 — 복사본 말을 바꾸면 다시 실행) */
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { spawn } from 'node:child_process'

const ROOT = path.resolve('public')
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find((p) => fs.existsSync(p))
if (!EDGE) { console.error('엣지·크롬을 찾지 못했어요'); process.exit(1) }

/* ---------- 게임마다 문장 만들기 (복사본 안에서 실행됨) ---------- */
const ENUM = {
  dino: String.raw`(async()=>{const O=[];const A=t=>{if(t)O.push(String(t))};let TN=0;const T=(f)=>{TN++;try{f()}catch(e){O.push('ERR #'+TN+' '+e.message)}};
  const ALL=(typeof ALL_DINOS!=='undefined'?ALL_DINOS:DINOS);
  T(()=>{for(const d of ALL){
    A(introSpeech(d)+'. 무엇을 먹을까?');A(d.name+'. '+d.period+'에 살았어요. '+sayLen(d)+', '+humanRatio(d)+'. '+(d.feat||''));
    A(d.name+', '+sayLen(d));A(d.name+'!');A(d.name+',');A(d.name+'.');
    A(d.name+'보다 더 큰 공룡이 있어! 몸길이를 봐.');A(d.name+'보다 더 작은 공룡이 있어! 몸길이를 봐.');
    /* 14차 D-3: 실제로 나오는 조합만 (공룡이 먹는 것) */
    if(FOODBIN[d.diet])A('맞아! '+jo(d.name,'은','는')+' '+FOODBIN[d.diet].say+' 먹어요. '+(d.feat||''));
    A(d.name+'! 무엇을 먹을까?');A(d.name+'!');A(d.period+'에 살았어요.');A(sayLen(d)+'.');for(const s of (String(d.feat||'').match(/[^.!?]+[.!?]*/g)||[]))A(s.trim());
    A('아기 '+jo(d.name,'이','가')+' 엄마를 만났어!');
    if(d.foot&&FOOTW[d.foot.t])A('맞아! '+d.name+' 발자국이야. '+FOOTW[d.foot.t]+'.');
    for(const Q of [...FEATQ,...FEATQ2]){try{if(Q.f(d))A('맞아! '+jo(d.name,'은','는')+' '+jo(Q.q,'이야','야')+'.');else A(jo(d.name,'은','는')+' 아니야. '+jo(Q.w,'을','를')+' 찾아 봐!')}catch(e){}}
    A('우와! '+jo(d.name,'이','가')+' 깨어났어요! '+(d.feat||''));
    A('아기 '+jo(d.name,'이','가')+' 태어났어!');A('아기 '+jo(d.name,'이','가')+' 엄마를 만났어요. 도감에 가족 사진을 붙였어요. 카드를 가장 적게 써서 반짝 별!');
    A('엄마 공룡이 울면서 아기를 찾고 있어! 아기 '+jo(d.name,'을','를')+' 손가락으로 끌어서 엄마한테 데려다줘! 맛있는 간식도 냠냠 먹고 가자! 알도 주워 가자!');
    A('벌떡! '+jo(d.name,'이','가')+' 일어났어!');
  }});
  T(()=>{for(const k of Object.keys(FOODBIN))A(FOODBIN[k].say+' 먹어.')});
  T(()=>{for(const k of Object.keys(FOODBIN))A(FOODBIN[k].l+',');const ks=Object.keys(FOODBIN);
    for(const b of [ks.slice(0,2),ks])A(b.map(k=>FOODBIN[k].l).join(', ')+' 중에 어디로 갈까?');});
  T(()=>{for(const n of [0,1,2,3,4,5,6,7,8]){A('풀 '+n+'마리, 고기 '+n+'마리를 나눴어요.');A('고기 '+n+'마리, 물고기 '+n+'마리를 나눴어요.');A('동그라미 '+n+'개, 세모 '+n+'개, 네모 '+n+'개를 찾았어요.');A('뼈를 찾았다! '+n+'개 남았어.');A(n+'번 반복!')}});
  T(()=>{for(const w of ['작은','큰']){A(w+' 것부터 줄을 섰어요!');A(w+' 공룡부터 차례로 눌러 줘! 몸길이 숫자도 봐.')}});
  T(()=>{for(const Q of [...FEATQ,...FEATQ2])A(jo(Q.q,'을','를')+' 찾아라! '+Q.w+'!');for(const it of WHY){A(it.q);A('맞아! '+it.why);A('다시 생각해 볼까? '+it.q)}});
  T(()=>{for(const c of ECOL){A(c.n+',');A(c.n+'!');for(const m of Object.keys(EMARK)){A(c.n+' '+EMARK[m]+',');A(c.n+' '+EMARK[m]+'!')}}A('다음에 올 알은 무엇일까?');A('그 다음은?');A('다시 불러 볼까?')});
  T(()=>{for(const k of Object.keys(SHAPES)){const n=SHAPES[k].n;A(n+'!');A(n+'! 바구니를 눌러 줘');A(n+' 바구니야');A('여기가 아닌가 봐. 이건 '+n+'야!')}});
  T(()=>{for(const v of VILL)A(v.name+'!');for(const m of Object.keys(MOVEW)){A(MOVEW[m]);A(MOVEW[m]+' 가 볼까?')}});
  T(()=>{for(const m of MONSTERS){A('냠냠! '+jo(m.n,'이','가')+' 맛있다!');A('앗! '+jo(m.n,'이','가')+' 있었어! 반짝이는 카드를 바꿔 볼까?');A('앗! '+jo(m.n,'이','가')+' 숨어 있었어! 다른 길로 가 보자.')}});
  T(()=>{for(const t of TOOLS)A(' 새 도구 '+t.n+'를 받았어!')});
  T(()=>{for(const k of Object.keys(RL.TOOLS))A(RL.TOOLS[k].n+'! 이제 친구를 톡 눌러 줘.');for(const k of Object.keys(WORLDS)){A(WORLDS[k].done);A(WORLDS[k].n+'!')}for(const n of NUMKO)A('오늘 친구 '+n+' 마리를 도와줬어. 친구들이 정말 고맙대!')});
  try{const j=await (await fetch('rescue.json')).json();for(const f of j.friends||[]){const nm=f.name||f.dino||'친구';A('벌떡! '+jo(nm,'이','가')+' 일어났어! '+(f.thanks||''));for(const k of Object.keys(f))if(typeof f[k]==='string'&&/[가-힣]/.test(f[k]))A(f[k])}}catch(e){O.push('ERR rescue '+e.message)}
  T(()=>{const R=typeof ROUNDS!=='undefined'?ROUNDS:5;A('공룡 줄 세우기를 '+R+'번 했어요.');A('발자국 주인을 '+R+'번 찾았어요.');A('특징을 보고 공룡을 '+R+'번 찾았어요.');A('화석 '+R+'개를 찾아서 공룡을 깨웠어요. 박물관에 가 볼까요?');A('규칙을 '+R+'번 찾아서 아기 공룡 '+R+'마리가 태어났어요.')});
  return O})()`,
  trace: String.raw`(async()=>{const O=[];const A=t=>{if(t)O.push(String(t))};const E=t=>{if(t)O.push('en:'+t)};let TN=0;const T=(f)=>{TN++;try{f()}catch(e){O.push('ERR #'+TN+' '+e.message)}};
  T(()=>{for(const k of Object.keys(SETS)){const en=k==='alpha'||k==='lower';for(const c of SETS[k]){if(!c||typeof c!=='object')continue;
    (en?E:A)(c.say||c.word);if(c.name){A(c.name+'!');A(c.name);if(!en)for(const p of PRAISE)A(p+' '+c.name+'!')}if(c.g&&en)E(c.g);
    try{mode=k;for(const [w] of wordsFor(c))(en?E:A)(w)}catch(e){}}}});
  T(()=>{for(const p of PRAISE)A(p);A('다시 들어봐요');A('같이 써 보자')});
  T(()=>{const W=x=>Array.isArray(x)?x[0]:(x&&(x.w||x.word))||'';for(const x of [].concat(ADV_KOR))A(W(x));for(const x of [].concat(ADV_EN))E(String(W(x)).toLowerCase())});
  T(()=>{for(const c of Object.keys(CNAME))A(CNAME[c]+',');for(const v of Object.keys(VNAME))A(VNAME[v]+',');for(let i=0;i<19;i++)for(let j=0;j<21;j++)A(String.fromCharCode(0xAC00+(i*21+j)*28)+'!')});
  T(()=>{for(let a=0;a<=10;a++)for(let b=0;b<=10;b++)for(const op of ['add','sub'])A(numQ({a,b,op})+'?');for(let n=0;n<=20;n++){A(sinoZ(n)+'!');A(native(Math.max(1,n)))}});
  T(()=>{for(const d of NUMDATA||[]){for(const set of d.sets||[]){A(ncPhrase(set,d.digit)+'!');A(set.fact)}if(d.read){A(d.read.sino);A(d.read.native);E(d.read.en)}}});
  T(()=>{for(const n of NAT_C)A(n)});
  T(()=>{for(let n=1;n<=10;n++){A((KNUM[n]||n)+' 개 다 썼다! 이제 다른 놀이도 할 수 있어!');A('다른 놀이까지 '+(KNUM[n]||n)+' 개 남았어!')}});
  A('ⓝ, 오늘도 잘했어! 내일 또 하자');
  T(()=>{for(const who of ['hyeong','dong','dad','mom','etc',typeof MY_ROLE!=='undefined'?MY_ROLE:'me'])A(praiseFor({w:'ⓝ',who}))});
  return O})()`,
  blocks: String.raw`(async()=>{const O=[];const A=t=>{if(t)O.push(String(t))};let TN=0;const T=(f)=>{TN++;try{f()}catch(e){O.push('ERR #'+TN+' '+e.message)}};
  const R=20;
  T(()=>{for(let n=0;n<=R;n++){A(nat(n)+',');A(nat(n)+'.');A(nat(n)+'!');A(nat(n)+'! '+cnt(n)+'예요.')}});
  T(()=>{for(const sh of SHAPES){A('네모 세모 블록으로 '+sh.say+(/[가-힣]$/.test(sh.say)&&(sh.say.charCodeAt(sh.say.length-1)-0xAC00)%28?'을':'를')+' 만들어 봐요!');for(let t=1;t<=R;t++)A(sh.say+' 완성! '+cnt(t)+'로 만들었어!')}});
  T(()=>{for(let a=1;a<=R;a++)for(let b=1;b<=R;b++){if(a>b){A(josa(nat(a),'이','가')+' '+nat(b)+'보다 많아요!');A(josa(nat(b),'이','가')+' '+nat(a)+'보다 적어요!')}A('이쪽은 '+nat(a)+', 저쪽은 '+nat(b)+'. 다시 골라 볼까요?')}});
  T(()=>{for(let a=1;a<=10;a++)for(let b=1;b<=10;b++){A(nat(a)+'하고 '+josa(nat(b),'이','가')+' 합체하면 몇 개일까요?');A(nat(a)+'하고 '+josa(nat(b),'이','가')+' 합체하면 '+nat(a+b)+'!');A(nat(a)+'하고 '+josa(nat(b),'이','가')+' 됐네.')}});
  T(()=>{for(let N=2;N<=R;N++){for(let k=1;k<=N;k++)A(josa(nat(N),'을','를')+' 잘라서 '+cnt(k)+' 묶음을 만들어 봐요!');for(let L=1;L<N;L++)A(josa(nat(N),'은','는')+' '+josa(nat(L),'과','와')+' '+nat(N-L)+'!')}for(let k=1;k<=R;k++)A(cnt(k)+' 묶음을 다시 만들어 볼까?')});
  T(()=>{for(const p of PRAISE)A(p)});
  T(()=>{for(const k of Object.keys(MODES))A(MODES[k].name)});
  A('기본!');A('심화!');A('여섯까지 세어 보자');A('열하나까지 세어 보자');
  A('ⓝ, 오늘도 잘했어! 내일 또 놀자');
  return O})()`,
}

const HARNESS = `<!doctype html><meta charset="utf-8"><body><script>
window.ddKey=k=>k;window.ddRoom=()=> 'hyeong';window.ddSpeak=()=>Promise.resolve();window.ddHush=()=>{};
window.ddVoice={name:()=>null,en:()=>null,rate:1,enRate:1,pitch:1,clean:t=>t};
const ENUM=${JSON.stringify(ENUM)};
(async()=>{const out={};
for(const id of Object.keys(ENUM)){
  const f=document.createElement('iframe');f.style.cssText='width:800px;height:1000px';f.src='/legacy/'+id+'/index.html';document.body.appendChild(f);
  await new Promise(r=>{f.onload=r;setTimeout(r,8000)});await new Promise(r=>setTimeout(r,1500));
  const E=f.contentWindow.__ddE||[];const rs=[];for(const ev of E){try{rs.push(await ev(ENUM[id]))}catch(e){}}const errs=rs.map(r=>r.filter(x=>x.startsWith('ERR ')));const okAll=rs.flatMap(r=>r.filter(x=>!x.startsWith('ERR ')));const sets=errs.map(e=>new Set(e.map(x=>x.split(' ')[1])));const both=errs.length?[...sets[0]].filter(k=>sets.every(z=>z.has(k))):['none'];out[id]=okAll.concat(errs[0]?errs[0].filter(x=>both.includes(x.split(' ')[1])):['ERR no scope']);
  f.remove();
}
const pre=document.createElement('pre');pre.id='out';pre.textContent=JSON.stringify(out);document.body.innerHTML='';document.body.appendChild(pre);
})();
</script>`

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml' }
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  if (u === '/__h.html') { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end(HARNESS) }
  const p = path.join(ROOT, u)
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end() }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] ?? 'application/octet-stream' })
  /* 복사본 코드는 (()=>{ 'use strict'; … })() 안에 있어 밖에서 안 보임 → 이 모으기 때만 안쪽에서 eval 하는 문을 하나 끼워 넣음 (원본 파일은 그대로) */
  if (u.startsWith('/legacy/') && p.endsWith('.html')) return res.end(fs.readFileSync(p, 'utf8').replace(/^\(\(\)=>\{|^\(function\(\)\{/gm, (m) => m + "(window.__ddE=window.__ddE||[]).push(c=>eval(c));"))
  fs.createReadStream(p).pipe(res)
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const port = server.address().port
const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'ddcollect-'))
const dom = await new Promise((resolve) => {
  let buf = ''
  const p = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', `--user-data-dir=${prof}`, '--virtual-time-budget=60000', '--enable-logging=stderr', '--v=0', '--dump-dom', `http://127.0.0.1:${port}/__h.html`])
  p.stdout.setEncoding('utf8') /* 17차: 조각 경계에서 한글이 깨지던 것 */; p.stdout.on('data', (d) => { buf += d }); if (process.env.DDLOG) p.stderr.on('data', (d) => { const s = String(d); if (/CONSOLE|Uncaught/.test(s)) process.stderr.write(s.slice(0, 400) + '\n') })
  p.on('close', () => resolve(buf))
})
server.close()
const m = dom.match(/<pre id="out">([\s\S]*?)<\/pre>/)
if (!m) { console.error('결과를 못 받았어요'); process.exit(1) }
const decode = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')
const raw = JSON.parse(decode(m[1]))

/* 문장 · 문장 조각 · 쉼표 마디로 펼치기 (useVoice 의 sentences·piecesOf 와 같은 방식) */
const sentences = (t) => (t.match(/[^.!?]+[.!?]*/g) || [t]).map((s) => s.trim()).filter(Boolean)
const out = new Map()
let LANG = 'ko-KR', GAME = '' /* 28번: 한 게임만 쓰는 문장이면 g = 그 게임 (공룡나라 전용 소리 가려내기) */
const add = (t) => { t = t.trim(); if (t && /[\p{L}\p{N}]/u.test(t) && (LANG !== 'ko-KR' || /[가-힣]/.test(t)) && !t.includes('ⓝ') && !/[{}<>]/.test(t) && t.length <= 160) { const k = LANG + '|' + t, was = out.get(k); out.set(k, { text: t, lang: LANG, ...(!was || was.g === GAME ? { g: GAME } : {}) }) } }
let errs = 0
for (const [id, list] of Object.entries(raw)) {
  GAME = id
  for (let t of list) {
    if (t.startsWith('ERR ')) { errs++; console.warn(id, t); continue }
    LANG = t.startsWith('en:') ? 'en-US' : 'ko-KR'
    if (LANG === 'en-US') t = t.slice(3)
    add(t)
    for (const s of sentences(t)) { add(s); if (s.includes(',')) for (const c of s.split(/(?<=,)\s*/)) add(c) }
  }
  console.log(id, list.length)
}
fs.writeFileSync('scripts/legacy-lines.json', JSON.stringify([...out.values()].sort((a, b) => (a.lang + a.text).localeCompare(b.lang + b.text))))
console.log(`문장 ${out.size}개 → scripts/legacy-lines.json · 오류 ${errs}`)
