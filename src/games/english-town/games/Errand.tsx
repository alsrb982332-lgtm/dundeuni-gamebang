import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { celebrate } from '../../../shared/fx'
import { sfx } from '../../../shared/sfx'
import { sleep } from '../../../shared/storage'
import { useAlive } from '../../../shared/useAlive'
import { errand, nextLevel, SCENES, thanks, thatIs, up, word, zoneOf, type Errand as Q, type ErrandItem, type Prep } from '../logic'
import { AGE4, englishSettings, finishPlay, kid, recordWord, setKidLevel, type KidId } from '../progress'
import { hushEnglish, sayEn, sayEnTwice, sayKo } from '../voice'
import { BalloonArt, Drag, Place, Speaker, WordPic } from '../ui'
import { Bubble, TurnBanner, turnOf } from '../play'
import type { PlayProps } from '../index'
import type { Word } from '../logic'
import css from '../english.module.css'

/* 🧺 놀이 3: 든든이 심부름 (Follow the Instructions, TPR)
   「Give the apple to the bear.」 듣고 사과를 곰에게 끌어다 주기. 한 판 = 심부름 5개 → 스티커
   1단계 「Apple!」 · 2단계 Give the ○ to the △ · 3단계 Put the ○ in/on/under the △ · 4단계 Give the yellow balloon to the monkey.
   잘못 놓으면 그 친구가 갸웃 + 「Hmm? Apple… to the bear!」 · 5초 뒤 물건이 살짝 흔들림 → 또 5초 뒤 받을 친구가 반짝
   아기 모드: 「Apple!」 듣고 누르기만 (보기 2개) */
const TOTAL = 5

const isGive = (q: Q) => !q.place
const itemWord = (it: string): Word => word(it.includes(':') ? 'color-' + it.split(':')[1] : it)

export default function Errand({ who, onDone }: PlayProps) {
  const alive = useAlive()
  const set = englishSettings.get()
  const scene = useRef(SCENES[Math.floor(Math.random() * SCENES.length)]).current
  const cap = set.age4 === false ? 4 : AGE4.errand /* 16차: 4세 맞춤 */
  const lv = (k: KidId) => Math.min(cap, set.errandFix || kid(k).errandLevel)
  const make = (i: number) => { const k = turnOf(who, i); return errand(lv(k), scene, Math.random, k === 'dong') }
  const [i, setI] = useState(0)
  const [q, setQ] = useState<Q>(() => make(0))
  const [hint, setHint] = useState(0)
  const [tilt, setTilt] = useState('')
  const [done, setDone] = useState<{ item: ErrandItem; zone?: Prep } | null>(null)
  const tries = useRef(0)
  const first = useRef(0)
  const met = useRef<Word[]>([])
  const busy = useRef(false)
  const k = turnOf(who, i)
  const baby = k === 'dong'

  /* 5초마다 힌트 (물건 흔들림 → 받을 곳 반짝) */
  const poke = useRef(0)
  const [pokeN, setPokeN] = useState(0)
  useEffect(() => {
    setHint(0)
    const t1 = setTimeout(() => setHint(1), 5000)
    const t2 = setTimeout(() => setHint(2), 10000)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [i, pokeN])
  const resetHint = () => { poke.current++; setPokeN(poke.current) }

  /* 33번 2-4: 누르기만 하면 손가락이 끄는 모습을 보여 줌. 맞는 물건을 세 번 누르면 저절로 건네줌 */
  const taps = useRef(0), [finger, setFinger] = useState<{ x: number; y: number; dx: number; dy: number; n: number } | null>(null)
  useEffect(() => { taps.current = 0; setFinger(null) }, [i])
  const showDrag = (key: string) => {
    const a = document.querySelector(`[data-item="${key}"]`)?.parentElement?.getBoundingClientRect(), b = document.querySelector(`[data-drop="${isGive(q) ? q.to : q.place?.id}"]`)?.getBoundingClientRect()
    if (!a || !b) return
    const x = a.left + a.width / 2, y = a.top + a.height / 2
    setFinger((f) => ({ x, y, dx: b.left + b.width / 2 - x, dy: b.top + b.height / 2 - y, n: (f?.n ?? 0) + 1 }))
  }
  const tapItem = (it: ErrandItem) => {
    void sayEn(up(it.label) + '!')
    if (it.key === q.item && ++taps.current >= 3) { setFinger(null); void success(it, q.place ? (q.to.split(':')[1] as Prep) : undefined); return }
    showDrag(it.key)
  }

  const ask = (qq: Q) => sayEnTwice(qq.text, alive)
  useEffect(() => {
    void (async () => {
      busy.current = false
      await sleep(i === 0 ? 300 : 400)
      if (!alive()) return
      if (i === 0) await sayKo(baby ? 'et_errand_baby' : 'et_errand_intro')
      if (!alive()) return
      if (who === 'both') await sayKo('et_turn_' + k)
      if (alive()) await ask(q)
      resetHint()
    })()
  }, [i]) // eslint-disable-line react-hooks/exhaustive-deps

  const success = async (it: ErrandItem, zone?: Prep) => {
    busy.current = true
    hushEnglish()
    setDone({ item: it, zone })
    sfx.nyam()
    celebrate('stars', { origin: document.querySelector(`[data-drop="${isGive(q) ? q.to : q.place?.id}"]`) })
    const firstTry = tries.current === 0
    if (firstTry) first.current++
    const w = itemWord(q.item)
    recordWord(k, w.id, firstTry)
    met.current.push(w)
    await sleep(300)
    await sayEn(isGive(q) ? thanks() : 'Great job!')
    if (!alive()) return
    await sleep(700)
    if (!alive()) return
    if (i + 1 >= TOTAL) {
      if (!set.errandFix && who !== 'both' && !baby) setKidLevel(k, { errandLevel: nextLevel(lv(k), first.current, TOTAL, cap) })
      finishPlay(who, 'errand')
      onDone(met.current)
      return
    }
    tries.current = 0
    setDone(null)
    setTilt('')
    setQ(make(i + 1))
    setI(i + 1)
  }

  const miss = async (it: ErrandItem, target: string | null) => {
    tries.current++
    resetHint()
    if (target) setTilt(target + ':' + Date.now())
    sfx.boing()
    const w = itemWord(q.item)
    let t: string
    if (q.place) t = `Hmm? ${up(w.en)}… ${q.to.split(':')[1]} the ${q.place.en}!`
    else if (q.level <= 1) t = `${thatIs(word(it.key))} ${up(w.en)}!`
    else t = `Hmm? ${up(q.item.includes(':') ? q.item.split(':')[1] + ' ' + q.item.split(':')[0] : w.en)}… to the ${word(q.to).en}!`
    await sayEn(t) /* 말하는 동안에도 다시 끌어다 줄 수 있음 */
  }

  const drop = (it: ErrandItem, target: string | null, fy: number) => {
    if (busy.current || !target) return false
    if (q.place) {
      const zone = zoneOf(q.place.id, fy)
      if (it.key === q.item && target === q.place.id && q.to === q.place.id + ':' + zone) { void success(it, zone); return true }
      void miss(it, target)
      return false
    }
    if (it.key === q.item && target === q.to) { void success(it); return true }
    void miss(it, target)
    return false
  }

  const itemPic = (it: ErrandItem) => (it.shape === 'balloon'
    ? <BalloonArt color={it.color!} />
    : it.shape === 'block'
      ? <svg viewBox="0 0 100 100" className={css.block} aria-hidden="true"><rect x="12" y="12" width="76" height="76" rx="12" fill={it.color} stroke="#3B3651" strokeWidth="5" /><circle cx="36" cy="36" r="8" fill="#fff" opacity=".5" /></svg>
      : <WordPic pic={it.pic} className={css.itemPic} />)

  return (
    <div className={css.play} style={{ background: `linear-gradient(${scene.bg} 0 62%, ${scene.floor} 62%)` } as CSSProperties}>
      {who === 'both' && <TurnBanner kid={k} />}
      <Bubble text={q.text} hi={q.place ? q.to.split(':')[1] : undefined} />
      <Speaker onTap={() => void ask(q)} />
      <div className={css.dots}>{Array.from({ length: TOTAL }, (_, j) => <i key={j} className={j < i ? css.dotOn : ''} />)}</div>
      <div className={css.receivers} key={'r' + i}>
        {q.place ? (
          <div className={css.placeBox + (hint >= 2 ? ' ' + css.glowHint : '') + (tilt.startsWith(q.place.id) ? ' ' + css.tilt : '')} data-drop={q.place.id}>
            <Place id={q.place.id} />
            {done && <span className={css.placed + ' ' + css['z_' + done.zone]}>{itemPic(done.item)}</span>}
            <span className={css.en} lang="en">{q.place.en}</span>
          </div>
        ) : q.whos.map((w) => (
          <div key={w.id} data-drop={w.id} className={css.friend + (hint >= 2 && w.id === q.to ? ' ' + css.glowHint + ' ' + css.wave : '') + (tilt.startsWith(w.id + ':') ? ' ' + css.tilt : '') + (done && w.id === q.to ? ' ' + css.chew : '')}>
            <WordPic pic={w.pic} className={css.friendPic} />
            {done && w.id === q.to && <span className={css.gotIt}>{itemPic(done.item)}</span>}
            <span className={css.en} lang="en">{w.en}</span>
          </div>
        ))}
      </div>
      <div className={css.items} key={'i' + i}>
        {q.items.filter((it) => it.key !== done?.item.key).map((it) => (
          <Drag key={it.key} label={it.label} className={css.item + (hint >= 1 && it.key === q.item ? ' ' + css.hintWiggle : '')}
            onTap={() => {
              if (busy.current) return
              if (baby) { if (it.key === q.item) void success(it); else void miss(it, null) }
              else tapItem(it)
            }}
            onDrop={(t, fy) => drop(it, t, fy)}>
            <span data-item={it.key} style={{ display: 'contents' }} />{itemPic(it)}
            <span className={css.en} lang="en">{it.label}</span>
          </Drag>
        ))}
      </div>
      {finger && !done && <span key={finger.n} className={css.dragFinger} aria-hidden="true" onAnimationEnd={() => setFinger(null)} style={{ left: finger.x, top: finger.y, ['--dx' as string]: finger.dx + 'px', ['--dy' as string]: finger.dy + 'px' } as CSSProperties}>👆</span>}
    </div>
  )
}
