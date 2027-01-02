import { enOf } from '../../shared/spell'
import { useMemo, useRef, useState } from 'react'
import { QuizRun, optsOf, type Q } from '../../shared/learn/Quiz'
import { areaStage, easyKo, readsKo, nextItems, withNewCap } from '../../shared/learn/engine'
import { say, sayText, stopVoice } from '../../shared/useVoice'
import { Tap } from '../../shared/Tap'
import { shuffle } from '../../shared/storage'
import { CHAIN, clash, EASY_WORDS, firstSound, nextWords, POND, WORDS, wordOf, wordsByWeek, type Word } from './data'
import { T } from './lines'
import css from './hangul.module.css'

/* 13번 B 한글 마을 — 고르기로 하는 집 3채: 낱말 시장 · 표현말 놀이터 · 말놀이 연못 (공통 고르기 판 QuizRun) */

const talk = async (...ps: (string | [string])[]) => { for (const p of ps) { if (Array.isArray(p)) await say(p[0]); else await sayText(p) } }
const Pic = ({ w, label }: { w: Word; label?: boolean }) => <span className={css.wpic}><span className={css.emo}>{w.e}</span>{label && <b>{w.w}</b>}</span>
/** 낱말 수준 (1단계 = 쉬운 낱말만) — 글자 읽기(readsKo)와는 따로 */
const few = () => areaStage('ko') <= 1
/** 다른 그림의 낱말 k 개 (같은 주제 먼저) */
function others(w: Word, k: number, ok: (x: Word) => boolean = () => true) {
  const pool = (few() ? EASY_WORDS : WORDS).filter((x) => x.w !== w.w && x.e !== w.e && !clash(x.w, w.w) && ok(x))
  const same = few() ? [] : shuffle(pool.filter((x) => x.theme === w.theme)), rest = shuffle(pool.filter((x) => x.theme !== w.theme))
  return [...same, ...rest].slice(0, k)
}
const capPool = (skill: string) => withNewCap('ko', wordsByWeek().filter((w) => !few() || EASY_WORDS.includes(w)).map((w) => ({ skill, item: w.w })))

/* ---------- 1. 낱말 시장: 듣고 그림 고르기 → 글자 카드 짝짓기 → 그림 없이 글자만 보고 고르기 ---------- */
export function Market({ onExit }: { onExit: () => void }) {
  const [n, setN] = useState(0)
  const qs = useMemo(() => {
    const st = readsKo() ? areaStage('ko') : 1 /* 글자를 읽는 문제는 부모가 단계를 올렸을 때만 */
    const kinds = st <= 1 ? ['listen'] : st === 2 ? ['listen', 'card', 'read'] : ['card', 'read']
    const picks = nextItems('ko', 6, { pool: [...capPool('ko.word.picture'), ...(st >= 2 ? capPool('ko.word.whole') : [])], game: 'ht-market' })
    return picks.map((c, i): Q => {
      const w = wordOf(c.item)!
      const kind = c.skill === 'ko.word.picture' ? 'listen' : kinds[i % kinds.length] === 'listen' ? 'read' : kinds[i % kinds.length]
      const opts = optsOf(w, others(w, 3), 3)
      if (kind === 'card') return { skill: 'ko.word.whole', item: w.w, text: true, cols: 2, top: <Pic w={w} />, ask: () => talk(['ht_m_card']),
        opts: optsOf(w, others(w, 3, (x) => x.w.length === w.w.length || x.w[0] !== w.w[0]), 3).map((x) => ({ id: x.w, label: x.w })), ans: w.w, after: () => talk(T.word(w.w)) }
      if (kind === 'read') return { skill: 'ko.word.whole', item: w.w, top: <span className={css.bigWord}>{w.w}</span>, ask: () => talk(['ht_m_read']),
        opts: opts.map((x) => ({ id: x.w, pic: x.e, en: enOf(x.w) })) /* 한글을 읽는 문제라 답 글자는 안 보여 줌 */, ans: w.w, after: () => talk(T.word(w.w)) }
      return { skill: 'ko.word.picture', item: w.w, ask: () => talk(T.find(w.w)), opts: opts.map((x) => ({ id: x.w, pic: x.e, label: x.w })), ans: w.w, after: () => talk(T.word(w.w)) }
    })
  }, [n])
  return <QuizRun key={n} qs={qs} game="ht-market" buddy={{ who: 'rabbit', right: 'cheer' }} scene="market" onExit={onExit} onAgain={() => setN(n + 1)} title={<span className={css.qTitle}>🧺 낱말 시장</span>} />
}

/* ---------- 2. 표현말 놀이터: 흉내말·꾸미는 말·문장을 듣고 그림 고르기 → 그 낱말의 표현 3개 눌러 보기 ---------- */
export function Expr({ onExit }: { onExit: () => void }) {
  const [n, setN] = useState(0)
  const [card, setCard] = useState<Word | null>(null)
  const done = useRef<() => void>(() => undefined)
  const qs = useMemo(() => {
    const picks = nextItems('ko', 4, { pool: [...capPool('ko.onomat'), ...capPool('ko.adj')], game: 'ht-expr' })
    return picks.map((c, i): Q => {
      const w = wordOf(c.item)!
      const kind = (few() ? (['adj', 's', 'adj'] as const) : (['mim', 'adj', 's'] as const))[(i + n) % 3] /* 쉬운 단계: 흉내말만 듣고 찾기는 뺌 — 낱말이 말 속에 들어 있는 것만 */
      const opts = optsOf(w, others(w, 3, (x) => x.mim !== w.mim && x.adj !== w.adj), 3)
      /* 24차: 듣는 말을 한 문장으로 (「폭신폭신! 폭신폭신이랑 어울리는 그림은 뭘까?」) + 그 말을 글자로도 위에 */
      const ask = kind === 'mim' ? () => talk(T.mimAsk(w.mim)) : kind === 'adj' ? () => talk(T.adjFind(w.adj)) : () => talk(T.sAsk(w.s))
      const top = <span className={css.askLine}>{kind === 'mim' ? <><b>{w.mim}</b>{T.rang(w.mim)}<br />어울리는 그림은?</> : kind === 'adj' ? <><b>{w.adj}</b><br />찾아봐!</> : <>“{w.s}”<br />어떤 그림 이야기일까?</>}</span>
      return { skill: kind === 'mim' ? 'ko.onomat' : 'ko.adj', item: w.w, ask, top, cols: 2, opts: opts.map((x) => ({ id: x.w, pic: x.e, label: x.w })), ans: w.w,
        after: () => new Promise<void>((res) => { done.current = res; setCard(w); void talk(T.word(w.w), ['ht_e_more']) }) }
    })
  }, [n])
  return (
    <>
      <QuizRun key={n} qs={qs} game="ht-expr" buddy={{ who: 'bear', right: 'laugh' }} onExit={onExit} onAgain={() => setN(n + 1)} title={<span className={css.qTitle}>🎈 표현말 놀이터</span>} />
      {card && (
        <div className={css.exprCard} role="dialog" aria-label={card.w}>
          <span className={css.exprPic}>{card.e}</span>
          <div className={css.exprRow}>
            <Tap className={css.exprBtn} onTap={() => { stopVoice(); void talk(T.adj(card.adj)) }}><span className={css.exprIco}>🎨</span>{card.adj}</Tap>
            <Tap className={css.exprBtn + ' ' + css.mimBtn} onTap={() => { stopVoice(); void talk(T.mim(card.mim)) }}><span className={css.exprIco}>🔊</span>{card.mim}</Tap>
            <Tap className={css.exprBtn} onTap={() => { stopVoice(); void talk(T.s(card.s)) }}><span className={css.exprIco}>🏃</span>{card.s}</Tap>
          </div>
          <Tap className="big-btn" onTap={() => { setCard(null); done.current() }}>다음 ▶</Tap>
        </div>
      )}
    </>
  )
}

/* ---------- 6. 말놀이 연못: 같은 첫소리 · 수수께끼 · 끝말잇기 · 반대말 ---------- */
export function Pond({ onExit }: { onExit: () => void }) {
  const [n, setN] = useState(0)
  const qs = useMemo(() => {
    const st = areaStage('ko')
    const kinds = st <= 1 ? ['riddle', 'riddle', 'riddle', 'riddle'] : easyKo() ? ['riddle', 'opp', 'riddle', 'same', 'opp'] : st <= 2 ? ['riddle', 'same', 'riddle', 'same', 'opp'] : ['same', 'find', 'chain', 'opp', 'find'] /* 19차 4-3: 낱말 속 글자 찾기 */
    const out: Q[] = []
    const used = new Set<string>()
    for (const k of shuffle(kinds)) {
      if (k === 'find') {
        /* 19차 4-3 낱말 속 글자 찾기: 위 글자가 든 낱말 둘 + 안 든 낱말 둘 → 하나를 고르면 든 낱말을 모두 읽어 줌(「가방! 가지!」) */
        const syls = [...new Set(WORDS.flatMap((x) => [...x.w]))].filter((s) => !used.has('f' + s) && WORDS.filter((y) => y.w.includes(s)).length >= 2)
        const s = shuffle(syls)[0]; used.add('f' + s)
        const yes = shuffle(WORDS.filter((y) => y.w.includes(s))).slice(0, 2)
        const no = shuffle(WORDS.filter((y) => !y.w.includes(s) && !yes.some((z) => z.e === y.e || clash(z.w, y.w)))).slice(0, 2)
        out.push({ skill: 'ko.wordplay', item: 'find:' + s, top: <span className={css.findSyl}>{s}</span>, ask: () => say('ht_p_find'), cols: 2, opts: shuffle([...yes, ...no]).map((x) => ({ id: x.w, pic: x.e, label: x.w })), ans: (id: string) => yes.some((y) => y.w === id),
          after: async () => { for (const y of yes) await talk(T.word(y.w)) } })
      } else if (k === 'riddle') {
        const r = shuffle(POND.riddles).find((x) => !used.has(x.a))!; used.add(r.a)
        const w = wordOf(r.a)!
        out.push({ skill: 'ko.wordplay', item: 'riddle:' + r.a, ask: () => talk(r.q), cols: 2, opts: optsOf(w, others(w, 3), 3).map((x) => ({ id: x.w, pic: x.e, label: x.w })), ans: w.w, after: () => talk(T.word(w.w)) })
      } else if (k === 'same') {
        const w = shuffle(WORDS).find((x) => !used.has(x.w) && WORDS.some((y) => y.w !== x.w && firstSound(y.w) === firstSound(x.w)))!; used.add(w.w)
        const a = shuffle(WORDS.filter((y) => y.w !== w.w && y.e !== w.e && firstSound(y.w) === firstSound(w.w)))[0]
        const opts = optsOf(a, others(w, 6, (x) => firstSound(x.w) !== firstSound(w.w)), 3)
        out.push({ skill: 'ko.wordplay', item: 'same:' + w.w, top: <Pic w={w} label />, ask: () => talk(T.word(w.w), ['ht_p_same']), cols: 2, opts: opts.map((x) => ({ id: x.w, pic: x.e, label: x.w })), ans: a.w, after: () => talk(T.word(a.w)) })
      } else if (k === 'chain') {
        const w = shuffle(CHAIN).find((x) => !used.has(x.w))!; used.add(w.w)
        const a = shuffle(nextWords(w.w))[0]
        const opts = optsOf(a, others(w, 6, (x) => x.w[0] !== w.w.at(-1)), 3)
        out.push({ skill: 'ko.wordplay', item: 'chain:' + w.w, top: <span className={css.wpic}><span className={css.emo}>{w.e}</span><b>{w.w.slice(0, -1)}<em className={css.last}>{w.w.at(-1)}</em></b></span>, ask: () => talk(T.word(w.w), T.chainAsk(w.w)), cols: 2, opts: opts.map((x) => ({ id: x.w, pic: x.e, label: x.w })), ans: (id) => id[0] === w.w.at(-1), after: (id) => talk(T.word(id)) })
      } else {
        const pair = shuffle(POND.opposites).find((p) => !used.has(p[0][0]))!; used.add(pair[0][0])
        const [a, b] = Math.random() < 0.5 ? pair : [pair[1], pair[0]]
        const wrong = shuffle(POND.opposites.filter((p) => p !== pair).flat()).slice(0, 3)
        out.push({ skill: 'ko.wordplay', item: 'opp:' + a[0], top: <span className={css.wpic}><span className={css.emo}>{a[1]}</span><b>{a[0]}</b></span>, ask: () => talk(T.opp(a[0])), read: (o) => T.word(o.label!), cols: 2,
          opts: shuffle([b, ...wrong]).map(([t, e]) => ({ id: t, pic: e, label: t })), ans: b[0], after: () => talk(T.word(b[0])) })
      }
    }
    return out
  }, [n])
  return <QuizRun key={n} qs={qs} game="ht-pond" buddy={{ who: 'chick', right: 'cheer' }} scene="river" onExit={onExit} onAgain={() => setN(n + 1)} title={<span className={css.qTitle}>🐸 말놀이 연못</span>} />
}
