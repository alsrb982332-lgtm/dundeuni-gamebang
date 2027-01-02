import { useEffect, useMemo, useRef, useState } from 'react'
import { Pic } from '../../shared/art/Pic'
import { SnackBot, type BotHandle } from '../../shared/art/characters/snackbots/SnackBot'
import { SceneBg } from '../../shared/SceneBg'
import { withAuto } from '../../shared/audioBus'
import { areaStage, nextItems } from '../../shared/learn/engine'
import { shuffle } from '../../shared/storage'
import { sfx } from '../../shared/sfx'
import { Tap } from '../../shared/Tap'
import { PartCrop, PartPic } from './art'
import type { PairId } from './lines'
import { sayAbc, sayLetter, sayPair, saySplit, usePairNow } from './pair'
import { askSize, BONE_DINOS, clampStage, DIG_WORDS, FUEL, heroes, makeDig, PARTS, type DigAsk, type Part } from './rules'
import { lastHeroes, markWoke, setLast } from './store'
import { Dino, Done, Hand, Listen, Lost, noteAsk, PairText, press, sleep, useDemo, useFinish, useFly, useHear, useLive, useQuiet, useWalker, type PlayProps } from './kit'
import css from './dino-village.module.css'

/* 32번 2-7: 파라, 와플! (29번 공룡 뼈 탐험대를 바꿈) — 듣고 그 글자 팻말의 모래를 파면 뼈. 연료 8칸, 뼈 5개
   다섯 개가 모일 때까지 어떤 공룡인지 보여 주지 않음. 연료가 떨어지면 와플이 잠듦 */
export default function Bones({ onExit, stage }: PlayProps) { const [r, setR] = useState({ n: 0, carry: [] as string[] }); return <Round key={r.n} stage={stage} carry={r.carry} onExit={onExit} onAgain={(carry) => setR({ n: r.n + 1, carry })} /> }
function Round({ onExit, onAgain, carry, stage: fixed }: PlayProps & { carry: string[]; onAgain: (carry: string[]) => void }) {
  const stage = clampStage(fixed ?? areaStage('en')), live = useLive(), { fin, finish, lost, lose, easy } = useFinish('dv:bones')
  const plan = useMemo(() => makeDig(stage, { carry, take: (pool, n) => nextItems('en', n, { pool, game: 'dv-bones' }) }), []), parts = useMemo(() => shuffle(PARTS), []) // eslint-disable-line react-hooks/exhaustive-deps
  const no = useMemo(() => { const d = heroes(1, lastHeroes('bones'), BONE_DINOS)[0]; setLast('bones', [d]); return d }, [])
  const [holes, setHoles] = useState<Record<string, 'bone' | 'rock'>>({}), [got, setGot] = useState<Part[]>([]), [fuel, setFuel] = useState(FUEL), [mode, setMode] = useState<'dig' | 'dance' | 'sleep'>('dig'), [hint, setHint] = useState(false)
  const bot = useRef<BotHandle>(null), d = useWalker(), fly = useFly(), frame = useRef<HTMLDivElement>(null), h = useHear(stage > 2), now = usePairNow(), demo = useDemo('dig', fuel < FUEL)
  const st = useRef({ leg: [] as DigAsk[], holes: {} as Record<string, string>, bones: 0, fuel: FUEL, busy: true, lit: false, noted: new Set<string>(), missed: [] as string[] })
  /** 이번에 들을 것: 아직 안 판 팻말에서 고름 (keep = 듣던 것) */
  const fill = (keep: DigAsk[] = []) => { const s = st.current, n = askSize(stage, PARTS.length - s.bones), open = plan.order.filter((x) => !s.holes[x.l]); s.leg = [...keep.filter((x) => !s.holes[x.l]), ...open.filter((x) => !keep.includes(x))].slice(0, n) }
  const letter = (l: string, tap: boolean) => (stage === 1 ? sayAbc(l, tap) : sayLetter(l, tap))
  const words = () => st.current.leg.map((x) => x.id!) as PairId[]
  const say = async () => { const l = st.current.leg[0].l; await letter(l, false); await sleep(250); if (live()) await letter(l, false) }
  const ask = (lead: PairId[] = []) => { st.current.busy = false; st.current.lit = false; setHint(false); void withAuto('first', () => h.hear(stage > 2 ? words() : [], { lead, twice: easy, play: stage > 2 ? undefined : say })) }
  const again = (tap: boolean) => { if (stage <= 2) void letter(st.current.leg[0].l, tap); else void saySplit(words(), { press: tap }) }
  useEffect(() => { const t = setTimeout(() => { fill(); ask(['b.dig']) }, 300); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useQuiet(fuel, h.ready && mode === 'dig', (n) => { if (st.current.busy) return; if (n === 1) again(false); else { st.current.lit = true; setHint(true) } })
  const dig = async (l: string, el: Element) => {
    const s = st.current, t = s.leg[0]
    if (s.busy || mode !== 'dig' || s.holes[l] || !h.can()) return
    const ok = l === t.l; s.busy = true; h.close(); setHint(false)
    if (!s.noted.has(t.l)) { s.noted.add(t.l); noteAsk({ skill: t.skill, item: t.item, game: 'bones', ok: ok && !s.lit, quick: h.quick() }); if (!ok) s.missed.push(t.l) }
    s.fuel--; setFuel(s.fuel); sfx.sseuk(); void bot.current?.act('special'); await sleep(420); if (!live()) return
    s.holes[l] = ok ? 'bone' : 'rock'; setHoles({ ...s.holes } as Record<string, 'bone' | 'rock'>)
    if (ok) {
      const part = parts[s.bones++]; sfx.sparkle()
      await fly.go(<PartCrop no={no} part={part} />, el, frame.current); if (!live()) return
      setGot((g) => [...g, part]); sfx.thunk(); await press(part as PairId)
      if (!live()) return
      if (s.bones >= PARTS.length) { void won(); return }
    } else { sfx.tong(); await letter(l, true); await sleep(200); if (!live()) return }
    if (s.fuel <= 0) { void out(); return }
    const rest = s.leg.slice(1)
    /* 4단계: 첫 번째를 맞게 파면 두 번째는 다시 들려주지 않고 기억해서 */
    if (ok && rest.length) { s.leg = rest; s.busy = false; s.lit = false; void h.hear([], { play: () => Promise.resolve() }); return }
    fill(ok ? [] : s.leg); ask()
  }
  const won = async () => {
    await sleep(300); if (!live()) return
    setMode('dance'); markWoke(no); sfx.sparkle(); await sleep(60); d.w.rest('smile'); void d.w.act('cheer')
    await sayPair('b.dance'); if (!live()) return
    await d.w.act('laugh'); if (live()) finish()
  }
  const out = async () => { setMode('sleep'); bot.current?.face('sleep'); sfx.whoosh(); await sayPair('b.gas'); await sleep(900); if (live()) lose() }
  if (fin) return <Done who={no} onAgain={() => onAgain([])} onExit={onExit} />
  if (lost) return <Lost onAgain={() => onAgain(st.current.missed)} onExit={onExit}><span className={css.nap}><SnackBot id="waffle" form="ride" face="sleep" /></span><Pic e="💤" /></Lost>
  const word = now.part && DIG_WORDS.find(([, id]) => id === now.id), talk = now.part && now.id && !word, t = st.current.leg[0]
  return (
    <div className={css.room} data-dv="bones" data-i={FUEL - fuel} data-mode={mode}>
      <div className={css.gas} aria-label={`연료 ${fuel}칸`}><Pic e="⛽" />{Array.from({ length: FUEL }, (_, k) => <i key={k} data-on={k < fuel ? '' : undefined} />)}</div>
      <div className={css.stage + ' ' + css.digStage} data-sand="">
        <SceneBg scene="volcano" />
        <div className={css.frame} ref={frame}>{mode === 'dance' ? <Dino no={no} walker={d} className={css.awake} /> : <PartPic no={no} lit={got} ghost={0} />}</div>
        <div className={css.bot}><SnackBot ref={bot} id="waffle" form="ride" face="joy" />{mode === 'sleep' && <span className={css.zzz}><Pic e="💤" /></span>}</div>
      </div>
      {/* 글자는 답이 되니 보여 주지 않음 — 낱말은 그림만 (4단계는 말하는 동안만) */}
      {talk ? <PairText /> : <div className={css.digSay} data-on={now.part ? '' : undefined}><Pic e={word ? word[2] : (stage === 3 && t?.pic) || '👂'} /></div>}
      <div className={css.field9} data-wait={h.ready ? undefined : ''}>
        {plan.signs.map((l) => <Tap key={l} className={css.plot} data-opt={l} data-ok={h.ready && l === t?.l ? '' : undefined} data-hole={holes[l]} data-hint={hint && l === t?.l ? '' : undefined} aria-label={l} onTap={(e) => void dig(l, e?.currentTarget ?? document.querySelector(`[data-opt="${l}"]`)!)}>
          {holes[l] ? <span className={css.pit}>{holes[l] === 'rock' && <Pic e="🪨" />}</span> : <span className={css.sign} lang="en"><b>{stage === 1 ? l.toUpperCase() : stage === 2 ? <>{l.toUpperCase()}<small style={{ fontSize: '.72em' }}>{l}</small></> : l}</b></span>}
          {demo && h.ready && l === t?.l && <Hand />}
        </Tap>)}
      </div>
      <Listen hint={hint} onTap={() => { if (h.ready && h.can() && !st.current.busy) again(true) }} />
      {fly.node}
    </div>
  )
}
