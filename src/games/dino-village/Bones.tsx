import { useMemo, useRef, useState } from 'react'
import { Pic } from '../../shared/art/Pic'
import { SnackBot, type BotHandle } from '../../shared/art/characters/snackbots/SnackBot'
import { SceneBg } from '../../shared/SceneBg'
import { areaStage, nextItems } from '../../shared/learn/engine'
import { sfx } from '../../shared/sfx'
import { Tap } from '../../shared/Tap'
import { PartCrop, PartPic } from './art'
import { P, type PairId } from './lines'
import { sayLetter, sayPair } from './pair'
import { BONE_DINOS, bonePair, clampStage, heroes, koFirst, makeBones, ROUND, type BoneQ, type Part } from './rules'
import { lastHeroes, markWoke, setLast } from './store'
import { Cards, Dino, Done, Hand, Listen, PairText, press, sleep, Stars, useAsk, useDemo, useFinish, useFly, useLive, useWalker, type PlayProps } from './kit'
import css from './dino-village.module.css'

/* 29번 4-3: 공룡 뼈 탐험대 — 모래를 세 번 톡톡 파고, 듣고(또는 빠진 글자를) 고르면 그 자리가 살아남. 다섯 곳이 모이면 공룡이 깨어나 춤 */
export default function Bones({ onExit, stage }: PlayProps) { const [n, setN] = useState(0); return <Round key={n} stage={stage} onExit={onExit} onAgain={() => setN(n + 1)} /> }
function Round({ onExit, onAgain, stage: fixed }: PlayProps & { onAgain: () => void }) {
  const stage = clampStage(fixed ?? areaStage('en')), live = useLive()
  const qs = useMemo(() => makeBones(stage, (pool, n) => nextItems('en', n, { pool, game: 'dv-bones' })), []) // eslint-disable-line react-hooks/exhaustive-deps
  const no = useMemo(() => { const last = lastHeroes('bones'), d = BONE_DINOS.find((x) => !last.includes(x) && Math.random() < 0.6) ?? heroes(1, last, BONE_DINOS)[0]; const one = last.includes(d) ? BONE_DINOS.find((x) => !last.includes(x))! : d; setLast('bones', [one]); return one }, [])
  const [i, setI] = useState(0), [got, setGot] = useState<Part[]>([]), [up, setUp] = useState(false), { fin, finish } = useFinish(), bot = useRef<BotHandle>(null), d = useWalker()
  const won = async () => {
    await sleep(400); if (!live()) return
    setUp(true); markWoke(no); sfx.sparkle(); await sleep(60); d.w.rest('smile'); void d.w.act('cheer')
    await sayPair('b.dance'); if (!live()) return
    await d.w.act('laugh'); if (live()) finish()
  }
  if (fin) return <Done who={no} onAgain={onAgain} onExit={onExit} />
  return (
    <div className={css.room} data-dv="bones" data-i={i} data-mode={up ? 'dance' : 'play'}><Stars n={ROUND} at={got.length} />
      <div className={css.stage} data-sand="">
        <SceneBg scene="volcano" />
        <div className={css.frame}>{up ? <Dino no={no} walker={d} className={css.awake} /> : <PartPic no={no} lit={got} ghost={0.16} />}</div>
        <div className={css.bot}><SnackBot ref={bot} id="waffle" form="ride" face="joy" /></div>
      </div>
      {!up && <One key={i} i={i} q={qs[i]} next={qs[i + 1]} no={no} stage={stage} live={live} dig={() => void bot.current?.act('special')} frame={() => document.querySelector('[data-dv=bones] .' + css.frame)} onGot={(p) => setGot((g) => [...g, p])} onDone={() => { if (i + 1 >= ROUND) void won(); else setI(i + 1) }} />}
      {up && <PairText />}
    </div>
  )
}
function One({ i, q, next, no, stage, live, dig, frame, onGot, onDone }: { i: number; q: BoneQ; next?: BoneQ; no: number; stage: number; live: () => boolean; dig: () => void; frame: () => Element | null; onGot: (p: Part) => void; onDone: () => void }) {
  const [sand, setSand] = useState(3), fly = useFly(), once = useRef(false), letters = !!q.word
  const ask = useAsk({ k: 'b' + i, say: q.say, koFirst: koFirst(i), active: sand === 0, game: 'bones', lead: i === 0 && letters ? ['b.letter'] : undefined, skill: q.skill, item: q.item, next: [q.part as PairId, next?.say, i === ROUND - 1 ? 'b.dance' : undefined] })
  const demo = useDemo('bones', ask.done || i > 0), mask = q.word ? q.word.slice(0, q.blank) + '_' + q.word.slice(q.blank! + 1) : ''
  const tap = () => { if (sand <= 0) return; if (sand === 3 && i === 0) void sayPair('b.dig', { press: true, first: 'ko' }); sfx.sseuk(); dig(); setSand(sand - 1) }
  const pick = async (id: string, el: HTMLElement) => {
    const o = q.opts.find((x) => x.id === id)!
    if (id !== q.ans) { ask.wrong(id, () => (o.letter ? sayLetter(o.letter) : press(bonePair(o, stage)))); return }
    if (once.current) return
    once.current = true; ask.right(); sfx.pop()
    const said = press(q.word ? q.say : stage === 4 ? bonePair(o, 4) : (q.part as PairId))
    if (q.word) await sleep(1500)
    if (!live()) return
    await fly.go(<PartCrop no={no} part={q.part} />, el, frame()); if (!live()) return
    onGot(q.part); sfx.thunk(); await said; await sleep(200); if (live()) onDone()
  }
  return <>
    <PairText mask={q.word && !ask.done ? { id: q.say, text: mask + '!' } : undefined} />
    {sand > 0 ? <div className={css.digBox}><Tap className={css.mound} data-opt="dig" data-free="" data-left={sand} aria-label="모래 파기" onTap={tap}><svg viewBox="0 0 200 130" data-raw="" aria-hidden="true"><path d={['', 'M30 126 Q70 92 104 96 Q150 92 172 126Z', 'M18 126 Q56 62 102 58 Q150 62 184 126Z', 'M8 126 Q50 22 100 12 Q154 22 194 126Z'][sand]} fill="#E9C58A" /><path d={['', 'M50 126 Q80 106 108 108 Q140 106 154 126Z', 'M44 126 Q76 84 104 82 Q138 86 158 126Z', 'M40 126 Q72 56 102 48 Q140 58 166 126Z'][sand]} fill="#F3D9A6" /></svg><span className={css.peek}><Pic e="🦴" /></span>{i === 0 && sand === 3 && <Hand />}</Tap></div>
      : q.word ? <div className={css.spell}>
          <div className={css.spellWord} data-right={ask.done ? '' : undefined}>{q.pic ? <Pic e={q.pic} /> : <PartCrop no={no} part={q.part} />}<b lang="en">{[...q.word].map((c, k) => <i key={k} data-blank={k === q.blank ? '' : undefined}>{k === q.blank && !ask.done ? '' : c}</i>)}</b></div>
          <Cards q={ask} opts={q.opts.map((o) => o.id)} ans={q.ans} demo={demo} onPick={(x, el) => void pick(x, el)} label={(x) => x} draw={(x) => <b lang="en" className={css.letter}>{x}</b>} />
        </div>
        : <Cards q={ask} opts={q.opts.map((o) => o.id)} ans={q.ans} demo={demo} onPick={(x, el) => void pick(x, el)} label={(x) => { const o = q.opts.find((y) => y.id === x)!; return P[bonePair(o, stage)][1] }}
            draw={(x) => { const o = q.opts.find((y) => y.id === x)!; return stage === 4 ? <PartCrop no={no} part={o.part!} big={o.big} className={css.partPic} /> : <PartPic no={no} lit={[o.part!]} className={css.partPic} /> }} />}
    <Listen q={ask} />
    {fly.node}
  </>
}
