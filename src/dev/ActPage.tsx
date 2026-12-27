import { useState } from 'react'
import { After } from '../games/monster-lab/AfterPlay'
import { FIRST } from '../games/monster-lab/recipe'

/* 16차 점검 화면: 만든 뒤 놀이 하나만 (#/dev/lab-act-think …) — 끝나면 window.__act = 'done' */
export default function ActPage({ act }: { act: string }) {
  const w = window as unknown as { __mlAct?: string; __act?: string }
  const [mon] = useState(() => { w.__mlAct = act; w.__act = 'play'; return { id: 'dev', r: { ...FIRST, head: 'horn3' }, name: '점검 괴물', at: 0, day: '' } })
  const [end, setEnd] = useState(false)
  return end ? <p>끝</p> : <After mon={mon} back={null} onDone={() => { w.__act = 'done'; setEnd(true) }} />
}
