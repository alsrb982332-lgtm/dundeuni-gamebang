import { recordAnswer } from '../../shared/learn/engine'
import { isBabyRoom } from '../../shared/room'
import { useEffect, useMemo, useRef, useState, type PointerEvent as RPE } from 'react'
import { Tap } from '../../shared/Tap'
import { Dundeuni } from '../../shared/Dundeuni'
import { goThenSay, josa, say, speakParts, stopVoice } from '../../shared/useVoice'
import { kidConfig } from '../../shared/kidConfig'
import { learnStore, seeWord } from '../../shared/learnWords'
import { cap, countLines, enOf, EN, MISSIONS, missionDone, missionEn, missionKo, REL_ICON, storyLines, type Mission } from './english'
import { playSfx, sfx } from '../../shared/sfx'
import { celebrate } from '../../shared/fx'
import { useAlive } from '../../shared/useAlive'
import { autoPlace, drawerList, H, habitat, habitatLine, inWater, MAX_STICKERS, nextU, MON_K, placeJoke, pushUndo, STICKER_DATA, stickerById, W, type Mode, type Placed, type Project, type Scene, type StickerDef, type Weather, type World } from './logic'
import { Board, STAMPS, type Tool } from './Canvas'
import { StickerArt, type ArtCtx } from './StickerArt'
import { WorldPicker } from './WorldPicker'
import type { SentMonster } from '../monster-maker/logic'
import { LookPic } from '../monster-lab/Cards'
import { sayMonster } from '../monster-lab/MonsterView'
import { nowLook, type Recipe } from '../monster-lab/recipe'
import { sentName } from '../monster-lab/store'
import { Pic } from '../../shared/art/Pic'
import { useLandscape } from '../../shared/useLandscape'
import css from './dohwaji.module.css'

type Rules = ReturnType<typeof import('./logic').rules>
const COLORS = ['#F26B6B', '#F7A541', '#F2D43C', '#5FC46B', '#4F94E8', '#9A6AE0']

export function Decorate({ start, mode, level, rules, ctx, names, monsters, lastMonster = null, hello, onLab, myFish = [], habitatOn, drawersOff, off, project, onDone, onProjectDone }: {
  start: Scene; mode: Mode; level: number; rules: Rules
  ctx: Omit<ArtCtx, 'season' | 'night' | 'rain'>; names: Record<string, string>
  monsters: SentMonster[]
  /** 21차 1-5: 마지막에 만든 괴물(서랍 그림) · 데려온 괴물(들어오면 자기소개) · 연구소로 (괴물 연구소를 끄면 없음 → 서랍도 숨김) */
  lastMonster?: Recipe | null; hello?: string; onLab?: (sc: Scene) => void
  myFish?: string[] /* 앱개선 D: 내 수족관 친구 (낚시 놀이에서 만난 물고기 id) */
  habitatOn: boolean; drawersOff: string[]; off: string[]
  project?: Project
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
  const asks = useMemo(() => (project ? (mode === 'dong' && project.dong ? project.dong.map((i) => project.asks[i]) : project.asks) : []), [project, mode])
  const [ask, setAsk] = useState(0)
  const [finale, setFinale] = useState<'none' | 'ribbon' | 'done'>('none')
  const firstDrawer = asks[0]?.drawer ?? null
  const [drawer, setDrawer] = useState<string | null>(firstDrawer)
  const [panel, setPanel] = useState<'none' | 'world' | 'weather'>('none')
  const [clearArmed, setClearArmed] = useState(false)
  const [drag, setDrag] = useState<{ def: StickerDef; m?: SentMonster; x: number; y: number } | null>(null)
  const boardBox = useRef<HTMLDivElement>(null)
  /* 23차 (형 방 요청 11): 꽉 참 · 영어 */
  const DC = kidConfig().dohwaji
  const ENG = DC.english
  const maxItems = Math.min(MAX_STICKERS, DC.maxItems)
  const [fullGlow, setFullGlow] = useState(false)
  const [mission, setMission] = useState<Mission | null>(null)
  const [album, setAlbum] = useState(false)
  const storyOn = useRef(false)
  const nameOf = (id: string) => names[id] ?? stickerById(id)?.name ?? ''
  /** 톡톡 단어: 「cat, 고양이!」 (오늘 새 낱말 자리가 없으면 아는 낱말만) */
  const sayWord = (id: string, ko: string) => {
    const w = enOf(id)
    if (!ENG || !w || !seeWord(w, 'dohwaji')) return false
    /* 가족 스티커는 실제 이름 대신 {형}{동생} 그대로 → 목소리는 「형」「동생」 (실명은 글자로만) */
    const k = id.startsWith('fam-') ? stickerById(id)?.name ?? ko : ko
    void speakParts([[w + ',', 'en-US'], [k + '!', 'ko-KR']], 'sangsang-dohwaji')
    return true
  }
  const sayMission = (ms: Mission) => void speakParts([[missionEn(ms), 'en-US'], [missionKo(ms, nameOf, josa), 'ko-KR']], 'sangsang-dohwaji')
  const newMission = () => {
    const ok = MISSIONS.filter((ms) => [ms.m, ms.a].every((id) => !id || drawerList(stickerById(id)?.drawer ?? '', mode, off).some((d) => d.id === id)) && !missionDone(ms, scene))
    if (!ok.length) return
    const ms = ok[Math.floor(Math.random() * ok.length)]
    if (ms.a && !scene.stickers.some((x) => x.id === ms.a)) { const def = stickerById(ms.a); if (def) add(def, undefined, undefined, true) }
    setMission(ms); setDrawer(stickerById(ms.m)?.drawer ?? drawer); setTool('hand'); if (moving) setMoving(false)
    sayMission(ms)
  }

  const drawers = STICKER_DATA.drawers.filter((d) => rules.drawers.includes(d.id) && !drawersOff.includes(d.id) && (d.id !== 'monster' || !!onLab || monsters.length > 0) && (d.id !== 'myfish' || myFish.length)).sort((a, b) => +(b.id === 'monster') - +(a.id === 'monster')) /* 내 괴물 서랍이 맨 앞 */

  useEffect(() => {
    const t = setTimeout(() => { if (hello) { flash(start.stickers[0]?.u ?? 1); void sayMonster(hello) } else void say(project ? 'dh_ask' : 'dh_drawer', project ? { text: asks[0]?.line } : undefined) }, 500)
    return () => clearTimeout(t)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const commit = (next: Scene) => { setHist((h) => pushUndo(h, scene)); setScene(next) }
  useEffect(() => {
    if (!mission || !missionDone(mission, scene)) return
    setMission(null); celebrate('stars', { big: false })
    void speakParts([['Great job!', 'en-US'], ['잘했어!', 'ko-KR']], 'sangsang-dohwaji')
  }, [scene]) // eslint-disable-line react-hooks/exhaustive-deps
  const undo = () => {
    if (!hist.length) return sfx.hmm()
    setScene(hist[hist.length - 1]); setHist((h) => h.slice(0, -1)); setSel(null); sfx.whoosh(); void say('dh_undo')
  }
  const flash = (u: number) => { setHl([u]); setTimeout(() => alive() && setHl([]), 1100) }

  /* 만들기 놀이: 부탁한 스티커를 붙이면 다음 부탁 */
  const checkAsk = (id: string, at?: { x: number; y: number }) => {
    if (!project || finale !== 'none' || ask >= asks.length) return
    if (!asks[ask].want.includes(id)) return
    /* 19차 4-3 「나무 옆에」: 옆(가로 330 안·세로 160 안)에 놓아야 다음 부탁 — 아니면 「나무 옆이야!」 하고 다시 */
    const nr = asks[ask].near
    if (nr && at && scene.stickers.some((s) => s.id === nr) && !scene.stickers.some((s) => s.id === nr && Math.abs(s.x - at.x) < 330 && Math.abs(s.y - at.y) < 160)) { void say('dh_ask', { text: asks[ask].line }); return }
    sfx.ding()
    if (nr && !isBabyRoom()) recordAnswer({ skill: 'think.space', item: 'dohwaji-near:' + nr, firstTry: true, game: 'dohwaji' }) /* 「옆에」를 해냄 */
    const n = ask + 1
    setAsk(n)
    if (n < asks.length) {
      void say('dh_project_ok').then(() => { if (alive()) void say('dh_ask', { text: asks[n].line }) })
      setDrawer(asks[n].drawer)
    } else {
      setDrawer(null)
      if (project.finale === 'ribbon') { setFinale('ribbon'); void say('dh_ask', { text: project.done }) }
      else finish(project)
    }
  }
  const finish = (p: Project) => {
    setFinale('done')
    setMoving(true)
    celebrate()
    if (p.finale === 'night') setScene((s) => ({ ...s, world: { ...s.world, sky: 'night' } }))
    const badge = onProjectDone?.(p) ?? false /* 바로 기록 (말 듣다가 집으로 가도 배지가 남게) */
    void say('dh_ask', { text: p.after ?? p.done }).then(() => { if (badge && alive()) { sfx.fanfare(); void say('dh_badge') } })
  }

  /* 스티커 붙이기: at 이 없으면 자동 자리 잡기 (탭), 있으면 놓은 곳 (끌기) */
  const add = (def: StickerDef, m?: SentMonster, at?: { x: number; y: number }, quiet = false) => {
    if (scene.stickers.filter((s) => !stickerById(s.id)?.hidden).length >= maxItems) {
      sfx.hmm()
      if (DC.maxItems < MAX_STICKERS) { void say('dh_full2'); setFullGlow(true); setTimeout(() => alive() && setFullGlow(false), 4000) } else void say('dh_full')
      return
    }
    let u = nextU(scene)
    const list: Placed[] = [...scene.stickers]
    let pos: { x: number; y: number }
    if (at) {
      pos = at
      if (def.place === 'water' && !inWater(scene.world, at.x, at.y) && !scene.stickers.some((s) => s.id === 'pond' && Math.abs(s.x - at.x) < 160 && Math.abs(s.y - at.y) < 70)) {
        list.push({ u: u++, id: 'pond', x: at.x, y: at.y + 20, s: 1, f: false })
      }
    } else {
      const a = autoPlace(def, scene)
      pos = a
      /* 19차 4-3: 「○○ 옆에」 부탁이면 눌러서 붙여도 그 옆에 놓임 (없으면 ○○도 같이) */
      const nr = project && ask < asks.length && asks[ask].want.includes(def.id) ? asks[ask].near : undefined
      if (nr) {
        const t = scene.stickers.find((s) => s.id === nr)
        if (t) pos = { x: Math.min(1500, t.x + 170), y: t.y }
        else list.push({ u: u++, id: nr, x: Math.round(a.x - 170), y: Math.round(a.y), s: 1, f: false })
      }
      if (a.extra) list.push({ u: u++, id: a.extra.id, x: Math.round(a.extra.x), y: Math.round(a.extra.y), s: 1, f: false })
    }
    const p: Placed = { u, id: def.id, x: Math.round(pos.x), y: Math.round(pos.y), s: 1, f: false, ...(m ? { k: MON_K, m: { id: m.id, color: m.color } } : {}) }
    list.push(p)
    commit({ ...scene, stickers: list })
    setSel(null)
    flash(u)
    sfx.boing()
    const name = names[def.id] ?? def.name
    const joke = at ? placeJoke(def, at.y, scene.world) : null
    if (quiet) return
    if (m) { void sayMonster(m.id); return }
    const same = list.filter((s) => s.id === def.id).length
    const cl = ENG && !m ? countLines(def.id, same) : null
    if (cl && seeWord(enOf(def.id), 'dohwaji')) { void speakParts([[cl[0], 'en-US'], [cl[1], 'en-US']], 'sangsang-dohwaji'); checkAsk(def.id, p); return }
    if (!m && !joke && sayWord(def.id, name)) { checkAsk(def.id, p); return }
    if (joke === 'sky-car') void say('dh_sky_car')
    else if (def.siren) void say('dh_add', { text: `${name} 출동!` })
    else if (def.drawer === 'animal' || def.person) void say('dh_add', { text: `${josa(name, '이')} 왔어!` })
    else if (def.drawer === 'vehicle') void say('dh_add', { text: `${name} 출발!` })
    if (habitatOn && rules.habitat && def.drawer === 'animal') {
      const h = habitat(def, scene.world)
      if (h && h !== 'happy') setTimeout(() => alive() && void say('dh_habitat', { text: habitatLine(def, scene.world, h) }), 1300)
    }
    checkAsk(def.id, p)
  }

  const selP = scene.stickers.find((s) => s.u === sel)
  const edit = (f: (p: Placed) => Placed | null) => {
    if (!selP) return
    const next = scene.stickers.flatMap((s) => (s.u === selP.u ? (f(s) ? [f(s)!] : []) : [s]))
    commit({ ...scene, stickers: next })
    if (!next.some((s) => s.u === selP.u)) setSel(null)
  }

  const setWorld = (w: World) => { commit({ ...scene, world: w }); sfx.swish() }
  const setWeather = (wt: Weather) => { commit({ ...scene, weather: wt }); setPanel('none'); sfx.sparkle(); void say('dh_weather_' + wt) }

  const toggleMove = () => {
    const m = !moving
    setMoving(m); setSel(null); setTool('hand')
    sfx.boing()
    void say(m ? 'dh_move' : 'dh_stop')
  }
  const tapMoving = (u: number) => {
    const p = scene.stickers.find((s) => s.u === u)
    const def = p && stickerById(p.id)
    if (!p || !def) return
    flash(u)
    playSfx(def.sfx ?? (def.siren ? 'beep' : 'pop'))
    if (p.m) { void sayMonster(p.m.id); return }
    const t = def.tap
    if (t) void say('dh_tap', { text: t }) /* 19차: {형}{동생} 은 목소리가 「형/동생」으로 채움 (고급 목소리 파일) */
  }

  const pickTool = (t: Tool) => {
    sfx.pop(); setTool(t); setSel(null)
    if (moving) setMoving(false)
    if (t === 'crayon') void say('dh_crayon')
    if (t === 'stamp') void say('dh_stamp')
    if (t === 'eraser') void say('dh_eraser')
  }
  const clearAll = () => {
    if (!clearArmed) { setClearArmed(true); void say('dh_clear_ask'); setTimeout(() => alive() && setClearArmed(false), 6000); return }
    setClearArmed(false)
    commit({ ...scene, stickers: [], ink: [], weather: 'clear' })
    setSel(null); sfx.whoosh(); void say('dh_cleared')
  }

  /* 서랍 카드: 탭 = 자동 자리, (형 모드) 위로 끌어서 도화지에 놓기 */
  const cardDown = useRef<{ x: number; y: number; pid: number; dragging: boolean; def: StickerDef; m?: SentMonster } | null>(null)
  const side = useLandscape()
  const cDown = (e: RPE<HTMLButtonElement>, def: StickerDef, m?: SentMonster) => {
    cardDown.current = { x: e.clientX, y: e.clientY, pid: e.pointerId, dragging: false, def, m }
    e.currentTarget.classList.add('pressing')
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
    : drawer ? drawerList(drawer, mode, off).filter((d) => d.drawer !== 'myfish' || myFish.includes(d.id.slice(4))).map((d) => ({ def: d, key: d.id })) : []

  const cardCtx: ArtCtx = { ...ctx, season: scene.world.season }
  const showAsk = project && finale === 'none' && ask < asks.length ? asks[ask] : null

  return (
    <div className={css.deco}>
      <div className={css.topbar}>
        <Tap className={css.topBtn} aria-label="나라 바꾸기" onTap={() => { sfx.pop(); setPanel(panel === 'world' ? 'none' : 'world') }}>🌍</Tap>
        {rules.weather && <Tap className={css.topBtn} aria-label="날씨" onTap={() => { sfx.pop(); setPanel(panel === 'weather' ? 'none' : 'weather') }}>{{ clear: '☀️', rain: '🌧️', snow: '❄️', wind: '🌬️', rainbow: '🌈' }[scene.weather]}</Tap>}
        <Tap className={css.topBtn + ' ' + css.moveBtn + (moving ? ' ' + css.on : '')} aria-label="움직여라" onTap={toggleMove}>{moving ? '⏸️' : '▶️'}</Tap>
        {ENG && <Tap className={css.topBtn + (mission ? ' ' + css.on : '')} aria-label="영어 미션" onTap={() => { sfx.pop(); if (mission) sayMission(mission); else newMission() }}>🎯</Tap>}
        {ENG && <Tap className={css.topBtn} aria-label="단어 앨범" onTap={() => { sfx.pop(); setAlbum(true) }}>📒</Tap>}
        <Tap className={'big-btn ' + css.doneBtn} onTap={() => {
          setMoving(false)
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
            <Tap key={wt} className={css.chip + (scene.weather === wt ? ' ' + css.chipOn : '')} aria-label={wt} onTap={() => setWeather(wt)}>{{ clear: '☀️', rain: '🌧️', snow: '❄️', wind: '🌬️', rainbow: '🌈' }[wt]}</Tap>
          ))}
        </div>
      )}

      <div className={css.boardBox} ref={boardBox}>
        <Board scene={scene} ctx={ctx} names={names} tool={tool} color={color} width={width} stamp={stamp}
          canDrag={rules.drag} moving={moving} sel={sel} hl={hl} onSel={(u) => { if (u != null) { sfx.pop(); const p = scene.stickers.find((x) => x.u === u); if (p?.m) { flash(p.u); void sayMonster(p.m.id) } else if (p && u !== sel) sayWord(p.id, nameOf(p.id)) } setSel(u) }}
          onTapSticker={moving ? tapMoving : undefined}
          onCommit={(n) => { commit(n); if (tool === 'crayon') sfx.crayon(); if (tool === 'stamp') sfx.stamp() }}
          onDropSticker={(u, x, y) => {
            const p = scene.stickers.find((s) => s.u === u)!
            const def = stickerById(p.id)
            commit({ ...scene, stickers: scene.stickers.map((s) => (s.u === u ? { ...s, x, y } : s)) })
            sfx.pop()
            if (def && placeJoke(def, y, scene.world)) void say('dh_sky_car')
          }}
        />
        {selP && !moving && <SelButtons p={selP} resize={rules.resize} onEdit={edit} />}
        {showAsk && (
          <Tap className={css.askBubble} aria-label="든든이 부탁 다시 듣기" onTap={() => void say('dh_ask', { text: showAsk.line })}>
            <Dundeuni face="joy" className={css.askDun} />
            <span className={css.askPics}>{showAsk.want.slice(0, 2).map((id) => <svg key={id} viewBox="-30 -20 260 230"><StickerArt id={id} ctx={cardCtx} /></svg>)}</span>
            <span className={css.askDots}>{asks.map((_, i) => <i key={i} className={i < ask ? css.on : ''} />)}</span>
          </Tap>
        )}
        {mission && !showAsk && (
          <div className={css.askBubble + ' ' + css.missionBubble}>
            <Tap className={css.missionMain} aria-label="미션 다시 듣기" onTap={() => sayMission(mission)}>
              <span className={css.missionEn} lang="en">🎯 {missionEn(mission)}</span>
              <span className={css.askPics}>
                <svg viewBox="-30 -20 260 230"><StickerArt id={mission.m} ctx={cardCtx} /></svg>
                {mission.n ? <b className={css.missionRel}>× {mission.n}</b> : <><b className={css.missionRel}>{REL_ICON[mission.r!]}</b><svg viewBox="-30 -20 260 230"><StickerArt id={mission.a!} ctx={cardCtx} /></svg></>}
              </span>
            </Tap>
            <Tap className={css.missionX} aria-label="미션 그만" onTap={() => { stopVoice(); setMission(null) }}>✖</Tap>
          </div>
        )}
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
            <Tap key={k} className={css.chip + (stamp === k ? ' ' + css.chipOn : '')} aria-label={k} onTap={() => { sfx.pop(); setStamp(k) }}>
              <svg viewBox="-30 -30 60 60"><path d={STAMPS[k]} fill={color === 'rainbow' ? '#F7A541' : color} stroke="#3B3651" strokeWidth="2.5" /></svg>
            </Tap>
          ))}
          {(rules.allColors ? [...COLORS, 'rainbow'] : ['rainbow']).map((c) => (
            <Tap key={c} className={css.color + (color === c ? ' ' + css.colorOn : '')} style={{ background: c === 'rainbow' ? 'linear-gradient(90deg,#F26B6B,#F7A541,#F2D43C,#5FC46B,#4F94E8,#9A6AE0)' : c }} aria-label={c === 'rainbow' ? '무지개 크레용' : '크레용 색'} onTap={() => { sfx.pop(); setColor(c) }} />
          ))}
          {tool === 'crayon' && rules.widths && ([1, 2] as const).map((wd) => (
            <Tap key={wd} className={css.chip + (width === wd ? ' ' + css.chipOn : '')} aria-label={wd === 1 ? '가늘게' : '굵게'} onTap={() => { sfx.pop(); setWidth(wd) }}>
              <svg viewBox="0 0 60 60"><path d="M10 40 Q30 10 50 30" fill="none" stroke="#3B3651" strokeWidth={wd === 1 ? 5 : 11} strokeLinecap="round" /></svg>
            </Tap>
          ))}
        </div>
      )}

      {drawer && (
        <div className={css.cardStrip} key={drawer}>
          {cards.map((c) => (
            <button key={c.key} type="button" className={css.sCard} aria-label={c.m ? sentName(c.m.id) : names[c.def.id] ?? c.def.name}
              onPointerDown={(e) => cDown(e, c.def, c.m)} onPointerMove={cMove} onPointerUp={cUp}
              onPointerCancel={(e) => { e.currentTarget.classList.remove('pressing'); cardDown.current = null; setDrag(null) }}
              onClick={(e) => { if (e.detail === 0) add(c.def, c.m) }}>
              <svg viewBox="-30 -20 260 230"><StickerArt id={c.m ? 'monster' : c.def.id} ctx={c.m ? { ...cardCtx, monster: c.m } : cardCtx} /></svg>
            </button>
          ))}
          {drawer === 'monster' && onLab && <Tap className={css.sCard + ' ' + css.toLab} aria-label="괴물 만들러 갈까?" onTap={() => { sfx.pop(); void goThenSay(() => onLab(scene), 'dh_go_lab') }}><Pic e="🧪" className={css.labPic} /><span>{cards.length ? '더 만들기' : '괴물 만들러 갈까?'}</span></Tap>}
        </div>
      )}
      <div className={css.drawers}>
        {drawers.map((d) => (
          <Tap key={d.id} className={css.drawer + (drawer === d.id ? ' ' + css.drawerOn : '') + (showAsk?.drawer === d.id && drawer !== d.id ? ' ' + css.drawerAsk : '')} aria-label={d.name}
            onTap={() => { sfx.click(); setDrawer(drawer === d.id ? null : d.id); setTool('hand'); if (moving) setMoving(false); if (d.id === 'monster' && drawer !== d.id && !monsters.length) void say('dh_go_lab') }}>{d.id !== 'monster' ? d.icon : lastMonster ? <LookPic look={nowLook(lastMonster)} slot="body" px={160} className={css.drawerMon} /> : <Pic e="🧪" className={css.labPic} />}</Tap>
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

/* 23차: 단어 앨범 — 상상도화지에서 만난 영어 낱말 카드 (누르면 「cat, 고양이!」) */
const ID_OF: Record<string, string> = Object.fromEntries(Object.entries(EN).reverse().map(([id, w]) => [w, id]))
function Album({ ctx, nameOf, onClose }: { ctx: ArtCtx; nameOf: (id: string) => string; onClose: () => void }) {
  const words = Object.entries(learnStore.get().words).filter(([w, r]) => r.src.includes('dohwaji') && ID_OF[w]).sort((a, b) => a[1].first.localeCompare(b[1].first))
  return (
    <div className={css.album}>
      <div className={css.albumHead}><b>📒 단어 앨범 <small>{words.length}</small></b><Tap className={css.topBtn} aria-label="닫기" onTap={onClose}>✖</Tap></div>
      {words.length === 0 ? <p className={css.albumEmpty}>그림을 붙이면 영어 낱말 카드가 여기에 모여요!</p> : (
        <div className={css.albumGrid}>
          {words.map(([w]) => (
            <Tap key={w} className={css.albumCard} aria-label={w} onTap={() => void speakParts([[w + ',', 'en-US'], [(ID_OF[w].startsWith('fam-') ? stickerById(ID_OF[w])?.name ?? '' : nameOf(ID_OF[w])) + '!', 'ko-KR']], 'sangsang-dohwaji')}>
              <svg viewBox="-30 -20 260 230"><StickerArt id={ID_OF[w]} ctx={ctx} /></svg>
              <b lang="en">{cap(w)}</b><small>{nameOf(ID_OF[w])}</small>
            </Tap>
          ))}
        </div>
      )}
    </div>
  )
}
