import { useEffect, useState } from 'react'
import DinoVillage from '../games/dino-village'
import { PartCrop, PartPic } from '../games/dino-village/art'
import Bones from '../games/dino-village/Bones'
import Clean from '../games/dino-village/Clean'
import Foot from '../games/dino-village/Foot'
import Heart from '../games/dino-village/Heart'
import Home from '../games/dino-village/Home'
import Hospital from '../games/dino-village/Hospital'
import Museum from '../games/dino-village/Museum'
import { BONE_DINOS, PARTS } from '../games/dino-village/rules'

/* 29번 점검 화면: #/dev/dv-<hospital|foot|bones|home|heart|clean|museum>-<단계> · #/dev/dv-hub · #/dev/dv-parts (검사는 window.__dv(false) 로 껐다 켬) */
const GAME = { hospital: Hospital, foot: Foot, bones: Bones, home: Home, heart: Heart, clean: Clean, museum: Museum }
export default function DinoVillageDev({ page }: { page: string }) {
  const [, kind, st] = page.split('-'), [on, setOn] = useState(true), [ready, setReady] = useState(false)
  useEffect(() => { (window as unknown as { __dv?: unknown }).__dv = setOn; void document.fonts.load('40px Jua').finally(() => setReady(true)) }, [])
  if (!ready || !on) return null
  if (kind === 'hub') return <DinoVillage onExit={() => setOn(false)} />
  if (kind === 'parts') return <div style={{ position: 'fixed', inset: 0, background: '#fff', overflow: 'auto' }}>{BONE_DINOS.map((n) => <div key={n} style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>{PARTS.map((p) => <PartPic key={p} no={n} lit={[p]} className="pp" />)}{PARTS.map((p) => <PartCrop key={p} no={n} part={p} className="pp" />)}{PARTS.map((p) => <PartCrop key={p} no={n} part={p} big={false} className="pp" />)}</div>)}<style>{'.pp{width:18vw;height:16vw;background:#eef}'}</style></div>
  const G = GAME[kind as keyof typeof GAME]
  return <G stage={Number(st) || 1} onExit={() => setOn(false)} />
}
