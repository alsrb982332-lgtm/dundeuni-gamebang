import { lazy, Suspense, useEffect, useState, type CSSProperties } from 'react'
import type { GameProps } from '../registry'
import { Tap } from '../../shared/Tap'
import { Dundeuni } from '../../shared/Dundeuni'
import { Friend, PALETTE } from '../../shared/art/Art'
import { nameOf, useSettings } from '../../shared/settings'
import { setVoiceVars } from '../../shared/useVoice'
import { sfx, unlockAudio } from '../../shared/sfx'
import { useAlive } from '../../shared/useAlive'
import { sleep } from '../../shared/storage'
import { englishSettings, PLAY_NAME, startPlay, type KidId, type PlayId, type Who } from './progress'
import { hushEnglish, sayKo, sayWord } from './voice'
import { WordPic } from './ui'
import type { Word } from './logic'
import css from './english.module.css'

/* 🏡 든든 영어 마을 — 영어 놀이 5개 (메인 카드, 12차 2026-12-07)
   기준: 추가 개발 앱/09_든든이영어마을_통합앱개발서.md
   - 마을 지도에 집 5채: 동물 풍선 팡 · 알파벳 기차 · 든든이 심부름 · 별 잇기 · 앵무새 따라쟁이
   - 지도 오른쪽 위에서 노는 사람(형 · 동생 = 아기 모드 · 둘이 번갈아)을 고름 — 게임방의 「누가 놀까」는 4차에 없어져서 여기서만
   - 한 판이 끝나면 마무리 화면(오늘 만난 단어 다시 듣기) → 지도. 다음 판은 저절로 시작하지 않음 */
const Balloon = lazy(() => import('./games/Balloon'))
const Train = lazy(() => import('./games/Train'))
const Errand = lazy(() => import('./games/Errand'))
const Star = lazy(() => import('./games/Star'))
const Parrot = lazy(() => import('./games/ParrotEcho'))
const VIEW = { balloon: Balloon, train: Train, errand: Errand, star: Star, parrot: Parrot }

/** 놀이 화면이 받는 것 — who: 놀이별로 정해진 사람 (둘이 번갈아는 풍선 팡·심부름만) */
export type PlayProps = { who: Who; onDone: (met: Word[]) => void }

const HOUSES: { id: PlayId; icon: string; roof: string; wall: string }[] = [
  { id: 'balloon', icon: '🎈', roof: '#FF9AA8', wall: '#FFF1F2' },
  { id: 'train', icon: '🚂', roof: '#7CC9D8', wall: '#EAF8FB' },
  { id: 'errand', icon: '🧺', roof: '#F2B84B', wall: '#FFF6E0' },
  { id: 'star', icon: '⭐', roof: '#9D8BE0', wall: '#F1EDFF' },
  { id: 'parrot', icon: '🦜', roof: '#8CC56F', wall: '#EEF8E6' },
]

type Screen = { s: 'map' } | { s: 'play'; p: PlayId; n: number } | { s: 'done'; p: PlayId; met: Word[] }

export default function EnglishTown(_: GameProps) {
  const app = useSettings()
  const [screen, setScreen] = useState<Screen>({ s: 'map' })
  const go = (n: Screen) => { hushEnglish(); setScreen(n) }
  useEffect(() => { setVoiceVars({ 형: nameOf(app, 'hyeong'), 동생: nameOf(app, 'dong') }) }, [app.names.hyeong, app.names.dong]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => hushEnglish(), [])

  const who = englishSettings.use().who
  const whoFor = (p: PlayId): Who => (who === 'both' && p !== 'balloon' && p !== 'errand' ? 'hyeong' : who)
  const start = (p: PlayId) => {
    const w = whoFor(p)
    if (w === 'both') { startPlay('hyeong', p) } else startPlay(w, p)
    go({ s: 'play', p, n: Date.now() })
  }

  if (screen.s === 'play') {
    const V = VIEW[screen.p]
    return (
      <div className={css.root}>
        <Suspense fallback={<div className={css.wait}><Dundeuni face="cheer" className={css.waitPic} /></div>}>
          <V key={screen.n} who={whoFor(screen.p)} onDone={(met) => go({ s: 'done', p: screen.p, met })} />
        </Suspense>
        <Tap className={css.backMap} aria-label="영어 마을 지도로" onTap={() => { sfx.pop(); go({ s: 'map' }) }}>🗺️</Tap>
      </div>
    )
  }
  if (screen.s === 'done') return <div className={css.root}><Done met={screen.met} onAgain={() => start(screen.p)} onMap={() => go({ s: 'map' })} /></div>
  return <div className={css.root}><TownMap onPick={start} /></div>
}

/* ---------- 마을 지도 ---------- */
function TownMap({ onPick }: { onPick: (p: PlayId) => void }) {
  const alive = useAlive()
  const [busy, setBusy] = useState<PlayId | null>(null)
  useEffect(() => { const t = setTimeout(() => void sayKo('et_hello'), 350); return () => clearTimeout(t) }, [])
  const pick = async (p: PlayId) => {
    if (busy) return
    unlockAudio(); sfx.pop(); setBusy(p)
    await sayKo('et_' + p)
    if (alive()) onPick(p)
  }
  return (
    <div className={css.map}>
      <header className={css.mapTop}>
        <Dundeuni face="cheer" className={css.mapDun} />
        <h1 className={css.mapTitle}>든든 영어 마을</h1>
        <WhoChip />
      </header>
      <div className={css.town}>
        <svg className={css.road} viewBox="0 0 100 150" preserveAspectRatio="none" aria-hidden="true">
          <path d="M25 22 C25 50 75 40 75 22 M50 75 C30 70 25 50 25 22 M50 75 C70 70 75 50 75 22 M50 75 C30 85 25 105 25 128 M50 75 C70 85 75 105 75 128" fill="none" stroke="#F6E7C1" strokeWidth="9" strokeLinecap="round" />
        </svg>
        {HOUSES.map((h, i) => (
          <Tap key={h.id} className={css.house + ' ' + (css['h' + i] ?? '') + (busy === h.id ? ' ' + css.picked : '')} aria-label={PLAY_NAME[h.id]} onTap={() => void pick(h.id)}
            style={{ '--roof': h.roof, '--wall': h.wall } as CSSProperties}>
            <svg viewBox="0 0 120 110" className={css.houseSvg} aria-hidden="true">
              <rect x="16" y="46" width="88" height="60" rx="8" fill="var(--wall)" stroke="#3B3651" strokeWidth="4" />
              <path d="M6 52 L60 8 L114 52 Z" fill="var(--roof)" stroke="#3B3651" strokeWidth="4" strokeLinejoin="round" />
              <rect x="48" y="72" width="24" height="34" rx="11" fill="var(--roof)" stroke="#3B3651" strokeWidth="3.5" />
            </svg>
            <span className={css.houseIcon}>{h.icon}</span>
            <span className={css.houseName}>{PLAY_NAME[h.id]}</span>
          </Tap>
        ))}
      </div>
    </div>
  )
}

/** 노는 사람 고르기: 누를 때마다 형 → 동생(아기 모드) → 둘이 번갈아 */
function WhoChip() {
  const app = useSettings()
  const who = englishSettings.use().who
  const next: Record<Who, Who> = { hyeong: 'dong', dong: 'both', both: 'hyeong' }
  const av = (k: KidId) => { const a = app.avatars[k]; return <Friend kind={a.kind} color={PALETTE[a.color]} mood="happy" className={css.whoPic} /> }
  const label = who === 'both' ? `${nameOf(app, 'hyeong')}·${nameOf(app, 'dong')}` : nameOf(app, who)
  return (
    <Tap className={css.who} aria-label={`노는 사람: ${label}`} onTap={() => {
      const n = next[who]
      englishSettings.patch({ who: n })
      sfx.pop()
      void sayKo('et_who_' + n)
    }}>
      <span className={css.whoPics}>{who === 'both' ? <>{av('hyeong')}{av('dong')}</> : av(who)}</span>
      <span className={css.whoName}>{label}{who === 'dong' ? ' 👶' : ''}</span>
    </Tap>
  )
}

/* ---------- 마무리: 오늘 만난 단어 3~5개를 영어로 한 번씩 ---------- */
function Done({ met, onAgain, onMap }: { met: Word[]; onAgain: () => void; onMap: () => void }) {
  const alive = useAlive()
  const list = met.filter((w, i) => met.findIndex((x) => x.id === w.id) === i).slice(0, 5)
  const [on, setOn] = useState(-1)
  useEffect(() => {
    void (async () => {
      sfx.fanfare()
      await sleep(300)
      await sayKo(list.length ? 'et_done' : 'et_done_short')
      for (let i = 0; i < list.length; i++) {
        if (!alive()) return
        setOn(i)
        await sayWord(list[i])
        await sleep(350)
      }
      if (alive()) setOn(-1)
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={css.done}>
      <Dundeuni face="joy" className={css.doneDun} />
      <div className={css.metRow}>
        {list.map((w, i) => (
          <Tap key={w.id} className={css.met + (on === i ? ' ' + css.metOn : '')} aria-label={w.en} onTap={() => { setOn(i); void sayWord(w) }}>
            <WordPic pic={w.pic} className={css.metPic} />
            <span className={css.en} lang="en">{w.en}</span>
          </Tap>
        ))}
      </div>
      <div className={css.doneBtns}>
        <Tap className={css.bigBtn} onTap={onAgain}>🔁 한 번 더</Tap>
        <Tap className={css.bigBtn + ' ' + css.bigBtnAlt} onTap={onMap}>🗺️ 마을로</Tap>
      </div>
    </div>
  )
}
