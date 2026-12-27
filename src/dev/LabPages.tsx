import { useEffect, useRef, useState } from 'react'
import { drawLook, loadLook, partURL } from '../games/monster-lab/draw'
import { ALL_OWNED, autoName, FIRST, layers, PARTS, randomRecipe, SLOT_NAME, SLOTS, type Recipe } from '../games/monster-lab/recipe'

/* 16차 점검 화면 (npm run dev 에서만): 무작위 100마리(#/dev/lab) · 몸 하나에 모든 부품(#/dev/lab-star)
   npm run check:monster 가 이 화면을 열어 오류 없이 다 그려지는지 봄 → window.__lab = { n, bad } */
const rng = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
function One({ r, name, onDone }: { r: Recipe; name: string; onDone: (ok: boolean) => void }) {
  const c = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    void loadLook(r).then((ok) => {
      let fine = ok && layers(r).every((l) => [l.x, l.z, l.a, l.s].every(Number.isFinite))
      try { drawLook(c.current!.getContext('2d')!, 300, r) } catch { fine = false }
      onDone(fine)
    })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return <figure style={{ margin: 0, textAlign: 'center', background: '#eaf6ff', borderRadius: 12 }}><canvas ref={c} width={300} height={300} style={{ width: '100%' }} /><figcaption style={{ fontSize: 11 }}>{name}</figcaption></figure>
}
export default function LabPages({ body }: { body: string }) {
  const rnd = rng(42)
  const list: { r: Recipe; name: string }[] = body === 'faces' /* 21차: 부품 전체 + 무작위 100마리를 한 장에 (#/dev/monster-faces) */
    ? [...SLOTS.flatMap((s) => PARTS[s].map((p) => ({ r: { ...FIRST, color: 'green', back: null, [s]: p.id } as Recipe, name: SLOT_NAME[s] + ' · ' + p.ko }))), ...Array.from({ length: 100 }, () => randomRecipe(ALL_OWNED, rnd)).map((r) => ({ r, name: autoName(r) }))]
    : body ? SLOTS.filter((s) => s !== 'body').flatMap((s) => PARTS[s].map((p) => ({ r: { ...FIRST, body, color: 'green', back: s === 'back' ? p.id : null, [s]: p.id }, name: p.ko })))
    : Array.from({ length: 100 }, () => randomRecipe(ALL_OWNED, rnd)).map((r) => ({ r, name: autoName(r) }))
  const st = useRef({ n: 0, bad: 0 })
  const [, up] = useState(0)
  const done = (ok: boolean) => { st.current.n++; if (!ok) st.current.bad++; (window as unknown as { __lab: unknown }).__lab = { ...st.current, total: list.length, dir: partURL('') }; up((x) => x + 1) }
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'auto', background: '#fff', padding: 8, touchAction: 'pan-y' }} data-scroll>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${body === 'faces' ? 12 : 10}, 1fr)`, gap: 4 }}>{list.map((x, i) => <One key={i} {...x} onDone={done} />)}</div>
    </div>
  )
}
