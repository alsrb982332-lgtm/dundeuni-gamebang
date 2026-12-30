import { ListenButton } from '../../shared/ListenButton'
import { useEffect, useMemo, useRef, useState, useId } from 'react'
import { Tap } from '../../shared/Tap'
import { Finish, retryKey } from '../../shared/learn/Quiz'
import { mastered, nextItems, recordAnswer } from '../../shared/learn/engine'
import { say, sayText, stopVoice } from '../../shared/useVoice'
import { sfx } from '../../shared/sfx'
import { useAlive } from '../../shared/useAlive'
import { useComplete } from '../../shared/useComplete'
import { kidConfig } from '../../shared/kidConfig'
import { shuffle, sleep } from '../../shared/storage'
import { BASIC_CONS, BRIDGE, join, ROWS } from './data'
import { T } from './lines'
import { htStore } from './store'
import { Actor, type ActorHandle } from '../../shared/actor/Actor'
import { Dundeuni } from '../../shared/Dundeuni'
import { useClay } from '../../shared/art/clay'
import css from './hangul.module.css'
import { Pic } from '../../shared/art/Pic'
import { KGlyph, useGlyphX } from '../../shared/KGlyph'
import GLYPHS from './data/glyphs.json'

/** 22차 2-2: 완성 글자를 글꼴 그대로 — 받침 부분만 가려 점선. 끼우면 나머지는 그대로 있고 받침만 나타남 */
function SylBox({ w, put }: { w: string; put: boolean }) {
  const g = (GLYPHS as unknown as Record<string, [string, string, number, number, number, number]>)[w]
  const id = useId(), x = useGlyphX(w)
  if (!g) return <KGlyph t={w} />
  const [d, up, l, t, r, b] = g
  const text = <text x={x} y="83.5" fontSize="100" fontFamily="Jua">{w}</text>
  /* 받침 길은 넓게, 그 위에 첫소리·모음 길을 다시 → 북·눈·문처럼 ㅜ 기둥이 받침과 붙은 글자도 깨끗이 갈라짐 */
  const jong = (c: string, back: string) => <><path d={d} fill="none" stroke={c} strokeWidth="20" strokeLinecap="round" strokeLinejoin="round" /><path d={up} fill="none" stroke={back} strokeWidth="14" strokeLinejoin="round" /></>
  const all = (c: string) => <rect x="-20" y="-20" width="140" height="140" fill={c} />
  return (
    <svg viewBox="-2 0 104 92" className={css.sylBox} data-raw="" aria-hidden="true">
      <mask id={id + 'u'} maskUnits="userSpaceOnUse" x="-20" y="-20" width="140" height="140">{all('white')}{jong('black', 'white')}</mask>
      <mask id={id + 'd'} maskUnits="userSpaceOnUse" x="-20" y="-20" width="140" height="140">{jong('white', 'black')}</mask>
      <g mask={`url(#${id}u)`}>{text}</g>
      {put ? <g className={css.jongIn}><g mask={`url(#${id}d)`}>{text}</g></g> : <rect className={css.jongHole} data-anim-scope="" x={l - 5} y={t - 4} width={r - l + 10} height={b - t + 9} rx="9" />}
    </svg>
  )
}
const LOW_V = 'ㅗㅛㅜㅠㅡ' /* 자음 아래에 붙는 모음 */

/** 19차 4-3 글자 그림 (알아보기): 이미 있는 그림이 글자로 변함 — 그림이 맞는 글자만 (ㅅ 텐트 · ㅇ 공 · ㅁ 상자 · ㄱ 미끄럼틀은 그림이 없어 뺌) */
const GLYPH_PIC: Record<string, string> = { 'ㅅ': '⛺', 'ㅇ': '⚽', 'ㅁ': '📦' }
function GlyphPic({ c }: { c: string }) {
  return <span className={css.glyphPic} aria-hidden="true"><Pic e={GLYPH_PIC[c]} /><b>{c}</b></span>
}

/* 13번 B 한글 마을 — 만드는 집 2채
   3. 글자 공장: ㄱ + ㅏ → 가. 자음 블록 → 모음 블록을 넣으면 합쳐짐. 같은 줄은 앞 글자만 바꿔 가→나→다
      순서 ㅏ 줄 → ㅓ → ㅗ → ㅜ → ㅡ → ㅣ (그 줄 기술을 해내면 다음 줄), 새 판 3번 하면 섞어서 복습 1번
   4. 받침 다리: 고 + ㅁ → 곰. 받침을 아래에 끼우면 다리 판자가 하나씩 놓이고, 4개면 친구가 건너감
      받침 순서 ㅁ·ㅇ·ㄱ → ㄴ·ㅂ → ㄹ·ㅅ */

const pickOthers = <T,>(all: T[], ans: T, k: number) => shuffle(all.filter((x) => x !== ans)).slice(0, k)

function useCoachMiss() {
  const cfg = kidConfig().coach
  const [glow, setGlow] = useState('')
  const miss = useRef(0)
  return { glow, miss, reset: () => { miss.current = 0; setGlow('') }, wrong: (ans: string) => { miss.current++; sfx.boing(); void say(retryKey()); if (miss.current >= cfg.glowAt) setGlow(ans) } }
}

/* ---------- 3. 글자 공장 ---------- */
type Syl = { c: string; v: string; skill: string }
export function Factory({ onExit }: { onExit: () => void }) {
  const [n, setN] = useState(0)
  return <FactoryRound key={n} onExit={onExit} onAgain={() => setN(n + 1)} />
}
function FactoryRound({ onExit, onAgain }: { onExit: () => void; onAgain: () => void }) {
  const alive = useAlive()
  const complete = useComplete()
  const coach = useCoachMiss()
  const plan = useMemo(() => {
    const s = htStore.get()
    const ri = ROWS.findIndex((r) => !mastered(r.skill))
    const row = ri < 0 ? ROWS.length - 1 : ri
    const review = s.factory % 4 === 3 && row > 0
    if (review) return { review, list: shuffle(ROWS.slice(0, row + 1).flatMap((r) => BASIC_CONS.map((c) => ({ c, v: r.v, skill: r.skill })))).slice(0, 5) }
    const newRounds = s.factory - Math.floor(s.factory / 4)
    const chunk = newRounds % 3
    const cons = BASIC_CONS.slice(chunk * 5, chunk * 5 + 5)
    return { review, list: cons.map((c) => ({ c, v: ROWS[row].v, skill: ROWS[row].skill })) as Syl[] }
  }, [])
  const [i, setI] = useState(0)
  const [phase, setPhase] = useState<'cons' | 'vow' | 'merged'>('cons')
  const [slotC, setSlotC] = useState('')
  const [slotV, setSlotV] = useState('')
  const [fin, setFin] = useState(false)
  const t = plan.list[i]
  const keepV = i > 0 && plan.list[i - 1].v === t?.v
  const consOpts = useMemo(() => (t ? shuffle([t.c, ...pickOthers(BASIC_CONS, t.c, 2)]) : []), [i]) // eslint-disable-line react-hooks/exhaustive-deps
  const vowOpts = useMemo(() => (t ? shuffle([t.v, ...pickOthers(ROWS.map((r) => r.v), t.v, 2)]) : []), [i]) // eslint-disable-line react-hooks/exhaustive-deps
  const syl = t ? join(t.c, t.v) : ''
  /* 15차 E: 글자가 합쳐지면 든든이가 손뼉 */
  const clay = useClay()
  const dun = useRef<ActorHandle>(null)
  useEffect(() => { if (phase === 'merged') void dun.current?.play('clap') }, [phase])

  useEffect(() => {
    if (!t) return
    coach.reset(); setPhase('cons'); setSlotC(''); setSlotV(keepV ? t.v : '')
    const tm = setTimeout(async () => {
      if (i === 0) await say(plan.review ? 'ht_f_review' : 'ht_f_make')
      else if (keepV) await say('ht_f_change')
      await sayText(T.syl(syl))
    }, 300)
    return () => clearTimeout(tm)
  }, [i]) // eslint-disable-line react-hooks/exhaustive-deps

  const merge = async (c: string, v: string) => {
    setPhase('merged'); sfx.pop(); stopVoice()
    recordAnswer({ skill: t.skill, item: join(c, v), firstTry: coach.miss.current === 0, game: 'ht-factory' })
    await sleep(350)
    await sayText(T.syl(syl))
    await sleep(500)
    if (!alive()) return
    if (i + 1 >= plan.list.length) {
      htStore.set((s) => ({ ...s, factory: s.factory + 1 }))
      setFin(true); complete({ type: 'stars', big: true, sound: 'clap', say: () => say('lq_done') })
    } else setI(i + 1)
  }
  const tapC = (c: string) => {
    if (phase !== 'cons') return
    if (c !== t.c) return coach.wrong(t.c)
    sfx.click(); setSlotC(c); coach.reset()
    if (keepV) { void merge(c, t.v); return }
    setPhase('vow'); void say('ht_f_vow')
  }
  const tapV = (v: string) => {
    if (phase !== 'vow') return
    if (v !== t.v) return coach.wrong(t.v)
    sfx.click(); setSlotV(v); void merge(t.c, v)
  }
  if (fin) return <Finish onAgain={onAgain} onExit={onExit} />
  return (
    <div className={css.build}>
      <div className={css.bHead}>
        <span className={css.qTitle}>🏭 글자 공장</span>
        <span className={css.dotsRow}>{plan.list.map((_, k) => <i key={k} className={k < i ? css.on : k === i ? css.now : ''} />)}</span>
        <ListenButton onTap={() => void sayText(T.syl(syl))} />
      </div>
      {clay && <Dundeuni ref={dun} act="point" className={css.sideDun} />}
      <div className={css.line}>
        {/* 19차 3-3: 읽는 방향대로 ㄱ + ㅏ → 가 (왼쪽부터). 합쳐질 때 두 블록이 글자 모양대로 붙음 */}
        {phase === 'cons' && GLYPH_PIC[t.c] && !mastered(t.skill) && <GlyphPic key={i} c={t.c} />}
        <span className={css.slots + (phase === 'merged' ? ' ' + css.joined + (LOW_V.includes(t.v) ? ' ' + css.joinLow : '') : '')}><span data-kbox="" className={css.slot + ' ' + css.cTile + (slotC ? ' ' + css.filled : '')}><KGlyph t={slotC} fill={0.95} /></span><b>+</b><span data-kbox="" className={css.slot + ' ' + css.vTile + (slotV ? ' ' + css.filled : '')}><KGlyph t={slotV} fill={0.95} /></span></span>
        <span className={css.arrow}>➡</span>
        {phase === 'merged'
          ? <span data-kbox="" className={css.made}><KGlyph t={syl} /></span>
          : <span data-kbox="" className={css.mold} aria-label={'만들 글자 ' + syl}><KGlyph t={syl} /></span>}
      </div>
      <div className={css.tray}>
        <div className={css.trayRow} aria-label="자음 블록">{consOpts.map((c) => <Tap key={c} data-kbox="" className={[css.block, css.cTile, phase !== 'cons' && css.off, coach.glow === c && css.glow].filter(Boolean).join(' ')} onTap={() => tapC(c)}><KGlyph t={c} fill={0.95} /></Tap>)}</div>
        {!keepV && <div className={css.trayRow} aria-label="모음 블록">{vowOpts.map((v) => <Tap key={v} className={[css.block, css.vTile, phase !== 'vow' && css.off, coach.glow === v && css.glow].filter(Boolean).join(' ')} onTap={() => tapV(v)}><KGlyph t={v} fill={0.95} /></Tap>)}</div>}
      </div>
    </div>
  )
}

/* ---------- 4. 받침 다리 ---------- */
export function Bridge({ onExit }: { onExit: () => void }) {
  const [n, setN] = useState(0)
  return <BridgeRound key={n} onExit={onExit} onAgain={() => setN(n + 1)} />
}
const ALL_JONG = ['ㅁ', 'ㅇ', 'ㄱ', 'ㄴ', 'ㅂ', 'ㄹ', 'ㅅ']
/* 19차 4-3 받침 바꾸기 (받침 다리 마지막): 같은 글자에 받침만 바꿔 끼우면 낱말과 그림이 바뀜 — 부 → 불·붓·북 */
const SWAPS: { base: string; js: [string, string, string][] }[] = [
  { base: '부', js: [['ㄹ', '불', '🔥'], ['ㅅ', '붓', '🖌️'], ['ㄱ', '북', '🥁']] },
  { base: '고', js: [['ㅁ', '곰', '🐻'], ['ㅇ', '공', '⚽']] },
  { base: '무', js: [['ㄴ', '문', '🚪'], ['ㄹ', '물', '💧']] },
]
function JongSwap({ onDone }: { onDone: () => void }) {
  const alive = useAlive()
  const set = useMemo(() => SWAPS[Math.floor(Math.random() * SWAPS.length)], [])
  const [cur, setCur] = useState<[string, string, string] | null>(null)
  const [tried, setTried] = useState<string[]>([])
  useEffect(() => { const t = setTimeout(() => void say('ht_b_swap'), 300); return () => clearTimeout(t) }, [])
  const tap = async (j: [string, string, string]) => {
    sfx.thunk(); stopVoice(); setCur(j)
    const nt = tried.includes(j[0]) ? tried : [...tried, j[0]]
    setTried(nt)
    await say('ht_sw_' + j[1])
    if (alive() && nt.length >= set.js.length) { await sleep(600); if (alive()) onDone() }
  }
  return (
    <div className={css.line + ' ' + css.swapLine}>
      <span className={css.wpic}>{cur ? <Pic e={cur[2]} className={css.emo} key={cur[1]} /> : <span className={css.emo}>❔</span>}</span>
      <span className={css.made + ' ' + css.small + ' ' + css.jBox} aria-label={cur ? cur[1] : set.base + ' 받침 자리'}><SylBox key={cur?.[1] ?? 'b'} w={cur ? cur[1] : set.js[0][1]} put={!!cur} /></span>
      <div className={css.trayRow}>{set.js.map((j) => <Tap key={j[0]} className={css.block + ' ' + css.jTile + (tried.includes(j[0]) ? ' ' + css.tried : '')} onTap={() => void tap(j)}><KGlyph t={j[0]} fill={0.95} /></Tap>)}</div>
    </div>
  )
}
function BridgeRound({ onExit, onAgain }: { onExit: () => void; onAgain: () => void }) {
  const [swap, setSwap] = useState(false)
  const alive = useAlive()
  const complete = useComplete()
  const coach = useCoachMiss()
  const list = useMemo(() => {
    const gi = BRIDGE.groups.findIndex((g) => g.some((j) => !mastered(BRIDGE.skill[j])))
    const allowed = BRIDGE.groups.slice(0, (gi < 0 ? BRIDGE.groups.length - 1 : gi) + 1).flat()
    const pool = BRIDGE.words.filter((w) => allowed.includes(w.jong)).map((w) => ({ skill: BRIDGE.skill[w.jong], item: w.w }))
    return nextItems('ko', 4, { pool, game: 'ht-bridge' }).map((c) => BRIDGE.words.find((w) => w.w === c.item)!)
  }, [])
  const [i, setI] = useState(0)
  const [put, setPut] = useState(false)
  const [walk, setWalk] = useState(false)
  const [fin, setFin] = useState(false)
  const t = list[i]
  /* 15차 E: 판자가 놓일 때마다 곰이 활짝, 다 놓이면 걸어서 건너고 손 흔들기 */
  const clay = useClay()
  const bear = useRef<ActorHandle>(null)
  useEffect(() => { if (put) void bear.current?.play('smile') }, [put])
  useEffect(() => { if (walk) void bear.current?.play('walk').then(() => bear.current?.play('wave')) }, [walk])
  const opts = useMemo(() => (t ? shuffle([t.jong, ...pickOthers(ALL_JONG, t.jong, 2)]) : []), [i]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!t) return
    coach.reset(); setPut(false)
    const tm = setTimeout(async () => { await sayText(T.word(t.w)); if (i === 0) await say('ht_b_ask') }, 300)
    return () => clearTimeout(tm)
  }, [i]) // eslint-disable-line react-hooks/exhaustive-deps
  const tap = async (j: string) => {
    if (put) return
    if (j !== t.jong) return coach.wrong(t.jong)
    setPut(true); sfx.thunk(); stopVoice()
    recordAnswer({ skill: BRIDGE.skill[t.jong], item: t.w, firstTry: coach.miss.current === 0, game: 'ht-bridge' })
    await sleep(500)
    await sayText(T.word(t.w))
    await sleep(400)
    if (!alive()) return
    if (i + 1 >= list.length) {
      htStore.set((s) => ({ ...s, bridge: s.bridge + 1 }))
      setI(i + 1); setWalk(true); await say('ht_b_go'); await sleep(2200)
      if (!alive()) return
      setSwap(true)
    } else setI(i + 1)
  }
  if (fin) return <Finish onAgain={onAgain} onExit={onExit} />
  if (swap) return (
    <div className={css.build}>
      <div className={css.bHead}><span className={css.qTitle}>🪵 받침 바꾸기</span></div>
      <JongSwap onDone={() => { setSwap(false); setFin(true); complete({ type: 'confetti', big: true, sound: 'clap', say: () => say('lq_done') }) }} />
    </div>
  )
  return (
    <div className={css.build}>
      <div className={css.bHead + ' ' + css.bHeadTall}>
        <span className={css.qTitle}>🪵 받침 다리</span>
        {t && <ListenButton onTap={() => void sayText(T.word(t.w))} />}
      </div>
      <div className={css.river} aria-label={`다리 판자 ${Math.min(i, list.length)}개`}>
        <span className={css.bank}>🌳</span>
        <div className={css.planks}>{list.map((w, k) => <span key={k} className={css.plank + (k < i ? ' ' + css.laid : '')}>{k < i ? w.w : ''}</span>)}</div>
        <span className={css.bank}>🏡</span>
        {clay ? <Actor ref={bear} who="bear" className={css.walkerA + (walk ? ' ' + css.go : '')} /> : <span className={css.walker + (walk ? ' ' + css.go : '')} aria-hidden>🐻</span>}
      </div>
      {t && !walk && (
        <>
          <div className={css.line}>
            <span className={css.wpic}><span className={css.emo}>{t.e}</span></span>
            {/* 19차 3-3: 받침 자리는 글자 안 아래쪽 — 끼우면 고 → 곰 */}
            <span className={css.made + ' ' + css.small + ' ' + css.jBox} aria-label={put ? t.w : t.base + ' 받침 자리'}><SylBox w={t.w} put={put} /></span>
          </div>
          <div className={css.tray}><div className={css.trayRow} aria-label="받침 블록">{opts.map((j) => <Tap key={j} className={[css.block, css.jTile, put && css.off, coach.glow === j && css.glow].filter(Boolean).join(' ')} onTap={() => void tap(j)}><KGlyph t={j} fill={0.95} /></Tap>)}</div></div>
        </>
      )}
    </div>
  )
}
