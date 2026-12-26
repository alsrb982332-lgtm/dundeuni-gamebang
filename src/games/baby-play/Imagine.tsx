import { HubScreen } from '../../shared/HubScreen'
import type { GameProps } from '../registry'

/* 17차 C-1: 동생 방 「상상 놀이」 묶음 — 괴물 연구소 · 상상도화지 · 퍼즐 · 쭉쭉 선 긋기 */
export default function BabyImagine({ onExit, openGuest }: GameProps) {
  return <HubScreen hostId="baby-imagine" title="상상 놀이" intro="main" onExit={onExit} openGuest={openGuest} />
}
