import { useMemo, useState } from 'react'
import { QuizRun, type Q } from '../../shared/learn/Quiz'
import { say, sayText } from '../../shared/useVoice'
import { createStore, shuffle } from '../../shared/storage'
import { easyEn, easyKo } from '../../shared/learn/engine'
import { Tap } from '../../shared/Tap'
import { Pic } from '../../shared/art/Pic'
import { ListenButton } from '../../shared/ListenButton'
import { enWord, ITEMS, P, spell, TAKERS4, type Item, type PlusGame } from './plusData'
import { dunURL, friendURL } from '../../shared/art/clay'
import css from './numthink.module.css'

/* 18차 4번: 동생 방 놀이의 형 버전 — 단계 고르기(그림 / 한글 / 영어) → 4개 보기(2×2) 한 판 6문제.
   한 단계를 처음에 5개 이상 맞히면 다음 단계에 반짝(모든 단계는 늘 열려 있음). 기록은 QuizRun 이 recordAnswer 로 */
const plusStore = createStore<{ version: 1; best: Partial<Record<PlusGame, number>> }>('plusLevels', { version: 1, best: {} })
const NAME: Record<PlusGame, string> = { color: '🧺 색깔 바구니', shape: '🔺 모양 쏙', same: '🧦 똑같은 것', errand: '🛍️ 심부름' }
const SKILL: Record<PlusGame, string[]> = {
  color: ['think.same', 'ko.word.whole', 'en.word.listen'], shape: ['think.same', 'ko.word.whole', 'en.word.listen'],
  same: ['think.same', 'ko.word.picture', 'en.word.listen'], errand: ['ko.word.picture', 'ko.word.whole', 'en.word.listen'],
}
const ask = (g: PlusGame, it: Item, s: number, to = '') => (g === 'errand' ? P.errand(it, s, to) : P[g](it, s))

function makeQs(g: PlusGame, s: number): Q[] {
  const pool = ITEMS[g]
  return shuffle(pool).slice(0, 6).map((it, i): Q => {
    const others = shuffle(pool.filter((x) => x !== it)).slice(0, 3)
    const opts = shuffle([it, ...others])
    const to = TAKERS4[i % TAKERS4.length].w
    const text = ask(g, it, s, to)
    const speak = () => (s === 3 ? say('__text__', { text, lang: 'en-US' }) : sayText(text))
    const top = g === 'color' ? <span className={css.plusTop}><Pic e={it.e} /></span>
      : g === 'shape' ? <span className={css.plusTop + (it.id === 'triangle' ? ' ' + css.triBig : '')}><Pic e={it.e} /></span>
      : g === 'same' ? <span className={css.plusTop}><Pic e={it.e} /></span>
      : <span className={css.plusTop}>{s === 1 ? <img src={TAKERS4[i % 4].who === 'dundun' ? dunURL('wave') : friendURL(TAKERS4[i % 4].who as 'bear', 'talk')} alt={to} /> : s === 2 ? <b className={css.plusWord}>{it.ko}</b> : <b className={css.plusWord}>🔊</b>}</span>
    const optPic = (x: Item) => {
      if (s === 2) return { id: x.id, label: x.ko }
      if (s === 3) return { id: x.id, label: x.en }
      if (g === 'color') return { id: x.id, word: x.ko, en: x.en, pic: <span className={css.plusBasket} style={{ ['--bc' as string]: { red: '#ff9d95', yellow: '#ffd95c', blue: '#8fc4ff', green: '#93d68a' }[x.id], ['--ball' as string]: { red: '#f0524a', yellow: '#f7c31c', blue: '#3d8fe0', green: '#3fae4a' }[x.id] }}><i className={css.plusBall} aria-hidden="true" /><Pic e="🧺" /><Pic e={x.mark!} className={css.plusMark} /></span> }
      if (g === 'shape') return { id: x.id, word: x.ko, en: x.en, pic: <span className={css.plusHole + (x.id === 'triangle' ? ' ' + css.triBig : '')}><Pic e={x.e} /></span> }
      return { id: x.id, word: x.ko, en: x.en, pic: <Pic e={x.e} /> }
    }
    return {
      skill: SKILL[g][s - 1], item: `plus-${g}${s}:${it.id}`, cols: 2, text: s > 1,
      top: s === 3 && g !== 'errand' ? <span className={css.plusTop + (it.id === 'triangle' ? ' ' + css.triBig : '')}><Pic e={it.e} /></span> : top,
      ask: speak, opts: opts.map(optPic), ans: it.id,
      hint: s === 3 ? () => say('__text__', { text: enWord(it.en), lang: 'en-US' }) : undefined,
      after: () => (s === 3 ? say('__text__', { text: spell(it.en), lang: 'en-US' }) : sayText(P.right(it))),
    }
  })
}

export function PlusPlay({ game, onExit }: { game: PlusGame; onExit: () => void }) {
  const [stage, setStage] = useState<number | null>(easyKo() ? 1 : null) /* 쉬운 단계는 그림 놀이 하나라 고르기 없이 바로 */
  const [k, setK] = useState(0)
  const best = plusStore.get().best[game] ?? 0
  const qs = useMemo(() => (stage ? makeQs(game, stage) : []), [game, stage, k])
  if (!stage) return (
    <div className={css.maker}>
      <div className={css.planHead}><span className={css.qTitle}>{NAME[game]}</span><ListenButton onTap={() => void sayText(P.pick)} /></div>
      <div className={css.stagePick}>
        {P.stage.slice(0, easyKo() ? 1 : easyEn() ? 2 : 3).map((name, i) => (
          <Tap key={i} className={css.stageBtn + (i === Math.min(2, best) ? ' ' + css.stageNext : '')} onTap={() => { void sayText(name); setStage(i + 1) }}>
            <span className={css.stageIco}>{i === 0 ? <Pic e={ITEMS[game][0].e} /> : i === 1 ? '가' : 'A'}</span><b>{i + 1}단계</b><span>{name}</span>
          </Tap>
        ))}
      </div>
    </div>
  )
  return <QuizRun key={k} qs={qs} game={'plus-' + game + stage} title={<span className={css.qTitle}>{NAME[game]} · {stage}단계</span>} onExit={onExit} onAgain={() => setK(k + 1)}
    onDone={(r) => { const good = r.filter((x) => x.firstTry).length; if (good >= 5 && stage > (plusStore.get().best[game] ?? 0)) plusStore.set((x) => ({ ...x, best: { ...x.best, [game]: stage } })) }} />
}
/* effects-ok-file: onDone 은 단계 기록만 — 축하는 QuizRun(공통 완료 훅)이 함 */
