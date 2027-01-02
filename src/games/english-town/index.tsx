import { lazy, Suspense, useEffect, useState, type CSSProperties } from 'react'
import { guestsOf } from '../registry'
import { GameArt } from '../../shared/art/Art'
import { goThenSay, stopVoice } from '../../shared/useVoice'
import { ROOM } from '../../shared/room'
import type { GameProps } from '../registry'
import { Tap } from '../../shared/Tap'
import { Dundeuni } from '../../shared/Dundeuni'
import { Friend, PALETTE } from '../../shared/art/Art'
import { nameOf, useSettings } from '../../shared/settings'
import { setVoiceVars } from '../../shared/useVoice'
import { sfx, unlockAudio } from '../../shared/sfx'
import { useAlive } from '../../shared/useAlive'
import { sleep } from '../../shared/storage'
import { HouseIcon } from './HouseIcon'
import { PlayHeader } from './PlayHeader'
import { englishSettings, REST, PLAY_NAME, startPlay, type KidId, type PlayId, type Who, useKid } from './progress'
import { PARROT_ROOM, SONG_ROOM } from './course'
import { DailyPath, MailboxBtn, MailOverlay, TownLayer } from './daily/Daily'
import { hushEnglish, sayKo, sayWord } from './voice'
import { WordPic } from './ui'
import type { Word } from './logic'
import css from './english.module.css'
import { sayPhrase } from './phrases'
import { useLearnClock } from '../../shared/learn/learnClock'

/* 🏡 든든 영어 마을 — 영어 놀이 5개 (메인 카드, 12차 2026-12-07)
   기준: 추가 개발 앱/09_든든이영어마을_통합앱개발서.md
   - 마을 지도에 집 5채: 동물 풍선 팡 · 알파벳 기차 · 든든이 심부름 · 별 잇기 · 앵무새 따라쟁이
   - 지도 오른쪽 위에서 노는 사람(형 · 동생 = 아기 모드 · 둘이 번갈아)을 고름 — 게임방의 「누가 놀까」는 4차에 없어져서 여기서만
   - 한 판이 끝나면 마무리 화면(오늘 만난 단어 다시 듣기) → 지도. 다음 판은 저절로 시작하지 않음
   확장 과정 (10번 개발서, 2026-12-07): 그림책 도서관 · 자주 보는 단어 · 소리 합치기 공장 · 전화 놀이 · 파닉스 2단계(🔒 부모 설정에서 열기) · 노래방(꺼 둠)
   + 지도 위 「오늘 갈 길」·우체통·마을 꾸미기. 아기 모드(동생)는 09번 놀이 + 그림책(들려줘)만 */
const Balloon = lazy(() => import('./games/Balloon'))
const Train = lazy(() => import('./games/Train'))
const Errand = lazy(() => import('./games/Errand'))
const Star = lazy(() => import('./games/Star'))
const Parrot = lazy(() => import('./games/ParrotEcho'))
const Library = lazy(() => import('./courses/library/Library'))
const Sight = lazy(() => import('./courses/sight-words/Sight'))
const Blend = lazy(() => import('./courses/blending-factory/Blend'))
const Talk = lazy(() => import('./courses/talk-time/Talk'))
const SongRoom = lazy(() => import('./courses/song-room/SongRoom'))
const Plus = lazy(() => import('./courses/phonics-plus/Plus'))
const Fishing = lazy(() => import('./courses/fishing/EnFishing'))
const Spell = lazy(() => import('./courses/spelling/SpellShop'))
const EggPop = lazy(() => import('./courses/egg-pop/EggPop'))
/* 25번 5장: 문장 기차 (한글 마을 「English 기차」와 같은 화면·기록) */
const SenTrain = lazy(() => import('./courses/sen-train/SenTrain'))
const VIEW = { balloon: Balloon, train: Train, errand: Errand, star: Star, parrot: Parrot, library: Library, sight: Sight, blend: Blend, talk: Talk, song: SongRoom, plus: Plus, fishing: Fishing, spell: Spell, eggpop: EggPop, sentrain: SenTrain }

/** 놀이 화면이 받는 것 — who: 놀이별로 정해진 사람 (둘이 번갈아는 풍선 팡·심부름만) */
export type PlayProps = { who: Who; onDone: (met: Word[]) => void }

const HOUSES: { id: PlayId; roof: string; wall: string }[] = [
  { id: 'balloon', roof: '#FF9AA8', wall: '#FFF1F2' },
  { id: 'train', roof: '#7CC9D8', wall: '#EAF8FB' },
  { id: 'errand', roof: '#F2B84B', wall: '#FFF6E0' },
  { id: 'star', roof: '#9D8BE0', wall: '#F1EDFF' },
  { id: 'parrot', roof: '#8CC56F', wall: '#EEF8E6' },
  { id: 'library', roof: '#E8A07A', wall: '#FFF3E8' },
  { id: 'sight', roof: '#6FB7E8', wall: '#EAF4FF' },
  { id: 'blend', roof: '#B59BE0', wall: '#F4EEFF' },
  { id: 'talk', roof: '#F49AC1', wall: '#FFEFF6' },
  { id: 'song', roof: '#F2B84B', wall: '#FFF8E1' },
  { id: 'plus', roof: '#9CCB7E', wall: '#EFF8E8' },
  { id: 'fishing', roof: '#6BB3F0', wall: '#E6F4FF' },
  { id: 'spell', roof: '#F49AC1', wall: '#FFF0F6' },
  { id: 'eggpop', roof: '#8CC56F', wall: '#F1FAE8' },
  { id: 'sentrain', roof: '#F47C7C', wall: '#FFF1EE' },
]
const OLD: PlayId[] = ['balloon', 'train', 'errand', 'star', 'parrot']
/** 노래방은 개발만 해 둠: 켜기 전에는 개발 서버(npm run dev)에서만 「🔧」 표시와 함께 보임 */
const songShown = SONG_ROOM || import.meta.env.DEV

type Screen = { s: 'map' } | { s: 'play'; p: PlayId; n: number } | { s: 'done'; p: PlayId; met: Word[] }

export default function EnglishTown({ openGuest }: GameProps) {
  useLearnClock() /* 19차 4-5: 하루 학습 시간 */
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
        {screen.p !== 'eggpop' && screen.p !== 'sentrain' && <PlayHeader p={screen.p} />}
        <div className={css.playArea}>
          <Suspense fallback={<div className={css.wait}><Dundeuni face="cheer" className={css.waitPic} /></div>}>
            <V key={screen.n} who={whoFor(screen.p)} onDone={(met) => go({ s: 'done', p: screen.p, met })} />
          </Suspense>
        </div>
        <Tap className={css.backMap} aria-label="영어 마을 지도로" onTap={() => { sfx.pop(); go({ s: 'map' }) }}>🗺️</Tap>
      </div>
    )
  }
  if (screen.s === 'done') return <div className={css.root}><Done met={screen.met} onAgain={() => start(screen.p)} onMap={() => go({ s: 'map' })} /></div>
  return <div className={css.root}><TownMap onPick={start} onGuest={openGuest} /></div>
}

/* ---------- 마을 지도 ---------- */
function TownMap({ onPick, onGuest }: { onPick: (p: PlayId) => void; onGuest?: (id: string) => void }) {
  const alive = useAlive()
  const set = englishSettings.use()
  const k: KidId = set.who === 'both' ? 'hyeong' : set.who
  const baby = set.who === 'dong'
  const st = useKid(k)
  const [busy, setBusy] = useState<PlayId | null>(null)
  const [mail, setMail] = useState(false)
  const [deco, setDeco] = useState(false)
  useEffect(() => { const t = setTimeout(() => void sayKo(!baby && st.newMail ? 'et_daily_done' : 'et_hello'), 350); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const locked = (p: PlayId) => p === 'plus' && !set.plusOpen
  const pick = async (p: PlayId) => {
    if (busy || deco) return
    unlockAudio(); sfx.pop()
    if (locked(p)) { void sayKo('et_locked'); return }
    setBusy(p)
    stopVoice() /* 23차: 집에 들어가는 누름 — 앞 안내 정리 */
    /* 19차 3-2: 누르면 먼저 들어가고 집 이름은 들어가면서 (첫 문제까지 4초 안) */
    void goThenSay(() => onPick(p), 'et_' + p)
  }
  const houses = HOUSES.filter((h) => (h.id === 'song' ? songShown : h.id === 'parrot' && !PARROT_ROOM ? false : baby ? OLD.includes(h.id) || h.id === 'library' || h.id === 'fishing' : set.showRest || !REST.includes(h.id)))
  return (
    <div className={css.map}>
      <header className={css.mapTop}>
        <Dundeuni face="cheer" className={css.mapDun} />
        <h1 className={css.mapTitle}>든든 영어 마을</h1>
        <WhoChip />
      </header>
      {!baby && set.who !== 'both' && <DailyPath kid={k} onPick={(p) => void pick(p)} />}
      {/* 23번: 앵무새 집이 빠져 14칸이면 마지막 줄이 비지 않게 나눠 채움 */}
      <div className={css.town3} data-n={houses.length + (baby ? 0 : 1 + (onGuest && guestsOf('english-town').some((g) => g.id === 'alpha-monster') ? 1 : 0))}>
        {houses.map((h) => (
          <Tap key={h.id} className={css.house + (busy === h.id ? ' ' + css.picked : '') + (locked(h.id) ? ' ' + css.houseLocked : '')} aria-label={PLAY_NAME[h.id] + (locked(h.id) ? ' (잠김)' : '')} onTap={() => void pick(h.id)}
            style={{ '--roof': h.roof, '--wall': h.wall } as CSSProperties}>
            <svg viewBox="0 0 120 110" className={css.houseSvg} aria-hidden="true">
              <rect x="16" y="46" width="88" height="60" rx="8" fill={h.wall} stroke="#3B3651" strokeWidth="4" />
              <path d="M6 52 L60 8 L114 52 Z" fill={h.roof} stroke="#3B3651" strokeWidth="4" strokeLinejoin="round" />
              <rect x="48" y="72" width="24" height="34" rx="11" fill={h.roof} stroke="#3B3651" strokeWidth="3.5" />
            </svg>
            <HouseIcon id={h.id} className={css.houseIcon} />
            <span className={css.houseName}>{PLAY_NAME[h.id]}{h.id === 'song' && !SONG_ROOM ? ' 🔧' : ''}</span>
            {locked(h.id) && <span className={css.houseLock}>🔒</span>}
          </Tap>
        ))}
        {/* 18차: 알파벳 몬스터 집 (상상 놀이에서 이사 — 형 방) */}
        {!baby && onGuest && guestsOf('english-town').some((g) => g.id === 'alpha-monster') && (
          <Tap className={css.house + (busy ? ' ' + css.picked : '')} aria-label="알파벳 몬스터" style={{ '--roof': '#8CC56F', '--wall': '#F1FAE8' } as CSSProperties}
            onTap={() => { if (busy || deco) return; unlockAudio(); sfx.pop(); stopVoice(); void goThenSay(() => { if (alive()) onGuest('alpha-monster') }, 'game_alpha-monster') }}>
            <svg viewBox="0 0 120 110" className={css.houseSvg} aria-hidden="true">
              <rect x="16" y="46" width="88" height="60" rx="8" fill="#F1FAE8" stroke="#3B3651" strokeWidth="4" />
              <path d="M6 52 L60 8 L114 52 Z" fill="#8CC56F" stroke="#3B3651" strokeWidth="4" strokeLinejoin="round" />
              <rect x="48" y="72" width="24" height="34" rx="11" fill="#8CC56F" stroke="#3B3651" strokeWidth="3.5" />
            </svg>
            <GameArt id="monster-maker" className={css.houseIcon} />
            <span className={css.houseName}>알파벳 몬스터</span>
          </Tap>
        )}
        {!baby && <MailboxBtn kid={k} onOpen={() => setMail(true)} />}
        {!baby && <TownLayer kid={k} decorate={deco} onDone={() => setDeco(false)} />}
      </div>
      {mail && <MailOverlay kid={k} onClose={() => setMail(false)} onDecorate={() => { setMail(false); setDeco(true) }} />}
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
  if (ROOM) return null /* 18차: 형제별 방 — 노는 사람은 방이 정함 */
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
function Done({ met, onAgain: again, onMap: map }: { met: Word[]; onAgain: () => void; onMap: () => void }) {
  const onAgain = () => { hushEnglish(); void sayPhrase('One more!'); again() }
  const onMap = () => { hushEnglish(); void sayPhrase('Bye-bye!'); map() }
  const alive = useAlive()
  const list = met.filter((w, i) => met.findIndex((x) => x.id === w.id) === i).slice(0, 5)
  const [on, setOn] = useState(-1)
  useEffect(() => {
    void (async () => {
      sfx.fanfare()
      await sleep(300)
      await sayPhrase('All done!') /* 19차 4-3 생활 영어 */
      if (!alive()) return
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
