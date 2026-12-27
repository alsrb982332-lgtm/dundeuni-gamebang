import { useEffect, useRef, useState } from 'react'
import { Tap } from '../../../../shared/Tap'
import { celebrate } from '../../../../shared/fx'
import { sfx } from '../../../../shared/sfx'
import { sleep } from '../../../../shared/storage'
import { useAlive } from '../../../../shared/useAlive'
import { blendNext, blendRound, isDigraph, plusRound, type BlendQ } from '../../course'
import { AGE4, englishSettings, finishPlay, kid, recordWord, setKidLevel, type KidId } from '../../progress'
import { hasWord, type Word } from '../../logic'
import { hushEnglish, sayBlock, sayEn, sayKo } from '../../voice'
import { Speaker, WordPic } from '../../ui'
import type { PlayProps } from '../../index'
import { Dots } from '../common'
import css from '../courses.module.css'

/* 🏭 과정 B: 소리 합치기 공장 (Blending Factory) — 과정 F(파닉스 2단계)도 같은 화면 (plus)
   컨베이어에 블록이 하나씩 들어옴 (c → a → t) → 블록을 누르면 그 소리 → 「쭉 밀기」 레버를 왼→오로 밀면 소리가 이어지고 「cat!」 → 그림으로 변신
   단계 1 듣고 합치기 · 2 같은 끝 가족(-at) · 3 첫 글자 바꾸기(cat → hat) · 4 그림 보고 블록 고르기. 모음은 a i o u e 순서로 하나씩 열림
   블록 소리는 첫소리 녹음(etp_)·파일이 있으면 그 소리, 없으면 글자 이름 — 정확한 소리는 부모 녹음 26개가 필요 (README) */
const TOTAL = 5

export default function Blend({ who, onDone, plus }: PlayProps & { plus?: boolean }) {
  const alive = useAlive()
  const k: KidId = who === 'both' ? 'hyeong' : who
  const es = englishSettings.get()
  const fix = es.blendFix
  const me = kid(k)
  const stage = plus ? 1 : Math.min(es.age4 === false ? 4 : AGE4.blend, fix || me.blendStage) /* 16차: 4세 맞춤은 1단계 */
  const qs = useRef<BlendQ[]>(plus ? plusRound(me.plusAt) : blendRound(stage, me.blendVowels)).current
  const [i, setI] = useState(0)
  const q = qs[i]
  /* 자리마다 놓인 블록 (null = 빈 자리) */
  const startSlots = (x: BlendQ) => (x.stage === 4 ? x.parts.map(() => null) : x.swapFrom ? [null, ...x.parts.slice(1)] : [...x.parts])
  const [slots, setSlots] = useState<(string | null)[]>(() => startSlots(q))
  const [on, setOn] = useState(-1)
  const [made, setMade] = useState(false)
  const [knob, setKnob] = useState(0)
  const [wob, setWob] = useState('')
  const tries = useRef(0)
  const first = useRef(0)
  const met = useRef<Word[]>([])
  const full = slots.every(Boolean)

  useEffect(() => {
    setSlots(startSlots(q)); setMade(false); setKnob(0); setOn(-1); tries.current = 0
    const t = setTimeout(() => void (async () => {
      if (i === 0) await sayKo(plus ? 'et_plus_intro' : 'et_blend_intro')
      if (!alive()) return
      if (q.stage === 2 && q.rime && (i === 0 || qs[i - 1].rime !== q.rime)) { await sayKo('et_blend_family'); if (alive()) await sayEn(q.rime + ', ' + q.rime, { slow: true }) }
      if (q.swapFrom) { await sayEn(q.swapFrom + '!'); if (alive()) await sayKo('et_blend_swap') }
      else if (q.stage === 4) { await sayKo('et_blend_build'); if (alive()) await sayEn(q.word + '!') }
    })(), 500)
    return () => clearTimeout(t)
  }, [i]) // eslint-disable-line react-hooks/exhaustive-deps

  /* 블록 고르기 (단계 3·4) */
  const choose = (b: string, el: Element | null) => {
    if (made) return
    const at = slots.findIndex((s) => s === null)
    if (at < 0) return
    if (b === q.parts[at]) {
      const ns = [...slots]; ns[at] = b
      setSlots(ns)
      sfx.thunk()
      void sayBlock(b)
      if (ns.every(Boolean)) { celebrate('stars', { origin: el }); setTimeout(() => { if (alive()) void sayKo('et_blend_push') }, 700) }
    } else {
      tries.current++
      sfx.boing()
      setWob(b + ':' + Date.now())
      void sayBlock(b)
    }
  }

  /* 레버: 손가락으로 밀면 지나가는 블록마다 소리 → 끝까지 가면 낱말 */
  const track = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: number; passed: number; x0?: number } | null>(null)
  const queue = useRef<Promise<void>>(Promise.resolve())
  const enqueue = (f: () => Promise<void>) => { queue.current = queue.current.then(() => (alive() ? f() : undefined)).catch(() => undefined) }
  const pass = (n: number) => {
    const d = drag.current
    if (!d) return
    while (d.passed < Math.min(n, q.parts.length)) {
      const j = d.passed++
      enqueue(async () => { setOn(j); await sayBlock(q.parts[j]) })
    }
  }
  const frac = (x: number) => { const r = track.current!.getBoundingClientRect(); return Math.max(0, Math.min(1, (x - r.left - 40) / Math.max(1, r.width - 80))) }
  const finishLever = () => {
    if (made) return
    setMade(true)
    enqueue(async () => {
      setOn(-1)
      await sleep(150)
      await sayEn(q.word + '!', { slow: true })
      if (!alive()) return
      setOn(99)
      sfx.sparkle()
      celebrate('stars', { origin: document.querySelector('[data-made]') })
      const ft = tries.current === 0
      if (ft) first.current++
      if (hasWord(q.word)) recordWord(k, q.word, ft)
      met.current.push({ id: hasWord(q.word) ? q.word : 'bl-' + q.word, en: q.word, ko: '', category: 'extra', level: 1, firstSound: q.word[0], letters: q.word.length, pic: q.pic })
      await sayEn(q.word + '!')
      await sleep(900)
      if (!alive()) return
      if (i + 1 >= TOTAL) {
        if (plus) setKidLevel(k, { plusAt: me.plusAt + 1 })
        else if (!fix) { const n = blendNext(me.blendStage, me.blendVowels, first.current, TOTAL); setKidLevel(k, { blendStage: n.stage, blendVowels: n.vowels }) }
        finishPlay(k, plus ? 'plus' : 'blend')
        onDone(met.current)
        return
      }
      setI(i + 1)
    })
  }
  /* 레버를 그냥 톡 누르면 저절로 쭉 */
  const autoPush = async () => {
    if (!full || made || drag.current) return
    drag.current = { id: -1, passed: 0 }
    for (let s = 1; s <= 20 && alive(); s++) { setKnob(s / 20); pass(Math.floor((s / 20) * (q.parts.length + 0.4))); await sleep(55) }
    drag.current = null
    finishLever()
  }

  const opts = q.options ?? []
  return (
    <div className={css.page + ' ' + css.factoryBg}>
      <Speaker onTap={() => { hushEnglish(); void sayEn((q.swapFrom && !full ? q.swapFrom : q.word) + '!') }} />
      <Dots n={TOTAL} i={i} />
      {q.rime && q.stage === 2 && <p className={css.family} lang="en">-{q.rime}</p>}
      {(q.stage === 4 || q.swapFrom) && <WordPic pic={q.pic} className={css.wantPic} />}
      <div className={css.belt} key={i}>
        {made && on === 99 ? (
          <div className={css.madeBox} data-made>
            <WordPic pic={q.pic} className={css.madePic} />
            <span lang="en">{q.word}</span>
          </div>
        ) : slots.map((s, j) => (
          <Tap key={j} className={css.block + (s ? '' : ' ' + css.blockEmpty) + (on === j ? ' ' + css.blockOn : '') + (s && 'aeiou'.includes(s) ? ' ' + css.vowel : '') + (s && isDigraph(s) ? ' ' + css.digraph : '') + (made ? ' ' + css.merge : '')}
            style={{ animationDelay: j * 450 + 'ms' }} aria-label={s ?? '빈 자리'} onTap={() => { if (s) { hushEnglish(); setOn(j); void sayBlock(s) } }}>
            <span lang="en">{s ?? '?'}</span>
          </Tap>
        ))}
      </div>
      {opts.length > 0 && !full && (
        <div className={css.blockOpts}>
          {opts.map((b, j) => (
            <Tap key={b + j} className={css.block + ' ' + css.blockOpt + (wob.startsWith(b + ':') ? ' ' + css.wob : '')} aria-label={b} onTap={(e) => choose(b, (e?.currentTarget as Element) ?? null)}>
              <span lang="en">{b}</span>
            </Tap>
          ))}
        </div>
      )}
      <div className={css.lever + (full && !made ? ' ' + css.leverOn : '')} ref={track}
        onPointerDown={(e) => {
          if (!full || made || drag.current) return
          drag.current = { id: e.pointerId, passed: 0, x0: e.clientX }
          try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* 무시 */ }
          hushEnglish(); sfx.click() /* 19차 3-1: 누르자마자 소리 */
        }}
        onPointerMove={(e) => {
          const d = drag.current
          if (!d || d.id !== e.pointerId) return
          if (Math.abs(e.clientX - (d.x0 ?? e.clientX)) < 14) return
          const f = Math.max(knob, frac(e.clientX))
          setKnob(f); pass(Math.floor(f * (q.parts.length + 0.4)))
          if (f >= 0.97) { drag.current = null; pass(q.parts.length); finishLever() }
        }}
        onPointerUp={(e) => {
          const d = drag.current
          if (!d || d.id !== e.pointerId) return
          drag.current = null
          /* 19차 3-1: 레버를 그냥 누르면(어디를 누르든) 저절로 끝까지 */
          if (Math.abs(e.clientX - (d.x0 ?? e.clientX)) < 14 || knob < 0.08) { void autoPush(); return }
          if (knob >= 0.8) { pass(q.parts.length); finishLever() } else setKnob(0)
        }}
        onPointerCancel={() => { drag.current = null; setKnob(0) }}>
        <span className={css.leverTrack}>{full && !made ? '쭉 밀기 ➜' : ''}</span>
        <span data-anim-scope="" className={css.knob} style={{ left: `calc(${knob} * (100% - 80px))` }}>{made ? '✨' : '🖐️'}</span>
      </div>
    </div>
  )
}
