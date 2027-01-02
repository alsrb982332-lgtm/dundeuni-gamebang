/* 19차 4-3 새 놀이 두 가지 (형 방 수·생각 놀이터)
   🪨 숫자 징검다리 — 강에 숫자 돌이 차례로 놓여 있고 한 칸이 빔. 빈 돌의 숫자를 고르면 돌이 채워지고 공룡이 폴짝폴짝 건넘.
      단계 1~2 = 1~10 (num.read10), 3~4 = 11~30 (num.to30), 가끔 10·20·30 (열씩 뛰기). 틀리면 물이 찰랑
   🍓 하나씩 나눠 주기 — 친구 수를 보고 간식이 꼭 그만큼 담긴 접시를 그림으로 고름 (1단계 num.match, 2단계부터 num.compare) */
import { useMemo, useState } from 'react'
import { QuizRun, type Q } from '../../shared/learn/Quiz'
import { areaStage } from '../../shared/learn/engine'
import { say, sayText } from '../../shared/useVoice'
import { shuffle } from '../../shared/storage'
import { Pic } from '../../shared/art/Pic'
import { sfx } from '../../shared/sfx'
import { dinoURL, dunURL, friendURL } from '../../shared/art/clay'
import { T } from './lines'
import css from './numthink.module.css'

const rnd = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1))
const back = () => window.dispatchEvent(new CustomEvent('nt:back'))
function near4(ans: number, lo: number, hi: number, step = 1) {
  const c = [ans - step, ans + step, ans - 2 * step, ans + 2 * step, ans - 3 * step, ans + 3 * step].filter((x) => x >= lo && x <= hi)
  return shuffle([ans, ...c.slice(0, 3)])
}

/* ---------- 숫자 징검다리 ---------- */
function River({ seq, gap, k }: { seq: number[]; gap: number; k: number }) {
  return (
    <span className={css.rvRiver} key={k}>
      <img className={css.rvDino} src={dinoURL(71)} alt="" />
      {seq.map((n, j) => <span key={j} className={css.stone + (j === gap ? ' ' + css.stoneGap : '')}>{j === gap ? '?' : n}</span>)}
      <span className={css.rvBank} aria-hidden="true" />
    </span>
  )
}
export function Stones() {
  const [k, setK] = useState(0)
  const qs = useMemo((): Q[] => {
    const st = areaStage('num')
    return Array.from({ length: 6 }, (_, i): Q => {
      const tens = st >= 3 && i === 5
      const step = tens ? 10 : 1
      const lo = tens ? 10 : st >= 3 ? rnd(9, 26) : rnd(1, 6)
      const seq = Array.from({ length: 5 }, (_, j) => lo + j * step)
      const gap = i < 2 ? 4 : rnd(1, 4) /* 처음 두 문제는 「다음 돌」, 그다음은 가운데 빈 돌 */
      const ans = seq[gap]
      return {
        skill: ans > 10 ? 'num.to30' : 'num.read10', item: 'stone' + seq.join('.') + ':' + gap,
        top: <River seq={seq} gap={gap} k={i} />,
        ask: () => say(gap === 4 ? 'nt_stone_next' : 'nt_stone_gap'),
        opts: near4(ans, 1, 40, step).map((x) => ({ id: String(x), pic: <span className={css.numeral}>{x}</span> })), ans: String(ans), cols: 2,
        after: () => { document.querySelector('.' + css.rvRiver)?.classList.add(css.rvGo); sfx.pop(); return sayText(T.n(ans)) },
      }
    })
  }, [k])
  return <QuizRun key={k} qs={qs} game="nt-stones" scene="river" buddy={{ who: 'rabbit', right: 'cheer' }} onExit={back} onAgain={() => setK(k + 1)} title={<span className={css.qTitle}>🪨 숫자 징검다리</span>} />
}

/* ---------- 하나씩 나눠 주기 ---------- */
const PALS = [() => dunURL('stand'), () => friendURL('bear'), () => friendURL('rabbit'), () => friendURL('chick'), () => friendURL('monster')]
/** 2027-01-02 부모 요청: 「남아요·모자라요」 글자 고르기는 아직 못 읽음 → 친구 수만큼 담긴 접시를 그림으로 고름. 맞히면 한 개씩 친구 접시로 */
const FOODS = ['🍓', '🍪', '🍎', '🍌']
function ShareTop({ f, e }: { f: number; e: string }) {
  const pals = useMemo(() => shuffle(PALS).slice(0, f), [f])
  return (
    <span className={css.share} aria-label={`친구 ${f}명`}>
      <span className={css.palRow}>{pals.map((p, j) => <span key={j} className={css.pal}><img src={p()} alt="" /><span className={css.palPlate}><span className={css.gift} style={{ animationDelay: j * 0.25 + 's' }}><Pic e={e} /></span></span></span>)}</span>
    </span>
  )
}
export function Share() {
  const [k, setK] = useState(0)
  const qs = useMemo((): Q[] => {
    const st = areaStage('num'), foods = shuffle(FOODS)
    const fs = st <= 1 ? [2, ...shuffle([3, 4, 2, 3])] : [3, ...shuffle([4, 5, 2, 4])]
    return fs.map((f, i): Q => {
      const e = foods[i % foods.length]
      return {
        skill: st <= 1 ? 'num.match' : 'num.compare', item: 'plate' + f, cols: 4, hero: null, row: true,
        top: <ShareTop key={i} f={f} e={e} />,
        ask: () => say('nt_share_ask'), hint: () => say('nt_share_hint'),
        opts: near4(f, 1, st <= 1 ? 4 : 6).map((n) => ({ id: String(n), pic: <span className={css.dish} data-n={n}>{Array.from({ length: n }, (_, j) => <Pic key={j} e={e} />)}</span> })),
        ans: String(f), after: async () => { await sayText(T.n(f)); await say('nt_share_even') },
      }
    })
  }, [k])
  return <QuizRun key={k} qs={qs} game="nt-share" scene="field" onExit={back} onAgain={() => setK(k + 1)} title={<span className={css.qTitle}>🍓 하나씩 나눠 주기</span>} />
}
