import { enOf } from '../../shared/spell'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { GameProps } from '../registry'
import { Tap } from '../../shared/Tap'
import { TitleFriend } from '../../shared/actor/Live'
import { Dundeuni } from '../../shared/Dundeuni'
import { registerLines, say, sayText, stopVoice } from '../../shared/useVoice'
import { sfx, unlockAudio } from '../../shared/sfx'
import { useProfile } from '../../shared/useProfile'
import { useSettings } from '../../shared/settings'
import { galleryOf, kidKey as drawKid } from '../sangsang-dohwaji/progress'
import { COUNTS, LAYOUTS, rulesOf, type Count, type Mode } from './logic'
import { cachedUrl, ensureUrls, PICTURES, pictureJob, sceneJob, type Job } from './pictures'
import { familyPhotos, loadFamily, subscribeFamily } from './photos'
import { PuzzlePlay, type Src } from './PuzzlePlay'
import { finishSticker, hintAtOf, kidKey, levelFor, puzzleStore, recordDone, todayDone } from './progress'
import { isBabyRoom } from '../../shared/room'
import { BabyPuzzle } from './BabyPuzzle'
import css from './puzzle.module.css'
import VOICE from './data/voice.json'

/* 🧩 쏙쏙 퍼즐 — 5~10조각 그림·사진 퍼즐 (형아랑 같이 안에 들어가는 게임)
   기준: 추가 개발 앱/07_퍼즐맞추기_앱제작의뢰서.md (2026-11-30 새로 만듦)
   - 그림 퍼즐 10개(오리지널 그림) · 우리 가족 사진(부모 설정에서 이 기기에만 넣은 사진) · 내 그림(상상도화지 갤러리)
   - 가족 사진은 공개 저장소·배포 주소에 넣지 않음 (CLAUDE.md 5장) */
registerLines(VOICE, '쏙쏙 퍼즐')

type Tab = 'pic' | 'family' | 'mine'
type Screen = { s: 'album' } | { s: 'play'; n: number; src: Src; tab: Tab; count: Count } | { s: 'finish' }

export default function Puzzle(p: GameProps) { return isBabyRoom() ? <BabyPuzzle {...p} /> : <Puzzles {...p} /> }
function Puzzles({ onExit }: GameProps) {
  const { who, avatars } = useProfile()
  const app = useSettings()
  const st = puzzleStore.use()
  const kid = kidKey(who)
  const mode: Mode = who === 'dong' ? 'dong' : 'hyeong'
  const level = mode === 'dong' ? 1 : levelFor(kid)
  const base = rulesOf(mode, level)
  const family = useSyncExternalStore(subscribeFamily, familyPhotos, familyPhotos)
  const drawings = galleryOf(drawKid(who)).use().list
  const mineOn = !app.gamesOff.includes('sangsang-dohwaji') && !app.gamesOff.includes('trace')
  const [tab, setTab] = useState<Tab>('pic')
  const [count, setCount] = useState<Count>(base.count)
  const [screen, setScreen] = useState<Screen>({ s: 'album' })
  useEffect(() => { void loadFamily() }, [])
  useEffect(() => { const t = setTimeout(() => void say('pz_hello'), 350); return () => clearTimeout(t) }, [])

  const go = (n: Screen) => { stopVoice(); setScreen(n) }
  const done = (st.kids[kid]?.done ?? {}) as Record<string, number[]>

  /* 그림 퍼즐·내 그림은 그림(SVG)을 이미지로 한 번 만들어 씀 (렌더가 끝난 뒤 만들고 다시 그림) */
  const [, setTick] = useState(0)
  const items: { src: Src; job?: Job }[] = useMemo(() => {
    if (tab === 'pic') return PICTURES.filter((p) => !st.settings.off.includes(p.id)).map((p) => {
      const job = pictureJob(p, avatars)
      return { job, src: { id: p.id, name: p.name, url: cachedUrl(job.key) ?? '', aspect: 1.6, fact: p.fact, effect: p.effect, sound: p.sound } }
    })
    if (tab === 'family') return family.map((f) => ({ src: { id: f.id, name: '우리 가족 사진', url: f.url, aspect: f.w / f.h, effect: 'hearts' as const } }))
    return mineOn ? [...drawings].reverse().map((d) => {
      const job = sceneJob(d.id, d.scene, avatars)
      return { job, src: { id: 'mine-' + d.id, name: '내 그림', url: cachedUrl(job.key) ?? '', aspect: 1.6, effect: 'sparkle' as const } }
    }) : []
  }, [tab, family, drawings, mineOn, avatars, st.settings.off]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    let live = true
    void ensureUrls(items.flatMap((x) => (x.job ? [x.job] : [])), () => { if (live) setTick((t) => t + 1) }).then((made) => { if (made && live) setTick((t) => t + 1) })
    return () => { live = false }
  }, [items])
  const ready = items.map((x) => ({ ...x, src: x.job ? { ...x.src, url: cachedUrl(x.job.key) ?? '' } : x.src }))

  const start = (src: Src) => { unlockAudio(); sfx.pop(); go({ s: 'play', n: Date.now(), src, tab, count: mode === 'dong' ? base.count : count }) }

  /* 22차 1-5: 그림이 아직 준비되지 않았을 때 눌러도 바로 통통 튀고 이름을 말함 → 준비되면 저절로 시작 (마지막에 누른 것 하나만) */
  const want = useRef<{ id: string; said: boolean } | null>(null)
  const [bump, setBump] = useState({ id: '', n: 0 })
  const press = (src: Src) => {
    if (src.url) { want.current = null; start(src); return }
    unlockAudio(); sfx.pop()
    const w = { id: src.id, said: false }
    want.current = w
    setBump((b) => ({ id: src.id, n: b.n + 1 }))
    void Promise.race([sayText(src.name + '!'), new Promise((r) => setTimeout(r, 1500))]).then(() => { w.said = true; if (want.current === w) setTick((t) => t + 1) })
  }
  useEffect(() => {
    const w = want.current
    if (!w?.said || screen.s !== 'album') return
    const it = ready.find((x) => x.src.id === w.id)
    if (!it) { want.current = null; return }
    if (it.src.url) { want.current = null; start(it.src) }
  }) // eslint-disable-line react-hooks/exhaustive-deps

  if (screen.s === 'play') {
    const rules = { ...base, count: screen.count }
    return (
      <div className={css.root}>
        <PuzzlePlay key={screen.n} src={screen.src} rules={rules} both={who === 'both'} hintAt={hintAtOf()}
          onDone={(h, g) => recordDone(kid, screen.src.id, screen.count, h, g)}
          buttons={<>
            <Tap className="big-btn" onTap={() => go({ ...screen, n: Date.now() })}>🔁 또 하기</Tap>
            <Tap className="big-btn soft" onTap={() => go({ s: 'album' })}>🧩 다른 그림</Tap>
            <Tap className="big-btn soft" onTap={() => go({ s: 'finish' })}>🌙 그만</Tap>
          </>} />
      </div>
    )
  }
  if (screen.s === 'finish') return <div className={css.root}><Finish who={who} onHome={onExit} onAlbum={() => go({ s: 'album' })} /></div>

  const tabs: [Tab, string, string][] = [['pic', '🖼️', '그림'], ['family', '📷', '우리 가족'], ...(mineOn ? [['mine', '🎨', '내 그림'] as [Tab, string, string]] : [])]
  return (
    <div className={css.root}>
      <div className={css.album}>
        <div className={css.albumTop}>
          <h1 className={css.title}><TitleFriend />🧩 쏙쏙 퍼즐</h1>
          {todayDone().length > 0 && <Tap className={'big-btn soft ' + css.byeBtn} onTap={() => go({ s: 'finish' })}>🌙 그만</Tap>}
        </div>
        <div className={css.tabs} role="group" aria-label="앨범">
          {tabs.map(([t, ic, nm]) => (
            <Tap key={t} className={css.tab + (tab === t ? ' ' + css.tabOn : '')} aria-label={nm} aria-pressed={tab === t}
              onTap={() => { sfx.pop(); setTab(t); void say(t === 'pic' ? 'pz_tab_pic' : t === 'family' ? (family.length ? 'pz_tab_family' : 'pz_family_empty') : (drawings.length ? 'pz_tab_mine' : 'pz_mine_empty')) }}>
              <span className={css.tabIc}>{ic}</span><span>{nm}</span>
            </Tap>
          ))}
        </div>
        {mode === 'hyeong' && (
          <div className={css.counts} role="group" aria-label="조각 수">
            {COUNTS.map((c) => (
              <Tap key={c} className={css.countBtn + (count === c ? ' ' + css.countOn : '')} aria-label={`${c}조각`} aria-pressed={count === c}
                onTap={() => { sfx.pop(); setCount(c); void say('pz_count', { vars: { count: String(c) } }) }}>
                <GridIcon c={c} />
              </Tap>
            ))}
          </div>
        )}
        <div className={css.grid} data-scroll>
          {ready.map(({ src }) => {
            const got = done[src.id] ?? []
            return (
              <Tap key={src.id} className={css.card + (got.length ? '' : ' ' + css.cardNew)} aria-label={src.name} onTap={() => press(src)}>
                <span key={bump.id === src.id ? bump.n : 0} className={bump.id === src.id ? css.bump : undefined} style={{ display: 'block' }}>
                {src.url ? <img src={src.url} alt="" draggable={false} className={css.thumb} style={{ aspectRatio: String(Math.max(1, Math.min(1.6, src.aspect))) }} />
                  : <span className={css.thumb} style={{ display: 'block', aspectRatio: '1.6', background: '#F3E6EC' }} />}
                </span>
                {enOf(src.name) && <span className={css.nm}>{src.name} <small lang="en">{enOf(src.name)}</small></span>}
                {got.length > 0 && <span className={css.badges} aria-label="맞춘 퍼즐">{got.map((c) => <span key={c} className={css.badge}>⭐</span>)}</span>}
              </Tap>
            )
          })}
          {!items.length && (
            <div className={css.empty}>
              <Dundeuni face="joy" className={css.emptyDun} />
              <p className="sub">{tab === 'family' ? '어른 설정 › 「상상 놀이 › 쏙쏙 퍼즐」에서 태블릿 사진을 넣으면 우리 가족 퍼즐이 생겨요. (사진은 이 태블릿에만 저장돼요)' : '상상도화지에서 「다 그렸어!」 한 그림이 여기 퍼즐이 돼요.'}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/* 조각 수 그림 버튼 (숫자 대신 칸 그림) */
function GridIcon({ c }: { c: Count }) {
  const rows = LAYOUTS[c]
  return (
    <svg viewBox="0 0 100 76" aria-hidden="true">
      {rows.flatMap((n, r) => Array.from({ length: n }, (_, k) => (
        <rect key={r + '-' + k} x={4 + k * (92 / n)} y={4 + r * (68 / rows.length)} width={92 / n - 4} height={68 / rows.length - 4} rx="5" fill={['#F7B4C4', '#9ED1FF', '#C6E58A', '#FFE27A', '#D9C7F5'][(r * 2 + k) % 5]} stroke={['#D98299', '#6DAEE6', '#93C25A', '#E3B93E', '#A893D6'][(r * 2 + k) % 5]} strokeWidth="2.5" /* 24차: 남색 테두리 → 칸 색의 진한 톤 */ />
      )))}
    </svg>
  )
}

function Finish({ who, onHome, onAlbum }: { who: ReturnType<typeof useProfile>['who']; onHome: () => void; onAlbum: () => void }) {
  const n = useMemo(() => todayDone().length, [])
  useEffect(() => {
    if (finishSticker(who)) sfx.fanfare()
    void say(n ? 'pz_bye' : 'pz_bye_none', { vars: { count: String(n) } })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={'screen ' + css.finish}>
      <h2 className={css.finTitle}>오늘은 여기까지!</h2>
      <div className={css.pieces} aria-hidden="true">{Array.from({ length: Math.min(12, n) }, (_, i) => <span key={i} style={{ animationDelay: i * 0.15 + 's' }}>🧩</span>)}</div>
      <Dundeuni face="joy" className={css.emptyDun} />
      <div className="start-row">
        <Tap className="big-btn" onTap={onHome}>🌈 상상 놀이로</Tap>
        <Tap className="big-btn soft" onTap={onAlbum}>🧩 앨범으로</Tap>
      </div>
    </div>
  )
}
