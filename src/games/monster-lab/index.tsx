/* effects-ok-file: 화면만 넘김 — 축하는 Show 의 useComplete 가 함 */
import { firstToday } from '../../shared/onceToday'
import { useEffect, useMemo, useState } from 'react'
import type { GameProps } from '../registry'
import { Tap } from '../../shared/Tap'
import { SceneBg } from '../../shared/SceneBg'
import { Actor } from '../../shared/actor/Actor'
import { screenChanged } from '../../shared/actor/react'
import { Pic } from '../../shared/art/Pic'
import { goThenSay, registerLines, say, stopVoice } from '../../shared/useVoice'
import { sfx, unlockAudio } from '../../shared/sfx'
import { useSettings } from '../../shared/settings'
import { noteUse } from '../../parent/usage'
import { Maker } from './Maker'
import { Show } from './Show'
import { Orders } from './OrderGame'
import { Album } from './Album'
import { MonsterView } from './MonsterView'
import { checkNet, labNet, nowLimit } from './offline'
import { randomRecipe, SLOTS } from './recipe'
import { addMonster, latest, moveOldDex, owned, sendMonster, type Mon } from './store'
import VOICE from './voice.json'
import { isBabyRoom } from '../../shared/room'
import { BackButton } from '../../shared/baby/BabyMenu'
import { BabyOrders, PicBtn } from './BabyLab'
import css from './lab.module.css'

/* 🧪 괴물 연구소 — 16번 의뢰서 (2026-12-26). 17차: 동생 방도 같은 연구소 + 아기 규칙 (baby.ts · BabyLab.tsx)
   첫 화면 큰 버튼 3개: 마음대로 만들기(문제 없음) · 손님 주문(배우는 놀이) · 내 괴물들(앨범) */
registerLines(VOICE, '괴물 연구소')

type Screen = { s: 'lab' } | { s: 'free'; n: number } | { s: 'born'; m: Mon } | { s: 'orders'; n: number } | { s: 'album' }

export default function MonsterLab(_: GameProps) {
  const app = useSettings()
  const [scr, setScr] = useState<Screen>({ s: 'lab' })
  const [sent, setSent] = useState('')
  useMemo(moveOldDex, [])
  const go = (n: Screen) => { stopVoice(); screenChanged(); setScr(n) }
  const canSend = !app.gamesOff.includes('sangsang-dohwaji')
  const baby = isBabyRoom()
  const root = css.root + (baby ? ' ' + css.baby : '')
  const back = baby ? <BackButton label="연구소로" onTap={() => go({ s: 'lab' })} /> : <Tap className={css.back} aria-label="연구소로" onTap={() => { sfx.pop(); go({ s: 'lab' }) }}><Pic e="🧪" /></Tap>
  const free = () => go({ s: 'free', n: Date.now() })

  if (scr.s === 'free') return (
    <div className={root}>
      <Maker key={scr.n} start={randomRecipe(owned())} ask={() => say('ml_make')} onDone={(r) => go({ s: 'born', m: addMonster(r) })}>{back}</Maker>
    </div>
  )
  if (scr.s === 'born') return (
    <div className={root}>
      <Show key={scr.m.id} recipe={scr.m.r} name={scr.m.name} born back={back}>
        {baby ? <>
          <PicBtn e="🔁" label="또 만들기" onTap={() => { sfx.pop(); free() }} />
          {canSend && <PicBtn e={sent === scr.m.id ? '✅' : '🖼️'} label="도화지로" dim={sent === scr.m.id} onTap={() => { if (sent === scr.m.id) return; sendMonster(scr.m); setSent(scr.m.id); sfx.sparkle(); void say('ml_sent') }} />}
          <PicBtn e="📖" label="앨범" onTap={() => { sfx.pop(); go({ s: 'album' }) }} />
        </> : <>
        <Tap className="big-btn" onTap={() => { sfx.pop(); free() }}>✨ 또 만들기</Tap>
        {canSend && <Tap className="big-btn soft" disabled={sent === scr.m.id} onTap={() => { sendMonster(scr.m); setSent(scr.m.id); sfx.sparkle(); void say('ml_sent') }}>{sent === scr.m.id ? '✔ 보냈어' : '🖼️ 도화지로'}</Tap>}
        <Tap className="big-btn soft" onTap={() => { sfx.pop(); go({ s: 'album' }) }}>📖 앨범</Tap></>}
      </Show>
    </div>
  )
  if (scr.s === 'orders') return <div className={root}>{baby ? <BabyOrders key={scr.n} back={back} onExit={() => go({ s: 'lab' })} /> : <Orders key={scr.n} back={back} onExit={() => go({ s: 'lab' })} />}</div>
  if (scr.s === 'album') return <div className={root}><Album back={back} canSend={canSend} onMake={free} /></div>
  return <div className={root}><Lab onOpen={(id) => {
    unlockAudio(); sfx.pop()
    noteUse('monster-maker', id, { free: '마음대로 만들기', orders: '손님 주문', album: '내 괴물들' }[id])
    void goThenSay(() => (id === 'free' ? free() : go(id === 'orders' ? { s: 'orders', n: Date.now() } : { s: 'album' })), { free: 'ml_free', orders: 'ml_order', album: 'ml_album' }[id])
  }} /></div>
}

function Lab({ onOpen }: { onOpen: (id: 'free' | 'orders' | 'album') => void }) {
  const last = useMemo(latest, [])
  const [net, setNet] = useState(labNet())
  const look = () => checkNet().then(() => setNet(labNet()))
  useEffect(() => { void look(); const f = () => void look(); window.addEventListener('offline', f); window.addEventListener('online', f); return () => { window.removeEventListener('offline', f); window.removeEventListener('online', f) } }, [])
  const lim = nowLimit()
  const drawable = net === 'on' || (!!lim && SLOTS.every((s) => !last?.r[s] || lim[s].includes(last.r[s]!)))
  /* 인터넷이 없으면 받아 둔 부품만 (들어올 때 한 번 확인해 둠 — 누를 때는 기다리지 않음) */
  const open = (id: 'free' | 'orders') => (labNet() === 'empty' ? sfx.boing() : onOpen(id))
  useEffect(() => { const t = setTimeout(() => void say(firstToday('ml_hi') ? 'ml_hi' : 'ml_hi2'), 350); return () => clearTimeout(t) }, [])
  return (
    <div className={css.lab}>
      <SceneBg scene="field" />
      <h1 className={css.title}>괴물 연구소</h1>
      <div className={css.hero}>
        {last && drawable ? <MonsterView recipe={last.r} react hello className={css.mon} label="최근 괴물" /> : <Actor who="monster" play="wave" className={css.heroClay} />}
      </div>
      <div className={css.doors}>
        {net === 'empty' && <p className={css.netNote}>괴물 그림을 아직 못 받았어요. 인터넷이 될 때 한 번 열어 주세요.</p>}
        <Tap data-menu="" className={css.door + ' ' + css.d1} onTap={() => open('free')}><Pic e="🧪" className={css.doorPic} /><span>마음대로 만들기</span></Tap>
        <Tap data-menu="" className={css.door + ' ' + css.d2} onTap={() => open('orders')}><Actor who="chick" onTap="none" mouth={false} className={css.doorPic} /><span>손님 주문</span></Tap>
        <Tap data-menu="" className={css.door + ' ' + css.d3} onTap={() => onOpen('album')}><Pic e="📖" className={css.doorPic} /><span>내 괴물들</span></Tap>
      </div>
    </div>
  )
}
