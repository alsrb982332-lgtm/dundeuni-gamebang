import { areaStage, currentSkills, learnState, recordAnswer, addDays, AREAS, type Area } from '../../shared/learn/engine'
import { isBabyRoom } from '../../shared/room'
import { firstToday } from '../../shared/onceToday'
import { todayKey } from '../../shared/storage'
import { countAloud } from '../../shared/numerals'
import { askById, askParts, begin, sizeIn, cares, goodParts, hasTag, judge, nameOf as plainName, pickAsk, records, sameLimit, spotFor, stageFor, tallyLine, tapHelps, type Concept, type DunAsk, type DunState, type Part } from './asks'
import { AskOver, AskRow } from './DunAskView'
import { abcStore, askDone, dohwajiStore } from './progress'
import { useEffect, useMemo, useRef, useState, type PointerEvent as RPE } from 'react'
import { Tap } from '../../shared/Tap'
import { Dundeuni } from '../../shared/Dundeuni'
import { goThenSay, josa, say, sayPieces, speakParts, stopVoice } from '../../shared/useVoice'
import { kidConfig } from '../../shared/kidConfig'
import { learnStore } from '../../shared/learnWords'
import { heardStore } from '../../shared/heardWords'
import { paceOpen, usePace } from '../../shared/pace'
import { critter, crySound } from '../../shared/critters'
import { storyLines } from './english'
import { cap, COLOR_EN, COLOR_KO, EN, enOf, WEATHER_EN, WEATHER_KO } from './words'
import { sayEn, sayWord, warmWords, wordText } from './wordTalk'
import { BigWord, useBigWord, type Side } from '../../shared/BigWord'
import { playSfx, sfx } from '../../shared/sfx'
import { celebrate } from '../../shared/fx'
import { useAlive } from '../../shared/useAlive'
import { autoPlace, drawerList, H, habitat, landOf, habitatLine, inWater, MAX_STICKERS, nextU, crowdK, ownCount, projectAsks, sameKey, sameOf, MON_K, placeJoke, pushUndo, STICKER_DATA, stickerById, W, type Mode, type Placed, type Project, type Scene, type StickerDef, type Weather, type World } from './logic'
import { Board, STAMPS, useLabelFs, useRecent, type Tool } from './Canvas'
import { StickerArt, type ArtCtx } from './StickerArt'
import { WorldPicker } from './WorldPicker'
import type { SentMonster } from '../monster-maker/logic'
import { LookPic } from '../monster-lab/Cards'
import { sayMonster } from '../monster-lab/MonsterView'
import { nowLook, type Recipe } from '../monster-lab/recipe'
import { sentName } from '../monster-lab/store'
import { Pic } from '../../shared/art/Pic'
import { dunURL } from '../../shared/art/clay'
import { useLandscape } from '../../shared/useLandscape'
import css from './dohwaji.module.css'

type Rules = ReturnType<typeof import('./logic').rules>
const COLORS = ['#F26B6B', '#F7A541', '#F2D43C', '#5FC46B', '#4F94E8', '#9A6AE0']

export function Decorate({ start, mode, level, rules, ctx, names, monsters, lastMonster = null, hello, onLab, myFish = [], habitatOn, drawersOff, off, project, plan = false, onDone, onProjectDone }: {
  start: Scene; mode: Mode; level: number; rules: Rules
  ctx: Omit<ArtCtx, 'season' | 'night' | 'rain'>; names: Record<string, string>
  monsters: SentMonster[]
  /** 21차 1-5: 마지막에 만든 괴물(서랍 그림) · 데려온 괴물(들어오면 자기소개) · 연구소로 (괴물 연구소를 끄면 없음 → 서랍도 숨김) */
  lastMonster?: Recipe | null; hello?: string; onLab?: (sc: Scene) => void
  myFish?: string[] /* 앱개선 D: 내 수족관 친구 (낚시 놀이에서 만난 물고기 id) */
  habitatOn: boolean; drawersOff: string[]; off: string[]
  project?: Project
  /** 21차 4-3: 그리기 전에 「오늘은 누가 나올까?」 */ plan?: boolean
  onDone: (sc: Scene) => void
  onProjectDone?: (p: Project) => boolean // 기록 (처음 완성이면 true = 놀이 배지)
}) {
  const alive = useAlive()
  const [scene, setScene] = useState<Scene>(start)
  const [hist, setHist] = useState<Scene[]>([])
  const [tool, setTool] = useState<Tool>('hand')
  const [color, setColor] = useState(rules.allColors ? COLORS[0] : 'rainbow')
  const [width, setWidth] = useState<1 | 2>(2)
  const [stamp, setStamp] = useState('star')
  const [sel, setSel] = useState<number | null>(null)
  const [moving, setMoving] = useState(false)
  const [hl, setHl] = useState<number[]>([])
  const asks = useMemo(() => (project ? projectAsks(project, mode) : []), [project, mode])
  const [ask, setAsk] = useState(0)
  const [finale, setFinale] = useState<'none' | 'ribbon' | 'done'>('none')
  const firstDrawer = asks[0]?.drawer ?? null
  const [drawer, setDrawer] = useState<string | null>(firstDrawer ?? (rules.drawers.includes('animal') && !drawersOff.includes('animal') ? 'animal' : null))
  /* 25번 1-6: 동물 서랍 네 칸 */
  const [zone, setZone] = useState('zoo')
  const openFor = (dr: string | null, id?: string) => { setDrawer(dr); const z = id && stickerById(id)?.zone; if (z) setZone(z) }
  const [panel, setPanel] = useState<'none' | 'world' | 'weather'>('none')
  const [clearArmed, setClearArmed] = useState(false)
  const [drag, setDrag] = useState<{ def: StickerDef; m?: SentMonster; x: number; y: number } | null>(null)
  const boardBox = useRef<HTMLDivElement>(null)
  /* 23차 (형 방 요청 11): 꽉 참 · 영어 */
  const DC = kidConfig().dohwaji
  const ENG = DC.english
  const maxItems = Math.min(MAX_STICKERS, DC.maxItems)
  const [fullGlow, setFullGlow] = useState(false)
  /* 21차 4-2: 든든이 부탁 (한 그림에 3개까지, 안 해도 됨) */
  const [dun, setDun] = useState<DunState | null>(null)
  const dunN = useRef(0), dunUsed = useRef<Concept[]>([]), dunBusy = useRef(false)
  const touched = useRef<number | null>(null)
  const [talk, setTalk] = useState<number[]>([]) /* 하나씩 콕콕 세기 */
  const [planOn, setPlanOn] = useState(plan)
  const picks = useMemo(() => {
    const l = ['animal', 'vehicle', 'people'].map((dr) => drawerList(dr, mode, [...off, ...(drawersOff.includes(dr) ? drawerList(dr, mode).map((x) => x.id) : [])])).filter((x) => x.length)
    return l.map((x) => x[Math.floor(Math.random() * x.length)])
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const [album, setAlbum] = useState(false)
  const storyOn = useRef(false)
  const shown = (sc: Scene) => sc.stickers.filter((x) => !stickerById(x.id)?.hidden).length
  const nameOf = (id: string) => names[id] ?? stickerById(id)?.name ?? ''
  /* 25번 1-1: 누르면 언제나 영어. 말이 끝날 때까지 다음 카드는 안 눌림(pace). word = 지금 하는 낱말이 끝나는 때 */
  const pace = usePace()
  const word = useRef<Promise<void>>(Promise.resolve()), turn = useRef(0)
  /* 가족 스티커의 우리말은 실제 이름 대신 {형}{동생} 그대로 → 목소리는 「형」「동생」 (실명은 글자로만) */
  const koOf = (id: string) => plainName(id)
  /* 25번 1-4: 말하는 동안 큰 글자 (방금 붙인 것을 안 가리는 쪽) · 발밑 이름표 */
  const big = useBigWord(), abc = abcStore.use().on
  const recent = useRecent(scene.stickers), labelFs = useLabelFs(boardBox)
  const sideOf = (p?: { x: number; y: number; id: string; k?: number }): Side => (!p || p.y - (stickerById(p.id)?.h ?? 150) * (p.k ?? 1) > 300 ? 'mid' : p.x > W / 2 ? 'left' : 'right')
  const speakWord = (id: string, o: { n?: number; iam?: boolean; board?: boolean; at?: Side } = {}) => { turn.current++; word.current = sayWord(id, { ...o, ko: koOf(id) }); big.show(wordText(id, o), word.current, o.at) }
  /** 색·도장·날씨·동물원 칸 (25번 2장) */
  const speakEn = (words: string[], ko?: string, board = false) => { turn.current++; word.current = sayEn(words, ko, { board }); big.show(words.join(' '), word.current) }
  const hiMonster = (id: string, board = false) => holdSay(sayMonster(id, (t, p) => big.show(t, p)), board)
  const holdSay = (p: Promise<void>, board = false) => { turn.current++; word.current = pace.hold(p, { board }) }
  /** 낱말이 끝난 뒤에 (그사이 다른 것을 눌렀으면 안 함) — 간격을 두지 않는 단추의 우리말도 영어 낱말을 자르지 않게 이걸로 */
  const after = (f: () => void) => { const t = turn.current; void word.current.then(() => { if (alive() && t === turn.current) f() }) }
  const tell = (key: string, o?: Parameters<typeof say>[1]) => after(() => void say(key, o))
  const speak = (p: Part[]) => (p.length ? sayPieces(p.map(([t, lang]) => ({ t, lang }))) : Promise.resolve())
  const stageOf = (a: string) => areaStage(a as Area)
  const sayDun = (d: DunState) => after(() => void speak(askParts(d.a, d.step)))
  /** 부탁 시작: 필요한 것(나무·강아지 셋 …)을 먼저 놓고 말함 */
  const startDun = (a: DunAsk, sc = scene, say1 = true) => {
    const st = stageFor(a.rule, sc, nextU(sc))
    const next: Scene = { ...sc, stickers: [...sc.stickers, ...st.add.map((x) => ({ ...x, a: true as const }))], ...(st.weather ? { weather: st.weather } : {}) }
    if (st.add.length || st.weather) { commit(next); sfx.boing() }
    const d = begin(a, next)
    dunBusy.current = false; touched.current = null
    setTalk([]); setDun(d); setTool('hand'); setSel(null); setPanel('none'); setPlanOn(false); if (moving) setMoving(false)
    const r = a.rule
    const first = r.k === 'rel' || r.k === 'num' || r.k === 'pair' || r.k === 'grow' ? r.m : r.k === 'adj' ? r.big : r.k === 'cause' ? r.ok[0] : r.k === 'pattern' ? r.p[r.show % r.p.length] : r.k === 'sort' ? drawers.flatMap((x) => drawerList(x.id, mode, off)).find((x) => hasTag(x.id, r.by))?.id : undefined
    if (first) openFor(stickerById(first)?.drawer ?? drawer, first)
    if (say1) sayDun(d)
  }
  const newDun = () => {
    if (dunN.current >= 3) { tell('dh_ask_rest'); return }
    const day = todayKey(), yes = addDays(day, -1), ls = learnState.get()
    const missed = Object.entries(ls.items).filter(([, v]) => v.miss > 0 && v.last >= yes && v.due).map(([k]) => k.slice(k.indexOf(':') + 1))
    const avail = (id: string) => { const dr = stickerById(id)?.drawer ?? ''; return drawers.some((x) => x.id === dr) && drawerList(dr, mode, off).some((x) => x.id === id) }
    const forced = (window as { ddDun?: string }).ddDun /* 점검용 (check:canvas): 이 부탁을 냄 */
    const a = (forced ? askById(forced) : null) ?? pickAsk({ sc: scene, log: dohwajiStore.get().asks ?? {}, day, stage: stageOf, now: new Set(AREAS.flatMap((x) => currentSkills(x).map((s) => s.id))), missed, used: dunUsed.current, avail, room: MAX_STICKERS - shown(scene) })
    if (!a) { tell(ownCount(scene) >= maxItems ? 'dh_full' : 'dh_ask_rest'); return }
    startDun(a)
  }
  const dunDone = async (d: DunState, hop: number[], pre: Part[] = []) => {
    if (dunBusy.current) return
    dunBusy.current = true
    const r = d.a.rule
    await word.current /* 25번: 영어 낱말이 끝난 뒤에 */
    if (!alive()) return
    setHl(hop); setTimeout(() => alive() && setHl([]), 1100)
    sfx.ding()
    /* 두 단계 부탁: 「하나 더!」 · 「이번에는 …」 */
    if ((r.k === 'num' && r.more && !d.step) || (r.k === 'sort' && r.then && !d.step)) {
      const next: DunState = r.k === 'num' ? { ...d, step: 1 } : { ...d, step: 1, miss: 0, base: scene.stickers.map((s) => s.u) }
      setDun(next)
      await speak([...pre, ...goodParts(d.a, 0), ...askParts(d.a, 1)])
      dunBusy.current = false
      return
    }
    celebrate('stars', { big: false })
    if (!isBabyRoom() && records(d.a, stageOf)) recordAnswer({ skill: d.a.skill, item: d.a.c === 'label' ? plainName((r as { a: string }).a) : d.a.id, firstTry: d.miss === 0, game: 'dohwaji' })
    if (d.a.id.startsWith('pj-')) { await speak([...pre, ...goodParts(d.a, d.step)]); if (alive()) { setDun(null); dunBusy.current = false; nextAsk() } return }
    askDone(d.a.id); dunN.current++; dunUsed.current.push(d.a.c)
    await speak([...pre, ...goodParts(d.a, d.step)])
    if (alive()) { setDun(null); dunBusy.current = false }
  }
  useEffect(() => {
    const u = touched.current
    if (!dun || u == null || dunBusy.current) return
    touched.current = null
    const got = judge(dun, scene, u)
    if (got.ok) { void dunDone(dun, got.hop ?? [u], got.say); return }
    if (got.miss) setDun({ ...dun, miss: dun.miss + 1 })
    if (got.say.length) after(() => void speak(got.say))
  }, [scene]) // eslint-disable-line react-hooks/exhaustive-deps
  /** 글자 이름표 고르기 */
  const pickWord = (w: string) => {
    if (!dun || dun.a.rule.k !== 'label' || dunBusy.current) return
    const id = dun.a.rule.a, p = [...scene.stickers].reverse().find((s) => s.id === id)
    if (!p) return
    if (w !== plainName(id)) { sfx.boing(); setDun({ ...dun, miss: dun.miss + 1 }); void speak([[w + '!', 'ko-KR'], [`이건 ${josa(plainName(id), '이야')}.`, 'ko-KR']]); return }
    commit({ ...scene, stickers: scene.stickers.map((s) => (s.u === p.u ? { ...s, t: w } : s)) })
    void dunDone(dun, [p.u])
  }
  /** 하나씩 콕콕 눌러 세기 (「모두 몇 마리일까?」) */
  const tally = (u: number) => {
    if (!dun || dunBusy.current) return
    const pets = scene.stickers.filter((s) => hasTag(s.id, 'animal'))
    if (!pets.some((s) => s.u === u) || talk.includes(u)) { sfx.pop(); return }
    const n = [...talk, u]
    setTalk(n); flash(u); sfx.pop()
    if (n.length >= pets.length) void dunDone(dun, pets.map((s) => s.u), [[countAloud(n.length) + '!', 'ko-KR'], ...(n.length > 1 ? [[tallyLine(n.length), 'ko-KR'] as Part] : [])])
    else void speak([[countAloud(n.length) + '!', 'ko-KR']])
  }
  /** 위 단추는 오늘 처음 누를 때 이름을 말해 줌 */
  const nameBtn = (key: string) => { if (firstToday('dh:' + key)) tell(key) }

  const drawers = STICKER_DATA.drawers.filter((d) => rules.drawers.includes(d.id) && !drawersOff.includes(d.id) && (d.id !== 'monster' || !!onLab || monsters.length > 0) && (d.id !== 'myfish' || myFish.length)).sort((a, b) => +(b.id === 'monster') - +(a.id === 'monster')) /* 내 괴물 서랍이 맨 앞 */

  useEffect(() => {
    const t = setTimeout(() => { if (hello) { flash(start.stickers[0]?.u ?? 1); void sayMonster(hello, (t, p) => big.show(t, p)) } else void say(project ? 'dh_ask' : plan ? 'dh_plan' : 'dh_drawer', project ? { text: asks[0]?.line } : undefined) }, 500)
    return () => clearTimeout(t)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const commit = (next: Scene) => { setHist((h) => pushUndo(h, scene)); setScene(next) }
  const undo = () => {
    if (!hist.length) return sfx.hmm()
    setScene(hist[hist.length - 1]); setHist((h) => h.slice(0, -1)); setSel(null); sfx.whoosh(); tell('dh_undo')
  }
  const flash = (u: number) => { setHl([u]); setTimeout(() => alive() && setHl([]), 1100) }

  /* 만들기 놀이: 부탁한 스티커를 붙이면 다음 부탁 */
  const checkAsk = (id: string) => {
    if (!project || finale !== 'none' || ask >= asks.length) return
    if (asks[ask].rule || !asks[ask].want.includes(id)) return
    const n = ask + 1
    setAsk(n)
    if (n < asks.length) {
      const rl = asks[n].rule
      after(() => { sfx.ding(); void say('dh_project_ok').then(() => { if (alive()) void say('dh_ask', { text: asks[n].line }) }) })
      if (rl) rulePending.current = n
      openFor(asks[n].drawer, asks[n].want[0])
    } else {
      setDrawer(null)
      void word.current.then(() => { if (!alive()) return; if (project.finale === 'ribbon') { setFinale('ribbon'); void say('dh_ask', { text: project.done }) } else finish(project) })
    }
  }
  /* 21차 4-4: 규칙이 있는 부탁 — 차례가 되면 필요한 것을 놓고 시작, 해내면 다음으로 */
  const rulePending = useRef<number | null>(null)
  useEffect(() => {
    const n = rulePending.current
    if (n == null || !asks[n]?.rule) return
    rulePending.current = null
    startDun({ c: 'space', ...asks[n].rule! }, scene, false)
  }, [ask]) // eslint-disable-line react-hooks/exhaustive-deps
  const nextAsk = () => {
    const n = ask + 1
    setAsk(n)
    if (n < asks.length) { if (asks[n].rule) rulePending.current = n; openFor(asks[n].drawer, asks[n].want[0]); void say('dh_ask', { text: asks[n].line }) }
    else { setDrawer(null); if (project!.finale === 'ribbon') { setFinale('ribbon'); void say('dh_ask', { text: project!.done }) } else finish(project!) }
  }
  const finish = (p: Project) => {
    setFinale('done')
    setMoving(true)
    celebrate()
    if (p.finale === 'night') setScene((s) => ({ ...s, world: { ...s.world, sky: 'night' } }))
    const badge = onProjectDone?.(p) ?? false /* 바로 기록 (말 듣다가 집으로 가도 배지가 남게) */
    if (p.en) big.show(p.en, new Promise((r) => setTimeout(r, 2600)))
    void (p.en ? speakParts([[p.en, 'en-US'], [p.after ?? p.done, 'ko-KR']], 'sangsang-dohwaji') ?? Promise.resolve() : say('dh_ask', { text: p.after ?? p.done })).then(() => { if (badge && alive()) { sfx.fanfare(); void say('dh_badge') } })
  }

  /* 스티커 붙이기: at 이 없으면 자동 자리 잡기 (탭), 있으면 놓은 곳 (끌기) */
  const add = (def: StickerDef, m?: SentMonster, at?: { x: number; y: number }) => {
    if (!pace.open()) return /* 간격 동안 누른 것은 버림 */
    if (planOn) setPlanOn(false) /* 22차 3-3: 직접 붙이기 시작하면 「오늘은 누가 나올까?」 줄을 접음 */
    if (ownCount(scene) >= maxItems) {
      sfx.hmm(); holdSay(say('dh_full')); setFullGlow(true); setTimeout(() => alive() && setFullGlow(false), 4000)
      return
    }
    /* 21차 4-2: 위치 부탁에서 같은 것을 또 누르면 새로 붙이지 않고 방금 붙인 것을 옮김 */
    if (dun && !at && !m && dun.a.rule.k === 'rel' && dun.a.rule.m === def.id) {
      const mine = scene.stickers.find((s) => s.id === def.id && !dun.base.includes(s.u))
      const p1 = mine && (tapHelps(dun, def.id) ? spotFor(dun, scene) : autoPlace(def, scene))
      if (mine && p1) { touched.current = mine.u; commit({ ...scene, stickers: scene.stickers.map((s) => (s.u === mine.u ? { ...s, x: Math.round(p1.x), y: Math.round(p1.y) } : s)) }); flash(mine.u); sfx.boing(); speakWord(def.id); return }
    }
    /* 25번 1-5: 같은 것은 다섯까지 — 또 누르면 도화지의 다섯이 함께 통통 */
    const same = sameOf(scene, { id: def.id, m })
    if (same.length >= (m ? sameLimit(null, '') : sameLimit(dun, def.id))) {
      setHl(same.map((s) => s.u)); setTimeout(() => alive() && setHl([]), 1100); sfx.boing()
      if (m) holdSay(say('dh_five')); else { speakWord(def.id, { n: 5 }); tell('dh_five') }
      return
    }
    const k = (m ? MON_K : 1) * (dun || at ? 1 : crowdK(scene.stickers.length, def.h * (m ? MON_K : 1)))
    let u = nextU(scene)
    const list: Placed[] = [...scene.stickers]
    let pos: { x: number; y: number }
    const help = dun && !at && !m && tapHelps(dun, def.id) ? spotFor(dun, scene, def.id) : null
    if (help) pos = help
    else if (at) {
      pos = at
      if (def.place === 'water' && !inWater(scene.world, at.x, at.y) && !scene.stickers.some((s) => s.id === 'pond' && Math.abs(s.x - at.x) < 160 && Math.abs(s.y - at.y) < 70)) {
        list.push({ u: u++, id: 'pond', x: at.x, y: at.y + 20, s: 1, f: false, a: true })
      }
    } else {
      const a = autoPlace(def, scene, Math.random, k)
      pos = a
      if (a.extra) list.push({ u: u++, id: a.extra.id, x: Math.round(a.extra.x), y: Math.round(a.extra.y), s: 1, f: false, a: true })
    }
    const p: Placed = { u, id: def.id, x: Math.round(pos.x), y: Math.round(pos.y), s: help && dun?.a.rule.k === 'pattern' ? sizeIn(def.id) : 1, f: false, ...(k !== 1 ? { k } : {}), ...(m ? { m: { id: m.id, color: m.color } } : {}) }
    list.push(p)
    if (dun) touched.current = u
    commit({ ...scene, stickers: list })
    /* 크게·작게 부탁이면 바로 더하기·빼기 단추가 보이게 */
    setSel(dun?.a.rule.k === 'adj' && cares(dun, def.id) ? u : null)
    flash(u)
    sfx.boing()
    if (m) { hiMonster(m.id); return }
    speakWord(def.id, { n: list.filter((s) => sameKey(s) === sameKey(p)).length, at: sideOf(p) })
    /* 재미있는 말·사는 곳 이야기는 영어 낱말이 끝난 뒤에 우리말로 (부탁 중에는 든든이가 말함) */
    if (dun && cares(dun, def.id)) return
    if (at && placeJoke(def, at.y, scene.world)) tell('dh_sky_car')
    else if (!dun && !project && habitatOn && rules.habitat && def.drawer === 'animal') {
      const h = habitat(def, scene.world)
      if (h && h !== 'happy') tell('dh_habitat', { text: habitatLine(def, scene.world, h) })
    }
    checkAsk(def.id)
  }

  const selP = scene.stickers.find((s) => s.u === sel)
  const edit = (f: (p: Placed) => Placed | null) => {
    if (!selP) return
    const next = scene.stickers.flatMap((s) => (s.u === selP.u ? (f(s) ? [f(s)!] : []) : [s]))
    if (dun && next.some((s) => s.u === selP.u)) touched.current = selP.u
    commit({ ...scene, stickers: next })
    if (!next.some((s) => s.u === selP.u)) setSel(null)
  }

  const setWorld = (w: World) => { commit({ ...scene, world: w }); sfx.swish() }
  const setWeather = (wt: Weather) => { if (!pace.open()) return; commit({ ...scene, weather: wt }); setPanel('none'); sfx.sparkle(); speakEn([WEATHER_EN[wt]], WEATHER_KO[wt]) }
  /* 25번 2장: 그 색으로 처음 그은 선을 뗄 때 한 번만 「Red!」 */
  const drew = useRef(new Set<string>())
  const colorEn = COLOR_EN[color]

  const toggleMove = () => {
    const m = !moving
    setMoving(m); setSel(null); setTool('hand')
    sfx.boing()
    tell(m ? 'dh_move' : 'dh_stop')
  }
  const tapMoving = (u: number) => {
    const p = scene.stickers.find((s) => s.u === u)
    const def = p && stickerById(p.id)
    if (!p || !def || !pace.open()) return
    flash(u)
    recent.mark(u)
    if (p.m) { sfx.pop(); hiMonster(p.m.id, true); return }
    /* 동물은 울음소리(있는 것만) + 「I'm a lion!」, 나머지는 「Bus!」 */
    const pet = hasTag(p.id, 'animal'), cry = pet ? critter(p.id) : undefined
    if (cry) crySound(cry); else playSfx(def.sfx ?? (def.siren ? 'beep' : 'pop'))
    speakWord(p.id, { iam: pet, board: true, at: sideOf(p) })
  }

  const pickTool = (t: Tool) => {
    sfx.pop(); setTool(t); setSel(null); setPlanOn(false)
    if (moving) setMoving(false)
    if (t !== 'hand') setDrawer(null) /* 색 고르는 줄과 스티커 줄이 같이 나오면 좁음 */
    if (t === 'crayon') tell('dh_crayon')
    if (t === 'stamp') tell('dh_stamp')
    if (t === 'eraser') tell('dh_eraser')
  }
  const clearAll = () => {
    if (!clearArmed) { setClearArmed(true); tell('dh_clear_ask'); setTimeout(() => alive() && setClearArmed(false), 6000); return }
    setClearArmed(false)
    commit({ ...scene, stickers: [], ink: [], weather: 'clear' })
    setSel(null); sfx.whoosh(); tell('dh_cleared')
  }

  /* 서랍 카드: 탭 = 자동 자리, (형 모드) 위로 끌어서 도화지에 놓기 */
  const cardDown = useRef<{ x: number; y: number; pid: number; dragging: boolean; def: StickerDef; m?: SentMonster } | null>(null)
  const side = useLandscape()
  const cDown = (e: RPE<HTMLButtonElement>, def: StickerDef, m?: SentMonster) => {
    cardDown.current = { x: e.clientX, y: e.clientY, pid: e.pointerId, dragging: false, def, m }
    if (pace.open()) e.currentTarget.classList.add('pressing')
  }
  const cMove = (e: RPE<HTMLButtonElement>) => {
    const c = cardDown.current
    if (!c || c.pid !== e.pointerId || !rules.drag) return
    /* 21차: 가로 화면은 스티커 줄이 오른쪽 세로줄 → 왼쪽(도화지 쪽)으로 끌면 붙이기, 위아래는 넘기기 */
    const out = side ? c.x - e.clientX : c.y - e.clientY
    const cross = side ? Math.abs(c.y - e.clientY) : Math.abs(c.x - e.clientX)
    if (!c.dragging && out > 22 && cross < out) {
      c.dragging = true
      try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* 무시 */ }
    }
    if (c.dragging) setDrag({ def: c.def, m: c.m, x: e.clientX, y: e.clientY })
  }
  const cUp = (e: RPE<HTMLButtonElement>) => {
    const c = cardDown.current
    e.currentTarget.classList.remove('pressing')
    if (!c || c.pid !== e.pointerId) return
    cardDown.current = null
    setDrag(null)
    if (!c.dragging) {
      const r = e.currentTarget.getBoundingClientRect()
      if (side ? Math.abs(e.clientY - c.y) < 30 && e.clientX > r.left - 30 : Math.abs(e.clientX - c.x) < 30 && e.clientY > r.top - 30) add(c.def, c.m)
      return
    }
    const box = boardBox.current?.querySelector('svg')?.getBoundingClientRect()
    if (box && e.clientX > box.left && e.clientX < box.right && e.clientY > box.top && e.clientY < box.bottom) {
      add(c.def, c.m, { x: ((e.clientX - box.left) / box.width) * W, y: ((e.clientY - box.top) / box.height) * H })
    }
  }

  const cards: { def: StickerDef; m?: SentMonster; key: string }[] = drawer === 'monster'
    ? monsters.map((m) => ({ def: stickerById('monster')!, m, key: m.id + (m.color ?? '') + m.at }))
    : drawer ? drawerList(drawer, mode, off).filter((d) => d.drawer === 'animal' && mode !== 'dong' ? d.zone === zone : d.drawer !== 'myfish' || myFish.includes(d.id.slice(4))).map((d) => ({ def: d, key: d.id })) : []

  /* 25번 1-3: 서랍을 열면 보이는 카드의 목소리를 미리 받음 */
  useEffect(() => { warmWords(cards.filter((c) => !c.m).map((c) => ({ id: c.def.id, ko: koOf(c.def.id) }))) }, [drawer, zone]) // eslint-disable-line react-hooks/exhaustive-deps
  const strip = useRef<HTMLDivElement>(null)
  const [more, setMore] = useState(false), [back, setBack] = useState(false)
  const seeMore = () => { const e = strip.current; if (!e) return; setMore(side ? e.scrollHeight - e.scrollTop - e.clientHeight > 20 : e.scrollWidth - e.scrollLeft - e.clientWidth > 20); setBack((side ? e.scrollTop : e.scrollLeft) > 20) }
  const turnStrip = (d: 1 | -1) => { sfx.pop(); const e = strip.current; if (e) e.scrollBy(side ? { top: d * e.clientHeight * 0.8, behavior: 'smooth' } : { left: d * e.clientWidth * 0.8, behavior: 'smooth' }) }
  useEffect(() => { const t = setTimeout(seeMore, 60); return () => clearTimeout(t) }, [drawer, zone, side, cards.length]) // eslint-disable-line react-hooks/exhaustive-deps
  const cardCtx: ArtCtx = { ...ctx, season: scene.world.season }
  const showAsk = project && finale === 'none' && ask < asks.length ? asks[ask] : null

  return (
    <div className={css.deco}>
      <div className={css.topbar}>
        <Tap className={css.topBtn} aria-label="나라 바꾸기" onTap={() => { sfx.pop(); nameBtn('dh_btn_world'); setPanel(panel === 'world' ? 'none' : 'world') }}>🌍</Tap>
        {rules.weather && <Tap className={css.topBtn} aria-label="날씨" onTap={() => { sfx.pop(); nameBtn('dh_btn_weather'); setPanel(panel === 'weather' ? 'none' : 'weather') }}>{{ clear: '☀️', rain: '🌧️', snow: '❄️', wind: '🌬️', rainbow: '🌈' }[scene.weather]}</Tap>}
        <Tap className={css.topBtn + ' ' + css.moveBtn + (moving ? ' ' + css.on : '')} aria-label="움직여라" onTap={toggleMove}>{moving ? '⏸️' : '▶️'}</Tap>
        {!project && <Tap className={css.topBtn + ' ' + css.dunBtn + (dun ? ' ' + css.on : '')} aria-label="든든이 부탁" onTap={() => { sfx.pop(); if (dun) sayDun(dun); else newDun() }}><img src={dunURL('point')} alt="" draggable={false} /></Tap>}
        {ENG && <Tap className={css.topBtn + ' ' + css.abcBtn + (abc ? ' ' + css.on : '')} aria-label="영어 이름표" onTap={() => { sfx.pop(); abcStore.set((s) => ({ ...s, on: !s.on })) }}>ABC</Tap>}
        {ENG && <Tap className={css.topBtn} aria-label="단어 앨범" onTap={() => { sfx.pop(); nameBtn('dh_btn_album'); setAlbum(true) }}>📒</Tap>}
        <Tap className={'big-btn ' + css.doneBtn} onTap={() => {
          setMoving(false); setDun(null)
          /* 내 그림 이야기: 「I see a cat. I see a tree.」 들려준 뒤 (한 번 더 누르면 바로) */
          const lines = ENG && !storyOn.current ? storyLines(scene) : []
          if (!lines.length) { stopVoice(); onDone(scene); return }
          storyOn.current = true
          void speakParts(lines.map((t) => [t, 'en-US'] as [string, string]), 'sangsang-dohwaji')?.then(() => { if (alive() && storyOn.current) onDone(scene) })
        }}>다 그렸어!</Tap>
      </div>

      {panel === 'weather' && (
        <div className={css.popRow}>
          {(['clear', 'rain', 'snow', 'wind', 'rainbow'] as Weather[]).map((wt) => (
            <Tap key={wt} data-paced="" className={css.chip + ' ' + css.wordChip + (scene.weather === wt ? ' ' + css.chipOn : '')} aria-label={WEATHER_KO[wt]} onTap={() => setWeather(wt)}><span>{{ clear: '☀️', rain: '🌧️', snow: '❄️', wind: '🌬️', rainbow: '🌈' }[wt]}</span><b lang="en">{WEATHER_EN[wt]}</b></Tap>
          ))}
        </div>
      )}

      {(dun || showAsk) && panel !== 'weather' && (dun
        ? <AskRow d={dun} ctx={cardCtx} count={dun.a.rule.k === 'num' ? scene.stickers.filter((x) => !dun.base.includes(x.u) && x.id === (dun.a.rule as { m: string }).m).length : dun.a.rule.k === 'sort' ? scene.stickers.filter((x) => !dun.base.includes(x.u) && hasTag(x.id, dun.a.rule.k === 'sort' ? (dun.step && dun.a.rule.then ? dun.a.rule.then : dun.a.rule.by) : 'sky')).length : 0}
            onAgain={() => sayDun(dun)} onStop={project ? undefined : () => { stopVoice(); setDun(null) }} onWord={pickWord} />
        : showAsk && (
          <div className={css.askRow}>
            <Tap className={css.askMain} aria-label="든든이 부탁 다시 듣기" onTap={() => void say('dh_ask', { text: showAsk.line })}><Dundeuni face="joy" className={css.askDun} /></Tap>
            <span className={css.askBody}>
              <span className={css.askPics}>{showAsk.want.slice(0, 3).map((id) => <svg key={id} viewBox="-30 -20 260 230"><StickerArt id={id} ctx={cardCtx} /></svg>)}</span>
              <span className={css.askText}>{showAsk.line}</span>
            </span>
            <span className={css.askDots}>{asks.map((_, i) => <i key={i} className={i < ask ? css.on : ''} />)}</span>
          </div>
        ))}
      {planOn && !dun && !showAsk && (
        <div className={css.askRow}>
          <Tap className={css.askMain} aria-label="다시 듣기" onTap={() => void say('dh_plan')}><Dundeuni face="joy" className={css.askDun} /></Tap>
          <span className={css.planPicks}>{picks.map((x) => <Tap key={x.id} data-paced="" className={css.sCard} aria-label={names[x.id] ?? x.name} onTap={() => { if (!pace.open()) return; setPlanOn(false); openFor(x.drawer, x.id); add(x, undefined, { x: W / 2, y: x.place === 'sky' ? 330 : x.place === 'water' ? (landOf(scene.world.land).water ? 840 : 820) : 800 }); if (records({ skill: 'think.plan' }, stageOf)) recordAnswer({ skill: 'think.plan', item: 'dohwaji:' + x.id, firstTry: true, game: 'dohwaji' }) }}><svg viewBox="-30 -20 260 230"><StickerArt id={x.id} ctx={cardCtx} /></svg></Tap>)}</span>
          <Tap className={css.missionX} aria-label="그냥 그리기" onTap={() => { stopVoice(); setPlanOn(false) }}><Pic e="✖️" className={css.askX} /></Tap>
        </div>
      )}

      <div className={css.boardBox} ref={boardBox}>
        <Board scene={scene} ctx={ctx} names={names} tool={tool} color={color} width={width} stamp={stamp}
          canDrag={rules.drag} moving={moving} sel={sel} hl={hl} over={dun ? <AskOver d={dun} sc={scene} /> : undefined} onSel={(u) => { if (dun?.a.rule.k === 'tally') { if (u != null) tally(u); return } if (u != null) { sfx.pop(); const p = scene.stickers.find((x) => x.u === u); if (p && pace.open()) { flash(p.u); recent.mark(p.u); if (p.m) hiMonster(p.m.id, true); else speakWord(p.id, { board: true, at: sideOf(p) }) } } setSel(u) }}
          labels={ENG && abc ? { us: recent.us, fs: labelFs } : null} canStamp={pace.open}
          onTapSticker={moving ? tapMoving : undefined}
          onCommit={(n) => {
            commit(n)
            if (tool === 'stamp') { sfx.stamp(); speakEn([colorEn + ' ' + stamp], undefined, true) }
            if (tool === 'crayon') { sfx.crayon(); if (!drew.current.has(color) && pace.open()) { drew.current.add(color); speakEn([colorEn], undefined, true) } }
          }}
          onDropSticker={(u, x, y) => {
            const p = scene.stickers.find((s) => s.u === u)!
            const def = stickerById(p.id)
            if (dun) touched.current = u
            commit({ ...scene, stickers: scene.stickers.map((s) => (s.u === u ? { ...s, x, y } : s)) })
            sfx.pop()
            if (def && !dun && placeJoke(def, y, scene.world)) tell('dh_sky_car')
          }}
        />
        <BigWord word={big.word} />
        {selP && !moving && <SelButtons p={selP} resize={rules.resize} onEdit={edit} />}
        {finale === 'ribbon' && (
          <Tap className={css.ribbon} aria-label="리본 자르기" onTap={() => { sfx.click(); finish(project!) }}>
            <span>🎀</span><span className={css.scissors}>✂️</span>
          </Tap>
        )}
      </div>

      <div className={css.tools}>
        {([['hand', '✋', '손'], ['crayon', '🖍️', '크레용'], ['stamp', '🌟', '도장'], ['eraser', '🧽', '지우개']] as [Tool, string, string][]).map(([t, ic, nm]) => (
          <Tap key={t} className={css.tool + (tool === t && !moving ? ' ' + css.toolOn : '')} aria-label={nm} onTap={() => pickTool(t)}>{ic}</Tap>
        ))}
        <Tap className={css.tool + ' ' + css.undo} aria-label="되돌리기" onTap={undo}>↶</Tap>
        <Tap className={css.tool + (clearArmed ? ' ' + css.armed : '') + (fullGlow ? ' ' + css.fullGlow : '')} aria-label="새 도화지" onTap={clearAll}>🧹</Tap>
      </div>

      {(tool === 'crayon' || tool === 'stamp') && !moving && (
        <div className={css.palette}>
          {tool === 'stamp' && Object.keys(STAMPS).map((k) => (
            <Tap key={k} data-paced="" className={css.chip + ' ' + css.wordChip + (stamp === k ? ' ' + css.chipOn : '')} aria-label={k} onTap={() => { if (!pace.open()) return; sfx.pop(); setStamp(k); speakEn([k]) }}>
              <svg viewBox="-30 -30 60 60"><path d={STAMPS[k]} fill={color === 'rainbow' ? '#F7A541' : color} stroke="#3B3651" strokeWidth="2.5" /></svg><b lang="en">{k}</b>
            </Tap>
          ))}
          {(rules.allColors ? [...COLORS, 'rainbow'] : ['rainbow']).map((c) => (
            <Tap key={c} data-paced="" className={css.colorBox} aria-label={COLOR_KO[COLOR_EN[c]]} onTap={() => { if (!pace.open()) return; sfx.pop(); setColor(c); speakEn([COLOR_EN[c]], COLOR_KO[COLOR_EN[c]]) }}>
              <i className={css.color + (color === c ? ' ' + css.colorOn : '')} style={{ background: c === 'rainbow' ? 'linear-gradient(90deg,#F26B6B,#F7A541,#F2D43C,#5FC46B,#4F94E8,#9A6AE0)' : c }} /><b lang="en">{COLOR_EN[c]}</b>
            </Tap>
          ))}
          {tool === 'crayon' && rules.widths && ([1, 2] as const).map((wd) => (
            <Tap key={wd} className={css.chip + (width === wd ? ' ' + css.chipOn : '')} aria-label={wd === 1 ? '가늘게' : '굵게'} onTap={() => { sfx.pop(); setWidth(wd) }}>
              <svg viewBox="0 0 60 60"><path d="M10 40 Q30 10 50 30" fill="none" stroke="#3B3651" strokeWidth={wd === 1 ? 5 : 11} strokeLinecap="round" /></svg>
            </Tap>
          ))}
        </div>
      )}

      {drawer && (
        <div className={css.stripBox} key={drawer}>
        {drawer === 'animal' && mode !== 'dong' && (
          <div className={css.zones}>{STICKER_DATA.zones.map((z) => <Tap key={z.id} data-paced="" className={css.zone + (zone === z.id ? ' ' + css.zoneOn : '')} aria-label={z.en} onTap={() => { if (!pace.open()) return; sfx.click(); setZone(z.id); speakEn([z.en.toLowerCase()]) }}><span>{z.icon}</span><b lang="en">{z.en}</b></Tap>)}</div>
        )}
        <div className={css.cardStrip} key={drawer + zone} ref={strip} onScroll={seeMore} style={{ ['--rows' as string]: cards.length + (drawer === 'monster' ? 1 : 0) > 4 ? 2 : 1 }}>
          {cards.map((c) => (
            <button key={c.key} type="button" data-paced="" className={css.sCard + (sameOf(scene, { id: c.def.id, m: c.m }).length >= (c.m ? sameLimit(null, '') : sameLimit(dun, c.def.id)) ? ' ' + css.five : '')} aria-label={c.m ? sentName(c.m.id) : names[c.def.id] ?? c.def.name}
              onPointerDown={(e) => cDown(e, c.def, c.m)} onPointerMove={cMove} onPointerUp={cUp}
              onPointerCancel={(e) => { e.currentTarget.classList.remove('pressing'); cardDown.current = null; setDrag(null) }}
              onClick={(e) => { if (e.detail === 0) add(c.def, c.m) }}>
              <svg viewBox="-30 -20 260 230"><StickerArt id={c.m ? 'monster' : c.def.id} ctx={c.m ? { ...cardCtx, monster: c.m } : cardCtx} /></svg>{!c.m && <b lang="en">{enOf(c.def.id)}</b>}
            </button>
          ))}
          {drawer === 'monster' && onLab && <Tap className={css.sCard + ' ' + css.toLab} aria-label="괴물 만들러 갈까?" onTap={() => { sfx.pop(); void goThenSay(() => onLab(scene), 'dh_go_lab') }}><Pic e="🧪" className={css.labPicS} /><span>{cards.length ? '더 만들기' : '괴물 만들기'}</span></Tap>}
        </div>
        {back && <Tap className={css.more + ' ' + css.lessBtn} aria-label="앞 스티커" onTap={() => turnStrip(-1)}>{side ? '▲' : '◀'}</Tap>}
        {more && <Tap className={css.more} aria-label="스티커 더 보기" onTap={() => turnStrip(1)}>{side ? '▼' : '▶'}</Tap>}
        </div>
      )}
      <div className={css.drawers}>
        {drawers.map((d) => (
          <Tap key={d.id} className={css.drawer + (drawer === d.id ? ' ' + css.drawerOn : '') + (showAsk?.drawer === d.id && drawer !== d.id ? ' ' + css.drawerAsk : '')} aria-label={d.name}
            onTap={() => { sfx.click(); setDrawer(drawer === d.id ? null : d.id); setTool('hand'); if (moving) setMoving(false); if (d.id === 'monster' && drawer !== d.id && !monsters.length) tell('dh_go_lab') }}>{d.id !== 'monster' ? d.icon : lastMonster ? <LookPic look={nowLook(lastMonster)} slot="body" px={160} className={css.drawerMon} /> : <Pic e="🧪" className={css.labPic} />}</Tap>
        ))}
      </div>

      {drag && <span className={css.dragGhost} style={{ left: drag.x, top: drag.y }}><svg viewBox="-30 -20 260 230"><StickerArt id={drag.m ? 'monster' : drag.def.id} ctx={drag.m ? { ...cardCtx, monster: drag.m } : cardCtx} /></svg></span>}
      {album && <Album ctx={cardCtx} nameOf={nameOf} onClose={() => { stopVoice(); setAlbum(false) }} />}
      {panel === 'world' && <WorldPicker overlay value={scene.world} mode={mode} level={level} onPick={setWorld} onClose={() => setPanel('none')} scene={scene} ctx={ctx} />}
    </div>
  )
}

/* 붙인 스티커를 누르면 주변에 나타나는 큰 동그란 버튼: 크게 · 작게 · 뒤집기 · 버리기 */
function SelButtons({ p, resize, onEdit }: { p: Placed; resize: boolean; onEdit: (f: (p: Placed) => Placed | null) => void }) {
  const def = stickerById(p.id)
  const k = ((def?.h ?? 150) / 200) * (p.k ?? 1) * [0.72, 1, 1.4][p.s]
  const top = Math.max(0, (p.y - 210 * k) / H) * 100
  const left = Math.min(92, Math.max(8, (p.x / W) * 100))
  const below = top < 18
  return (
    <div className={css.selBtns} style={{ left: left + '%', top: (below ? (p.y / H) * 100 : top) + '%', transform: below ? 'translate(-50%, 10px)' : 'translate(-50%, calc(-100% - 10px))' }}>
      {resize && <Tap className={css.selBtn} aria-label="크게" disabled={p.s >= 2} onTap={() => { sfx.boing(); onEdit((s) => ({ ...s, s: Math.min(2, s.s + 1) as 0 | 1 | 2 })) }}>➕</Tap>}
      {resize && <Tap className={css.selBtn} aria-label="작게" disabled={p.s <= 0} onTap={() => { sfx.pop(); onEdit((s) => ({ ...s, s: Math.max(0, s.s - 1) as 0 | 1 | 2 })) }}>➖</Tap>}
      {resize && <Tap className={css.selBtn} aria-label="뒤집기" onTap={() => { sfx.whoosh(); onEdit((s) => ({ ...s, f: !s.f })) }}>↔️</Tap>}
      <Tap className={css.selBtn} aria-label="버리기" onTap={() => { sfx.whoosh(); onEdit(() => null) }}>🗑️</Tap>
    </div>
  )
}

/* 23차: 단어 앨범 — 상상도화지에서 만난 영어 낱말 카드 (누르면 「Cat!」 — 배운 낱말 + 들은 낱말) */
const ID_OF: Record<string, string> = Object.fromEntries(Object.entries(EN).reverse().map(([id, w]) => [w, id]))
function Album({ ctx, nameOf, onClose }: { ctx: ArtCtx; nameOf: (id: string) => string; onClose: () => void }) {
  const words = Object.entries({ ...Object.fromEntries(Object.entries(learnStore.get().words).filter(([, r]) => r.src.includes('dohwaji'))), ...heardStore.get().words } as Record<string, { first: string }>).filter(([w]) => ID_OF[w]).sort((a, b) => a[1].first.localeCompare(b[1].first))
  return (
    <div className={css.album}>
      <div className={css.albumHead}><b>📒 단어 앨범 <small>{words.length}</small></b><Tap className={css.topBtn} aria-label="닫기" onTap={onClose}>✖</Tap></div>
      {words.length === 0 ? <p className={css.albumEmpty}>그림을 붙이면 영어 낱말 카드가 여기에 모여요!</p> : (
        <div className={css.albumGrid}>
          {words.map(([w]) => (
            <Tap key={w} data-paced="" className={css.albumCard} aria-label={w} onTap={() => { if (paceOpen()) void sayWord(ID_OF[w], { ko: plainName(ID_OF[w]) }) }}>
              <svg viewBox="-30 -20 260 230"><StickerArt id={ID_OF[w]} ctx={ctx} /></svg>
              <b lang="en">{cap(w)}</b><small>{nameOf(ID_OF[w])}</small>
            </Tap>
          ))}
        </div>
      )}
    </div>
  )
}
