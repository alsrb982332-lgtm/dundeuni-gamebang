import { useEffect, useState } from 'react'
import { Tap } from './Tap'
import { onVoice, voiceActive } from './audioBus'
import { picURL } from './art/pics'

/* 14차 F: 듣기 버튼 — 모든 놀이에서 오른쪽 위 같은 자리·같은 모양 (140px, 노란색 입체 — 노란색은 다른 버튼에 쓰지 않음)
   말하는 동안 소리 물결이 퍼지고, 가만히 있으면(wiggle) 살짝 흔들려 「다시 들어 볼래?」를 알려 줌 */
export function useSpeaking() {
  const [on, setOn] = useState(voiceActive())
  useEffect(() => onVoice(setOn) as unknown as () => void, [])
  return on
}
export function ListenButton({ onTap, wiggle = false, label = '다시 듣기' }: { onTap: () => void; wiggle?: boolean; label?: string }) {
  const speaking = useSpeaking()
  const u = picURL('🔊')
  return (
    <Tap className={'dd-listen' + (speaking ? ' on' : '') + (wiggle ? ' wig' : '')} aria-label={label} data-listen="" data-keep-anim="" onTap={onTap}>
      {u ? <img src={u} alt="" draggable={false} /> : <span aria-hidden="true">🔊</span>}
    </Tap>
  )
}
