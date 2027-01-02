import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimalPal, PalPic } from '../../shared/art/characters/animalpals/AnimalPal'
import { BigWord, useBigWord } from '../../shared/BigWord'
import { ListenButton } from '../../shared/ListenButton'
import { Pic } from '../../shared/art/Pic'
import { Tap } from '../../shared/Tap'
import { withAuto } from '../../shared/audioBus'
import { hearWord } from '../../shared/heardWords'
import { usePace } from '../../shared/pace'
import { isBabyRoom } from '../../shared/room'
import { sfx } from '../../shared/sfx'
import { useAlive } from '../../shared/useAlive'
import { warm } from '../snack-bots/talk'
import { hush, talk } from './say'
import { RaceView } from './RaceView'
import { Relay, RelayPodium, type RelayEnd } from './Relay'
import { addMedals, medalStore, pickable } from './medals'
import { Zoo } from './Zoo'
import { animal, COURSE, imA, isBug, isNth, PLACE, TEAM, up, WHO, type Course, type Say } from './lines'
import { bugTeam } from './bugs'
import { sleep } from '../../shared/storage'
import { ME } from './traits'
import { raceStore, stageOf, winnerOf } from './quiz'
import type { Track } from '../../shared/art/characters/animalpals/animalpals.js'
import css from './race.module.css'

/* effects-ok-file: 축하는 결승선(RaceView 의 useComplete) 한 번 */
/* 27번 의뢰서 (2027-01-01): 동물 달리기 — 형 방 수·생각 놀이터, 동생 방 동물 소리 놀이 안
   고르기(땅·바다·하늘·이어달리기) → 동물 → 경주(문 앞 문제) → 시상대. 다음 판은 저절로 시작하지 않음 */
type Step = { s: 'home' } | { s: 'pick'; course: Course; team: string[] } | { s: 'race'; course: Course; team: string[]; n: number } | { s: 'end'; course: Course; ids: string[] }
const LEGS: Track[] = ['land', 'sea', 'sky']
const CARDS: Course[] = ['land', 'sea', 'sky', 'relay']

/** 형 방 = 이어달리기 하나 (31번) · 동생 방 = 땅·바다·하늘·이어달리기 (27번 그대로) */
export function AnimalRace({ start }: { onExit?: () => void; start?: string[] }) {
  return isBabyRoom() || start?.length === 1 ? <Classic start={start} /> : <RelayGame start={start} />
}
const newRound = (last: string) => { const n = raceStore.get().n + 1; raceStore.set((s) => ({ ...s, n, last })); return n }
function RelayGame({ start }: { start?: string[] }) {
  const [team, setTeam] = useState<string[]>(start ?? []), [n, setN] = useState(() => (start ? newRound('relay') : 0)), [end, setEnd] = useState<RelayEnd | null>(null)
  const [zoo, setZoo] = useState(false), [kind, setKind] = useState<Kind | null>(() => (start ? (isBug(start[0]) ? 'bug' : 'animal') : null)), bugs = kind === 'bug'
  if (zoo) return <Zoo onBack={() => setZoo(false)} />
  if (!kind) return <Teams onPick={setKind} onZoo={() => { sfx.pop(); setZoo(true) }} />
  if (team.length < 3) return <Choose bugs={bugs} onBack={team.length ? undefined : () => setKind(null)} key={team.length} track={LEGS[team.length]} team={team} relay baby={false} onGo={(id) => { const t = [...team, id]; if (t.length === 3) setN(newRound('relay')); setTeam(t) }} />
  if (!end) return <Relay key={n} bugs={bugs} team={team} round={n} onDone={(r) => { if (r.won) addMedals(team); setEnd(r) }} />
  /* 졌으면 고르는 화면 없이 같은 친구로 바로, 이겼으면 팀 고르기로 */
  return <RelayPodium end={end} team={team} onAgain={() => { if (!end.won) setN(newRound('relay')); else { setTeam([]); setKind(null) } setEnd(null) }} />
}
/* ---------- 34번 3-1: 동물 팀 / 곤충 팀 ---------- */
type Kind = 'animal' | 'bug'
const TEAMS: Record<Kind, string[]> = { animal: ['lion', 'dolphin', 'parrot'], bug: ['beetle', 'frog', 'ladybug'] }
function Teams({ onPick, onZoo }: { onPick: (k: Kind) => void; onZoo: () => void }) {
  const alive = useAlive(), gone = useRef(false), ask = (press = false) => talk([[TEAM.ask, 'ko']], () => alive() && (press || !gone.current), press), medals = medalStore.use().got.length
  useEffect(() => { const t = setTimeout(() => void withAuto('first', () => ask()), 400); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const pick = async (k: Kind) => { if (gone.current) return; gone.current = true; sfx.pop(); void talk([[TEAM[k] + '!', 'ko']], alive, true); await hush(150); if (alive()) onPick(k) }
  return (
    <div className={css.room} data-step="teams">
      <h1 className={css.h1}>{TEAM.ask}</h1>
      <div className={css.four} data-two="">
        {(['animal', 'bug'] as const).map((k) => (
          <Tap key={k} className={css.course} data-team={k} aria-label={TEAM[k]} onTap={() => void pick(k)}>
            <span className={css.sc}>{TEAMS[k].map((id, i) => <span key={id} className={css.third} data-t={LEGS[i]} data-pond={k === 'bug' && i === 1 ? '' : undefined}><PalPic id={id} motion="go" t={0.15} face="joy" /></span>)}</span>
            <b>{TEAM[k]}</b>
          </Tap>
        ))}
      </div>
      {medals > 0 && <nav className={css.nav}><Tap className={css.navBtn} aria-label="메달 동물원" data-zoo="" onTap={onZoo}><Pic e="🥇" /></Tap></nav>}
      <ListenButton onTap={() => { if (!gone.current) void ask(true) }} />
    </div>
  )
}
function Classic({ start }: { start?: string[] }) {
  const baby = isBabyRoom()
  const begin = (course: Course, team: string[]): Step => ({ s: 'race', course, team, n: newRound(course) })
  const [step, setStep] = useState<Step>(() => (start ? begin(start.length > 1 ? 'relay' : animal(start[0]).track, start) : { s: 'home' }))
  if (step.s === 'home') return <Home onPick={(course) => { void talk([[COURSE[course].ko + '!', 'ko']], undefined, true); setStep({ s: 'pick', course, team: [] }) }} />
  if (step.s === 'pick') {
    const track = step.course === 'relay' ? LEGS[step.team.length] : step.course
    return <Choose key={track} track={track} team={step.team} relay={step.course === 'relay'} baby={baby} onBack={() => setStep({ s: 'home' })}
      onGo={(id) => { const team = [...step.team, id]; setStep(step.course === 'relay' && team.length < 3 ? { ...step, team } : begin(step.course, team)) }} />
  }
  if (step.s === 'race') return <RaceView key={step.n} team={step.team} baby={baby} round={step.n} sprintN={baby ? 3 : stageOf('num') <= 1 ? 5 : 10} winner={baby ? (ids) => ids[0] : winnerOf} onDone={(r) => setStep({ s: 'end', course: step.course, ids: r.ids })} />
  return <Podium ids={step.ids} relay={step.course === 'relay'} baby={baby} onAgain={() => setStep({ s: 'pick', course: step.course, team: [] })} onHome={() => setStep({ s: 'home' })} />
}
export default AnimalRace

/* ---------- 첫 화면: 네 곳 ---------- */
function Home({ onPick }: { onPick: (c: Course) => void }) {
  const alive = useAlive(), ask = (press = false) => talk([[WHO.where, 'ko']], alive, press)
  useEffect(() => { const t = setTimeout(() => void withAuto('first', () => ask()), 400); return () => clearTimeout(t) }, [])
  return (
    <div className={css.room} data-step="home">
      <h1 className={css.h1}>동물 달리기</h1>
      <div className={css.four}>
        {CARDS.map((c) => (
          <Tap key={c} className={css.course} data-course={c} aria-label={COURSE[c].ko} onTap={() => { sfx.pop(); onPick(c) }}>
            <span className={css.sc}>{c === 'relay' ? LEGS.map((t) => <span key={t} className={css.third} data-t={t}><PalPic id={COURSE[t].hero} motion="go" t={0.15} /></span>) : <PalPic id={COURSE[c].hero} motion="go" t={0.15} className={css.hero} />}</span>
            <b>{c === 'relay' ? '땅·바다·하늘 이어달리기' : COURSE[c].ko}</b>
          </Tap>
        ))}
      </div>
      <ListenButton onTap={() => void ask(true)} />
    </div>
  )
}

/* ---------- 동물 고르기 (형 방 10마리 한 화면 · 동생 방 4마리씩) ---------- */
function Choose({ track, team, relay, baby, bugs = false, onGo, onBack }: { bugs?: boolean; track: Track; team: string[]; relay: boolean; baby: boolean; onGo: (id: string) => void; onBack?: () => void }) {
  const alive = useAlive(), pace = usePace(), { word, show } = useBigWord()
  const [sel, setSel] = useState<string | null>(null), [page, setPage] = useState(0), gone = useRef(false), touched = useRef(false), [wait, setWait] = useState(false)
  const all = useMemo(() => (bugs ? bugTeam(track) : pickable(track, baby)), [track, baby, bugs])
  const pages = baby ? Math.ceil(all.length / 4) : 1, list = baby ? all.slice(page * 4, page * 4 + 4) : all
  const q = bugs ? TEAM[track] : relay ? WHO[track] : WHO.pick, ask = (press = false) => talk([[q, 'ko']], () => alive() && (press || !touched.current), press)
  const sayOf = (id: string): Say[] => { const a = animal(id); return baby ? [[up(a.en) + '!', 'en'], [a.ko + '!', 'ko']] : /* 33번: 낱말 하나만 */ [[up(a.en) + '!', 'en']] }
  useEffect(() => { const t = window.setTimeout(() => void withAuto('first', () => ask()), 300); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const t = setTimeout(() => warm(list.flatMap((a) => sayOf(a.id).slice(0, 1))), 900); return () => clearTimeout(t) }, [page]) // eslint-disable-line react-hooks/exhaustive-deps
  /** 동물의 말이 끝까지 나온 뒤에 넘어감 */
  const go = async (id: string) => { if (gone.current) return; gone.current = true; setWait(true); sfx.pop(); /* 「딩」(ding·clap·fanfare)은 하던 말을 끊으므로 말이 끝난 뒤에 */ await hush(200); if (!alive()) return; sfx.ding(); await sleep(350); if (alive()) onGo(id) }
  const tap = (id: string) => {
    if (gone.current) return
    if (sel === id) return void go(id)
    if (!pace.open()) return
    touched.current = true; setSel(id); sfx.pop(); hearWord(animal(id).en)
    const l = sayOf(id), all = talk(l, alive, true); show(baby ? l[1][0] : l[0][0], all); void pace.hold(all)
  }
  return (
    <div className={css.room} data-step="pick" data-t={track} data-baby={baby ? '' : undefined}>
      {/* 33번: 큰 영어 글자가 제목 자리에 뜨므로 그동안 제목은 숨김 (자리는 그대로) */}
      <h1 className={css.h1} style={word ? { visibility: 'hidden' } : undefined}>{q}</h1>
      {relay && <div className={css.team} aria-hidden="true">{LEGS.map((t, k) => <span key={t} data-on={k === team.length ? '' : undefined}>{team[k] ? <PalPic id={team[k]} /> : <Pic e={t === 'land' ? (bugs ? '🌿' : '🌳') : t === 'sea' ? (bugs ? '🐸' : '🌊') : '☁️'} />}</span>)}</div>}
      <div className={css.grid} data-n={list.length} data-relay={relay ? '' : undefined}>
        {list.map((a) => (
          <Tap key={a.id} className={css.pal} data-paced="" data-pal={a.id} data-sel={sel === a.id ? '' : undefined} aria-label={a.ko} onTap={() => tap(a.id)}>
            {sel === a.id ? <AnimalPal id={a.id} motion="go" face="joy" className={css.palArt} /> : <PalPic id={a.id} className={css.palArt} />}
            {baby ? <b>{a.ko}</b> : <><b lang="en">{a.en.toUpperCase()}</b><small><span lang="en">{a.en}</span> {a.ko}</small></>}
          </Tap>
        ))}
      </div>
      <nav className={css.nav}>
        {pages > 1 && <Tap className={css.navBtn} aria-label="앞 쪽" onTap={() => { sfx.pop(); setSel(null); setPage((page - 1 + pages) % pages) }}><Pic e="⬅️" /></Tap>}
        {!baby && onBack && <Tap className={css.navBtn} aria-label="달릴 곳 고르기" data-back="" onTap={() => { sfx.pop(); onBack() }}><Pic e="🗺️" /></Tap>}
        <Tap className={css.goBtn} data-go="" aria-label="출발" data-wait={wait ? '' : undefined} disabled={!sel} onTap={() => sel && void go(sel)}><Pic e="▶️" /><span>{relay && team.length < 2 ? '다음 친구' : '출발!'}</span></Tap>
        {pages > 1 && <Tap className={css.navBtn} aria-label="다음 쪽" onTap={() => { sfx.pop(); setSel(null); setPage((page + 1) % pages) }}><Pic e="➡️" /></Tap>}
      </nav>
      <BigWord word={word} />
      <ListenButton onTap={() => { if (!gone.current) void (sel ? talk(sayOf(sel), alive, true) : ask(true)) }} />
    </div>
  )
}

/* ---------- 시상대: 일등·이등·삼등을 차례로 (이어달리기·동생 방은 아무나 눌러도 만세) ---------- */
function Podium({ ids, relay, baby, onAgain, onHome }: { ids: string[]; relay: boolean; baby: boolean; onAgain: () => void; onHome: () => void }) {
  const alive = useAlive(), pace = usePace(), { word, show } = useBigWord()
  const free = baby || relay, [got, setGot] = useState<string[]>([]), k = got.length, done = k >= ids.length
  const text = free || done ? WHO.end : PLACE[k].ko
  const ask = (t = text, press = false) => talk([[t, 'ko']], alive, press), leave = useRef(false)
  const out = async (f: () => void) => { if (leave.current) return; leave.current = true; sfx.pop(); await hush(200); if (alive()) f() }
  useEffect(() => { const t = setTimeout(() => void withAuto('first', () => ask()), 500); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const tap = (id: string) => {
    if (!pace.open() || leave.current) return
    const a = animal(id), at = ids.indexOf(id)
    let l: Say[], next = ''
    if (free) { l = baby ? [[up(a.en) + '!', 'en'], [a.ko + '!', 'ko']] : [[imA(a), 'en'], [ME[id], 'en']]; if (!got.includes(id)) setGot([...got, id]) }
    else if (at < k) l = [[isNth(id, at), 'en']]
    else if (at !== k) { l = [[up(a.en) + '!', 'en']]; next = text }
    else { l = [[isNth(id, k), 'en']]; setGot([...got, id]); next = k + 1 < ids.length ? PLACE[k + 1].ko : WHO.end }
    if (at === k || free) sfx.ding(); else sfx.tong()
    hearWord(a.en); const said = talk(l, alive, true); show(l[0][0], said)
    void pace.hold(said); if (next) void ask(next)
  }
  /* 일등이 가운데 (이어달리기는 달린 차례대로) */
  const order = ids.length < 3 || relay ? ids : [ids[1], ids[0], ids[2]]
  return (
    <div className={css.room} data-step="podium" data-order={ids.join()}>
      <h1 className={css.h1}>{text}</h1>
      <div className={css.stand}>
        {order.map((id) => { const at = ids.indexOf(id), ok = got.includes(id); return (
          <Tap key={id} className={css.st} data-paced="" data-pal={id} data-ok={!free && at === k ? '' : undefined} data-got={ok ? '' : undefined} aria-label={animal(id).ko} onTap={() => tap(id)}>
            <AnimalPal id={id} motion={ok ? 'cheer' : 'idle'} face={ok ? 'joy' : 'happy'} className={css.stArt} />
            <b style={{ height: relay ? '18vh' : [24, 17, 12][at] + 'vh' }}>{relay ? <Pic e="⭐" /> : at + 1}<span lang="en">{ok && !free ? PLACE[at].id : ''}</span></b>
          </Tap>) })}
      </div>
      <nav className={css.nav} data-wait={done || free ? undefined : ''}>
        <Tap className={css.goBtn} data-again="" aria-label="한 번 더" onTap={() => void out(onAgain)}><Pic e="🔁" /><span>한 번 더</span></Tap>
        <Tap className={css.navBtn} aria-label="달릴 곳 고르기" data-home="" onTap={() => void out(onHome)}><Pic e="🗺️" /></Tap>
      </nav>
      <BigWord word={word} />
      <ListenButton onTap={() => void ask(text, true)} />
    </div>
  )
}
