import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import type { GameProps } from '../registry'
import { BabyMenu, BackButton, CardPics } from '../../shared/baby/BabyMenu'
import babyCss from '../../shared/baby/baby.module.css'
import { useIdle } from '../../shared/baby/useIdle'
import { WaitDun } from '../../shared/actor/Live'
import { Pic } from '../../shared/art/Pic'
import { ListenButton } from '../../shared/ListenButton'
import { SceneBg } from '../../shared/SceneBg'
import { Tap } from '../../shared/Tap'
import { celebrate } from '../../shared/fx'
import { playSfx, sfx } from '../../shared/sfx'
import { crySound, critter } from '../../shared/critters'
import { useSettings } from '../../shared/settings'
import { todayKey } from '../../shared/storage'
import { useComplete } from '../../shared/useComplete'
import { say, sayText, stopVoice } from '../../shared/useVoice'
import { usePace } from '../../shared/pace'
import { sayEn, sayWord, warmWords, wordText } from './wordTalk'
import { enOf } from './words'
import { BigWord, useBigWord, type Side } from '../../shared/BigWord'
import { noteUse } from '../../parent/usage'
import { sharedMonsters } from '../monster-maker/progress'
import { bring, canvasMonsters, labStore, moveOldDex } from '../monster-lab/store'
import { FIRST, isRecipeId, parseRecipe, recipeId } from '../monster-lab/recipe'
import { MonsterView, sayMonster } from '../monster-lab/MonsterView'
import { recordAnswer } from '../../shared/learn/engine'
import { addLine, BABY_ART, BABY_WORLDS, babyH, babyWorld, babyScale, babySpot, bigLine, canAdd, smallLine, todayFirst, whereLine, type BabyWorld } from './baby'
import { SceneView, useLabelFs, useRecent } from './Canvas'
import { todayTwo } from '../baby-play/todayTwo'
import { newScene, nextU, sameOf, SAME_MAX, speaks, W, type Placed, type Scene } from './logic'
import { finishedDrawing, galleryOf, savePicture, type Picture } from './progress'
import css from './baby-draw.module.css'

/* 17차 D-6 아기 도화지 (동생 방): 배경 고르기 → 스티커 6개씩 톡 → 다 됐으면 액자. 예전 그림(갤러리)은 그대로 보고 이어서 붙일 수 있음 */
const BabyFishing = lazy(() => import('./fishing/BabyFishing'))
type Screen = { s: 'home' } | { s: 'world' } | { s: 'draw'; w: BabyWorld; scene: Scene; id: string; hi?: string } | { s: 'show'; scene: Scene; id: string; made: boolean } | { s: 'gallery' } | { s: 'fishing' }
const byId = (id: string) => BABY_WORLDS.find((w) => w.id === id) ?? BABY_WORLDS[0]
const blank = (w: BabyWorld): Scene => ({ ...newScene({ season: w.land === 'field' ? 'spring' : 'summer', land: w.land, sky: 'day' }), bw: w.id })
type Big = ReturnType<typeof useBigWord>
const sideOf = (p: Placed): Side => (p.y - babyH(p) > 300 ? 'mid' : p.x > W / 2 ? 'left' : 'right')

/** 스티커를 눌렀을 때: 소리 + 영어 이름 (+ 우리말). 말이 끝날 때까지 다음 것은 안 눌림 */
function hello(p: Placed, pace: ReturnType<typeof usePace>, big: Big, o: { n?: number; koCount?: string; board?: boolean } = {}): Promise<void> {
  if (p.m && isRecipeId(p.m.id)) { sfx.boing(); return pace.hold(sayMonster(p.m.id, big.show), o) }
  const a = BABY_ART[p.id]
  if (p.m || !a) { sfx.boing(); return pace.hold(null, o) }
  const c = a.cry ? critter(a.cry) : undefined
  if (c) crySound(c); else playSfx(a.sfx)
  const said = sayWord(p.id, { ...o, ko: a.w }) /* 25번 1-1: 「Lion! 사자!」 */
  big.show(wordText(p.id, { ...o, ko: a.w }), said, sideOf(p))
  return said
}
const note = (skill: string, item: string, firstTry = true) => recordAnswer({ skill, item, firstTry, game: 'dohwaji' })

export function BabyDraw({ openGuest: _ }: GameProps) {
  const { avatars } = useSettings()
  const ctx = useMemo(() => ({ avatars }), [avatars])
  const pics = galleryOf('dong').use().list
  useMemo(moveOldDex, [])
  /* 21차 1-5: 연구소에서 데려온 괴물 → 들판 가운데에 서서 자기소개 */
  const [scr, setScr] = useState<Screen>(() => (bring.id ? { s: 'draw', w: BABY_WORLDS[0], id: 'p' + Date.now().toString(36), hi: bring.id, scene: { ...blank(BABY_WORLDS[0]), stickers: [{ u: 1, id: 'monster', x: W / 2, y: 830, s: 1, f: false, b: true, m: { id: bring.id } }] } } : { s: 'home' }))
  useEffect(() => { bring.id = '' }, [])
  const go = (n: Screen) => { stopVoice(); setScr(n) }
  const start = (w: BabyWorld, scene = blank(w), id = 'p' + Date.now().toString(36)) => { noteUse('sangsang-dohwaji', 'baby', '도화지 꾸미기'); go({ s: 'draw', w, scene, id }) }
  const home = () => go({ s: 'home' })

  if (scr.s === 'fishing') return <><Suspense fallback={<WaitDun />}><BabyFishing onExit={home} /></Suspense><BackButton onTap={home} /></>
  if (scr.s === 'world') return <><BabyMenu title="어디로 갈까?" intro="bd_world" items={BABY_WORLDS.map((w) => ({ id: w.id, name: w.en.toLowerCase(), art: <span className={css.thumb}><SceneView scene={blank(w)} ctx={ctx} /><Pic e={w.e} className={css.mark} /></span> }))} onOpen={(id) => { start(byId(id)); void sayEn([byId(id).en], byId(id).name) }} /><BackButton onTap={home} /></>
  if (scr.s === 'draw') return <><Draw key={scr.id} hi={scr.hi} w={scr.w} start={scr.scene} ctx={ctx} onDone={(scene) => {
    const pic: Picture = { id: scr.id, at: Date.now(), day: todayKey(), scene: { ...scene, done: Date.now() } }
    savePicture('dong', pic); finishedDrawing('dong', 'dong')
    go({ s: 'show', scene: pic.scene, id: scr.id, made: true })
  }} /><BackButton onTap={home} /></>
  if (scr.s === 'show') return <><Show key={scr.id} scene={scr.scene} ctx={ctx} made={scr.made} onMore={() => start(babyWorld(scr.scene), scr.scene, scr.id)} onNew={() => go({ s: 'world' })} /><BackButton onTap={() => (scr.made ? home() : go({ s: 'gallery' }))} /></>
  if (scr.s === 'gallery') return <><BabyMenu title="내 그림" intro="bd_gallery" items={[...pics].reverse().map((p) => ({ id: p.id, name: babyWorld(p.scene).name, art: <span className={css.thumb}><SceneView scene={p.scene} ctx={ctx} /></span> }))} onOpen={(id) => { const p = pics.find((x) => x.id === id)!; go({ s: 'show', scene: p.scene, id: p.id, made: false }) }} /><BackButton onTap={home} /></>
  return <BabyMenu title="상상도화지" intro="bd_hi" items={[
    { id: 'world', name: '그림 꾸미기', art: <CardPics e={['🎨', '🌷']} /> },
    { id: 'fishing', name: '물고기 톡톡', art: <CardPics e={['🎣', '🐟']} /> },
    ...(pics.length ? [{ id: 'gallery', name: '내 그림', art: <CardPics e={['🖼️']} /> }] : []),
  ]} onOpen={(id) => go({ s: id } as Screen)} />
}

function Draw({ w, start, ctx, onDone, hi }: { w: BabyWorld; start: Scene; hi?: string; ctx: { avatars: ReturnType<typeof useSettings>['avatars'] }; onDone: (s: Scene) => void }) {
  const [scene, setScene] = useState(start)
  const [page, setPage] = useState(0)
  const [hop, setHop] = useState<number[]>([])
  const complete = useComplete()
  const pace = usePace(), big = useBigWord()
  const paper = useRef<HTMLDivElement>(null)
  const recent = useRecent(scene.stickers), labelFs = useLabelFs(paper)
  const word = useRef<Promise<void>>(Promise.resolve())
  /* 21차 4-5: 한 번만 부탁 「강아지 어디 있지?」 (스티커 두 개를 붙인 뒤, 지금 쪽 여섯 개 가운데서) */
  const [seek, setSeek] = useState<{ id: string; miss: boolean } | null>(null)
  const asked = useRef(false)
  const hold = useRef<{ t: number; u: number; done: boolean } | null>(null)
  const t = useRef(0)
  /* 21차 1-5: 만든 괴물은 저절로 (하트 → 최근 6마리 + 예전에 보낸 것). 첫 쪽에 한 마리, 나머지는 마지막 쪽. 아직 없으면 처음 괴물 친구 */
  const sent = sharedMonsters.use().list, album = labStore.use().album
  const off = useSettings().gamesOff.includes('monster-maker')
  const mons = useMemo(() => { const l = off ? [] : canvasMonsters(6, album, sent).map((m) => m.id); return l.length || off ? l : [recipeId(FIRST)] }, [sent, album, off])
  const today = useMemo(todayTwo, [])
  const pages = useMemo(() => {
    const all: { id: string; m?: string }[] = todayFirst(w, today).filter(speaks).map((id) => ({ id }))
    if (mons.length) all.splice(5, 0, { id: 'monster', m: mons[0] })
    all.push(...mons.slice(1).map((m) => ({ id: 'monster', m })))
    return Array.from({ length: Math.ceil(all.length / 6) }, (_, i) => all.slice(i * 6, i * 6 + 6))
  }, [w, mons, today])
  const full = !canAdd(scene)
  useEffect(() => { warmWords(pages[page].filter((x) => !x.m).map((x) => ({ id: x.id, ko: BABY_ART[x.id].w }))) }, [page, pages])
  const seekT = useRef(0)
  useEffect(() => () => clearTimeout(seekT.current), [])
  const ask = () => (seek ? sayText(whereLine(BABY_ART[seek.id].w)) : say(full ? 'bd_full' : 'bd_pick'))
  useEffect(() => { const k = setTimeout(() => { if (hi) { jump(1); void sayMonster(hi, big.show) } else void ask() }, start.stickers.length ? 350 : 1900) /* 나라 이름 「Zoo! 동물원!」이 끝난 뒤 */; return () => { clearTimeout(k); clearTimeout(t.current) } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const idle = useIdle((k) => { if (k === 1) void ask() }, [scene.stickers.length, page])
  const jump = (u: number) => { setHop([]); clearTimeout(t.current); requestAnimationFrame(() => setHop([u])); t.current = window.setTimeout(() => setHop([]), 900) }
  const add = (it: { id: string; m?: string }) => {
    if (!pace.open()) return
    if (full) { sfx.pop(); void pace.hold(say('bd_full')); return }
    /* 25번 1-5: 같은 것은 다섯까지 */
    const five = sameOf(scene, { id: it.id, m: it.m ? { id: it.m } : undefined })
    if (five.length >= SAME_MAX) {
      setHop([]); clearTimeout(t.current); requestAnimationFrame(() => setHop(five.map((x) => x.u))); t.current = window.setTimeout(() => setHop([]), 1100); sfx.boing()
      if (it.m) { void pace.hold(say('bd_five')); return }
      word.current = sayWord(it.id, { n: 5 }); big.show(wordText(it.id, { n: 5 }), word.current)
      void word.current.then(() => void say('bd_five'))
      return
    }
    const k = babyScale(scene.stickers.length), h = (it.m ? 330 : BABY_ART[it.id].h) * k
    const p: Placed = { u: nextU(scene), id: it.id, ...babySpot(it.id, h, scene), s: 1, f: false, b: true, ...(k < 1 ? { k } : {}), ...(it.m ? { m: { id: it.m } } : {}) }
    const next = { ...scene, stickers: [...scene.stickers, p] }
    setScene(next); jump(p.u)
    const same = next.stickers.filter((x) => x.id === it.id && !x.m).length
    word.current = hello(p, pace, big, it.m ? {} : { n: same, koCount: same > 1 ? addLine(it.id, same, w.land === 'sea') : undefined })
    if (!it.m && same === 3) note('num.baby.many', BABY_ART[it.id].w)
    if (seek && !it.m) {
      if (it.id === seek.id) { note('ko.baby.word', BABY_ART[it.id].w, !seek.miss); setSeek(null); celebrate('stars') } else setSeek({ ...seek, miss: true })
    } else if (!asked.current && next.stickers.length === 2 && canAdd(next)) {
      asked.current = true
      const l = pages[page].filter((x) => !x.m && !next.stickers.some((s) => s.id === x.id))
      /* 오늘의 낱말이 있으면 그것부터 물음 */
      const c = l.find((x) => today.includes(BABY_ART[x.id].w)) ?? l[Math.floor(Math.random() * l.length)]
      if (c) { clearTimeout(seekT.current); const go = () => { if (!pace.open()) { seekT.current = window.setTimeout(go, 400); return } /* 26번: 방금 붙인 것의 말이 끝난 뒤에 물음 */ setSeek({ id: c.id, miss: false }); void pace.hold(sayText(whereLine(BABY_ART[c.id].w)), { board: true }) }; void word.current.then(() => { seekT.current = window.setTimeout(go, 500) }) }
    }
    if (!canAdd(next)) void word.current.then(() => void say('bd_full'))
  }
  const touch = (e: { target: EventTarget | null }) => {
    const el = (e.target as Element | null)?.closest?.('[data-u]')
    const p = el && scene.stickers.find((x) => x.u === Number(el.getAttribute('data-u')))
    if (!p) { sfx.pop(); return }
    /* 누르고 있으면 커다란 것, 큰 것을 다시 누르면 작은 것 */
    if (p.s === 2) { resize(p.u, 0); return }
    if (hold.current) clearTimeout(hold.current.t)
    if (pace.open()) { jump(p.u); recent.mark(p.u); word.current = hello(p, pace, big, { board: true }) }
    if (!p.m) hold.current = { u: p.u, done: false, t: window.setTimeout(() => resize(p.u, 2), 550) }
  }
  const letGo = () => { if (hold.current) clearTimeout(hold.current.t); hold.current = null }
  const resize = (u: number, s: 0 | 2) => {
    hold.current = null
    setScene((v) => ({ ...v, stickers: v.stickers.map((x) => (x.u === u ? { ...x, s } : x)) }))
    const p = scene.stickers.find((x) => x.u === u)
    if (!p || !BABY_ART[p.id]) return
    jump(u); sfx.boing()
    void word.current.then(() => void sayText(s === 2 ? bigLine(BABY_ART[p.id].w) : smallLine(p.id))) /* 영어 낱말을 자르지 않게 */
    if (s === 0) note('think.baby.size', BABY_ART[p.id].w)
  }
  const turn = () => { sfx.pop(); setPage((p) => (p + 1) % pages.length) }
  return (
    <div className={css.play}>
      <SceneBg scene="field" />
      <ListenButton wiggle={idle === 1} onTap={() => { stopVoice(); void ask() }} />
      <div className={css.paper} ref={paper} data-nopoke=""><BigWord word={big.word} /><SceneView labels={{ us: recent.us, fs: labelFs }} scene={scene} ctx={ctx} hl={hop} onPointerDown={touch} onPointerUp={letGo} onPointerCancel={letGo} onPointerLeave={letGo} /></div>
      <div className={css.side}>
        <div className={css.six}>
          {pages[page].map((it, i) => (
            <Tap key={page + '-' + i} data-paced="" className={css.st + (sameOf(scene, { id: it.id, m: it.m ? { id: it.m } : undefined }).length >= SAME_MAX ? ' ' + css.five : '')} data-sticker={it.id} aria-label={it.m ? '내 괴물' : BABY_ART[it.id].w} onTap={() => add(it)}>
              {it.m ? <MonsterView still recipe={parseRecipe(it.m)!} className={css.stPic} /> : <><Pic e={BABY_ART[it.id].e} className={css.stPic} /><b lang="en">{enOf(it.id)}</b></>}
              {idle === 2 && !full && (seek && pages[page].some((x) => x.id === seek.id) ? it.id === seek.id : i === 0) && <Pic e="👆" className={css.finger} />}
            </Tap>
          ))}
        </div>
        <div className={css.foot}>
          <Tap className={babyCss.arrow} aria-label="다른 스티커" onTap={turn}><Pic e="🔄" className={babyCss.arrowPic} /></Tap>
          <Tap className={[babyCss.arrow, scene.stickers.length >= 3 ? css.ready : ''].join(' ')} data-done="" aria-label="다 됐어" onTap={() => { if (!scene.stickers.length) { void say('bd_pick'); return } complete({ type: 'confetti', big: true, sound: 'clap' }); onDone(scene) }}><Pic e="✅" className={babyCss.arrowPic} /></Tap>
        </div>
      </div>
    </div>
  )
}

function Show({ scene, ctx, made, onMore, onNew }: { scene: Scene; ctx: { avatars: ReturnType<typeof useSettings>['avatars'] }; made: boolean; onMore: () => void; onNew: () => void }) {
  const [hop, setHop] = useState<number[]>([])
  const pace = usePace(), big = useBigWord()
  useEffect(() => {
    let on = true
    const run = async () => {
      /* 21차 4-5: 붙인 것 세 가지를 차례로 「강아지, 꽃, 해! 다 모였네!」 */
      const seen = made ? scene.stickers.filter((x, i, l) => !x.m && BABY_ART[x.id] && l.findIndex((y) => y.id === x.id) === i).slice(0, 3) : []
      if (seen.length < 2) { await say(made ? 'bd_wow' : 'bd_mine'); return }
      for (const x of seen) { if (!on) return; setHop([x.u]); await sayText(BABY_ART[x.id].w + '!') }
      if (!on) return
      setHop(seen.map((x) => x.u)); await sayText('다 모였네!')
    }
    const t = setTimeout(() => void run(), made ? 900 : 350)
    return () => { on = false; clearTimeout(t); stopVoice() }
  }, [made]) // eslint-disable-line react-hooks/exhaustive-deps
  const touch = (e: { target: EventTarget | null }) => {
    const p = scene.stickers.find((x) => x.u === Number((e.target as Element | null)?.closest?.('[data-u]')?.getAttribute('data-u')))
    if (p) { if (!pace.open()) return; setHop([]); requestAnimationFrame(() => setHop([p.u])); void hello(p, pace, big, { board: true }) } else celebrate('stars')
  }
  return (
    <div className={css.show}>
      <SceneBg scene="field" />
      <div className={css.frame} data-nopoke=""><BigWord word={big.word} /><SceneView scene={scene} ctx={ctx} hl={hop} onPointerDown={touch} /></div>
      <div className={css.foot}>
        <Tap className={babyCss.arrow} aria-label="더 꾸미기" onTap={() => { sfx.pop(); onMore() }}><Pic e="🎨" className={babyCss.arrowPic} /></Tap>
        <Tap className={babyCss.arrow} aria-label="새 그림" onTap={() => { sfx.pop(); onNew() }}><Pic e="➕" className={babyCss.arrowPic} /></Tap>
      </div>
    </div>
  )
}
