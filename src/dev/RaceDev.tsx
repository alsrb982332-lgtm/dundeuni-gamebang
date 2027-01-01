import { useEffect, useState } from 'react'
import { AnimalPal, AnimalPals, PalPic, type PalFace } from '../shared/art/characters/animalpals/AnimalPal'
import { AnimalRace } from '../games/animal-race'

/* 27번 점검 화면
   #/dev/pals            30마리 × 동작 3 × 표정 4 (멈춘 그림)
   #/dev/pals-one-<id>   움직이는 동물 하나 (검사는 window.__pal(id 또는 '') 로 켰다 껐다)
   #/dev/race-<id>       그 동물로 바로 경주 · #/dev/race-<땅>-<바다>-<하늘> 이어달리기 */
export default function RaceDev({ page }: { page: string }) {
  const [kind, ...a] = page.split('-')
  const [one, setOne] = useState(a[1] ?? '')
  useEffect(() => { (window as unknown as { __pal?: unknown }).__pal = setOne }, [])
  const [ready, setReady] = useState(false)
  useEffect(() => { void document.fonts.load('40px Jua').finally(() => setReady(true)) }, [])
  if (kind === 'race') return ready ? <AnimalRace start={a.length ? a : undefined} /> : null
  if (a[0] === 'one') return (one ? <AnimalPal key={one} id={one} motion="go" /> : null)
  return <div style={{ position: 'fixed', inset: 0, overflow: 'auto', background: '#EAF4FF' }}>{AnimalPals.list.map((x) => <div key={x.id} style={{ display: 'flex', alignItems: 'center' }}><b style={{ width: 90 }}>{x.ko}<br />{x.en}</b>{AnimalPals.motions.flatMap((m) => (AnimalPals.faces as PalFace[]).map((f) => <PalPic key={m + f} id={x.id} motion={m} face={f} t={0.3} className="plx" />))}</div>)}<style>{'.plx{width:7.4vw;height:7.4vw}'}</style></div>
}
if (import.meta.env.MODE === 'check') (window as unknown as { __AnimalPals?: unknown }).__AnimalPals = AnimalPals
