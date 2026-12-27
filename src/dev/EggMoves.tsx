import { useEffect, useRef, useState } from 'react'
import { loadPics } from '../shared/art/pics'
import { allItems, type EggW } from '../games/english-town/courses/egg-pop/rounds'
import { loadArt, View } from '../games/english-town/courses/egg-pop/draw'

/* 20번 점검: /dev/egg-moves — 낱말 106개의 움직임을 한 번에 (왼쪽 = 알에 든 그림 이름) */
function Cell({ w }: { w: EggW }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const v = new View(ref.current!, 3); let id = 0
    const f = (n: number) => { id = requestAnimationFrame(f); v.g.clearRect(0, 0, v.W, v.H); v.word(w, v.W / 2, v.H / 2 + 60, 400, (n / 2300) % 1, 1.4) }
    id = requestAnimationFrame(f); return () => cancelAnimationFrame(id)
  }, [w])
  return <div style={{ textAlign: 'center', font: '15px Jua' }}><canvas ref={ref} style={{ width: 118, height: 100, background: '#f4f8ef', borderRadius: 12 }} /><br />{w.en} · {w.move}</div>
}
export default function EggMoves() {
  const [l, setL] = useState<EggW[]>([])
  useEffect(() => { const a = allItems(); void loadPics().then(() => loadArt(a, 0)).then(() => setL(a)) }, [])
  return <div style={{ position: 'absolute', inset: 0, overflow: 'auto', background: '#fff', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(118px, 1fr))', gap: 6, padding: 8 }}>{l.map((w) => <Cell key={w.id} w={w} />)}</div>
}
