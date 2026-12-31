import { useMemo, useRef, useState } from 'react'
import { useAlive } from '../../../../shared/useAlive'
import { useComplete } from '../../../../shared/useComplete'
import { flipFor } from '../../../../shared/art/facing'
import { koToo, hearWord } from '../../../../shared/heardWords'
import { recordAnswer } from '../../../../shared/learn/engine'
import { sayPieces, sayText, speakParts } from '../../../../shared/useVoice'
import { Actor, TrainBoard, type Card, type Picks as BPicks, type Slot, type Tone } from '../../../../shared/train/TrainBoard'
import tcss from '../../../hangul-town/hangul.module.css'
import { hasWord, word, type Word } from '../../logic'
import { finishPlay, seenWord, recordWord, type KidId } from '../../progress'
import { blankOpts, canBlank, cardKo, cardSay, cardText, currentPattern, koPieces, newLeft, noteMade, noteMet, noteMiss, objOrder, order, patternFor, patternOf, pool, sentence, spellOpen, target, wordOf, type Pattern, type Picks, type Role, type Spec, type Wd } from './sentence'

/* 25번 5장 「English 기차」 — 한 판 문장 3개: 첫째는 마음대로 만들기, 둘째·셋째는 듣고 만들기 (규칙 sentence.ts)
   한글 마을 문장 기차와 영어 마을 집이 같은 화면·같은 기록을 씀 */
const N = 3
const SLOT: Record<Role, Omit<Slot, 'role'>> = {
  S: { pic: '🙂', label: '누가', tone: 'S' as Tone }, V: { pic: '🏃', label: '뭐 해', tone: 'V' as Tone }, O: { pic: '🎁', label: '무엇을', tone: 'O' as Tone },
  C: { pic: '✨', label: '어때', tone: 'A' as Tone }, M: { pic: '🔢', label: '어떤', tone: 'A' as Tone }, IO: { pic: '🤝', label: '누구에게', tone: 'P' as Tone },
}
type Round = { p: Pattern; want?: Spec; rows: Partial<Record<Role, Wd[]>>; objs: Record<string, Wd[]>; budget: { n: number } }

function build(kid: KidId, want?: Spec, pat?: Pattern): Round {
  const p = pat ?? (want ? patternOf(want.p) : patternFor())
  const budget = { n: newLeft() }
  const r: Round = { p, want, rows: {}, objs: {}, budget }
  for (const role of p.slots) {
    if (role === 'O') continue
    let l = order(pool(p, role), budget, kid)
    if (want) { const w = wordOf(p, role, want.x[role])!; l = mix(w, l) }
    r.rows[role] = l
  }
  return r
}
/** 맞는 카드 + 다른 카드 3장 */
const mix = (w: Wd, l: Wd[]) => { const o = l.filter((x) => x.id !== w.id).slice(0, 3); o.splice(Math.floor(Math.random() * (o.length + 1)), 0, w); return o }

export function EnTrain({ kid = 'hyeong', title, onFin }: { kid?: KidId; title: React.ReactNode; onFin: (met: Word[]) => void }) {
  const alive = useAlive()
  const complete = useComplete()
  const [force] = useState(() => { try { const f = localStorage.getItem('dundeuni:test:train'); return f && patternOf(f) ? f : '' } catch { return '' } }) /* check:train 전용: 잠긴 틀(네 칸)도 화면에 들어가는지 */
  const past = useRef<string[]>([])
  const met = useRef<string[]>([])
  const [k, setK] = useState(0)
  const [page, setPage] = useState<Partial<Record<Role, number>>>({})
  const r = useMemo<Round>(() => {
    if (force) { const p = patternOf(force); return build(kid, undefined, p) }
    return k === 0 ? build(kid, undefined, currentPattern()) : build(kid, target(kid, past.current, { cvc: k === N - 1 && spellOpen() }))
  }, [k]) // eslint-disable-line react-hooks/exhaustive-deps
  const { p, want } = r
  const slots: Slot[] = p.slots.map((role) => ({ role, ...SLOT[role] }))
  const list = (role: Role, x: Picks): Wd[] => {
    if (role !== 'O') return r.rows[role]!
    const key = (x.V ?? '') + '|' + (x.S ?? '')
    if (!r.objs[key]) {
      const l = objOrder(p, x, r.budget, !want, kid)
      r.objs[key] = want && x.V === want.x.V ? mix(wordOf(p, 'O', want.x.O)!, l) : l
    }
    return r.objs[key]
  }
  const four = (role: Role, x: Picks) => {
    const l = list(role, x)
    if (l.length <= 4) return l
    const at = ((page[role] ?? 0) * 4) % l.length
    const cut = [...l, ...l].slice(at, at + 4)
    const cur = wordOf(p, role, x[role]) /* 고른 카드는 줄에 늘 남김 */
    return cur && !cut.includes(cur) ? [cur, ...cut.slice(0, 3)] : cut
  }
  const cards = (role: string, x: BPicks): Card[] => four(role as Role, x as Picks).map((w) => ({ id: w.id, pic: w.pic, text: cardText(p, role as Role, w, x as Picks) }))
  const speak = (role: string, id: string, x: BPicks) => {
    const w = wordOf(p, role as Role, id)!, en = cardSay(p, role as Role, w, x as Picks)
    hearWord(id); noteMet(id, kid)
    if (hasWord(id) && !met.current.includes(id)) met.current.push(id)
    return speakParts([[en, 'en-US'], ...(koToo() ? [[cardKo(role as Role, w), 'ko-KR'] as [string, string]] : [])], 'english-town')
  }
  const spell = useMemo(() => {
    if (!want || k !== N - 1 || !spellOpen()) return undefined
    const role = (['O', 'S'] as Role[]).find((x) => want.x[x] && canBlank(x, want.x[x]!, kid))
    const id = role && want.x[role]
    return role && id ? { role, word: id, at: 1, opts: blankOpts(id), done: (ok: boolean) => void recordAnswer({ skill: 'en.spell.blank', item: id, firstTry: ok, game: 'en-train' }) } : undefined
  }, [k]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <TrainBoard key={k} lang="en" slots={slots} cards={cards} want={want?.x as BPicks | undefined} spell={spell}
      more={want ? undefined : (role) => setPage((v) => ({ ...v, [role]: (v[role as Role] ?? 0) + 1 }))}
      say={speak}
      sayKo={(role, id) => speakParts([[cardKo(role as Role, wordOf(p, role as Role, id)!), 'ko-KR']], 'english-town')}
      ask={() => (want ? sayPieces(sentence(p, want.x).pieces, { lang: 'en-US' }) : sayText('기차 칸에 낱말을 태워 볼까?')) /* 한글 마을을 안 거치고 열어도 나오게 이름표 대신 문장으로 */}
      askKo={want ? () => sayPieces(koPieces(p, want.x)) : undefined}
      made={(x) => { const s = sentence(p, x as Picks); return { text: s.text, say: (onStart) => sayPieces(s.pieces, { lang: 'en-US', onStart }) } }}
      scene={(x, go) => {
        const s = wordOf(p, 'S', x.S), v = wordOf(p, 'V', x.V), o = wordOf(p, 'O', x.O), c = wordOf(p, 'C', x.C), m = wordOf(p, 'M', x.M)
        return <Actor pic={s?.pic} move={v?.move ?? (go && !c ? 'hop' : undefined)} look={c?.look} ride={v?.move === 'ride'} flip={!!s && (v?.move === 'dash' || v?.move === 'ride') && flipFor(s.pic, 'right')}
          prop={o?.pic} propN={m?.n ?? 1} propScale={m?.id === 'big' ? 1.5 : m?.id === 'little' ? 0.6 : 1} />
      }}
      onMade={(x, missed) => {
        const text = sentence(p, x as Picks).text
        past.current.push(text); noteMade(text)
        if (!want) { for (const role of p.slots) { const id = x[role]; if (id && hasWord(id)) seenWord(kid, id) } return }
        if (missed.length) noteMiss(want)
        recordAnswer({ skill: p.skill!, item: text, firstTry: !missed.length, game: 'en-train' })
        /* 낱말(영어 마을에 있는 것)도: 틀린 낱말은 1·3·7일 뒤 알 팡팡·낚시에도 다시 나옴 */
        for (const role of ['S', 'O'] as Role[]) { const id = want.x[role]; if (!id || !hasWord(id)) continue; const ok = !missed.includes(role); recordWord(kid, id, ok); recordAnswer({ skill: 'en.word.listen', item: id, firstTry: ok, game: 'en-train' }) }
      }}
      onNext={() => {
        if (!alive()) return
        if (k + 1 < N) { setPage({}); setK(k + 1); return }
        finishPlay(kid, 'sentrain')
        complete({ type: 'confetti', big: true, sound: 'clap' })
        onFin(met.current.filter(hasWord).map(word))
      }}
      title={<span className={tcss.qTitle}>{title}</span>}
      dots={<span className={tcss.dotsRow}>{Array.from({ length: N }, (_, j) => <i key={j} className={j < k ? tcss.on : j === k ? tcss.now : ''} />)}</span>} />
  )
}
