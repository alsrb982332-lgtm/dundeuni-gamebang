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
  '/src/games/monster-maker/index.tsx', '/src/games/monster-lab/index.tsx', '/src/games/puzzle/index.tsx', '/src/games/sangsang-dohwaji/index.tsx', '/src/games/sangsang-dohwaji/fishing/Fishing.tsx',
  '/src/games/sangsang-dohwaji/fishing/Pond.tsx', '/src/games/english-town/voice.ts', '/src/games/sound-quiz/index.tsx', '/src/games/storybook/index.tsx', '/src/games/maeum-ilgi/index.tsx',
  '/src/games/dance-party/index.tsx', '/src/games/magic-mirror/index.tsx', '/src/games/hangul-town/index.tsx', '/src/games/num-think/index.tsx', '/src/games/today-learn/index.tsx', '/src/games/english-town/courses/spelling/SpellShop.tsx',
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
  for (const p of ['All done!', 'One more!', 'Bye-bye!', "Let's go!", 'Thank you!', 'Here you are!']) out.push([p, 'en-US']) /* 19차 4-3 생활 영어 */
  for (const w of L.SIGHT_LIST) out.push([w.en + '!', 'en-US'], [w.sentence, 'en-US'], ['Find "' + w.en + '"!', 'en-US']) /* 2026-12-25: 자주 보는 낱말 낚시 질문 */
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
    if (m.kind !== 'letter' || /[A-Z]/.test(m.letter)) out.push([F.missionTextEn(m, r, false), 'en-US'], [F.missionTextEn(m, r, true), 'en-US'])
  }
  const cap = (t) => t[0].toUpperCase() + t.slice(1)
  for (const f of F.FISH) for (const c of f.colors) {
    const fish = { uid: 0, sp: f.id, color: c, st: { kind: 'number', v: '1' }, size: f.size }
    const ko = F.fishLabel(fish), en = F.aOrAn(F.fishLabelEn(fish))
    for (const t of [`잡았다! ${V.josa(ko, '이')}야!`, `우와, ${V.josa(ko, '이')} 날아올랐어!`, `${ko}! 양동이에 퐁!`, `${V.josa(ko, '을')} 잡았어!`]) out.push([t, 'ko-KR'])
    for (const t of [`I got ${en}!`, `Wow! ${cap(en)}!`, `${cap(en)}! Into the bucket!`, `Bye-bye, ${F.fishLabelEn(fish)}!`]) out.push([t, 'en-US'])
    out.push([`안녕, ${f.name}!`, 'ko-KR'])
  }
  /* 17차 (2026-12-08): 데이터에서 그때그때 만드는 문장 — 예전엔 빠져서 기기 목소리로 나왔음 (상상도화지·낚시·습관·마음 날씨·퍼즐·숫자 카드) */
  const KO = (t) => { if (t) out.push([t, 'ko-KR']) }
  const J = V.josa
  const SD = await load('/src/games/sangsang-dohwaji/logic.ts')
  const NM = await load('/src/shared/numerals.ts')
  const nm = (n) => SD.fillName(n, { 형: '형', 동생: '동생' })
  for (const d of SD.STICKERS) {
    const name = nm(d.name)
    /* 붙일 때 한마디 (Decorate 와 같게) */
    if (d.siren) KO(`${name} 출동!`)
    else if (SD.isNew(d)) { /* 25번에 더한 동물은 영어로만 말함 */ }
    else if (d.drawer === 'animal' || d.person) KO(`${J(name, '이')} 왔어!`)
    else if (d.drawer === 'vehicle') KO(`${name} 출발!`)
    if (d.tap) KO(nm(d.tap))
    if (d.hidden) continue
    if (SD.isNew(d)) { /* 25번 1-6: 새 동물은 짧게 나눈 문장 (sentences 로 잘라 찾음) */
      for (const t of [d.hint, name + '!', `${name} 어디 있지?`, SD.newLine(d, name, 1), SD.newLine(d, name, 2)]) KO(t)
      for (const w of SD.allWorlds()) { const h = SD.habitat(d, w); if (h && h !== 'happy') for (const s of SD.habitatLine(d, w, h).split(/(?<=[.!?])\s+/)) KO(s) }
      for (const t of ['찾아서 콕!', '몇 마리일까?', '같이 세어 보자!']) KO(t)
      continue
    }
    /* 찾기·세기 */
    KO(d.hint); KO(`${J(name, '은')} 어디 있지? 찾아서 콕!`); KO(`${J(name, '은')} 어디 있을까?`); KO(`이건 ${J(name, '이야')}.`)
    if (d.counter) { KO(`${J(name, '이')} 몇 ${d.counter}일까? 같이 세어 보자!`); for (let n = 2; n <= 10; n++) KO(`${NM.countWord(n, d.counter)}!`) }
    /* 사는 곳 (동물만, 덥거나 추울 때만 말함) */
    if (d.drawer === 'animal') for (const w of SD.allWorlds()) { const h = SD.habitat(d, w); if (h && h !== 'happy') KO(SD.habitatLine(d, w, h)) }
    /* 이야기 한 줄 (storyOf 와 같게 — 붙이는 곳에 맞는 한 가지만) */
    if (d.flat || d.drawer === 'monster') continue
    for (let n = 1; n <= 10; n++) {
      const subj = SD.nounCount(name, n, d.counter, '이')
      if (d.drawer === 'animal' || d.person) KO(d.place === 'sky' ? `하늘에는 ${subj} 훨훨 날아요.` : d.place === 'water' ? `물에는 ${subj} 둥실둥실 놀아요.` : `${subj} 살아요.`)
      else if (d.drawer === 'vehicle') KO(d.place === 'sky' ? `하늘에는 ${subj} 둥실 떠 있어요.` : d.place === 'water' ? `물 위에는 ${subj} 떠 있어요.` : `${subj} 부릉부릉 달려요.`)
      else KO(`${subj} 있어요.`)
    }
  }
  KO('정말 멋진 나라야!'); KO('이건 괴물이야.'); KO('그리고 괴물이 놀러 왔어요!'); KO('괴물이 왔어!')
  for (const w of SD.allWorlds()) {
    const where = SD.worldPhrase(w) + (w.sky === 'night' ? '의 밤' : w.sky === 'sunset' ? '의 노을' : '')
    KO(`여기는 ${J(where, '이에요')}.`); KO(`${J(where, '은')} 아직 조용해요. 다음엔 친구들을 데려와 볼까?`)
  }
  for (const s of SD.WORLDS.seasons) { KO(s.name + '!'); for (const l of SD.WORLDS.lands) KO(`${s.name}! ${l.name}!`) }
  for (const x of [...SD.WORLDS.lands, ...SD.WORLDS.skies]) KO(x.name + '!')
  for (const sp of SD.WORLDS.specials) KO(sp.line)
  for (const p of SD.PROJECTS) { KO(p.name + '!'); KO(p.done); KO(p.after); for (const a of p.asks) KO(a.line) }
  /* 괴물 이름 (상상도화지 「내 괴물」) */
  {
    const M2 = await load('/src/games/monster-maker/logic.ts')
    const P2 = M2.PARTS
    const names = new Set(Object.values(M2.NAMES).map((x) => x.name))
    for (const h of P2.head) for (const b of P2.body) for (const l of P2.leg) names.add(M2.autoName({ head: h.id, body: b.id, leg: l.id, arm: P2.arm[0].id, wing: P2.wing[0].id, horn: P2.horn[0].id }))
    for (const n of names) { KO(`${J(n, '이')} 왔어!`); KO(`그리고 ${J(n, '이')} 놀러 왔어요!`); KO(`이건 ${J(n, '이야')}.`) }
  }
  /* 낚시 */
  for (const c of F.DATA.colors) {
    KO(`이건 ${c.name} 물고기야~ ${c.name} 수조로 쏙!`); KO(c.noun + ',')
    for (let n = 1; n <= 10; n++) { KO(`${c.name} 물고기 ${NM.countWord(n, '마리')},`); KO(`${c.name} 물고기 ${NM.countWord(n, '마리')}.`) }
  }
  KO('모두 몇 마리일까?')
  for (let n = 0; n <= 30; n++) { KO(`모두 ${NM.countWord(n, '마리')}!`); KO(`오늘 물고기 ${NM.countWord(n, '마리')}를 만났어!`) }
  KO('바다도 깨끗하게 해 줬어!'); KO('바다 집으로 보내 줬어!')
  for (const b of ['꼬마 어부', '바다 지킴이']) KO(`${b} 배지를 받았어!`)
  for (const f of F.FISH) { KO(`${J(f.name, '이')}야!`); KO(f.fact) }
  for (const b of F.DATA.bins) KO(`이건 ${J(b.name, '이')}야~ 이쪽 통!`)
  for (let n = 1; n <= 10; n++) KO(NM.countAloud(n) + ',')
  /* 반짝반짝 습관 놀이 */
  {
    const H = await load('/src/games/banjjak-habits/data/habits.ts')
    const all = V.allLines()
    for (const h of H.HABITS) {
      KO(h.done); KO(h.name + '!')
      for (const s of Object.values(h.steps ?? {})) { KO(s.say + ' ' + (all.tap_prompt ?? '')); KO(s.label); if (s.repeat) { KO(s.repeat); KO(V.fill(all.repeat ?? '같이 말해 볼까? {말}!', { 말: s.repeat })) } }
    }
  }
  /* 마음 날씨 */
  for (const s of JSON.parse(fs.readFileSync('src/games/maeum-nalssi/data/situations.json', 'utf8'))) { const FV = (t) => KO(t && V.fill(t)); FV(s.story); FV(s.ask); FV(s.badReply); for (const a of s.actions ?? []) FV(a.reply) } /* 2026-12-25: {형}{동생} 채움 (예전엔 빠졌음) */
  /* 쏙쏙 퍼즐 */
  /* 18차 11번: 쓰기 미션 단계 글자·이어 읽기·세기 */
  out.push(...(await load('/src/shared/mission.ts')).missionLines())
  for (const p of (await load('/src/games/puzzle/pictures.tsx')).PICTURES) { KO(`${p.name} 그림이야. 앗, 조각조각 흩어진대! 다시 맞춰 줄까?`); KO(`${J(p.name, '을')} 완성했어!`); KO(p.sound); KO(p.fact); KO(p.name + '!') /* 22차: 준비 중에 누르면 이름부터 */ }
  KO('내 그림!'); KO('와~ 다 맞췄다!')
  /* 숫자 친구 카드 (따라 쓰기 복사본 · 낚시) */
  for (const d of JSON.parse(fs.readFileSync('public/legacy/trace/numbers.json', 'utf8')).numbers) {
    KO(d.read.sino); KO(d.read.native); if (d.read.en) out.push([d.read.en, 'en-US'])
    for (const s of d.sets) { KO(NM.countPhrase(s.name, d.digit, s.counter) + '!'); KO(s.fact) }
  }
  KO(NM.countPhrase('물고기', 1, '마리') + '!'); for (let n = 2; n <= 10; n++) KO(NM.countPhrase('물고기', n, '마리') + '!')
  /* 16차: 전화 놀이 — 대답 카드·대답별 반응·이름 앞뒤 조각 (예전엔 빠져서 기계 목소리로 나왔음) */
  const TK = JSON.parse(fs.readFileSync('src/games/english-town/data/talks.json', 'utf8'))
  for (const tp of TK.topics) for (const tu of tp.turns) for (const x of [tu.q, tu.r, ...tu.a.map((a) => a.t), ...tu.a.map((a) => a.r).filter(Boolean)]) {
    if (!x.includes('{name}')) { out.push([x, 'en-US']); continue }
    const [a, b] = x.split('{name}')
    if (a.trim()) out.push([a.trim().replace(/,$/, ''), 'en-US'])
    if (b.replace(/[.!?,\s]/g, '')) out.push([b.trim(), 'en-US'])
  }
  /* 22차: 놀이 이름 뒤에는 환영 말의 뒷문장만 · That's a ○○. 는 앞마디 + 낱말 파일 */
  for (const t of ['오늘은 어떤 나라를 만들까?', '어떤 노래로 춤출까?', '무엇을 해 볼까?']) out.push([t, 'ko-KR'])
  for (const t of ["That's a…", "That's an…", "That's…"]) out.push([t, 'en-US'])
  out.push(['Hmm… look again!', 'en-US'], ['형', 'ko-KR'], ['동생', 'ko-KR'])
  /* 16차: 울음소리 흉내말 · 누구 소리일까 · 영어 동요 · 상상 놀이 입구 */
  for (const t of (await load('/src/shared/voiceFx.ts')).voiceFxLines()) out.push([t, 'ko-KR'])
  const CR = await load('/src/shared/critters.ts')
  for (const l of CR.critterLines()) out.push([l.text, l.lang, l.tone])
  for (const l of (await load('/src/shared/actor/cast.ts')).actorLines()) out.push([l.text, 'ko-KR', l.tone]) /* 15차: 캐릭터 짧은 말 */
  for (const l of (await load('/src/games/sound-quiz/logic.ts')).quizLines()) out.push([l.text, l.lang])
  for (const t of JSON.parse(fs.readFileSync('src/games/english-town/data/sentences.json', 'utf8')).thanks) out.push([t, 'en-US']) /* 33번: 심부름 고마워 말 */
  for (const l of (await load('/src/games/english-town/courses/song-room/rhymes.ts')).rhymeLines()) out.push([l.text, l.lang])
  for (const g of (await load('/src/games/hyeonga-rang/screens/Select.tsx')).GUESTS) out.push([g.line, 'ko-KR'])
  /* 16차: 괴물 캐릭터 목소리 — 머리마다 높낮이(toneOf) 따로. 자기소개는 「나는 ○○야!」 + 대사 두 마디 (introParts) */
  const M = await load('/src/games/monster-maker/logic.ts')
  const P = M.PARTS
  const all = V.allLines()
  for (const h of P.head) {
    const tone = V.toneOf(h.pitch ?? 1.05)
    const T = (t) => { if (t) out.push([V.fill(t), 'ko-KR', tone]) }
    T(h.sound)
    for (const b of P.body) T(b.tickle ?? '히히히, 간지러워!')
    T(all.mon_yum); T(all.mon_thanks)
    for (const b of P.body) for (const l of P.leg) {
      const name = M.autoName({ head: h.id, body: b.id, leg: l.id, arm: P.arm[0].id, wing: P.wing[0].id, horn: P.horn[0].id })
      for (const hello of [true, false]) T(M.introParts({ name, line: '' }, hello)[0])
    }
    for (const w of P.wing) for (const a of P.arm) T(([w.sound, a.sound].filter(Boolean).join(' ') + ' 만나서 반가워!').trim())
  }
  for (const key of Object.keys(M.NAMES)) {
    const h = P.head.find((x) => x.id === key.split('-')[0])
    const tone = V.toneOf(h?.pitch ?? 1.05)
    for (const prank of [true, false]) for (const hello of [true, false]) for (const t of M.introParts(M.monsterInfo(key, { prank }), hello)) out.push([V.fill(t), 'ko-KR', tone])
  }
  /* 18차 (2026-12-08): 살아 있는 그림책 — 책 제목·우리말·질문 우리말·따라 하기 안내·빈칸 낱말·「Find the ○○!」 (영어 문장 t·q 는 lines.ts BOOK_LINES 로 등록됨) */
  const CB = await load('/src/games/english-town/course.ts')
  for (const b of CB.BOOK_LIST) {
    out.push([b.title, 'en-US'])
    if (b.ko) out.push([b.ko, 'ko-KR'])
    for (const p of b.pages) {
      for (const t of [p.ko, p.qko, p.doKo]) if (t) out.push([t, 'ko-KR'])
      const bl = CB.splitBlank(p).blank.replace(/[^a-z' -]/gi, '')
      if (bl) out.push([bl, 'en-US'])
      const before = CB.splitBlank(p).before /* 같이 읽자: 빈칸 앞은 앱이 읽음 */
      if (before && before !== p.t) out.push([before, 'en-US'])
    }
  }
  for (const w of L.WORD_LIST) out.push([`Find the ${w.en}!`, 'en-US'])
  out.push(...(await load('/src/games/snack-bots/lines.ts')).botLines()) /* 26번 간식 로봇단 */
  out.push(...(await load('/src/games/animal-race/lines.ts')).raceLines(), ...(await load('/src/games/animal-race/traits.ts')).traitLines(), ...(await load('/src/games/animal-race/bugs.ts')).bugLines()) /* 34번 · 27번 동물 달리기 */
  out.push(...(await load('/src/shared/learn/firstWords.ts')).firstLines(), ['어? 다른 놀이 하자!', 'ko-KR']) /* 33번 처음 낱말 20개 */
  out.push(...(await load('/src/games/playground/lines.ts')).pgLines()) /* 28번 로봇·동물 놀이터 */
  out.push(...(await load('/src/games/dino-village/lines.ts')).dvLines()) /* 29번 공룡 마을 */
  out.push(...(await load('/src/games/english-town/courses/egg-pop/sound.ts')).eggLines()) /* 20번 알 팡팡 새 말 */
  out.push(...(await load('/src/games/english-town/courses/sen-train/sentence.ts')).trainLines()) /* 25번 5장 영어 문장 기차 */
  /* 18차-C: 내가 주인공 동화책 · 마음일기 — 이야기·제목·활동·마음이 대사 (이름 자리는 「나/너」로 바꾼 문장) */
  const SB = await load('/src/games/storybook/logic.ts')
  for (const t of SB.voiceTexts()) out.push([t, 'ko-KR'])
  for (const t of Object.values(SB.STEP_ASK)) out.push([t, 'ko-KR']) /* 2026-12-25: 고르기 질문 */
  /* 23차: 영어 마을 알파벳 기차역 「W, watermelon!」 「수박은」 「watermelon!」 */
  {
    const TS = await load('/src/games/english-town/games/TrainStation.tsx'), LG = await load('/src/games/english-town/logic.ts')
    for (const [l, id] of Object.entries(TS.STATION_WORDS)) { const x = TS.stationLine(l, LG.word(id)); out.push([x.en, 'en-US'], [x.en2, 'en-US']); KO(x.ko) }
  }
  /* 23차 (2026-12-25): 따라 쓰기 숫자 심화 — 세는 말 1~50 (「열, 스물, 스물하나 … 스물셋!」)·「이십삼이 더 많아!」 */
  {
    const NT = ['', '열', '스물', '서른', '마흔', '쉰'], NO = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉']
    const SN = (n) => { const d = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'], t = Math.floor(n / 10), o = n % 10; return (t ? (t === 1 ? '' : d[t]) + '십' : '') + d[o] }
    for (let n = 1; n <= 50; n++) { const w = NT[Math.floor(n / 10)] + NO[n % 10]; KO(w + ','); KO(w + '!'); KO(SN(n) + ','); KO(SN(n) + '!'); KO(SN(n) + (V.hasBatchim(SN(n)) ? '이' : '가') + ' 더 많아!') }
  }
  /* 23차: 이름편 — 글자 하나씩 읽기 (이름은 코드에 없음 → 자주 쓰는 한글 2,350자 모두, 이름이 드러나지 않게) */
  {
    const dec = new TextDecoder('euc-kr')
    for (let a = 0xB0; a <= 0xC8; a++) for (let b = 0xA1; b <= 0xFE; b++) { const c = dec.decode(new Uint8Array([a, b])); if (/^[가-힣]$/.test(c)) KO(c) }
  }
  /* 13차 B: 한글 마을 — 낱말·표현·글자·받침·문장 칸·말놀이 (lines.ts 의 allLines 와 화면이 같은 함수로 말함) */
  /* 16차: 형 방 괴물 연구소 — 부품 이름·주문 조각·자기소개 조각(목소리 3종)·영어 조각 */
  for (const l of (await load('/src/games/monster-lab/lines.ts')).allLines()) out.push([l.text, l.lang, l.tone])
  { const HT = await load('/src/games/hangul-town/lines.ts'); for (const t of HT.allLines()) KO(t) }
  { const NT = await load('/src/games/num-think/lines.ts'); for (const t of NT.allLines()) KO(t); for (const t of NT.openEnLines()) out.push([t, 'en-US']) }
  for (const [t, l] of (await load('/src/games/num-think/plusData.ts')).plusLines()) out.push([t, l]) /* 18차 4번 */
  /* 13차 E: 원래 게임 안 배움 질문 */
  { const PO = await load('/src/shared/learn/pops.ts'); for (const t of PO.popLines()) KO(t) }
  /* 13차 D: 스펠링 가게 — 낱말·문장 (따라 쓰기 심화 영어도 같은 낱말) */
  { const SPL = await load('/src/games/english-town/courses/spelling/spell.ts'); for (const t of SPL.spellLines()) out.push([t, 'en-US']) }
  /* 2026-12-25: 블록 복사본 「누가 더 많을까요? 눌러 보세요.」 (문장 단위로 찾음) */
  for (const t of ['누가 더 많을까요?', '누가 더 적을까요?', '눌러 보세요.']) KO(t)
  for (const th of SB.THEMES) for (const w of th.words) out.push([w.en[0].toUpperCase() + w.en.slice(1) + '!', 'en-US'])
  /* 17차: 동생 방 아기판 — 짧은 말(baby/lines.json)·말놀이·수·공룡·퍼즐·도화지·마음 날씨·습관·일기·동화책 */
  const BB = (t) => out.push([t, 'ko-KR', undefined, 'baby'])
  for (const t of (await load('/src/shared/baby/lines.ts')).allLines()) BB(t)
  for (const f of ['/src/games/baby-play/data.ts', '/src/games/baby-dino/data.ts']) for (const l of (await load(f)).allLines()) out.push([l.text, l.lang ?? 'ko-KR', l.tone, 'baby'])
  for (const t of (await load('/src/games/puzzle/baby-data.ts')).babyPuzzleLines()) BB(t)
  for (const [f, fn] of [['sangsang-dohwaji', 'babyDrawLines'], ['maeum-nalssi', 'babyHeartLines'], ['banjjak-habits', 'babyHabitLines'], ['maeum-ilgi', 'babyIlgiLines']]) for (const l of (await load(`/src/games/${f}/baby.ts`))[fn]()) out.push([l.text, l.lang, undefined, 'baby'])
  { const BS = await load('/src/games/storybook/baby.ts'); for (const t of [...Object.values(BS.BABY_ASK), BS.WHO_MET]) BB(t) }
  { const SQ = await load('/src/games/sound-quiz/logic.ts'); for (const m of ['animal', 'dino', 'choir']) for (const c of SQ.poolOf(m)) BB(c.ko + '!') }
  BB('안녕! 나는 든든이야!')
  const MI = await load('/src/games/maeum-ilgi/logic.ts')
  for (const t of MI.voiceTexts()) out.push([t, 'ko-KR'])
  /* 2026-12-25: 상상도화지 영어 (톡톡 단어·세어 보기·내 그림 이야기·미션) */
  {
    const DE = await load('/src/games/sangsang-dohwaji/english.ts')
    const WD = await load('/src/games/sangsang-dohwaji/words.ts')
    const nm = (id) => SD.fillName(SD.stickerById(id)?.name ?? '', { 형: '형', 동생: '동생' })
    for (const st of SD.STICKERS) {
      const w = WD.enOf(st.id)
      if (!w || st.hidden) continue
      out.push([WD.wordLine(st.id), 'en-US'], ['I see ' + WD.article(w) + '.', 'en-US']); KO(nm(st.id) + '!')
      if (st.drawer === 'animal' || (st.drawer === 'myfish' && st.counter === '마리')) out.push([WD.iamLine(st.id), 'en-US'])
      for (let n = 2; n <= 5; n++) out.push([WD.countLine(st.id, n), 'en-US'])
    }
    for (const t of WD.drawLines()) out.push([t, 'en-US'])
    for (const w of Object.values(WD.COLOR_KO).concat(Object.values(WD.WEATHER_KO))) KO(w + '!')
    for (const w of Object.values((await load('/src/games/hyeonga-rang/games/Coloring/colors.ts')).COLOR_WORDS)) out.push([WD.line(w), 'en-US'])
    for (const s of SD.STICKERS) if (s.zone === 'zoo') KO(SD.zooLine(s.name))
    for (const p of SD.PROJECTS) if (p.en) out.push([p.en, 'en-US'])
    const jo = (w, t) => { const c = w.charCodeAt(w.length - 1) - 0xac00; const has = c >= 0 && c <= 11171 && c % 28 > 0; const P = { 을: ['을', '를'], 이: ['이', '가'] }[t]; return w + (P ? (has ? P[0] : P[1]) : t) }
    for (const ms of DE.MISSIONS) { out.push([DE.missionEn(ms), 'en-US']); KO(DE.missionKo(ms, nm, jo)) }
    out.push(['Great job!', 'en-US']); KO('잘했어!')
    /* 21차 4장: 든든이 부탁 (만들기 놀이의 규칙 부탁까지) · 내 그림으로 이야기 만들기 */
    const AK = await load('/src/games/sangsang-dohwaji/asks.ts')
    for (const [t, lang] of AK.askLines(SD.PROJECTS.flatMap((p) => p.asks.flatMap((a) => (a.rule ? [a.rule] : []))))) out.push([t, lang])
    for (const t of (await load('/src/games/sangsang-dohwaji/tell.ts')).tellLines()) KO(t)
  }
  /* 2026-12-25: 마음 날씨 감정 영어 이름 */
  for (const [ko, en] of [['기뻐요', 'happy'], ['슬퍼요', 'sad'], ['화나요', 'angry'], ['무서워요', 'scared'], ['놀라요', 'surprised'], ['속상해요', 'upset']]) { KO(ko + ','); out.push([en + '!', 'en-US']) }
  /* 2026-12-25: 습관 놀이 생활 영어 · 정리 놀이 · 양치 세기 */
  {
    const HB = await load('/src/games/banjjak-habits/data/habits.ts')
    for (const [en, ko] of Object.values(HB.HABIT_EN)) { out.push([en, 'en-US']); KO(ko) }
    for (const [en, ko] of [['laundry', '빨래 바구니'], ['toys', '장난감 상자'], ['trash', '쓰레기통']]) { out.push([en + '!', 'en-US']); KO(ko + '!') }
    for (const n of ['하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열']) KO(n + '!')
  }
  /* 2026-12-25: 동화책 그림 누르기(친구·물건 이름) · 오늘의 낱말 · 질문 보기 */
  for (const th of SB.THEMES) {
    for (const f of th.friends) if (f.en) { KO((f.short ?? f.ko) + ','); out.push([f.en + '!', 'en-US']) }
    for (const d of th.deeds) if (d.propEn) { KO(d.propEn.ko + ','); out.push([d.propEn.en + '!', 'en-US']) }
    for (const w of th.words) { out.push([w.en + ',', 'en-US']); KO(w.ko + '!') }
  }
  /* 2026-12-25: 마음일기 단계별 녹화 (셋·둘·하나는 낱말 파일 있음) */
  for (const t of ['오늘 하루 기분이 어땠어? 골라 줄래?', '잘 나왔는지 볼까?', '좋아! 다시 해 보자!', '셋!', '둘!', '하나!']) KO(t)
  /* 19차 (2026-12-21): 빈칸({count}·{색}·{누구}·{L}·{때})이 있는 등록 문장 — 놀 때 채우는 값으로 모두 */
  {
    const all = V.allLines()
    const F2 = (k, vars) => { if (all[k]) KO(V.fill(all[k], vars)) }
    const kc = (n) => (['영', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'][n] ?? String(n)) + ' 개'
    for (let n = 0; n <= 10; n++) for (const k of ['write_main', 'write_main_left', 'write_locked', 'write_first', 'write_again']) F2(k, { count: kc(n) })
    for (let n = 0; n <= 40; n++) for (const k of ['done', 'hy_done', 'mon_bye', 'mon_bye_none', 'pz_count', 'pz_bye', 'pz_bye_none', 'dh_bye', 'dh_bye_none']) F2(k, { count: String(n) })
    const PJ = JSON.parse(fs.readFileSync('src/games/hyeonga-rang/data/pictures.json', 'utf8'))
    for (const who of ['형', '동생', '든든이', '친구']) for (const p of PJ.pictures) for (const rg of p.regions ?? []) { const c = PJ.colors[rg.color] ?? { name: '' }; F2('color_need', { 색: c.name, 누구: who, 칸: rg.name }); F2('color_mine', { 색: c.name, 누구: who, 칸: rg.name }) }
    const H2 = await load('/src/games/banjjak-habits/data/habits.ts')
    for (const h of H2.HABITS) F2('first_ask', { 때: h.when })
    for (const l of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') { F2('et_train_intro', { L: l }); F2('et_train_where', { L: l }) }
  }
  return out
}
let V

export async function collectLines() {
  const server = await createServer({ configFile: false, esbuild: { jsx: 'automatic' }, define: { __APP_VERSION__: '"0"', __BUILD_DATE__: '"0"' }, server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] } })
  try {
    const out = new Map()
    const add = (text, lang, tone, src) => { if (!text || /\{[^}]*\}/.test(text)) return; const k = lang + '|' + (tone ?? '') + '|' + text; if (!out.has(k)) out.set(k, tone ? { text, lang, tone, src } : { text, lang, src }); if (src === 'baby') out.get(k).baby = true }
    V = await server.ssrLoadModule('/src/shared/useVoice.ts')
    for (const [f, g] of BASE_LINES) V.registerLines((await server.ssrLoadModule(f)).default, g)
    for (const m of MODULES) await server.ssrLoadModule(m)
    V.setVoiceVars({ 형: '형', 동생: '동생', 이름: '형' })
    const lines = V.allLines()
    const groupOf = new Map(V.voiceGroups().flatMap(([g, ks]) => ks.map(([k]) => [k, g])))
    for (const [k, t] of Object.entries(lines)) add(V.fill(t), V.langOf(k), undefined, 'line:' + (groupOf.get(k) ?? '') + ':' + k)
    /* 19차: 동생 방은 {이름} 자리가 「동생」 (useVoice 의 defaultVars 와 같게) */
    V.setVoiceVars({ 형: '형', 동생: '동생', 이름: '동생' })
    for (const [k, t] of Object.entries(lines)) if (t.includes('{이름')) add(V.fill(t), V.langOf(k))
    V.setVoiceVars({ 형: '형', 동생: '동생', 이름: '형' })
    /* 22차 4-2: 게임끼리 이름표가 같으면(board·hello …) 나중 것만 남아 앞 문장이 빠졌음 → voice.json 을 하나씩 다시 봄 */
    for (const f of fs.readdirSync('src', { recursive: true }).map(String).filter((f) => /voice\.json$/.test(f)).sort()) for (const [k, t] of Object.entries(JSON.parse(fs.readFileSync('src/' + f, 'utf8')))) if (typeof t === 'string' && t !== lines[k] && k !== 'who' && /[가-힣]/.test(t)) add(V.fill(t), 'ko-KR', undefined, 'line:' + k)
    const extra = await extraLines((f) => server.ssrLoadModule(f))
    for (const [t, l, tone, src] of extra) add(t, l, tone, src ?? 'extra')
    /* 19차: 1단계 복사본이 조립하는 문장 (scripts/collect-legacy.mjs 가 게임 데이터로 만들어 둔 것) */
    if (fs.existsSync('scripts/legacy-lines.json')) for (const it of JSON.parse(fs.readFileSync('scripts/legacy-lines.json', 'utf8'))) add(it.text, it.lang, undefined, 'legacy:' + (it.g ?? ''))
    /* 1단계 복사본: 문자열 안의 한국어 문장 (따옴표·백틱 안, 변수 끼워 넣기 없는 것) */
    for (const f of ['public/legacy/dino/index.html', 'public/legacy/trace/index.html', 'public/legacy/blocks/index.html', 'public/legacy/dino/rescue.json']) {
      const s = fs.readFileSync(f, 'utf8')
      for (const m of s.matchAll(/(['"`])((?:(?!\1)[^\\n<>]){2,120})\1/g)) {
        const t = m[2]
        if (!/[가-힣]/.test(t) || /\$\{|[{}=;]|https?:/.test(t)) continue
        if (!/[!?.~]$/.test(t.trim())) continue /* 말하는 문장(끝맺음이 있는 것)만 */
        add(t.trim(), 'ko-KR', undefined, 'html:' + f.split('/')[2])
      }
    }
    return { items: [...out.values()], textKey: V.textKey, toneKey: V.toneKey }
  } finally { await server.close() }
}

if (process.argv[1]?.endsWith('collect-lines.mjs')) {
  const { items } = await collectLines()
  const ko = items.filter((i) => i.lang.startsWith('ko')), en = items.filter((i) => i.lang.startsWith('en'))
  console.log('문장', items.length, '한국어', ko.length, '영어', en.length, '글자', items.reduce((a, i) => a + i.text.length, 0))
  console.log(ko.slice(0, 5).map((i) => i.text), en.slice(0, 5).map((i) => i.text))
}
