import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimalPal, PalPic } from '../../shared/art/characters/animalpals/AnimalPal'
import { BotPic } from '../../shared/art/characters/snackbots/SnackBot'
import { ListenButton } from '../../shared/ListenButton'
import type { Result } from '../../shared/learn/Quiz'
import { areaStage, recordAnswer } from '../../shared/learn/engine'
import { hearWord } from '../../shared/heardWords'
import { BigWord, useBigWord } from '../../shared/BigWord'
import { Tap } from '../../shared/Tap'
import { sfx } from '../../shared/sfx'
import { firstToday } from '../../shared/onceToday'
import { Hidden, SceneCard } from './Hidden'
import { countQ, makeHide, nameOf } from './hideRules'
import { isIn, SAY, spot, SPOTS, type Cover, type Say } from './lines'
import { Done, hush, sleep, talk, useFinish, useQuiz, useSkip } from './kit'
import css from './playground.module.css'

/* effects-ok-file: 축하는 kit.tsx useFinish 의 useComplete 한 번 */
/* 28번 4장: 꼭꼭 숨어라 — 1 이름 듣고 찾기 · 2 말한 곳 누르기(동물 안 보임) · 3·4 문장 듣고 장면 고르기, 세 마리 뒤 수 질문 한 번 */
export function Hide({ onExit, stage, num }: { onExit: () => void; stage?: number; num?: number }) { const [n, setN] = useState(0); return <Round key={n} stage={stage} num={num} onExit={onExit} onAgain={() => setN(n + 1)} /> }
export default Hide
const KO = ['', '하나!', '둘!', '셋!', '넷!', '다섯!']
function Round({ onExit, onAgain, stage: fixed, num }: { onExit: () => void; onAgain: () => void; stage?: number; num?: number }) {
  const stage = useMemo(() => fixed ?? areaStage('en'), []), list = useMemo(() => makeHide(stage), []), count = useMemo(() => countQ(num ?? fixed ?? areaStage('num')), []) // eslint-disable-line react-hooks/exhaustive-deps
  const res = useRef<Result[]>([]), { fin, finish } = useFinish(res), skip = useSkip(), { word, show } = useBigWord()
  const [step, setStep] = useState<'hi' | 'find' | 'count' | 'all'>('hi'), [i, setI] = useState(0), [peek, setPeek] = useState<Cover | null>(null), [out, setOut] = useState<string | null>(null), [got, setGot] = useState<string[]>([])
  const f = list[i], scenes = stage >= 3
  const q = useQuiz({ id: 'h' + i, ask: f.say, help: f.help, lead: i === 0 && firstToday28.take() ? [[SAY.listen, 'ko']] : [], active: step === 'find', skill: i < 3 || scenes ? f.skill : '', item: f.item, game: 'pg-hide' }, res)
  useEffect(() => { let on = true; void (async () => { await sleep(300); void talk([[SAY.hide, 'ko']], () => on); await sleep(1700); await hush(100); if (on) setStep('find') })(); return () => { on = false } }, [])
  const after = async () => {
    const go = skip.arm(), n = i + 1
    setGot((g) => [...g, f.id])
    const first: Say[] = scenes ? f.say : [nameOf(f.id)]
    const said = talk(first, q.alive, true); show(scenes ? first[0][0].replace('|', ' ') : first[0][0], said); hearWord(f.id)
    await Promise.race([go, Promise.all([said, sleep(1300)]).then(() => sleep(250))])
    if (!q.alive()) return
    setOut(null)
    if (n === 3) { setStep('count'); return }
    if (n >= list.length) { setStep('all'); void talk([[SAY.all, 'ko']], q.alive, true); await sleep(1200); await hush(300); if (q.alive()) finish() } else setI(n)
  }
  const tap = (at: Cover) => {
    const who = list.find((x) => x.at === at)!
    if (!q.can(at) || got.includes(who.id)) return
    if (at !== f.at) { setPeek(at); setTimeout(() => setPeek((p) => (p === at ? null : p)), 1300); q.wrong(at, stage === 2 ? [[spot(at).en, 'en']] : [nameOf(who.id)]); show(stage === 2 ? spot(at).en : nameOf(who.id)[0]); return }
    q.right(); sfx.boing(); setOut(f.id); void after()
  }
  const card = (k: number) => {
    if (!q.can('c' + k)) return
    if (k !== f.ok) { q.wrong('c' + k, [[isIn(f.id, f.cards![k]), 'en']]); return }
    q.right(); sfx.boing(); void after()
  }
  if (fin) return <Done onAgain={onAgain} onExit={onExit} />
  return (
    <div className={css.room} data-pg="hide" data-step={step} data-i={i} data-right={q.done ? '' : undefined} data-target={f.at} onPointerDown={skip.press}>
      <div className={css.grass} />
      <div className={css.slots} data-big={step === 'count' ? '' : undefined}>{list.map((_, k) => <span key={k} data-full={got[k] ? '' : undefined}>{got[k] && <PalPic id={got[k]} />}</span>)}</div>
      {step === 'hi' && <div className={css.hi}><BotPic id="berry" face="joy" /><div className={css.hiPals}>{list.map((x) => <PalPic key={x.id} id={x.id} motion="cheer" face="joy" />)}</div></div>}
      {(step === 'find' || step === 'all') && (scenes ? step === 'find' && <div className={css.cards} data-two={stage >= 4 ? '' : undefined}>{f.cards!.map((w, k) => <Tap key={i + '-' + k} className={css.card} data-paced="" data-opt={k} data-ok={k === f.ok ? '' : undefined} data-off={q.off.has('c' + k) ? '' : undefined} data-hint={q.hint && k === f.ok ? '' : undefined} data-yes={q.done && k === f.ok ? '' : undefined} aria-label={f.id + ' ' + (k + 1)} onTap={() => card(k)}><SceneCard id={f.id} w={w} /></Tap>)}</div>
        : <div className={css.spots}>{SPOTS.map((s) => { const x = list.find((y) => y.at === s.id)!, gone = got.includes(x.id); return (
          <Tap key={s.id} className={css.spot} data-paced="" data-opt={s.id} data-who={x.id} data-ok={s.id === f.at ? '' : undefined} data-gone={gone ? '' : undefined} data-off={q.off.has(s.id) ? '' : undefined} data-hint={q.hint && s.id === f.at ? '' : undefined} aria-label={s.ko.replace('!', '')} onTap={() => tap(s.id)}>
            <Hidden id={x.id} at={s.id} out={peek === s.id} empty={gone || out === x.id || (stage === 2 && peek !== s.id)} />
            {out === x.id && <span className={css.popOut}><AnimalPal id={x.id} motion="cheer" face="joy" /></span>}
          </Tap>) })}</div>)}
      {step === 'all' && <div className={css.hi}><div className={css.hiPals}>{list.map((x) => <PalPic key={x.id} id={x.id} motion="cheer" face="joy" t={0.4} />)}</div></div>}
      {step === 'count' && <CountStep c={count} res={res} onDone={() => { setStep('find'); setI(3) }} />}
      <BigWord word={word} />
      {step === 'find' && <ListenButton wiggle={q.hint} onTap={() => { if (!q.done) void q.ask(true) }} />}
    </div>
  )
}
/* 「잘 듣고 찾아봐!」는 하루 한 번 (그릴 때마다 세지 않게) */
const firstToday28 = { v: null as boolean | null, take() { return (this.v ??= firstToday('pg-hide')) } }
function CountStep({ c, res, onDone }: { c: ReturnType<typeof countQ>; res: { current: Result[] }; onDone: () => void }) {
  const text = c.ask === 'left' ? SAY.left : SAY.found
  const q = useQuiz({ id: 'count', ask: [[text, 'ko']], help: [[text, 'ko']], active: true, skill: '', item: c.item, game: 'pg-hide' })
  const t0 = useRef(performance.now())
  const tap = async (n: number) => {
    if (!q.can(String(n))) return
    if (n !== c.ans) { q.wrong(String(n), [[KO[n], 'ko']]); return }
    /* 수 문제는 우리말이 본디 말이라 도움말을 들어도 첫 시도로 셈 */
    const firstTry = q.misses === 0; recordAnswer({ skill: c.skill, item: c.item, firstTry, game: 'pg-hide', quick: performance.now() - t0.current < 1000 }); res.current.push({ skill: c.skill, item: c.item, firstTry })
    q.right(false); sfx.boing()
    await Promise.all([talk([[KO[n], 'ko']], q.alive, true), sleep(c.show ? 2000 : 900)]); if (q.alive()) onDone()
  }
  return <div className={css.count} data-count="">
    <p className={css.countAsk}>{q.done && c.show ? <b className={css.sum}>{c.show}</b> : c.ask === 'left' ? '몇 마리 남았지?' : '몇 마리 찾았지?'}</p>
    <div className={css.nums}>{c.opts.map((n) => <Tap key={n} className={css.num} data-paced="" data-opt={n} data-ok={n === c.ans ? '' : undefined} data-off={q.off.has(String(n)) ? '' : undefined} data-hint={q.hint && n === c.ans ? '' : undefined} data-yes={q.done && n === c.ans ? '' : undefined} onTap={() => void tap(n)}>{n}</Tap>)}</div>
    <ListenButton wiggle={q.hint} onTap={() => { if (!q.done) void q.ask(true) }} />
  </div>
}
