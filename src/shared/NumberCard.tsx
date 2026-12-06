import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Tap } from './Tap'
import { say, stopVoice, enVoices } from './useVoice'
import { sfx } from './sfx'
import { celebrate } from './fx'
import { useAlive } from './useAlive'
import { countAloud, countPhrase, english, sino } from './numerals'
import { useSettings } from './settings'
import css from './NumberCard.module.css'

/* 숫자 친구 카드 (앱개선 B-7) — 게임방(React) 쪽. 따라 쓰기 복사본의 카드와 같은 순서:
   숫자 쏙 → 읽기 칩(한자어·고유어·영어) 차례로 → 물건이 하나씩 나오며 같이 세기 → 「물고기 다섯 마리!」
   물건을 하나씩 누르면 다시 세기, 칩을 누르면 그 읽기만. 자동으로 넘어가지 않음 (onNext 는 아이가 누를 때만) */
export function NumberCard({ n, item, name, counter, onNext, nextLabel = '다음 ▶', tail }: {
  n: number; item: (i: number) => ReactNode; name: string; counter: string
  onNext: () => void; nextLabel?: string; tail?: string
}) {
  const alive = useAlive()
  const s = useSettings()
  const enOn = s.numCardEn !== false && n <= 10
  const enSnd = enOn && enVoices().length > 0
  const chips: [string, string][] = [[sino(n), 'ko-KR'], [countAloud(n), 'ko-KR'], ...(enOn ? [[english(n), 'en-US'] as [string, string]] : [])]
  const phrase = countPhrase(name, n, counter) + '!'
  const [lit, setLit] = useState(-1)
  const [shown, setShown] = useState(0)
  const [counted, setCounted] = useState<number[]>([])
  const [hop, setHop] = useState(0)
  const [sayOn, setSayOn] = useState(false)
  const tok = useRef(0)

  const sayChip = (i: number) => { const [t, l] = chips[i]; if (l === 'en-US' && !enSnd) return Promise.resolve(); return say('nc_read', { text: t, lang: l }) }
  const ending = async (my: number) => {
    setSayOn(true); setHop((h) => h + 1); sfx.sparkle()
    await say('nc_phrase', { text: phrase })
    if (tail && my === tok.current && alive()) await say('nc_tail', { text: tail })
  }
  const run = async () => {
    const my = ++tok.current
    const ok = () => my === tok.current && alive()
    setCounted([]); setShown(0); setSayOn(false)
    celebrate('sparkle', { big: false, sound: false })
    for (let i = 0; i < chips.length; i++) {
      if (!ok()) return
      setLit(i)
      await Promise.race([sayChip(i), new Promise((r) => setTimeout(r, 1400))])
      await new Promise((r) => setTimeout(r, 250))
    }
    if (!ok()) return
    setLit(-1)
    for (let i = 0; i < n; i++) {
      if (!ok()) return
      setShown(i + 1); sfx.pop()
      void say('nc_count', { text: countAloud(i + 1) })
      await new Promise((r) => setTimeout(r, 600))
    }
    if (ok()) await ending(my)
  }
  useEffect(() => { void run(); return () => { tok.current++; stopVoice() } }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const tapItem = (i: number) => {
    const my = ++tok.current
    setShown(n); setLit(-1)
    let next = counted
    if (counted.length >= n) { next = []; setSayOn(false) }
    if (next.includes(i)) return
    next = [...next, i]
    setCounted(next); sfx.pop()
    if (next.length >= n) void ending(my)
    else void say('nc_count', { text: countAloud(next.length) })
  }
  return (
    <div className={css.card} role="dialog">
      <div className={css.num}>{n}</div>
      <div className={css.chips}>
        {chips.map(([t, l], i) => (
          <Tap key={i} className={css.chip + (lit === i ? ' ' + css.lit : '') + (l === 'en-US' && !enSnd ? ' ' + css.mute : '')}
            onTap={() => { tok.current++; setLit(i); void sayChip(i) }}>{t}</Tap>
        ))}
      </div>
      <div className={css.items}>
        {Array.from({ length: n }, (_, i) => {
          const k = counted.indexOf(i)
          return (
            <Tap key={i + '-' + hop} className={css.item + (i < shown ? ' ' + css.in : '') + (k >= 0 ? ' ' + css.counted : '') + (hop && sayOn ? ' ' + css.hop : '')} aria-label={String(i + 1)} onTap={() => tapItem(i)}>
              {item(i)}{k >= 0 && <b className={css.badge}>{k + 1}</b>}
            </Tap>
          )
        })}
      </div>
      <div className={css.say + (sayOn ? ' ' + css.on : '')}>{phrase}</div>
      <div className={css.row}>
        <Tap className="big-btn soft" onTap={() => void run()}>🔈 다시 듣기</Tap>
        <Tap className="big-btn" onTap={() => { tok.current++; stopVoice(); onNext() }}>{nextLabel}</Tap>
      </div>
    </div>
  )
}
