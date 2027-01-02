import { useEffect, useMemo, useRef, useState } from 'react'
import { SnackBot, type BotHandle, type BotId } from '../../shared/art/characters/snackbots/SnackBot'
import { PalPic } from '../../shared/art/characters/animalpals/AnimalPal'
import { nameLine, firstWord, noteFirst } from '../../shared/learn/firstWords'
import { KGlyph } from '../../shared/KGlyph'
import { ListenButton } from '../../shared/ListenButton'
import { Pic } from '../../shared/art/Pic'
import { SceneBg } from '../../shared/SceneBg'
import { Tap } from '../../shared/Tap'
import type { Result } from '../../shared/learn/Quiz'
import { areaStage, readsKo } from '../../shared/learn/engine'
import { withAuto } from '../../shared/audioBus'
import { firstToday } from '../../shared/onceToday'
import { sfx } from '../../shared/sfx'
import { shuffle } from '../../shared/storage'
import { useAlive } from '../../shared/useAlive'
import { BOTS, makeLetters, makeSwap, type ChargeQ } from './letterRules'
import { SAY, soloWord, type Say } from './lines'
import { Done, hush, Lost, sleep, talk, useFinish, useQuiz } from './kit'
import css from './playground.module.css'

/* effects-ok-file: 축하는 kit.tsx useFinish 의 useComplete 한 번 */
/* 32번 2-4: 로봇 충전소 (28번 변신! 글자 로봇을 바꿈) — 처음에 맞힌 글자판만 배터리로 들어감. 다섯 문제 뒤 3칸 이상이면 그때 한 번만 변신
   변신한 뒤: 글자만 적힌 상자 3개를 듣고 싣기(지지 않음) → 4단계는 받침 바꾸기(덤) → 출발 */
export function Letter({ onExit, stage }: { onExit: () => void; stage?: number }) { const [r, setR] = useState({ n: 0, carry: [] as ChargeQ[] }); return <Round key={r.n} stage={stage} carry={r.carry} onExit={onExit} onAgain={(carry) => setR({ n: r.n + 1, carry })} /> }
export default Letter
export const NEED = 3
/** 그림: 영어 동물 낱말은 동물 친구 그림 */
const QPic = ({ w, e }: { w: string; e?: string }) => (e ? <Pic e={e} /> : <PalPic id={w} />)
/** 영어 글자: 대문자 크게 + 소문자 조금 작게 */
const En = ({ t }: { t: string }) => <b lang="en" data-en="" data-long={t.length > 6 ? '' : undefined}><span>{t.toUpperCase()}</span><small>{t}</small></b>
const callOf = (q: ChargeQ): Say => (q.k === 'en' ? nameLine(firstWord(q.w)!) : [soloWord(q.w), 'ko'])
let lastBot: BotId | null = null
const pickBot = () => (lastBot = shuffle(BOTS.filter((b) => b !== lastBot))[0])
function Round({ onExit, onAgain, carry, stage: fixed }: { onExit: () => void; onAgain: (carry: ChargeQ[]) => void; carry: ChargeQ[]; stage?: number }) {
  const res = useRef<Result[]>([]), { fin, finish, lost, lose, easy } = useFinish(res, 'pg:letter'), alive = useAlive()
  const stage = useMemo(() => fixed ?? (readsKo() ? areaStage('ko') : 1), []), en = useMemo(() => fixed ?? areaStage('en'), []), list = useMemo(() => makeLetters(stage, { size: easy ? 3 : 4, carry, en }), []), id = useMemo(pickBot, []) // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0), [got, setGot] = useState<ChargeQ[]>([]), [step, setStep] = useState<'ask' | 'morph' | 'load' | 'swap' | 'drive' | 'flat'>('ask'), [cargo, setCargo] = useState<ChargeQ[]>([]), bot = useRef<BotHandle>(null)
  const next = async (hit: boolean) => {
    const mine = hit ? [...got, list[i]] : got
    if (hit) { setGot(mine); sfx.sparkle(); bot.current?.face('joy'); void bot.current?.act('cheer') }
    if (i + 1 < list.length) { setI(i + 1); return }
    await sleep(700); if (!alive()) return
    if (mine.length < NEED) {
      /* 부르르 떨다가 푸슈~ 하고 주저앉음 */
      setStep('flat'); bot.current?.face('think'); sfx.chika(); await sleep(1100); sfx.whoosh(); bot.current?.face('sleep'); await sleep(1300); if (alive()) lose(); return
    }
    setStep('morph'); await sleep(200); sfx.sparkle()
    await Promise.all([talk([[SAY.morph, 'ko']], alive, true), Promise.race([bot.current?.to('ride'), sleep(2200)])]); await sleep(300); if (alive()) setStep('load')
  }
  const loaded = () => { if (stage >= 4) setStep('swap'); else void drive() }
  const drive = async () => { setStep('drive'); void bot.current?.act('drive'); sfx.whoosh(); await sleep(1500); await hush(0); if (alive()) finish() }
  if (fin) return <Done onAgain={() => onAgain([])} onExit={onExit} />
  if (lost) return <Lost onAgain={() => onAgain(list.filter((q) => !got.includes(q)))} onExit={onExit}><SnackBot id={id} face="sleep" /><Pic e="💨" /></Lost>
  const t = list[i]
  return <div className={css.room} data-pg="letter" data-i={step === 'ask' ? i : list.length} data-step={step} data-k={t.k}>
    <SceneBg scene="field" />
    <div className={css.power} aria-label={`배터리 ${got.length}칸`}>{list.map((_, k) => <i key={k} data-on={k < got.length ? '' : undefined} data-goal={k === NEED - 1 ? '' : undefined}>{k < got.length && <Pic e="⚡" />}</i>)}</div>
    <div className={css.hero} data-step={step}><SnackBot ref={bot} id={id} />{cargo.map((c, k) => <span key={c.w} className={css.cargo} data-k={k}><QPic w={c.w} e={c.e} /></span>)}</div>
    {step === 'ask' && <One key={i} n={i} q={t} easy={easy} res={res} onNext={(hit) => void next(hit)} />}
    {step === 'load' && <Load pics={stage <= 1 || en <= 2} list={got.slice(0, 3)} onPut={(e) => { setCargo((c) => [...c, e]); bot.current?.face('joy') }} onDone={loaded} />}
    {step === 'swap' && <Swap onDone={() => void drive()} />}
  </div>
}
/** 문제 하나: 낱말판 고르기(1·2단계) 또는 빠진 글자 조각 끼우기(3·4단계) */
function One({ n, q: t, easy, res, onNext }: { n: number; q: ChargeQ; easy: boolean; res: { current: Result[] }; onNext: (hit: boolean) => void }) {
  const ans = t.k === 'word' ? t.w : t.k === 'en' ? (t.first ? t.w[0] : t.w) : t.parts[t.miss], keys = t.k === 'syl' ? t.opts : t.opts.map((o) => o.w), [ph, setPh] = useState<'ask' | 'join' | 'fly'>('ask')
  const q = useQuiz({ id: 'c' + n, ask: t.say, help: [], lead: n === 0 && firstToday32.take() ? [[SAY.charge, 'ko']] : [], active: true, skill: t.skill, item: t.item, game: 'pg-letter', fair: { n: keys.length, reveal: t.done, twice: easy, onLost: () => onNext(false) } }, res)
  const pick = async (c: string) => {
    if (!q.can(c)) return
    if (c !== ans) { q.wrong(c, t.k === 'word' ? [[c + '!', 'ko']] : t.k === 'en' && !t.first ? [nameLine(firstWord(c)!)] : []); return }
    const hit = q.right(); if (t.k === 'en') noteFirst(t.w, hit); sfx.pop(); setPh('join')
    await Promise.all([(async () => { await sleep(250); await talk(t.done, q.alive, true) })(), sleep(1100)]); if (!q.alive()) return
    if (hit) { setPh('fly'); sfx.whoosh(); await sleep(480); if (!q.alive()) return }
    onNext(hit)
  }
  const word = t.k === 'syl' ? t.syl : t.w, cards = t.k === 'word' || (t.k === 'en' && !t.first)
  return <>
    {t.k === 'syl' && <div className={css.make} data-ph={ph}>
      <span className={css.goalPic}><Pic e={t.e} /></span>
      {t.parts.map((c, k) => <span key={k} className={css.tile} data-kbox="" data-empty={k === t.miss && ph === 'ask' ? '' : undefined}>{k === t.miss && ph === 'ask' ? (q.hint && q.misses >= 2 ? <KGlyph t={c} fill={0.95} /> : <i className={css.q}>?</i>) : <KGlyph t={c} fill={0.95} />}</span>)}
    </div>}
    {t.k === 'en' && t.first && ph === 'ask' && <div className={css.make} data-ph={ph}>
      <span className={css.goalPic}><QPic w={t.w} e={t.e} /></span>
      <span className={css.tile} data-empty="">{q.hint && q.misses >= 2 ? <En t={ans} /> : <i className={css.q}>?</i>}</span>
    </div>}
    {ph !== 'ask' && t.k === 'en' && <span className={css.plate} data-ph={ph} data-eng=""><QPic w={t.w} e={t.e} /><En t={t.w} /></span>}
    {ph !== 'ask' && t.k !== 'en' && <span className={css.plate} data-kbox="" data-ph={ph} data-n={word.length} data-syl={word}>{word.length === 1 ? <KGlyph t={word} /> : word}</span>}
    <div className={css.picks} data-word={cards ? '' : undefined} data-pics={t.k !== 'syl' && t.pics ? '' : undefined} data-n={keys.length} data-shut={q.shut ? '' : undefined} data-gone={ph !== 'ask' ? '' : undefined}>
      {q.mix(keys).map((c) => <Tap key={c} className={css.pick} data-kbox="" data-paced="" data-opt={c} data-ok={c === ans ? '' : undefined} data-hint={q.hint && c === ans ? '' : undefined} aria-label={q.shut ? '카드' : c} onTap={() => void pick(c)}>
        {t.k === 'en' ? <>{t.pics && <QPic {...t.opts.find((o) => o.w === c)!} />}<En t={c} /></> : t.k === 'word' ? <>{t.pics && <Pic e={t.opts.find((o) => o.w === c)!.e} />}<b>{c}</b></> : <KGlyph t={c} fill={0.95} />}
      </Tap>)}
    </div>
    <ListenButton wiggle={q.hint} onTap={() => { if (!q.done && !q.shut) void q.ask(true) }} />
  </>
}
/* 「글자를 모아서 충전하자!」는 하루 한 번 (그릴 때마다 세지 않게) */
const firstToday32 = { v: null as boolean | null, take() { return (this.v ??= firstToday('pg-letter32')) } }
/** 짐 싣기: 방금 모은 낱말이 글자로만 적힌 상자. 지지 않음, 기록 안 함 */
function Load({ list, pics, onPut, onDone }: { pics: boolean; list: ChargeQ[]; onPut: (q: ChargeQ) => void; onDone: () => void }) {
  const on = useRef(true), busy = useRef(true), order = useMemo(() => shuffle(list), []), [boxes, setBoxes] = useState(() => shuffle(list)), [k, setK] = useState(0), [hint, setHint] = useState(false), miss = useRef(0) // eslint-disable-line react-hooks/exhaustive-deps
  const t = order[Math.min(k, order.length - 1)], ask = (press = false) => talk([callOf(t)], () => on.current, press)
  useEffect(() => { on.current = true; return () => { on.current = false } }, [])
  useEffect(() => { busy.current = true; miss.current = 0; setHint(false); const a = setTimeout(() => void withAuto('first', async () => { if (k === 0) void talk([[SAY.load, 'ko']], () => on.current); await ask(); busy.current = false }), 350); return () => clearTimeout(a) }, [k]) // eslint-disable-line react-hooks/exhaustive-deps
  const tap = async (b: ChargeQ) => {
    if (busy.current) return
    busy.current = true
    if (b !== t) { sfx.tong(); if (++miss.current > 1) setHint(true); await talk([callOf(b)], () => on.current, true); await ask(); busy.current = false; return }
    sfx.thunk(); onPut(b); setBoxes((l) => l.filter((x) => x !== b))
    await sleep(700); await hush(0); if (!on.current) return
    if (k + 1 >= order.length) onDone(); else setK(k + 1)
  }
  return <>
    <div className={css.picks} data-word="" data-box="" data-pics={pics ? '' : undefined} data-n={3}>{boxes.map((b) => <Tap key={b.w} className={css.pick} data-opt={b.w} data-ok={b === t ? '' : undefined} data-hint={hint && b === t ? '' : undefined} aria-label={b.w} onTap={() => void tap(b)}>{pics ? <QPic w={b.w} e={b.e} /> : <Pic e="📦" />}{b.k === 'en' ? <En t={b.w} /> : <b>{b.w}</b>}</Tap>)}</div>
    <ListenButton wiggle={hint} onTap={() => { if (!busy.current) void ask(true) }} />
  </>
}
/** 받침 바꾸기 (덤): 눌러 볼 때마다 글자와 그림이 함께 바뀜 (정답 없음, 기록 안 함). 모두 눌러 보면 끝 */
function Swap({ onDone }: { onDone: () => void }) {
  const t = useMemo(makeSwap, []), [cur, setCur] = useState(t.js[0]), [seen, setSeen] = useState<string[]>([]), on = useRef(true), busy = useRef(false)
  const ask = (press = false) => talk([[SAY.swap, 'ko']], () => on.current, press)
  useEffect(() => { on.current = true; const a = setTimeout(() => void withAuto('first', () => talk([[t.js[0][1] + '!', 'ko'], [SAY.swap, 'ko']] as Say[], () => on.current)), 300); return () => { on.current = false; clearTimeout(a) } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const tap = async (j: [string, string, string]) => {
    if (busy.current) return
    busy.current = true; sfx.thunk(); setCur(j); const s = seen.includes(j[0]) ? seen : [...seen, j[0]]; setSeen(s)
    await Promise.all([talk([[j[1] + '!', 'ko']], () => on.current, true), sleep(700)]); if (!on.current) return
    if (s.length < t.js.length) { busy.current = false; return }
    await sleep(300); if (on.current) onDone()
  }
  return <>
    <div className={css.make} data-ph="swap"><span className={css.goalPic} key={cur[1]}><Pic e={cur[2]} /></span><span className={css.tile} data-big="" data-kbox="" data-syl={cur[1]}><KGlyph t={cur[1]} /></span></div>
    <div className={css.picks} data-n={t.js.length}>{[...t.js.slice(1), t.js[0]].map((j) => <Tap key={j[0]} className={css.pick} data-kbox="" data-opt={j[0]} data-free={seen.includes(j[0]) ? undefined : ''} data-seen={seen.includes(j[0]) ? '' : undefined} aria-label={j[0]} onTap={() => void tap(j)}><KGlyph t={j[0]} fill={0.95} /></Tap>)}</div>
    <ListenButton onTap={() => { if (!busy.current) void ask(true) }} />
  </>
}
