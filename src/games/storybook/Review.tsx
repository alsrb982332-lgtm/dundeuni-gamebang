import { useEffect, useMemo, useState } from 'react'
import { Tap } from '../../shared/Tap'
import { say, speakParts, stopVoice } from '../../shared/useVoice'
import { sfx } from '../../shared/sfx'
import { useAlive } from '../../shared/useAlive'
import { useComplete } from '../../shared/useComplete'
import { seeWord } from '../../shared/learnWords'
import { render, type Parts, type Scene } from './logic'
import css from './story.module.css'

/* 23차 (형 방 수정의뢰서 요청 12): 다 읽은 뒤 — ① 쉬운 질문 3개 ② 장면 3장 순서 맞추기 ③ 오늘의 낱말 3개
   한 단계마다 「건너뛰기」 가능, 전부 1~3분. 「다음엔 어떻게 될까?」는 정답이 없음 → 무엇이든 「그럴 수도 있겠다!」 */
type StoryScene = Extract<Scene, { kind: 'story' }>
type Q = { key: string; opts: { e: string; ko: string; right: boolean }[]; open?: boolean }
const shuffle = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5)
const NEXT = [{ e: '🏠', ko: '집에 가요' }, { e: '🎈', ko: '또 놀아요' }, { e: '😴', ko: '잠을 자요' }, { e: '🍰', ko: '간식을 먹어요' }]

export function Review({ p, scenes, name, onDone }: { p: Parts; scenes: StoryScene[]; name: string; onDone: () => void }) {
  const [step, setStep] = useState<'q' | 'order' | 'words'>('q')
  const skip = () => { stopVoice(); sfx.pop(); if (step === 'q') setStep('order'); else if (step === 'order') setStep('words'); else onDone() }
  return (
    <div className={css.actPage}>
      {step === 'q' && <Questions p={p} onDone={() => setStep('order')} />}
      {step === 'order' && <Order scenes={scenes} p={p} name={name} onDone={() => setStep('words')} />}
      {step === 'words' && <Words p={p} onDone={onDone} />}
      <Tap className={css.skipBtn} onTap={skip}>건너뛰기 ▶</Tap>
    </div>
  )
}

function Questions({ p, onDone }: { p: Parts; onDone: () => void }) {
  const alive = useAlive()
  const qs = useMemo<Q[]>(() => {
    const others = <T extends { id: string; e: string; ko: string; short?: string }>(list: T[], me: T) => shuffle(list.filter((x) => x.id !== me.id && x.e !== me.e)).slice(0, 3) /* 19차 3-4: 보기 4개 */
    return [
      { key: 'sb_q_who', opts: shuffle([{ e: p.friend.e, ko: p.friend.short ?? p.friend.ko, right: true }, ...others(p.t.friends, p.friend).map((f) => ({ e: f.e, ko: f.short ?? f.ko, right: false }))]) },
      { key: 'sb_q_where', opts: shuffle([{ e: p.place.e, ko: p.place.short ?? p.place.ko, right: true }, ...others(p.t.places, p.place).map((f) => ({ e: f.e, ko: f.short ?? f.ko, right: false }))]) },
      { key: 'sb_q_next', open: true, opts: NEXT.map((x) => ({ ...x, right: true })) },
    ]
  }, [p])
  const [n, setN] = useState(0)
  const [state, setState] = useState<Record<number, 'ok' | 'no'>>({})
  const q = qs[n]
  useEffect(() => { const t = setTimeout(() => void say(q.key), 300); return () => clearTimeout(t) }, [n]) // eslint-disable-line react-hooks/exhaustive-deps
  const pick = async (k: number) => {
    if (state[k] === 'ok') return
    const o = q.opts[k]
    if (!o.right) { sfx.hmm(); setState({ [k]: 'no' }); setTimeout(() => alive() && setState({}), 500); void say('sb_q_again'); return }
    sfx.ding(); setState({ [k]: 'ok' })
    await say(q.open ? 'sb_q_maybe' : 'sb_q_right'); if (!alive()) return
    if (n + 1 >= qs.length) { onDone(); return }
    setState({}); setN(n + 1)
  }
  return (
    <>
      <h2 className={css.ask}>{({ sb_q_who: '누가 나왔지?', sb_q_where: '어디로 갔지?', sb_q_next: '다음엔 어떻게 될까?' } as Record<string, string>)[q.key]}</h2>
      <div className={css.opts + ' ' + css.opts4}>
        {q.opts.map((o, k) => (
          <Tap key={n + '-' + k} className={css.nameCard + ' ' + css.revCard + (state[k] === 'no' ? ' ' + css.shake : '') + (state[k] === 'ok' ? ' ' + css.right : '')} aria-label={o.ko} onTap={() => void pick(k)}>
            <span className={css.revE}>{o.e}</span><small>{o.ko}</small>
          </Tap>
        ))}
      </div>
    </>
  )
}

function Order({ scenes, p, name, onDone }: { scenes: StoryScene[]; p: Parts; name: string; onDone: () => void }) {
  const alive = useAlive()
  /* 처음 · 가운데 · 끝 장면 */
  const three = useMemo(() => {
    const pickIdx = [0, Math.floor((scenes.length - 1) / 2), scenes.length - 1]
    return [...new Set(pickIdx)].map((i, k) => ({ k, sc: scenes[i] }))
  }, [scenes])
  const cards = useMemo(() => {
    let c = shuffle(three)
    for (let t = 0; t < 5 && c.every((x, i) => x.k === i); t++) c = shuffle(three)
    return c
  }, [three])
  const [got, setGot] = useState<number[]>([])
  const [bad, setBad] = useState(-1)
  useEffect(() => { const t = setTimeout(() => void say('sb_order'), 300); return () => clearTimeout(t) }, [])
  const emo = (sc: StoryScene) => (sc.show.night ? '🌙' : sc.show.home ? '🏠' : sc.show.friend ? p.friend.e : sc.show.prop ?? p.place.e)
  const pick = async (k: number) => {
    if (got.includes(k)) return
    if (k !== got.length) { sfx.hmm(); setBad(k); setTimeout(() => alive() && setBad(-1), 500); void say('sb_order_again'); return }
    sfx.ding()
    const g = [...got, k]; setGot(g)
    if (g.length >= three.length) { await say('sb_q_right'); if (alive()) onDone() }
  }
  return (
    <>
      <h2 className={css.ask}>무슨 일이 먼저 있었을까?</h2>
      <div className={css.opts}>
        {cards.map(({ k, sc }) => (
          <Tap key={k} className={css.nameCard + ' ' + css.revCard + ' ' + css.orderCard + (bad === k ? ' ' + css.shake : '') + (got.includes(k) ? ' ' + css.right : '')} aria-label={'장면 ' + (k + 1)} onTap={() => void pick(k)}>
            {got.includes(k) && <b className={css.orderNum}>{got.indexOf(k) + 1}</b>}
            <span className={css.revE}>{emo(sc)}</span>
            <small className={css.orderText}>{render(sc.lines[0], { name, p })}</small>
          </Tap>
        ))}
      </div>
    </>
  )
}

function Words({ p, onDone }: { p: Parts; onDone: () => void }) {
  const complete = useComplete()
  const words = useMemo(() => shuffle(p.t.words).slice(0, 3), [p])
  const [heard, setHeard] = useState<number[]>([])
  useEffect(() => { const t = setTimeout(() => void say('sb_words'), 300); return () => clearTimeout(t) }, [])
  const hear = (k: number) => {
    const w = words[k]
    seeWord(w.en, 'storybook')
    void speakParts([[w.en + ',', 'en-US'], [w.ko + '!', 'ko-KR']], 'storybook')
    if (!heard.includes(k)) {
      const h = [...heard, k]; setHeard(h)
      if (h.length >= words.length) { complete({ big: false }); window.setTimeout(onDone, 2600) }
    }
  }
  return (
    <>
      <h2 className={css.ask}>📒 오늘의 낱말</h2>
      <div className={css.opts}>
        {words.map((w, k) => (
          <Tap key={k} className={css.nameCard + ' ' + css.revCard + (heard.includes(k) ? ' ' + css.right : '')} aria-label={w.en} onTap={() => hear(k)}>
            <span className={css.revE}>{w.e}</span><b lang="en" className={css.revEn}>{w.en}</b><small>{w.ko}</small>
          </Tap>
        ))}
      </div>
    </>
  )
}
