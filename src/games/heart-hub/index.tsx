import { HubScreen } from '../../shared/HubScreen'
import type { GameProps } from '../registry'

/* 18차: 마음·습관 놀이 묶음 — 마음 날씨 · 반짝반짝 습관 놀이 (두 방 모두, 동생 방은 동생 모드로) */
export default function HeartHub({ onExit, openGuest }: GameProps) {
  return <HubScreen hostId="heart-hub" title="마음·습관 놀이" intro="hub_heart" onExit={onExit} openGuest={openGuest} />
}
