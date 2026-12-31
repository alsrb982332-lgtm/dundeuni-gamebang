import { useEffect, useRef, useState } from 'react'
import { BigButton } from '../../shared/BigButton'
import { buddyUrl } from '../../shared/buddyLink'
import { touched } from '../../shared/presence'
import { withAuto } from '../../shared/audioBus'
import { say, stopVoice } from '../../shared/useVoice'
import { CLAY } from '../../shared/art/clay'
import css from './buddy.module.css'

/* 내 친구 버디 (형 방 메인 — 마음일기 자리): 집 PC 의 버디를 화면 안에 띄움
   - 버디가 켜져 있으면 1.5초마다 buddy:hello, 누를 때마다 buddy:touch 를 보냄 (글·소리·얼굴은 오지 않음)
   - 7초 안에 hello 가 없으면 「버디가 자고 있어」. 늦게라도 오면(처음 허락 창 등) 바로 버디 화면으로 */
const WAIT = 7000
export default function BuddyTalk() {
  const frame = useRef<HTMLIFrameElement>(null)
  const [url] = useState(buddyUrl)
  const [n, setN] = useState(0)
  const [st, setSt] = useState<'wait' | 'on' | 'off'>('wait')
  useEffect(() => {
    const origin = new URL(url).origin
    let on = false
    const got = (e: MessageEvent) => {
      if (e.origin !== origin || e.source !== frame.current?.contentWindow) return
      const type = (e.data as { type?: string } | null)?.type
      if (type === 'buddy:touch') touched()
      if (type !== 'buddy:hello' || on) return
      on = true; stopVoice(); setSt('on')
    }
    window.addEventListener('message', got)
    const t = setTimeout(() => { if (!on) { setSt('off'); void withAuto('idle', () => say('buddy_sleep')) } }, WAIT)
    return () => { clearTimeout(t); window.removeEventListener('message', got) }
  }, [url, n])
  return (
    <>
      <iframe key={n} ref={frame} className={css.frame} data-on={st === 'on'} src={url} title="내 친구 버디"
        allow="microphone; camera; autoplay; fullscreen; local-network-access; local-network; loopback-network" referrerPolicy="origin" />
      {st !== 'on' && (
        <div className={css.cover} data-st={st}>
          <img className={css.pic} alt="" src={CLAY + (st === 'off' ? 'friends/buddy-car.webp' : 'friends/buddy.webp')} />
          <p className={css.text}>{st === 'wait' ? '버디를 부르고 있어!' : <>버디가 자고 있어.<br />아빠한테 깨워 달라고 하자!</>}</p>
          {st === 'off' && <>
            <BigButton onTap={() => { stopVoice(); setSt('wait'); setN((x) => x + 1) }}>다시 불러 보기</BigButton>
            <p className={css.grown}>어른께: 집 PC 에서 버디(start.bat)를 켜 주세요. 태블릿은 「부모 설정 › 놀이별 › 영어 마을」에서 버디 주소를 연결해요.</p>
          </>}
        </div>
      )}
    </>
  )
}
