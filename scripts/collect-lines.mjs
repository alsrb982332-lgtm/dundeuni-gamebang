/* 게임방이 말하는 문장 모으기 (make-voices.mjs 가 씀)
   Vite 로 게임 모듈을 불러와 registerLines 로 등록된 문장을 모두 꺼냄 + 영어 마을 낱말·뜻 + 1단계 복사본(공룡나라·따라 쓰기·블록)의 한국어 문장
   → [{ text, lang }] (자리표시자 {형}{동생}은 기본 이름으로 채움, 그 밖의 자리표시자가 남은 문장은 뺌) */
import fs from 'node:fs'
import { createServer } from 'vite'

const mem = new Map()
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k), key: () => null, length: 0, clear: () => mem.clear() }

/* 게임방 첫 화면에서 등록하는 문장 (main.tsx 와 같게) */
const BASE_LINES = [['/src/app/voice.json', '게임방'], ['/src/games/maeum-nalssi/data/voice.json', '마음 날씨'], ['/src/games/hyeonga-rang/data/voice.json', '형아랑 같이'], ['/src/games/banjjak-habits/data/voice.json', '반짝반짝 습관 놀이']]
/* 열 때 문장을 등록하는 게임 모듈 */
const MODULES = [
  '/src/games/alpha-monster/index.tsx', '/src/games/banjjak-habits/index.tsx', '/src/games/hyeonga-rang/index.tsx', '/src/games/maeum-nalssi/index.tsx',
  '/src/games/monster-maker/index.tsx', '/src/games/puzzle/index.tsx', '/src/games/sangsang-dohwaji/index.tsx', '/src/games/sangsang-dohwaji/fishing/Fishing.tsx',
  '/src/games/sangsang-dohwaji/fishing/Pond.tsx', '/src/games/english-town/voice.ts',
]
/* 문장 안이 그때그때 바뀌지만 경우가 정해진 말 (낱말·세기·낚시 부탁) */
async function extraLines(load) {
  const out = []
  const N = await load('/src/shared/numerals.ts')
  for (let n = 1; n <= 10; n++) { out.push([N.countAloud(n), 'ko-KR'], [N.countAloud(n) + ',', 'ko-KR']); const e = N.english(n); const E = e[0].toUpperCase() + e.slice(1); out.push([E + '!', 'en-US'], [e + '!', 'en-US'], [E + ' friends! Great counting!', 'en-US']) }
  const L = await load('/src/games/english-town/logic.ts')
  for (const w of [...L.WORD_LIST, ...L.EXTRA_LIST]) { out.push([L.up(w.en) + '!', 'en-US']); if (w.ko) out.push([w.ko + '!', 'ko-KR']) }
  /* 첫소리·소리 블록 (녹음이 없을 때 읽는 말: 「B… bear」「B.」) */
  const C = await load('/src/games/english-town/course.ts')
  for (const l of 'abcdefghijklmnopqrstuvwxyz') { out.push([`${l.toUpperCase()}… ${L.trainLetter(l).words[0]?.en ?? ''}`, 'en-US'], [l.toUpperCase() + '.', 'en-US']) }
  for (const d of ['sh', 'ch', 'th', 'ck']) out.push([`${d}… ${C.plusHint(d) ?? ''}`, 'en-US'], [d, 'en-US'])
  for (const w of L.SIGHT_LIST) out.push([w.en + '!', 'en-US'], [w.sentence, 'en-US'])
  const F = await load('/src/games/sangsang-dohwaji/fishing/logic.ts')
  const D = F.DATA
  const ms = []
  for (const c of D.colors) ms.push({ kind: 'color', color: c.id })
  for (const s of D.shapes) ms.push({ kind: 'shape', shape: s.id })
  for (let n = 0; n <= 10; n++) { ms.push({ kind: 'number', n: String(n) }); for (const c of D.colors) ms.push({ kind: 'two', color: c.id, n: String(n) }) }
  for (const f of F.FISH) ms.push({ kind: 'species', sp: f.id })
  for (const l of [...D.letters.kor, ...D.letters.alpha]) ms.push({ kind: 'letter', letter: l })
  for (const m of ms) for (let i = 0; i < 2; i++) {
    const r = () => (i + 0.01) / 2
    if (m.kind !== 'letter' || /[ㄱ-ㅎ]/.test(m.letter)) out.push([F.missionText(m, r), 'ko-KR'])
    if (m.kind !== 'letter' || /[A-Z]/.test(m.letter)) out.push([F.missionTextEn(m, r), 'en-US'])
  }
  const cap = (t) => t[0].toUpperCase() + t.slice(1)
  for (const f of F.FISH) for (const c of f.colors) {
    const fish = { uid: 0, sp: f.id, color: c, st: { kind: 'number', v: '1' }, size: f.size }
    const ko = F.fishLabel(fish), en = F.aOrAn(F.fishLabelEn(fish))
    for (const t of [`잡았다! ${V.josa(ko, '이')}야!`, `우와, ${V.josa(ko, '이')} 날아올랐어!`, `${ko}! 양동이에 퐁!`, `${V.josa(ko, '을')} 잡았어!`]) out.push([t, 'ko-KR'])
    for (const t of [`I got ${en}!`, `Wow! ${cap(en)}!`, `${cap(en)}! Into the bucket!`, `Bye-bye, ${F.fishLabelEn(fish)}!`]) out.push([t, 'en-US'])
    out.push([`안녕, ${f.name}!`, 'ko-KR'])
  }
  return out
}
let V

export async function collectLines() {
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] } })
  try {
    const out = new Map()
    const add = (text, lang) => { if (!text || /\{[^}]*\}/.test(text)) return; const k = lang + '|' + text; if (!out.has(k)) out.set(k, { text, lang }) }
    V = await server.ssrLoadModule('/src/shared/useVoice.ts')
    for (const [f, g] of BASE_LINES) V.registerLines((await server.ssrLoadModule(f)).default, g)
    for (const m of MODULES) await server.ssrLoadModule(m)
    V.setVoiceVars({ 형: '형', 동생: '동생', 이름: '형' })
    const lines = V.allLines()
    for (const [k, t] of Object.entries(lines)) add(V.fill(t), V.langOf(k))
    const extra = await extraLines((f) => server.ssrLoadModule(f))
    for (const [t, l] of extra) add(t, l)
    /* 1단계 복사본: 문자열 안의 한국어 문장 (따옴표·백틱 안, 변수 끼워 넣기 없는 것) */
    for (const f of ['public/legacy/dino/index.html', 'public/legacy/trace/index.html', 'public/legacy/blocks/index.html', 'public/legacy/dino/rescue.json']) {
      const s = fs.readFileSync(f, 'utf8')
      for (const m of s.matchAll(/(['"`])((?:(?!\1)[^\\n<>]){2,120})\1/g)) {
        const t = m[2]
        if (!/[가-힣]/.test(t) || /\$\{|[{}=;]|https?:/.test(t)) continue
        if (!/[!?.~]$/.test(t.trim())) continue /* 말하는 문장(끝맺음이 있는 것)만 */
        add(t.trim(), 'ko-KR')
      }
    }
    return { items: [...out.values()], textKey: V.textKey }
  } finally { await server.close() }
}

if (process.argv[1]?.endsWith('collect-lines.mjs')) {
  const { items } = await collectLines()
  const ko = items.filter((i) => i.lang.startsWith('ko')), en = items.filter((i) => i.lang.startsWith('en'))
  console.log('문장', items.length, '한국어', ko.length, '영어', en.length, '글자', items.reduce((a, i) => a + i.text.length, 0))
  console.log(ko.slice(0, 5).map((i) => i.text), en.slice(0, 5).map((i) => i.text))
}
