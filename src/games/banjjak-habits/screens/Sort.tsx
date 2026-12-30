import { cx } from '../cx'
import { useEffect, useMemo, useState } from 'react'
import { Tap } from '../../../shared/Tap'
import { say, speakParts, stopVoice } from '../../../shared/useVoice'
import { useAlive } from '../../../shared/useAlive'
import { sfx } from '../../../shared/sfx'
import { useComplete } from '../../../shared/useComplete'
import { sleep } from '../../../shared/storage'

/* 23차 (형 방 수정의뢰서 요청 12): 🧺 정리 놀이 — 빨래·장난감·쓰레기를 알맞은 통에 (물건 누르고 → 통 누르기, 1~2분)
   틀려도 벌 없음: 「음, 다른 통일까?」 + 맞는 통이 살짝 흔들림. 다 넣으면 끝 (다음 판은 저절로 시작하지 않음) */
type Bin = 'laundry' | 'toy' | 'trash'
const BINS: { id: Bin; icon: string; ko: string; en: string }[] = [
  { id: 'laundry', icon: '🧺', ko: '빨래 바구니', en: 'laundry' },
  { id: 'toy', icon: '📦', ko: '장난감 상자', en: 'toys' },
  { id: 'trash', icon: '🗑️', ko: '쓰레기통', en: 'trash' },
]
const ITEMS: { e: string; bin: Bin; ko: string }[] = [
  { e: '👕', bin: 'laundry', ko: '티셔츠' }, { e: '🧦', bin: 'laundry', ko: '양말' }, { e: '👖', bin: 'laundry', ko: '바지' },
  { e: '🧸', bin: 'toy', ko: '곰 인형' }, { e: '🚗', bin: 'toy', ko: '자동차' }, { e: '⚽', bin: 'toy', ko: '공' },
  { e: '📰', bin: 'trash', ko: '종이' }, { e: '🍌', bin: 'trash', ko: '바나나 껍질' }, { e: '🥫', bin: 'trash', ko: '빈 깡통' },
]
const shuffle = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5)

export function SortGame({ onBack }: { onBack: () => void }) {
  const alive = useAlive()
  const complete = useComplete()
  const items = useMemo(() => shuffle(BINS.flatMap((b) => shuffle(ITEMS.filter((x) => x.bin === b.id)).slice(0, 2))), [])
  const [left, setLeft] = useState(items.map((_, i) => i))
  const [sel, setSel] = useState<number | null>(null)
  const [wob, setWob] = useState<Bin | null>(null)
  const [hint, setHint] = useState<Bin | null>(null)
  const [inBin, setInBin] = useState<Record<Bin, string[]>>({ laundry: [], toy: [], trash: [] })
  useEffect(() => { const t = setTimeout(() => void say('sort_hi'), 300); return () => clearTimeout(t) }, [])
  const put = async (b: Bin) => {
    if (sel === null) { void say('sort_pick'); return }
    const it = items[sel]
    if (it.bin !== b) {
      sfx.hmm(); setWob(b); setHint(it.bin); setTimeout(() => alive() && setWob(null), 600)
      void say('sort_again'); return
    }
    sfx.ding(); setHint(null)
    const rest = left.filter((i) => i !== sel)
    setLeft(rest); setSel(null); setInBin((m) => ({ ...m, [b]: [...m[b], it.e] }))
    const bin = BINS.find((x) => x.id === b)!
    if (rest.length) { void speakParts([[bin.en + '!', 'en-US'], [bin.ko + '!', 'ko-KR']], 'banjjak-habits'); return }
    complete({ big: true })
    await sleep(600); if (!alive()) return
    await say('sort_done'); if (alive()) onBack()
  }
  return (
    <main className={cx('screen sortGame')}>
      <Tap className={cx('icon sortBack')} aria-label="처음으로" onTap={() => { stopVoice(); onBack() }}>◀</Tap>
      <div className={cx('sortItems' + (left.length === 4 ? ' four' : ''))}>
        {items.map((it, i) => left.includes(i) && (
          <Tap key={i} className={cx('sortItem' + (sel === i ? ' on' : ''))} aria-label={it.ko} onTap={() => { sfx.pop(); setSel(i); setHint(null) }}>{it.e}</Tap>
        ))}
      </div>
      <div className={cx('sortBins')}>
        {BINS.map((b) => (
          <Tap key={b.id} className={cx('sortBin' + (wob === b.id ? ' wobble' : '') + (hint === b.id ? ' hint' : ''))} aria-label={b.ko} onTap={() => void put(b.id)}>
            <span className={cx('binIcon')}>{b.icon}</span>
            <span className={cx('binIn')}>{inBin[b.id].join('')}</span>
            <span className={cx('binName')}>{b.ko}<small lang="en">{b.en}</small></span>
          </Tap>
        ))}
      </div>
    </main>
  )
}
