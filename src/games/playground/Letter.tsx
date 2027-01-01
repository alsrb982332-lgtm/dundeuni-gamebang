import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { BotPic, SnackBot, type BotHandle, type BotId } from '../../shared/art/characters/snackbots/SnackBot'
import { KGlyph } from '../../shared/KGlyph'
import { ListenButton } from '../../shared/ListenButton'
import { Pic } from '../../shared/art/Pic'
import { SceneBg } from '../../shared/SceneBg'
import { Tap } from '../../shared/Tap'
import type { Result } from '../../shared/learn/Quiz'
import { areaStage } from '../../shared/learn/engine'
import { withAuto } from '../../shared/audioBus'
import { firstToday } from '../../shared/onceToday'
import { sfx } from '../../shared/sfx'
import { shuffle } from '../../shared/storage'
import { BOTS, makeLetters, type LetterQ } from './letterRules'
import { SAY, type Say } from './lines'
import { Done, hush, sleep, Stars, talk, useFinish, useQuiz, useSkip } from './kit'
import css from './playground.module.css'

/* effects-ok-file: 축하는 kit.tsx useFinish 의 useComplete 한 번 */
/* 28번 3장: 변신! 글자 로봇 — 1·2 낱말판 고르기 · 3 ㄱ+ㅏ→가 · 4 고+ㅁ→곰, 마지막은 받침 바꾸기
   맞히면 글자판이 가운데로 모여 한 글자(글꼴 그대로)가 되고, 로봇이 탈것으로 변신해 그림을 태우고 왼쪽으로 나감 */
export function Letter({ onExit, stage }: { onExit: () => void; stage?: number }) { const [n, setN] = useState(0); return <Round key={n} stage={stage} onExit={onExit} onAgain={() => setN(n + 1)} /> }
export default Letter
let lastBots: BotId[] = []
const pickBots = () => { const l = shuffle(BOTS.filter((b) => !lastBots.includes(b))).slice(0, 4); lastBots = l; return l }
function Round({ onExit, onAgain, stage: fixed }: { onExit: () => void; onAgain: () => void; stage?: number }) {
  const list = useMemo(() => makeLetters(fixed ?? areaStage('ko')), []), bots = useMemo(pickBots, []) // eslint-disable-line react-hooks/exhaustive-deps
  const res = useRef<Result[]>([]), { fin, finish } = useFinish(res), [i, setI] = useState(0)
  const t = list[i], next = () => { if (i + 1 >= list.length) finish(); else setI(i + 1) }
  if (fin) return <Done onAgain={onAgain} onExit={onExit} />
  return <div className={css.room} data-pg="letter" data-i={i} data-k={t.k}>
    <SceneBg scene="field" />
    <Stars n={list.length} at={i} />
    {t.k === 'swap' ? <Swap q={t} bots={bots} onDone={next} /> : t.k === 'word' ? <Words key={i} n={i} q={t} bots={bots} res={res} onDone={next} /> : <Parts key={i} n={i} q={t} bots={bots} res={res} onDone={next} />}
  </div>
}
type P<K> = { n: number; q: Extract<LetterQ, { k: K }>; bots: BotId[]; res: { current: Result[] }; onDone: () => void }
/** 변신해서 그림을 태우고 왼쪽으로 (탈것 그림은 왼쪽을 봄 — 로봇을 담은 상자를 옮김) */
function Rider({ id, e, go, onGone }: { id: BotId; e: string; go: boolean; onGone?: () => void }) {
  const bot = useRef<BotHandle>(null), [off, setOff] = useState(false), cb = useRef(onGone); cb.current = onGone
  useEffect(() => {
    if (!go) return
    let on = true
    void (async () => { bot.current?.face('joy'); await Promise.race([bot.current?.to('ride'), sleep(1900)]); if (!on) return; void bot.current?.act('drive'); setOff(true); sfx.whoosh(); await sleep(750); if (on) cb.current?.() })()
    return () => { on = false }
  }, [go])
  return <span className={css.rider} data-off={off ? '' : undefined}><SnackBot ref={bot} id={id} />{go && <span className={css.load}><Pic e={e} /></span>}</span>
}
function Words({ n, q: t, bots, res, onDone }: P<'word'>) {
  const q = useQuiz({ id: 'w' + n, ask: t.say, help: [], lead: n === 0 && firstToday('pg-letter-w') ? [[SAY.listen, 'ko']] : [], active: true, skill: t.skill, item: t.item, game: 'pg-letter' }, res), skip = useSkip()
  const pick = async (w: string) => {
    if (!q.can(w)) return
    if (w !== t.w) { q.wrong(w, [[w + '!', 'ko']]); return }
    q.right(); sfx.boing(); const go = skip.arm()
    await Promise.race([go, (async () => { await talk(t.done, q.alive, true); await talk([[SAY.morph, 'ko']], q.alive); await sleep(1500); await hush(0) })()])
    if (q.alive()) onDone()
  }
  return <div className={css.words} data-right={q.done ? '' : undefined} onPointerDown={skip.press}>
    {t.opts.map((o, k) => <Tap key={o.w} className={css.wbot} data-paced="" data-opt={o.w} data-ok={o.w === t.w ? '' : undefined} data-off={q.off.has(o.w) ? '' : undefined} data-hint={q.hint && o.w === t.w ? '' : undefined} aria-label={o.w} onTap={() => void pick(o.w)}>
      <span className={css.wpic}>{q.done && o.w === t.w ? <Rider id={bots[k]} e={t.e} go /> : <BotPic id={bots[k]} />}</span>
      <span className={css.wboard} style={{ ['--n' as string]: o.w.length } as CSSProperties}>{t.pics && <Pic e={o.e} />}<b>{o.w}</b></span>
    </Tap>)}
    <ListenButton wiggle={q.hint} onTap={() => { if (!q.done) void q.ask(true) }} />
  </div>
}
/* ask → put(끼움) → join(한 글자로) → ride(변신) */
function Parts({ n, q: t, bots, res, onDone }: P<'syl'>) {
  const q = useQuiz({ id: 's' + n, ask: t.say, help: [], lead: [], play: undefined, active: true, skill: t.skill, item: t.item, game: 'pg-letter' }, res), skip = useSkip()
  const [ph, setPh] = useState<'ask' | 'put' | 'join' | 'ride'>('ask'), refs = useRef<(BotHandle | null)[]>([])
  /* 낱말 → (하루 한 번) 「빠진 글자를 찾아 줘!」 */
  useEffect(() => { if (n || !firstToday('pg-letter')) return; const a = setTimeout(() => void withAuto('first', () => talk([[SAY.missing, 'ko']], q.live)), 300); return () => clearTimeout(a) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const mid = t.parts.length === 3 ? 1 : 0
  const pick = async (c: string) => {
    if (!q.can(c)) return
    if (c !== t.parts[t.miss]) { q.wrong(c, []); return }
    q.right(); sfx.pop(); setPh('put'); const go = skip.arm()
    await Promise.race([go, (async () => {
      await sleep(260); if (!q.alive()) return; setPh('join')
      await sleep(260); void talk(t.done, q.alive, true); await sleep(650); await hush(0); if (!q.alive()) return
      setPh('ride'); refs.current.forEach((b, k) => { if (k !== mid) { b?.face('joy'); void b?.act('cheer') } }); void talk([[SAY.morph, 'ko']], q.alive); await sleep(2450); await hush(0)
    })()])
    if (q.alive()) onDone()
  }
  return <div className={css.parts} data-right={q.done ? '' : undefined} data-ph={ph} onPointerDown={skip.press}>
    <span className={css.goal}><Pic e={t.e} /></span>
    <div className={css.team} data-n={t.parts.length}>
      {t.parts.map((c, k) => <span key={k} className={css.mate} style={{ ['--d' as string]: mid + (t.parts.length === 2 ? 0.5 : 0) - k } as CSSProperties}>
        {k === mid ? <Rider id={bots[k]} e={t.e} go={ph === 'ride'} /> : <SnackBot ref={(h) => { refs.current[k] = h }} id={bots[k]} />}
        <span className={css.tile} data-kbox="" data-empty={k === t.miss && ph === 'ask' ? '' : undefined}>{k === t.miss && ph === 'ask' ? <i className={css.q}>?</i> : <KGlyph t={c} fill={0.95} />}</span>
      </span>)}
    </div>
    {(ph === 'join' || ph === 'ride') && <span className={css.syl} data-kbox="" data-syl={t.syl}><KGlyph t={t.syl} /></span>}
    <div className={css.jamos}>{t.opts.map((c) => <Tap key={c} className={css.jamo} data-kbox="" data-paced="" data-opt={c} data-ok={c === t.parts[t.miss] ? '' : undefined} data-off={q.off.has(c) ? '' : undefined} data-hint={q.hint && c === t.parts[t.miss] ? '' : undefined} aria-label={c} onTap={() => void pick(c)}><KGlyph t={c} fill={0.95} /></Tap>)}</div>
    <ListenButton wiggle={q.hint} onTap={() => { if (!q.done) void q.ask(true) }} />
  </div>
}
/** 받침 바꾸기: 눌러 볼 때마다 글자와 그림이 함께 바뀜 (정답 없음, 기록 안 함). 모두 눌러 보면 끝 */
function Swap({ q: t, bots, onDone }: { q: Extract<LetterQ, { k: 'swap' }>; bots: BotId[]; onDone: () => void }) {
  const [cur, setCur] = useState(t.js[0]), [seen, setSeen] = useState<string[]>([]), [go, setGo] = useState(false), on = useRef(true), bot = useRef<BotHandle>(null), busy = useRef(false)
  const ask = (press = false) => talk([[SAY.swap, 'ko']], () => on.current, press)
  useEffect(() => { on.current = true; const a = setTimeout(() => void withAuto('first', () => talk([[t.js[0][1] + '!', 'ko'], [SAY.swap, 'ko']] as Say[], () => on.current)), 300); return () => { on.current = false; clearTimeout(a) } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const tap = async (j: [string, string, string]) => {
    if (busy.current) return
    busy.current = true; sfx.thunk(); setCur(j); const s = seen.includes(j[0]) ? seen : [...seen, j[0]]; setSeen(s); void bot.current?.act('cheer')
    await Promise.all([talk([[j[1] + '!', 'ko']], () => on.current, true), sleep(700)]); if (!on.current) return
    if (s.length < t.js.length) { busy.current = false; return }
    setGo(true); void talk([[SAY.morph, 'ko']], () => on.current); await sleep(2500); await hush(0); if (on.current) onDone()
  }
  return <div className={css.parts} data-ph="swap">
    <span className={css.goal}><Pic e={cur[2]} key={cur[1]} /></span>
    <div className={css.team} data-n={2}>
      <span className={css.mate}><Rider id={bots[0]} e={cur[2]} go={go} /></span>
      <span className={css.mate}><SnackBot ref={bot} id={bots[2]} /><span className={css.tile} data-kbox=""><KGlyph t={cur[0]} fill={0.95} /></span></span>
      <span key={cur[1]} className={css.syl} data-kbox="" data-syl={cur[1]} data-side=""><KGlyph t={cur[1]} /></span>
    </div>
    <div className={css.jamos}>{shuffled(t).map((j) => <Tap key={j[0]} className={css.jamo} data-kbox="" data-opt={j[0]} data-free={seen.includes(j[0]) ? undefined : ''} data-seen={seen.includes(j[0]) ? '' : undefined} aria-label={j[0]} onTap={() => void tap(j)}><KGlyph t={j[0]} fill={0.95} /></Tap>)}</div>
    <ListenButton onTap={() => { if (!busy.current) void ask(true) }} />
  </div>
}
/** 지금 끼운 받침은 맨 뒤로 (먼저 다른 것을 눌러 보게) */
const shuffled = (t: Extract<LetterQ, { k: 'swap' }>) => [...t.js.slice(1), t.js[0]]
