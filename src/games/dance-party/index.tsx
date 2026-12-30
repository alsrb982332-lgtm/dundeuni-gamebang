import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { GameProps } from '../registry'
import { Tap } from '../../shared/Tap'
import { Dundeuni } from '../../shared/Dundeuni'
import { FaceBuddy } from '../../shared/FaceBuddy'
import { cores } from '../../shared/actor/engine'
import { Actor } from '../../shared/actor/Actor'
import { MonsterView } from '../monster-lab/MonsterView'
import { latest } from '../monster-lab/store'
import { LiveFriend as Friend, TitleFriend } from '../../shared/actor/Live'
import { useClay } from '../../shared/art/clay'
import { registerLines, say, stopVoice } from '../../shared/useVoice'
import { sfx, unlockAudio } from '../../shared/sfx'
import { useSettings } from '../../shared/settings'
import { isBabyRoom, roomKid } from '../../shared/room'
import { createStore, todayKey } from '../../shared/storage'
import { useAlive } from '../../shared/useAlive'
import { useComplete } from '../../shared/useComplete'
import { addSticker, countFor, stickerStore } from '../../shared/useStickers'
import { noteUse } from '../../parent/usage'
import { Player, type Layer } from './engine'
import { babyMove, BABY_MOVES, lineAt, moveAt, MOVES, pickFreezes, SONG_MAX, STICKER_MAX, timeline, type MoveId, type Song } from './logic'
import VOICE from './data/voice.json'
import { BabyMenu, BackButton, CardPics } from '../../shared/baby/BabyMenu'
import babyCss from '../../shared/baby/baby.module.css'
import { Pic } from '../../shared/art/Pic'
import css from './dance.module.css'

/* 💃 든든 댄스파티 (19차 D) — 형 방: 상상 놀이 안 / 동생 방: 동물 소리 놀이 안 「아기 댄스파티」
   - 놀이 3가지: 따라 춤 · 얼음 땡 춤 · 꼬마 지휘자 (동생 방은 아기 댄스파티 — 화면을 톡 누르면 동작이 바뀜)
   - 노래는 전래 동요·옛 민요 멜로디 + 새 가사, 든든이 주제곡 (docs: MUSIC_CREDITS.md) — 악보로 직접 연주, 음원 파일 없음
   - 채점 없음 · 카메라·마이크 안 씀 · 한 곡 끝나면 멈춤 (한 곡 더는 아이가 누를 때만, 한 번에 최대 3곡)
   - 화면 움직임은 오디오 시계(Clock) 기준 → 소리와 어긋나지 않음. 조명은 천천히 opacity 만 (번쩍임 없음) */
registerLines(VOICE, '든든 댄스파티')

const SONGS: Song[] = Object.entries(import.meta.glob('./data/songs/*.json', { eager: true, import: 'default' }))
  .sort(([a], [b]) => a.localeCompare(b)).map(([, v]) => v as Song)
export const songsFor = (baby: boolean) => SONGS.filter((s) => !baby || s.baby)

type Rec = { version: 1; plays: Record<string, number>; total: number }
export const danceStore = createStore<Rec>('dance', { version: 1, plays: {}, total: 0 })

type Mode = 'follow' | 'freeze' | 'conductor'
const MODES: { id: Mode; pic: string; name: string }[] = [
  { id: 'follow', pic: '🕺', name: '따라 춤' },
  { id: 'freeze', pic: '🧊', name: '얼음 땡 춤' },
  { id: 'conductor', pic: '🥁', name: '꼬마 지휘자' },
]
type Screen = { s: 'pick' } | { s: 'safety'; song: Song } | { s: 'play'; song: Song; n: number } | { s: 'end'; song: Song } | { s: 'enough' }

export default function DanceParty(_: GameProps) {
  const baby = isBabyRoom()
  const set = useSettings()
  const [screen, setScreen] = useState<Screen>({ s: 'pick' })
  const [mode, setMode] = useState<Mode>('follow')
  const [together, setTogether] = useState(false)
  const played = useRef(0)
  const safetyDone = useRef(false)
  const go = (n: Screen) => { stopVoice(); setScreen(n) }
  const startSong = (song: Song) => {
    unlockAudio()
    if (played.current >= SONG_MAX) return go({ s: 'enough' })
    if (set.danceSafety !== false && !safetyDone.current) return go({ s: 'safety', song })
    noteUse('dance-party', baby ? 'baby' : mode, baby ? '아기 댄스파티' : MODES.find((m) => m.id === mode)!.name)
    go({ s: 'play', song, n: Date.now() })
  }
  return (
    <div className={css.root}>
      <Lights />
      {baby && screen.s !== 'pick' && <BackButton onTap={() => go({ s: 'pick' })} />}
      {screen.s === 'pick' && <Pick baby={baby} mode={mode} setMode={setMode} together={together} setTogether={setTogether} onPick={startSong} />}
      {screen.s === 'safety' && <Safety onOk={() => { safetyDone.current = true; startSong(screen.song) }} />}
      {screen.s === 'play' && (
        <Stage key={screen.n} song={screen.song} mode={baby ? 'follow' : mode} baby={baby} together={together && !baby}
          onEnd={() => { played.current++; go({ s: 'end', song: screen.song }) }} onQuit={() => go({ s: 'pick' })} />
      )}
      {screen.s === 'end' && (
        <End last={played.current >= SONG_MAX} onMore={() => startSong(screen.song)} onPick={() => go({ s: 'pick' })} />
      )}
      {screen.s === 'enough' && <Enough />}
    </div>
  )
}

/* 무대 조명: 미리 그린 빛 3개가 아주 천천히 밝아졌다 어두워짐 (1초에 3번 넘게 깜빡이지 않음) */
function Lights() {
  return <div className={css.lights} aria-hidden="true"><i /><i /><i /></div>
}

function Pick({ baby, mode, setMode, together, setTogether, onPick }: {
  baby: boolean; mode: Mode; setMode: (m: Mode) => void; together: boolean; setTogether: (v: boolean) => void; onPick: (s: Song) => void
}) {
  const alive = useAlive()
  const rec = danceStore.use()
  useEffect(() => { const t = setTimeout(() => void say(baby ? 'dp_hello_baby' : 'dp_hello'), 300); return () => clearTimeout(t) }, [baby])
  /* 많이 고른 곡이 앞으로 (처음엔 든든이 댄스부터) */
  const list = useMemo(() => {
    const l = songsFor(baby)
    return [...l].sort((a, b) => (rec.plays[b.id] ?? 0) - (rec.plays[a.id] ?? 0) || l.indexOf(a) - l.indexOf(b))
  }, [baby]) // eslint-disable-line react-hooks/exhaustive-deps
  if (baby) return <BabyMenu title="아기 댄스파티" intro="dp_hello_baby" items={list.map((s) => ({ id: s.id, name: s.title, art: <CardPics e={[s.pic]} /> }))} onOpen={(id) => onPick(list.find((s) => s.id === id)!)} />
  return (
    <div className={css.page}>
      <h1 className={css.title}><TitleFriend play="cheer" />💃 {baby ? '아기 댄스파티' : '든든 댄스파티'}</h1>
      {!baby && (
        <div className={css.modes}>
          {MODES.map((m) => (
            <Tap key={m.id} className={css.mode} aria-pressed={mode === m.id} aria-label={m.name}
              onTap={() => { sfx.pop(); setMode(m.id); void say('dp_mode_' + m.id) }}>
              <span aria-hidden="true">{m.pic}</span><b>{m.name}</b>
            </Tap>
          ))}
          <Tap className={css.mode} aria-pressed={together} aria-label="둘이 같이"
            onTap={() => { sfx.pop(); setTogether(!together); if (!together) void say('dp_together') }}>
            <span aria-hidden="true">👫</span><b>둘이 같이</b>
          </Tap>
        </div>
      )}
      <div className={css.songs}>
        {list.map((s) => (
          <Tap key={s.id} className={css.song} aria-label={s.title} onTap={() => { sfx.pop(); if (alive()) onPick(s) }}>
            <span className={css.songPic} aria-hidden="true">{s.pic}</span>
            <b>{s.title}</b>
          </Tap>
        ))}
      </div>
    </div>
  )
}

function Safety({ onOk }: { onOk: () => void }) {
  useEffect(() => { const t = setTimeout(() => void say('dp_safety'), 250); return () => clearTimeout(t) }, [])
  return (
    <div className={css.page}>
      <Dundeuni face="cheer" className={css.bigDun} />
      {!isBabyRoom() && <p className={css.bubble}>춤추기 전에 주변에 부딪힐 것이 없는지<br />엄마 아빠랑 확인하자!</p>}
      <Tap className={css.bigBtn} onTap={() => { sfx.pop(); onOk() }}>{isBabyRoom() ? <Pic e="👍" className={css.bOk} /> : '👍 확인했어요'}</Tap>
    </div>
  )
}

const LAYERS: { id: Layer; pic: string; name: string; friend: 'bear' | 'bunny' | 'chick' | 'cat' }[] = [
  { id: 'drum', pic: '🥁', name: '북', friend: 'bear' },
  { id: 'tamb', pic: '🔔', name: '탬버린', friend: 'bunny' },
  { id: 'xylo', pic: '🎹', name: '실로폰', friend: 'chick' },
  { id: 'maracas', pic: '🎶', name: '마라카스', friend: 'cat' },
]

function Stage({ song, mode, baby, together, onEnd, onQuit }: { song: Song; mode: Mode; baby: boolean; together: boolean; onEnd: () => void; onQuit: () => void }) {
  const set = useSettings()
  const alive = useAlive()
  const done = useComplete()
  const stageRef = useRef<HTMLDivElement>(null)
  const barRef = useRef<HTMLDivElement>(null)
  const player = useRef<Player | null>(null)
  const [move, setMove] = useState<MoveId>('wave')
  const [line, setLine] = useState(-1)
  const [frozen, setFrozen] = useState(false)
  const [layers, setLayers] = useState<Layer[]>([])
  const [speed, setSpeed] = useState(1)
  const [hop, setHop] = useState(0)
  const babyPick = useRef<{ move: MoveId; line: number } | null>(null)

  useEffect(() => {
    const p = Player.create(song, {
      groove: mode !== 'conductor',
      freezes: mode === 'freeze' ? pickFreezes(song, timeline(song)) : [],
      holdSecs: () => 2 + Math.random() * 1.5,
      onFreeze: (on) => { if (!alive()) return; setFrozen(on); void say(on ? 'dp_freeze' : 'dp_go') },
      onEnd: () => {
        if (!alive()) return
        done({
          origin: stageRef.current, big: true, sound: 'clap',
          say: () => say('dp_end'),
          save: () => {
            danceStore.set((r) => ({ ...r, total: r.total + 1, plays: { ...r.plays, [song.id]: (r.plays[song.id] ?? 0) + 1 } }))
            const today = stickerStore.get().list.filter((x) => x.day === todayKey())
            if (countFor(today, 'dance-party') < STICKER_MAX) addSticker('dance-party', { icon: song.pic, who: roomKid() })
          },
        })
        setTimeout(() => alive() && onEnd(), 1600)
      },
    })
    if (!p) { onQuit(); return }
    player.current = p
    p.start()
    let raf = 0, lastMove: MoveId | null = null, lastLine = -2, lastStep = ''
    const loop = () => {
      raf = requestAnimationFrame(loop) /* 22차 1-3: 다음 그림을 먼저 예약 */
      const st = p.state()
      const mv0 = moveAt(p.tl, st.beat)
      const li = lineAt(p.tl, st.beat)
      let mv = baby ? babyMove(mv0) : mv0
      if (baby && babyPick.current && babyPick.current.line === li) mv = babyPick.current.move
      if (mv !== lastMove) {
        lastMove = mv; setMove(mv)
        if (!baby && mode !== 'conductor' && !st.frozen && st.beat > 0.01) void say('mv_' + mv)
      }
      if (li !== lastLine) { lastLine = li; setLine(li); if (baby && li > 0 && li % 2 === 0 && !st.frozen) void say('dp_clap') } /* 19차 4-4 손뼉 세기: 아기 방은 두 줄마다 「하나, 둘, 셋, 짝!」 */
      /* 15차 E (형 방): 박자마다 손을 번갈아(6·7) 들고 네 번째엔 만세(4), 「얼음!」이면 깜짝(3) — 화면의 배우 모두 */
      const step = st.frozen ? 'ice' : String(Math.floor(st.beat))
      if (step !== lastStep) {
        lastStep = step
        const b = Math.floor(st.beat)
        let k = 0
        for (const c of cores) if (stageRef.current?.contains(c.host)) { c.pose(st.frozen ? 3 : [6, 0, 7, 4][(b + k) % 4]); k++ }
      }
      if (barRef.current) barRef.current.style.transform = `scaleX(${Math.min(1, st.beat / p.tl.total)})`
      const spb = 60 / (song.bpm * p.getSpeed())
      stageRef.current?.style.setProperty('--beat', spb.toFixed(3) + 's')
    }
    raf = requestAnimationFrame(loop)
    void say(baby ? 'dp_baby_tap' : 'dp_mode_' + mode)
    const vis = () => { if (document.hidden) { p.stop(); onQuit() } }
    document.addEventListener('visibilitychange', vis)
    return () => { cancelAnimationFrame(raf); p.stop(); document.removeEventListener('visibilitychange', vis) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const toggleLayer = (l: Layer) => {
    const p = player.current; if (!p) return
    const on = !p.layers.has(l)
    if (on) p.layers.add(l); else p.layers.delete(l)
    setLayers([...p.layers])
    if (on) void say('dp_' + l)
    sfx.pop()
  }
  const changeSpeed = (s: number) => {
    const next = speed === s ? 1 : s
    setSpeed(next); player.current?.setSpeed(next); sfx.pop()
    if (next !== 1) void say(next < 1 ? 'dp_slow' : 'dp_fast')
  }
  const babyTap = () => {
    if (!baby) return
    const cur = babyPick.current?.move ?? move
    const next = BABY_MOVES[(BABY_MOVES.indexOf(cur) + 1) % BABY_MOVES.length]
    babyPick.current = { move: next, line }
    setMove(next); setHop((h) => h + 1); sfx.pop()
  }
  const kid = roomKid()
  const clay = useClay()
  const last = useMemo(() => (clay ? latest() : null), [clay]) /* 16차: 가장 최근에 만든 괴물 */
  const friends = LAYERS.filter((l) => layers.includes(l.id))
  const dancers: { key: string; el: ReactNode }[] = [
    { key: 'dun', el: <Dundeuni face={clay ? 'basic' : frozen ? 'surprise' : 'joy'} className={css.dun} /> },
    ...(together ? (['hyeong', 'dong'] as const).map((k) => ({ key: k, el: <FaceBuddy kid={k} mood="cheer" className={css.kid} /> }))
      : [{ key: kid, el: <FaceBuddy kid={kid} mood="cheer" className={css.kid} /> }]),
    ...friends.map((f) => ({ key: f.id, el: clay && f.friend === 'cat' ? last ? <MonsterView recipe={last.r} dance={frozen ? undefined : line + 1} className={css.kid} label="춤추는 괴물" /> : <Actor who="monster" className={css.kid} style={{ aspectRatio: '132 / 166' }} /> : <Friend kind={f.friend} mood="happy" className={css.kid} /> })),
  ].slice(0, clay ? 5 : 4)
  const mv = MOVES[move]
  const lyric = line >= 0 ? player.current?.tl.lines[line]?.text : ''
  return (
    <div ref={stageRef} className={css.stage} style={{ ['--beat' as string]: (60 / song.bpm).toFixed(3) + 's' } as CSSProperties}
      onPointerDown={baby ? babyTap : undefined}>
      {!baby && <div className={css.bar}><div ref={barRef} /></div>}
      <div className={css.card + (frozen ? ' ' + css.cardFrozen : '')} key={frozen ? 'ice' : move} aria-live="polite">
        <span aria-hidden="true">{frozen ? '🧊' : mv.pic}</span>
        {set.danceLyrics && <b>{frozen ? '얼음!' : mv.name}</b>}
      </div>
      <div className={css.floor}>
        {dancers.map((d, i) => (
          <div key={d.key + (baby ? hop : '')} className={[css.dancer, css['m_' + move], frozen ? css.frozen : '', baby && hop ? css.hop : ''].join(' ')}
            style={{ ['--i' as string]: i, ['--n' as string]: dancers.length } as CSSProperties}>
            {d.el}
          </div>
        ))}
      </div>
      {set.danceLyrics && lyric && <p className={css.lyric}>{lyric}</p>}
      {mode === 'conductor' && (
        <div className={css.conductor} onPointerDown={(e) => e.stopPropagation()}>
          <div className={css.insts}>
            {LAYERS.map((l) => (
              <Tap key={l.id} className={css.inst} aria-pressed={layers.includes(l.id)} aria-label={l.name} onTap={() => toggleLayer(l.id)}>
                <span aria-hidden="true">{l.pic}</span>{set.danceLyrics && <small>{l.name}</small>}
              </Tap>
            ))}
          </div>
          <div className={css.speeds}>
            <Tap className={css.inst} aria-pressed={speed < 1} aria-label="느리게" onTap={() => changeSpeed(0.8)}><span aria-hidden="true">🐢</span></Tap>
            <Tap className={css.inst} aria-pressed={speed > 1} aria-label="빠르게" onTap={() => changeSpeed(1.25)}><span aria-hidden="true">🐇</span></Tap>
          </div>
        </div>
      )}
    </div>
  )
}

function End({ last, onMore, onPick }: { last: boolean; onMore: () => void; onPick: () => void }) {
  const alive = useAlive()
  useEffect(() => {
    const t = setTimeout(() => { void (async () => { if (last) { await say('dp_enough') } else { await say('dp_more') } })() }, 1200)
    return () => clearTimeout(t)
  }, [last])
  return (
    <div className={css.page}>
      <div className={css.bowRow}><Dundeuni face="cheer" className={css.bigDun} /><FaceBuddy mood="cheer" className={css.bowKid} /></div>
      {last
        ? <p className={css.bubble}>오늘은 여기까지! 내일 또 춤추자! 🌙</p>
        : isBabyRoom() ? (
          <div className={css.endBtns}>
            <Tap className={babyCss.arrow} aria-label="한 곡 더" onTap={() => { sfx.pop(); if (alive()) onMore() }}><Pic e="🔁" className={babyCss.arrowPic} /></Tap>
            <Tap className={babyCss.arrow} aria-label="다른 노래" onTap={() => { sfx.pop(); onPick() }}><Pic e="🎵" className={babyCss.arrowPic} /></Tap>
          </div>
        ) : (
          <div className={css.endBtns}>
            <Tap className={css.bigBtn} onTap={() => { sfx.pop(); if (alive()) onMore() }}>🔁 한 곡 더</Tap>
            <Tap className={css.bigBtn + ' ' + css.soft} onTap={() => { sfx.pop(); onPick() }}>🎵 다른 노래</Tap>
          </div>
        )}
    </div>
  )
}

function Enough() {
  useEffect(() => { const t = setTimeout(() => void say('dp_enough'), 300); return () => clearTimeout(t) }, [])
  return (
    <div className={css.page}>
      <Dundeuni face="sleep" className={css.bigDun} />
      <p className={css.bubble}>오늘은 여기까지! 내일 또 춤추자! 🌙</p>
    </div>
  )
}
