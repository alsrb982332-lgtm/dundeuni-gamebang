import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties } from 'react'
import { GAMES, gameById, hostOf, mainGames } from '../games/registry'
import { playedStore, playedToday } from '../shared/playedToday'
import { Card } from '../shared/BigButton'
import { GameArt, StarSticker } from '../shared/art/Art'
import { Dundeuni } from '../shared/Dundeuni'
import { FaceBuddy } from '../shared/FaceBuddy'
import { Tap } from '../shared/Tap'
import { roomTitle, useSettings } from '../shared/settings'
import { ROOM } from '../shared/room'
import { stickerStore, readLegacyStars } from '../shared/useStickers'
import { goThenSay, say, stopVoice } from '../shared/useVoice'
import { withAuto } from '../shared/audioBus'
import { sfx } from '../shared/sfx'
import { useAlive } from '../shared/useAlive'
import { useGo } from '../kids-mode/BackGuard'
import { isBedDark } from '../kids-mode/bedtime'
import { isOver, playTimeStore, timeFree } from '../parent/playtime'
import { ParentGate } from '../parent/ParentGate'
import { unlockParent } from '../parent/access'
import { kcount, useWriteLeft, WriteBanner } from '../shared/WriteFirst'
import { WRITE_GAME } from '../shared/writing'
import { missionStore, nameLeft, startName } from '../shared/mission'
import { tlStore, todayDone } from '../games/today-learn/store'
import { TodayBand } from '../games/today-learn/Band'
import { MyDinoThumb } from './MyDino'
import { Actor, type ActorHandle } from '../shared/actor/Actor'
import { startGuests } from '../shared/actor/guest'
import type { Who } from '../shared/actor/moves'
import { useClay } from '../shared/art/clay'
import { has } from '../shared/roomFeatures'
import { Pic } from '../shared/art/Pic'
import { PATH_LABELS, PATH_PICS, pathDone, pathStep, pathStore } from '../games/play-path/store'
import md from './mydino.module.css'
import css from './app.module.css'

/** 28번: 놀이터 카드 그림 (로봇·동물 부품은 메인 묶음에 넣지 않고 따로 받음) */
const DvArt = lazy(() => import('../games/dino-village/MainArt').then((m) => ({ default: m.DvArt })))
const PgArt = lazy(() => import('../games/playground').then((m) => ({ default: m.PgArt })))
/** 15차: 캐릭터가 그려진 메인 카드 */
const CARD_WHO: Record<string, Who> = { dino: 'dino:50', 'maeum-ilgi': 'maeumi', 'monster-maker': 'monster' }

/* 게임방 메인: 게임 그림 카드 — 4차: 깔끔한 머리글 + 카드, 누가 놀까 버튼 없앰
   12차: 2×2 + 맨 아래 넓은 카드 한 줄(상상 놀이, registry 의 wide) */
export function Main() {
  const go = useGo()
  const alive = useAlive()
  const s = useSettings()
  const pt = playTimeStore.use()
  const book = stickerStore.use()
  const [gate, setGate] = useState(false)
  const [busy, setBusy] = useState('')
  const over = isOver(pt, s.dailyLimitMin)
  const { left, goal, again } = useWriteLeft()
  missionStore.use()
  const nameL = nameLeft() /* 13차 A-2: 이름 쓰기 미션이 남았으면 따라 쓰기·마음일기만 */
  tlStore.use()
  /* 13차 F: 오늘의 학습 띠 (형 방, 이름 쓰기 뒤, 오늘 아직 안 끝냈으면) */
  const todayOn = ROOM === 'hyeong' && nameL === 0 && left === 0 && !over && !todayDone()
  /* 17차 C-2: 오늘의 놀이 길 띠 (동생 방 — 안 해도 막지 않음, 다 하면 사라짐) */
  const ps = pathStore.use()
  const pathOn = ROOM === 'dong' && !over && !pathDone(ps) && !s.gamesOff.includes('play-path')
  const locked = (id: string) => (left > 0 && id !== WRITE_GAME) || (nameL > 0 && id !== WRITE_GAME && id !== 'maeum-ilgi')
  const list = mainGames().filter((g) => !s.gamesOff.includes(g.id))
  /* 18차 7번: 오늘 한 놀이 (묶음 카드는 안의 놀이 하나라도) — 메인을 볼 때마다 날짜를 다시 봄 */
  playedStore.use()
  const done = new Set<string>()
  for (const id of playedToday()) { let g = gameById(id); for (let k = 0; g && k < 4; k++) { done.add(g.id); const h = hostOf(g); g = h && h !== '__main' ? gameById(h) : undefined } }
  /* 넓은 카드는 나머지 카드가 짝수일 때만 (홀수면 빈칸이 생겨서 보통 카드로) */
  const narrow = list.filter((g) => !g.wide).length
  const wideOk = !ROOM && narrow % 2 === 0 /* 18차: 방에서는 2열 카드만 (넓은 카드 없음) */
  const five = wideOk && list.some((g) => g.wide)
  /* 18차-C: 방에서는 넘기기 없이 2열로 모두 한 화면 (8개 = 2×4) */
  const rows = Math.max(2, Math.ceil(list.length / 2))
  /* 21차: 가로 화면은 2줄 (8개 = 4×2, 6개 = 3×2) */
  const lcols = Math.min(4, Math.max(2, Math.ceil(list.length / 2)))
  const total = book.list.length + GAMES.reduce((a, g) => a + (g.kind === 'legacy' || g.oldStars ? readLegacyStars(g.id) : 0), 0)

  useEffect(() => {
    const t = setTimeout(async () => {
      if (isBedDark()) return /* 23번: 「잘 자」 하고 돌아온 때는 놀자고 하지 않음 */
      if (over) return void withAuto('limit', () => say('sleepy'))
      if (nameL > 0) return void withAuto('mission', () => say('ms_name'))
      if (left > 0) return void withAuto('mission', () => say(again || left < goal ? 'write_main_left' : 'write_main', { vars: { count: kcount(left) } }))
      if (alive()) await withAuto('hello', () => say(todayOn ? 'tl_banner' : 'main'))
    }, 400)
    return () => clearTimeout(t)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  /* 15차 E (형 방): 카드 캐릭터는 멈춰 있다가 5초에 한 번 하나만 조용히 깜빡·손 흔들기 */
  const clay = useClay()
  const cardActs = useRef<Record<string, ActorHandle | null>>({})
  useEffect(() => {
    if (!clay) return
    let n = 0
    const t = setInterval(() => {
      const l = Object.values(cardActs.current).filter((x): x is ActorHandle => !!x)
      if (!l.length || document.hidden) return
      const a = l[n % l.length]
      void a.play(a.core()?.getRest() === 'sleep' ? 'nod' : n % 2 ? 'blink' : 'wave')
      n++
    }, 5000)
    return () => clearInterval(t)
  }, [clay])
  const wrap = useRef<HTMLDivElement>(null)
  useEffect(() => (clay ? startGuests(() => wrap.current, () => !document.querySelector('[role=dialog]'), { top: 'calc(14px + env(safe-area-inset-top, 0px))', h: 96 }) : undefined), [clay])

  const open = async (id: string) => {
    if (busy) return
    sfx.pop()
    if (over && !timeFree(id, ROOM)) return go('/sleep')
    if (nameL > 0 && locked(id)) { sfx.hmm(); void say('ms_name'); return }
    if (id === WRITE_GAME && nameL > 0) startName()
    if (locked(id)) { sfx.hmm(); void say('write_locked', { vars: { count: kcount(left) } }); return }
    setBusy(id)
    stopVoice() /* 23차: 다른 화면으로 가는 누름 — 앞 안내를 정리하고 바로 (소리 관리자가 기다리게 하지 않음) */
    await goThenSay(() => { if (alive()) go('/play/' + id) }, 'game_' + id)
  }

  return (
    <div ref={wrap} className={css.mainWrap}>
      <header className={css.mainTop}>
        <div className={css.brand}>
          {ROOM ? <FaceBuddy kid={ROOM} className={css.brandPic} /> : <Dundeuni face="joy" className={css.brandPic} />}
          <div><h1 className={css.brandName}>{roomTitle(s, ROOM)}</h1>{ROOM !== 'dong' && <p className={css.brandSub}>오늘은 뭐 하고 놀까?</p>}</div>
        </div>
        <div className={css.topRight}>
          {has('myDino') && <Tap className={md.thumbBtn} aria-label="내 공룡" onTap={() => { if (busy) return; sfx.pop(); stopVoice(); go(over ? '/sleep' : '/mydino') }}><MyDinoThumb /> 내 공룡</Tap>}
          <Tap className={css.stickerBtn} aria-label="우리 스티커판" onTap={() => go('/stickers')}>
            <StarSticker /> <span>{total}</span>
          </Tap>
          <Tap className="icon small" aria-label="어른 설정" onTap={() => setGate(true)}>⚙️</Tap>
        </div>
      </header>
      {left > 0 && !over && <WriteBanner left={left} goal={goal} onTap={() => open(WRITE_GAME)} />}
      {nameL > 0 && !over && <WriteBanner left={nameL} goal={nameL} label="📛 내 이름 쓰기 미션! 남은 번" onTap={() => open(WRITE_GAME)} />}
      {todayOn && <TodayBand onTap={() => open('today-learn')} />}
      {pathOn && (
        <Tap className={css.pathBand} aria-label="오늘 하면 재밌는 놀이" onTap={() => open('play-path')}>
          {/* 24차 (부모 요청): 형 방처럼 제목 + 그림 아래 놀이 이름 */}
          <span className={css.pathTitle}>오늘 하면<br />재밌는 놀이</span>
          {PATH_PICS.map((e, k) => (
            <span key={k} className={css.pathItem}>
              <span className={css.pathDot + (k === pathStep(ps) ? ' ' + css.pathNow : '')}><Pic e={k < pathStep(ps) ? '⭐' : e} /></span>
              <b>{PATH_LABELS[k]}</b>
            </span>
          ))}
          <span className={css.pathGo}><Pic e="▶️" /></span>
        </Tap>
      )}
      <main className={css.grid + (five ? ' ' + css.gridWide : ROOM ? ' ' + css.gridRoom : list.length <= 4 ? ' ' + css.grid4 : '')} style={five ? ({ '--rows': narrow / 2 + 1 } as CSSProperties) : ROOM ? ({ '--rows': rows, '--lcols': lcols, '--lrows': Math.ceil(list.length / lcols) } as CSSProperties) : undefined}>
        {list.map((g) => (
          <Card
            key={g.id}
            art={clay && CARD_WHO[g.id] ? <Actor ref={(h) => { cardActs.current[g.id] = h }} who={CARD_WHO[g.id]} rest={g.id === 'maeum-ilgi' ? 'sleep' : 'basic'} still onTap="none" mouth={false} noShadow className={css.cardAct} /> : g.id === 'playground' ? <Suspense fallback={null}><PgArt /></Suspense> : g.id === 'dino-village' ? <Suspense fallback={null}><DvArt /></Suspense> : <GameArt id={g.art || g.id} />}
            label={g.name}
            dim={(over && !timeFree(g.id, ROOM)) || locked(g.id)}
            glow={(left > 0 || nameL > 0) && g.id === WRITE_GAME}
            badge={(over && !timeFree(g.id, ROOM)) || locked(g.id) ? '🔒' : undefined}
            className={[busy === g.id && css.picked, five && g.wide && css.wide].filter(Boolean).join(' ') || undefined}
            style={{ '--kc': g.color } as CSSProperties}
            today={done.has(g.id)}
            onTap={() => open(g.id)}
          />
        ))}
        {!list.length && <div className={css.empty}><Dundeuni face="surprise" className={css.emptyPic} /><p className="sub">보이는 게임이 없어요. 어른 설정에서 게임을 켜 주세요.</p></div>}
      </main>
      {gate && <ParentGate onClose={() => setGate(false)} onPass={() => { setGate(false); unlockParent(); go('/parent') }} />}
    </div>
  )
}
