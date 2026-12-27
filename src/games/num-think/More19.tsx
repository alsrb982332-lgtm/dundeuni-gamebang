/* 19차 4-3 새 놀이 두 가지 (형 방 수·생각 놀이터)
   🪨 숫자 징검다리 — 강에 숫자 돌이 차례로 놓여 있고 한 칸이 빔. 빈 돌의 숫자를 고르면 돌이 채워지고 공룡이 폴짝폴짝 건넘.
      단계 1~2 = 1~10 (num.read10), 3~4 = 11~30 (num.to30), 가끔 10·20·30 (열씩 뛰기). 틀리면 물이 찰랑
   🍓 하나씩 나눠 주기 — 친구들에게 딸기를 하나씩 놓아 주고(누르면 다음 친구 접시로 쏙 → num.match), 다 놓으면
      「딸기가 남았어? 모자라? 딱 맞아?」(num.compare). 구몬·엘리하이의 「하나씩 짝짓기 → 많고 적음」 순서만 따옴 */
import { useEffect, useMemo, useState } from 'react'
import { QuizRun, type Q } from '../../shared/learn/Quiz'
import { areaStage, recordAnswer } from '../../shared/learn/engine'
import { say, sayText } from '../../shared/useVoice'
import { shuffle } from '../../shared/storage'
import { Tap } from '../../shared/Tap'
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
  return <QuizRun key={k} qs={qs} game="nt-stones" scene="river" buddy={{ who: 'dino:71', right: 'cheer' }} onExit={back} onAgain={() => setK(k + 1)} title={<span className={css.qTitle}>🪨 숫자 징검다리</span>} />
}

/* ---------- 하나씩 나눠 주기 ---------- */
const PALS = [() => dunURL('stand'), () => friendURL('bear'), () => friendURL('rabbit'), () => friendURL('chick'), () => friendURL('monster')]
function ShareTop({ f, n, onAll }: { f: number; n: number; onAll: () => void }) {
  const [given, setGiven] = useState(0)
  const pals = useMemo(() => shuffle(PALS).slice(0, f), [f])
  const done = given >= Math.min(f, n)
  useEffect(() => { if (done) onAll() }, [done]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <span className={css.share}>
      <span className={css.palRow}>{pals.map((p, j) => <span key={j} className={css.pal}><img src={p()} alt="" /><span className={css.palPlate}>{j < given && <Pic e="🍓" />}</span></span>)}</span>
      <span className={css.berryRow} aria-label={`딸기 ${n - given}개`}>
        {Array.from({ length: n }, (_, j) => j < given ? null : <Tap key={j} className={css.berry} aria-label="딸기 주기" onTap={() => { if (done) return; sfx.pop(); setGiven((g) => g + 1) }}><Pic e="🍓" /></Tap>)}
      </span>
    </span>
  )
}
export function Share() {
  const [k, setK] = useState(0)
  const qs = useMemo((): Q[] => {
    const st = areaStage('num')
    const maxF = st <= 1 ? 3 : 4
    const kinds = shuffle(['more', 'less', 'even', 'more', 'less'])
    return kinds.map((kind, i): Q => {
      const f = rnd(2, maxF)
      const n = kind === 'even' ? f : kind === 'more' ? f + rnd(1, 2) : Math.max(1, f - rnd(1, 2))
      const ans = n > f ? 'more' : n < f ? 'less' : 'even'
      return {
        skill: 'num.compare', item: `share${n}/${f}`, cols: 3, text: true, hero: null, row: true,
        top: <ShareTop key={i} f={f} n={n} onAll={() => { recordAnswer({ skill: 'num.match', item: `give${n}/${f}`, firstTry: true, game: 'nt-share' }); void say('nt_share_q') }} />,
        ask: () => say('nt_share_ask'),
        opts: [{ id: 'more', label: '남아요' }, { id: 'even', label: '딱 맞아요' }, { id: 'less', label: '모자라요' }].map((o) => ({ ...o, pic: undefined })),
        ans, after: () => say('nt_share_' + ans),
      }
    })
  }, [k])
  return <QuizRun key={k} qs={qs} game="nt-share" scene="field" onExit={back} onAgain={() => setK(k + 1)} title={<span className={css.qTitle}>🍓 하나씩 나눠 주기</span>} />
}
