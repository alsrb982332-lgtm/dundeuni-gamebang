import { useEffect, useState } from 'react'
import Playground from '../games/playground'
import { Hidden, SceneCard } from '../games/playground/Hidden'
import { LAND, SPOTS, WHERE3, WHERE4 } from '../games/playground/lines'
import { Hide } from '../games/playground/Hide'
import { Letter } from '../games/playground/Letter'
import { March } from '../games/playground/March'
import { StopGo } from '../games/playground/StopGo'

/* 28번 점검 화면
   #/dev/pg-hidden  숨은 동물 10 × 숨는 곳 5 · #/dev/pg-scenes 장면 카드 · #/dev/pg-hub 놀이터
   #/dev/pg-<march|hide|letter|stop>-<단계>  그 놀이를 그 단계로 바로 (검사는 window.__pg(false) 로 껐다 켬) */
const GAME = { march: March, hide: Hide, letter: Letter, stop: StopGo }
export default function PlaygroundDev({ page }: { page: string }) {
  const [, kind, st] = page.split('-'), [on, setOn] = useState(true), [ready, setReady] = useState(false)
  useEffect(() => { (window as unknown as { __pg?: unknown }).__pg = setOn; void document.fonts.load('40px Jua').finally(() => setReady(true)) }, [])
  if (!ready || !on) return null
  if (kind === 'hub') return <Playground onExit={() => setOn(false)} />
  if (kind === 'hidden') return <div style={{ position: 'fixed', inset: 0, overflow: 'auto', background: '#d6efb5' }}>{LAND.map((a) => <div key={a.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}><b style={{ width: 80 }}>{a.ko}</b>{SPOTS.map((s) => <span key={s.id} className="plx"><Hidden id={a.id} at={s.id} /></span>)}</div>)}<style>{'.plx{width:16vw;display:block}.plx svg{width:100%;height:100%;overflow:visible;display:block}'}</style></div>
  if (kind === 'scenes') return <div style={{ position: 'fixed', inset: 0, overflow: 'auto', background: '#d6efb5' }}>{['fox', 'lion', 'giraffe', 'elephant'].map((id) => <div key={id} style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>{[...WHERE3, ...WHERE4].map((w, k) => <span key={k} className="plx" style={{ background: '#e3f5ff' }}><SceneCard id={id} w={w} /></span>)}</div>)}<style>{'.plx{width:15.5vw;display:block}.plx svg{width:100%;height:100%;overflow:visible;display:block}'}</style></div>
  const G = GAME[kind as keyof typeof GAME]
  return <G stage={Number(st) || 1} onExit={() => setOn(false)} />
}
