import { josa } from '../../shared/useVoice'
import { zoneOf, nameOf, relOk, type Rel, type Zone } from './asks'
import { isNew, stickerById, STICKERS, type Placed, type Scene, type StickerDef } from './logic'

/* 21차 4-3: 내 그림으로 이야기 만들기 — 누가 · 어디에서 · 뭐 해 (문장 기차와 같은 짜임: 토끼가 나무 옆에서 뛰어요) */
export type Act = 'jump' | 'sleep' | 'dance' | 'run' | 'fly' | 'swim' | 'sing' | 'stop'
export const ACT: Record<Act, string> = { jump: '뛰어요', sleep: '잠자요', dance: '춤춰요', run: '달려요', fly: '날아요', swim: '헤엄쳐요', sing: '노래해요', stop: '쉬어요' }
const living = (d: StickerDef) => (d.drawer === 'animal' || !!d.person || d.drawer === 'family') && !d.hidden
/** 「누가」가 될 수 있는 스티커 (목소리가 있는 것만 — 괴물·물고기 친구는 빼고) */
export const canBe = (id: string) => { const d = stickerById(id); return !!d && (living(d) || d.drawer === 'vehicle') }
export const canPlace = (id: string) => { const d = stickerById(id); return !!d && !d.hidden && ['building', 'nature', 'play'].includes(d.drawer) }
/** 움직임 보기 3개 */
export function actsOf(id: string): Act[] {
  const d = stickerById(id)
  if (!d) return []
  if (d.drawer === 'vehicle') return d.place === 'sky' ? ['fly', 'dance', 'stop'] : ['run', 'dance', 'stop']
  if (d.place === 'sky') return ['fly', 'sing', 'sleep']
  if (d.place === 'water') return ['swim', 'jump', 'sleep']
  return ['jump', 'dance', 'sleep']
}
export const whoPiece = (id: string, s = 1) => isNew(stickerById(id)) ? josa(nameOf(id), '이') : `${s === 2 ? '커다란 ' : s === 0 ? '작은 ' : ''}${josa(nameOf(id), '이')}`
const W: Record<Exclude<Zone, 'far'>, string> = { side: '옆', up: '위', down: '아래', front: '앞', back: '뒤' }
export const wherePiece = (id: string, z: Zone) => `${nameOf(id)} ${W[z === 'far' ? 'side' : z]}에서`
/** 그림에서 정말로 어디에 있나 (멀리 있으면 옆으로 데려다 줌) */
export function whereOf(m: Placed, a: Placed): Zone {
  const sky = stickerById(a.id)?.place === 'sky'
  if (!sky && a.id === 'tree' && relOk('front', m, a)) return 'down' /* 나무 밑동 앞 = 나무 아래 */
  return zoneOf(m, a)
}
/** 0 = 안 함, 2 = 누가+뭐 해, 3 = 누가+어디+뭐 해, 4 = 꾸미는 말까지 */
export const tellLevel = (stage: number, done3: boolean) => (stage >= 4 || done3 ? 4 : stage >= 3 ? 3 : 2)
export const canTell = (sc: Scene) => sc.stickers.some((s) => !s.m && !s.b && canBe(s.id))

export function tellLines(): string[] {
  const out: string[] = Object.values(ACT).map((t) => t + '.')
  for (const d of STICKERS) {
    if (canBe(d.id)) for (const s of [0, 1, 2]) out.push(whoPiece(d.id, s))
    if (canPlace(d.id)) for (const z of (d.place === 'sky' ? ['side', 'up', 'down'] : ['side', 'up', 'down', 'front', 'back']) as Rel[]) if (z !== 'between' && (z !== 'down' || d.place === 'sky' || d.id === 'tree')) out.push(wherePiece(d.id, z))
  }
  return [...new Set(out)]
}
