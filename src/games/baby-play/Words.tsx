import { useEffect, useMemo, useRef, useState } from 'react'
import type { Q } from '../../shared/learn/Quiz'
import { areaStage, learnState, nextItems, recordAnswer, type Cand } from '../../shared/learn/engine'
import { say, sayText, stopVoice, prefetchSay } from '../../shared/useVoice'
import { sfx } from '../../shared/sfx'
import { shuffle, sleep, todayKey } from '../../shared/storage'
import { noteTodayWord } from './todayTwo'
import { useAlive } from '../../shared/useAlive'
import { useComplete } from '../../shared/useComplete'
import { useSettings } from '../../shared/settings'
import { Pic } from '../../shared/art/Pic'
import { Tap } from '../../shared/Tap'
import { Actor, type ActorHandle } from '../../shared/actor/Actor'
import { aspectOf, type Who } from '../../shared/actor/moves'
import { actorSay } from '../../shared/actor/react'
import { SceneBg } from '../../shared/SceneBg'
import { BabyStage } from '../../shared/baby/BabyStage'
import { useIdle } from '../../shared/baby/useIdle'
import { Round, type PlayProps } from './Round'
import { BWORDS, bword, DOES, enSay, KNOWN, MIM, mimWord, T, TAKERS, THINGS, WHOS } from './data'
import css from './play.module.css'

/* 17차 D-2 아기 말놀이 4개 — 글자를 읽거나 고르게 하지 않음 (낱말 글자는 그림 아래 작게) */
const other = <X,>(l: readonly X[], not: X) => shuffle(l.filter((x) => x !== not))[0]

/** 오늘 낼 낱말: 아는 낱말 모두 + 새 낱말은 하루 2개까지 */
export function todayWords(now = new Date()): string[] {
  const items = learnState.get().items, day = todayKey(now)
  const met = BWORDS.filter((x) => items['ko:' + x.w])
  const fresh = met.filter((x) => items['ko:' + x.w].first === day && !KNOWN.includes(x.w)).length
  const old = BWORDS.filter((x) => KNOWN.includes(x.w) || items['ko:' + x.w]).map((x) => x.w)
  return [...old, ...BWORDS.map((x) => x.w).filter((w) => !old.includes(w)).slice(0, Math.max(0, 2 - fresh))]
}

/* ---------- 어디 있지? ---------- */
export function Find({ onExit, onDone }: PlayProps) {
  const alive = useAlive()
  const en = useSettings().babyEn !== false
  const [show, setShow] = useState<string | null>(null)
  const tapped = useRef<() => void>(() => {})
  /** 맞힌 낱말을 크게: 「사과!」 → 3초 기다림(따라 말해도, 안 해도) → 「빨간 사과!」. 그림을 누르면 영어로 한 번 */
  const reveal = async (w: string) => {
    setShow(w); noteTodayWord(w)
    await sayText(T.word(w)); if (!alive()) return
    const hit = await Promise.race([new Promise<boolean>((r) => { tapped.current = () => r(true) }), sleep(3000).then(() => false)])
    if (!alive()) return
    if (hit && en) await say('__en__', { text: enSay(bword(w).en), lang: 'en-US' })
    if (!alive()) return
    await sayText(T.adj(w))
    /* 19차 4-4 꾸미는 말 늘리기: 한 번 더 누르면 「사과 먹어!」 (세 번까지) */
    if (alive() && T.verb(w)) {
      const hit2 = await Promise.race([new Promise<boolean>((r) => { tapped.current = () => r(true) }), sleep(3000).then(() => false)])
      if (alive() && hit2) await sayText(T.verb(w))
    }
    if (alive()) setShow(null)
  }
  return (
    <>
      <Round onExit={onExit} onDone={onDone} game="bw-find" make={() => {
        const pool: Cand[] = todayWords().map((item) => ({ skill: 'ko.baby.word', item }))
        const n = areaStage('ko') >= 1 ? 2 : 1
        return nextItems('ko', 3, { pool, game: 'bw-find' }).map(({ item }): Q => {
          const me = bword(item)
          const far = shuffle(BWORDS.filter((x) => x.theme !== me.theme && pool.some((p) => p.item === x.w))).slice(0, n)
          return { skill: 'ko.baby.word', item, ask: () => sayText(T.find(item)), ans: item, cols: n + 1, opts: shuffle([me, ...far]).map((x) => ({ id: x.w, label: x.w, pic: <Pic e={x.e} /> })), after: () => reveal(item) }
        })
      }} />
      {show && (
        <Tap className={css.reveal} aria-label={show} data-reveal="" onTap={() => { sfx.pop(); tapped.current() }}>
          <SceneBg scene="market" />
          <Pic e={bword(show).e} className={css.bigPic} /><span className={css.bigWord}>{show}</span>
        </Tap>
      )}
    </>
  )
}

/* ---------- 흉내말 톡톡 (맞고 틀림 없음) ---------- */
const MIM_WHO: Record<string, Who> = { 토끼: 'rabbit', 병아리: 'chick' }
export function Mim({ onExit, onDone }: PlayProps) {
  const alive = useAlive()
  const complete = useComplete()
  const [k, setK] = useState(0)
  const [page, setPage] = useState(0)
  const pairs = useMemo(() => { const l = shuffle(MIM); return [0, 1, 2].map((i) => l.slice(i * 2, i * 2 + 2)) }, [k])
  const [seen, setSeen] = useState<string[]>([])
  const [mv, setMv] = useState<Record<string, number>>({})
  const acts = useRef<Record<string, ActorHandle | null>>({})
  const fin = page >= 3
  const pair = pairs[Math.min(2, page)]
  useEffect(() => { if (!fin) prefetchSay(() => pair.forEach(([w]) => sayText(mimWord(w).mim + '!'))) }, [page, k]) // eslint-disable-line react-hooks/exhaustive-deps
  const hint = useIdle(() => {}, [page, seen.length, k])
  const tap = (w: string) => {
    setMv((m) => ({ ...m, [w]: (m[w] ?? 0) + 1 }))
    void acts.current[w]?.play('cheer')
    stopVoice(); void sayText(mimWord(w).mim + '!')
    setSeen((s) => (s.includes(w) ? s : [...s, w]))
  }
  const next = () => {
    sfx.pop(); setSeen([]); setMv({})
    if (page === 2) { complete({ type: 'confetti', big: true, sound: 'clap', say: () => { if (alive()) void say('lq_done') } }); onDone?.([]) }
    setPage(page + 1)
  }
  if (fin) return <Round.End onAgain={() => { setPage(0); setK(k + 1) }} onExit={onExit} />
  const all = seen.length >= pair.length
  return (
    <BabyStage scene="river" stage={
      <div className={css.mims}>
        {pair.map(([w, m]) => (
          <Tap key={w} className={css.mim} aria-label={w} data-mim="" data-hint={hint > 0 && !seen.includes(w) ? '' : undefined} onTap={() => tap(w)}>
            <span key={mv[w] ?? 0} className={css.mimPic + (mv[w] ? ' ' + css['m_' + m] : '')}>
              {MIM_WHO[w] ? <Actor ref={(h) => { acts.current[w] = h }} who={MIM_WHO[w]} onTap="none" style={{ height: '100%', aspectRatio: String(aspectOf(MIM_WHO[w])) }} /> : <Pic e={mimWord(w).e} />}
            </span>
            <span className={css.small}>{w}</span>
          </Tap>
        ))}
      </div>
    }>
      <Tap className={css.go + (all ? ' ' + css.goOn : '')} aria-label="다음" data-next="" onTap={next}><Pic e="➡️" /></Tap>
    </BabyStage>
  )
}

/* ---------- 둘이 붙어요: 누구 + 무엇 한다 ---------- */
export function Two({ onExit, onDone }: PlayProps) {
  const alive = useAlive()
  const complete = useComplete()
  const [k, setK] = useState(0)
  const [i, setI] = useState(0)
  const rounds = useMemo(() => { const w = shuffle(WHOS), d = shuffle(DOES); return [0, 1, 2].map((n) => ({ whos: [w[n], w[(n + 1) % w.length]], does: [d[n], d[(n + 2) % d.length]] })) }, [k])
  const [who, setWho] = useState<(typeof WHOS)[number] | null>(null)
  const [doing, setDoing] = useState<(typeof DOES)[number] | null>(null)
  const act = useRef<ActorHandle>(null)
  const slow = useRef(false)
  const fin = i >= 3
  const r = rounds[Math.min(2, i)]
  const ask = () => sayText(who ? T.does : T.who)
  useEffect(() => { if (!fin && !doing) { const t = setTimeout(() => void ask(), 350); return () => clearTimeout(t) } }, [i, who, k]) // eslint-disable-line react-hooks/exhaustive-deps
  const hint = useIdle((n) => { if (n === 1) void ask(); else slow.current = true }, [i, !!who, k], !fin && !doing)
  const pickWho = (w: (typeof WHOS)[number]) => { sfx.ding(); setWho(w); stopVoice(); void sayText(T.word(w.w)) }
  const pickDo = async (d: (typeof DOES)[number]) => {
    if (doing || !who) return
    setDoing(d); sfx.ding(); stopVoice()
    if (d.sleep) act.current?.setRest('sleep')
    void act.current?.play(d.act).then(() => { if (d.act === 'cheer' && alive()) void act.current?.play('cheer') })
    await sayText(T.two(who.w, d.w)); if (!alive()) return
    await sleep(900); if (!alive()) return
    await sayText(T.two(who.w, d.w)); if (!alive()) return /* 두 낱말을 한 번 더 들려줌 */
    /* 19차 4-4 형 따라 하기: 「따라 해 볼까?」 하고 3초 기다림 — 녹음·판단 없음 */
    await sayText(T.follow); if (!alive()) return
    await sleep(3000); if (!alive()) return
    recordAnswer({ skill: 'ko.baby.two', item: who.w + ' ' + d.w, firstTry: !slow.current, game: 'bw-two' })
    slow.current = false
    complete({ type: 'sparkle', big: false, sound: false })
    await sleep(700); if (!alive()) return
    act.current?.setRest('basic'); setWho(null); setDoing(null); setI(i + 1)
    if (i === 2) { complete({ type: 'confetti', big: true, sound: 'clap', say: () => say('lq_done') }); onDone?.([]) }
  }
  if (fin) return <Round.End onAgain={() => { setI(0); setK(k + 1) }} onExit={onExit} />
  return (
    <BabyStage scene="field" onListen={() => void ask()} wiggle={hint === 1} stage={
      <div className={css.twoStage}>
        {who ? <Actor ref={act} key={who.who} who={who.who} play="wave" style={{ height: 'min(100%, 46vh)', aspectRatio: String(aspectOf(who.who)) }} /> : <span className={css.shade}><Pic e="❓" /></span>}
        {doing?.prop && <Pic e={doing.prop} className={css.prop} />}
        {doing?.sleep && <Pic e="🌙" className={css.moon} />}
      </div>
    }>
      {!doing && !who && r.whos.map((w, n) => <Tap key={w.w} className={css.card} aria-label={w.w} data-opt="" data-hear="" onTap={() => pickWho(w)}><Actor who={w.who} onTap="none" still noShadow className={css.cardAct} style={{ aspectRatio: String(aspectOf(w.who)) }} /><span className={css.small}>{w.w}</span>{hint === 2 && n === 0 && <Pic e="👆" className={css.finger} />}</Tap>)}
      {!doing && who && r.does.map((d, n) => <Tap key={d.w} className={css.card} aria-label={d.w} data-opt="" data-hear="" onTap={() => void pickDo(d)}><Pic e={d.e} className={css.cardPic} /><span className={css.small}>{d.w}</span>{hint === 2 && n === 0 && <Pic e="👆" className={css.finger} />}</Tap>)}
    </BabyStage>
  )
}

/* ---------- 심부름: 「컵 주세요!」 → 익숙해지면 「컵을 곰한테 주세요!」 ---------- */
export function Errand({ onExit, onDone }: PlayProps) {
  const rec = learnState.get().skills['ko.baby.todo']
  const two = areaStage('ko') >= 1 || (!!rec && rec.recent.length >= 6 && rec.recent.slice(-6).filter(Boolean).length >= 5)
  const thanks = (who: Who) => async () => { await actorSay(null, who, { text: '고마워!' }) }
  return <Round onExit={onExit} onDone={onDone} game="bw-todo" buddy={two ? undefined : { who: 'bear', right: 'laugh', wrong: 'tilt' }} make={() => shuffle(THINGS).slice(0, 3).flatMap((t, i): Q[] => {
    const to = TAKERS[i % 2]
    const opts = shuffle([t, other(THINGS, t)]).map((w) => ({ id: w, label: w, pic: <Pic e={bword(w).e} /> }))
    if (!two) return [{ skill: 'ko.baby.todo', item: t, ask: () => sayText(T.give(t)), opts, ans: t, after: thanks('bear') }]
    const ask = () => sayText(T.giveTo(t, to.w))
    return [
      { skill: 'ko.baby.todo', item: t, ask, opts, ans: t, noRecord: true, after: () => sayText(T.word(t)) },
      { skill: 'ko.baby.todo', item: t + '→' + to.w, top: <Pic e={bword(t).e} style={{ width: 170, height: 170 }} />, ask, ans: to.w, after: thanks(to.who),
        opts: TAKERS.map((k) => ({ id: k.w, label: k.w, pic: <Actor who={k.who} onTap="none" still noShadow className={css.cardAct} style={{ aspectRatio: String(aspectOf(k.who)) }} /> })) },
    ]
  })} />
}
