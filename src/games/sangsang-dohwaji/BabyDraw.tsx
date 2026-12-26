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
import { noteUse } from '../../parent/usage'
import { sharedMonsters } from '../monster-maker/progress'
import { recipeOfSent } from '../monster-lab/store'
import { parseRecipe, recipeId } from '../monster-lab/recipe'
import { MonsterView } from '../monster-lab/MonsterView'
import { BABY_ART, BABY_WORLDS, babySpot, canAdd, type BabyWorld } from './baby'
import { SceneView } from './Canvas'
import { newScene, nextU, type Placed, type Scene } from './logic'
import { finishedDrawing, galleryOf, savePicture, type Picture } from './progress'
import css from './baby-draw.module.css'

/* 17차 D-6 아기 도화지 (동생 방): 배경 고르기 → 스티커 6개씩 톡 → 다 됐으면 액자. 예전 그림(갤러리)은 그대로 보고 이어서 붙일 수 있음 */
const BabyFishing = lazy(() => import('./fishing/BabyFishing'))
type Screen = { s: 'home' } | { s: 'world' } | { s: 'draw'; w: BabyWorld; scene: Scene; id: string } | { s: 'show'; scene: Scene; id: string; made: boolean } | { s: 'gallery' } | { s: 'fishing' }
const worldOf = (land: string) => BABY_WORLDS.find((w) => w.land === land) ?? BABY_WORLDS[0]
const blank = (w: BabyWorld) => newScene({ season: w.land === 'field' ? 'spring' : 'summer', land: w.land, sky: 'day' })

/** 스티커를 눌렀을 때: 소리 + 이름 */
function hello(p: { id: string; m?: unknown }) {
  const a = BABY_ART[p.id]
  if (p.m || !a) { sfx.boing(); return }
  const c = a.cry ? critter(a.cry) : undefined
  if (c) crySound(c); else playSfx(a.sfx)
  void sayText(a.w + '!')
}

export function BabyDraw({ openGuest: _ }: GameProps) {
  const { avatars } = useSettings()
  const ctx = useMemo(() => ({ avatars }), [avatars])
  const pics = galleryOf('dong').use().list
  const [scr, setScr] = useState<Screen>({ s: 'home' })
  const go = (n: Screen) => { stopVoice(); setScr(n) }
  const start = (w: BabyWorld, scene = blank(w), id = 'p' + Date.now().toString(36)) => { noteUse('sangsang-dohwaji', 'baby', '도화지 꾸미기'); go({ s: 'draw', w, scene, id }) }
  const home = () => go({ s: 'home' })

  if (scr.s === 'fishing') return <><Suspense fallback={<WaitDun />}><BabyFishing onExit={home} /></Suspense><BackButton onTap={home} /></>
  if (scr.s === 'world') return <><BabyMenu title="어디로 갈까?" intro="bd_world" items={BABY_WORLDS.map((w) => ({ id: w.land, name: w.name, art: <span className={css.thumb}><SceneView scene={blank(w)} ctx={ctx} /><Pic e={w.e} className={css.mark} /></span> }))} onOpen={(id) => start(worldOf(id))} /><BackButton onTap={home} /></>
  if (scr.s === 'draw') return <><Draw key={scr.id} w={scr.w} start={scr.scene} ctx={ctx} onDone={(scene) => {
    const pic: Picture = { id: scr.id, at: Date.now(), day: todayKey(), scene: { ...scene, done: Date.now() } }
    savePicture('dong', pic); finishedDrawing('dong', 'dong')
    go({ s: 'show', scene: pic.scene, id: scr.id, made: true })
  }} /><BackButton onTap={home} /></>
  if (scr.s === 'show') return <><Show key={scr.id} scene={scr.scene} ctx={ctx} made={scr.made} onMore={() => start(worldOf(scr.scene.world.land), scr.scene, scr.id)} onNew={() => go({ s: 'world' })} /><BackButton onTap={() => (scr.made ? home() : go({ s: 'gallery' }))} /></>
  if (scr.s === 'gallery') return <><BabyMenu title="내 그림" intro="bd_gallery" items={[...pics].reverse().map((p) => ({ id: p.id, name: worldOf(p.scene.world.land).name, art: <span className={css.thumb}><SceneView scene={p.scene} ctx={ctx} /></span> }))} onOpen={(id) => { const p = pics.find((x) => x.id === id)!; go({ s: 'show', scene: p.scene, id: p.id, made: false }) }} /><BackButton onTap={home} /></>
  return <BabyMenu title="상상도화지" intro="bd_hi" items={[
    { id: 'world', name: '그림 꾸미기', art: <CardPics e={['🎨', '🌷']} /> },
    { id: 'fishing', name: '물고기 톡톡', art: <CardPics e={['🎣', '🐟']} /> },
    ...(pics.length ? [{ id: 'gallery', name: '내 그림', art: <CardPics e={['🖼️']} /> }] : []),
  ]} onOpen={(id) => go({ s: id } as Screen)} />
}

function Draw({ w, start, ctx, onDone }: { w: BabyWorld; start: Scene; ctx: { avatars: ReturnType<typeof useSettings>['avatars'] }; onDone: (s: Scene) => void }) {
  const [scene, setScene] = useState(start)
  const [page, setPage] = useState(0)
  const [hop, setHop] = useState<number[]>([])
  const complete = useComplete()
  const t = useRef(0)
  const sent = sharedMonsters.use().list
  const mons = useMemo(() => [...new Set([...sent].reverse().flatMap((m) => { const r = recipeOfSent(m.id, m.color); return r ? [recipeId(r)] : [] }))].slice(0, 6), [sent])
  const pages: { id: string; m?: string }[][] = [...w.pages.map((p) => p.map((id) => ({ id }))), ...(mons.length ? [mons.map((m) => ({ id: 'monster', m }))] : [])]
  const full = !canAdd(scene)
  const ask = () => say(full ? 'bd_full' : 'bd_pick')
  useEffect(() => { const k = setTimeout(() => void ask(), 350); return () => { clearTimeout(k); clearTimeout(t.current) } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const idle = useIdle((k) => { if (k === 1) void ask() }, [scene.stickers.length, page])
  const jump = (u: number) => { setHop([]); clearTimeout(t.current); requestAnimationFrame(() => setHop([u])); t.current = window.setTimeout(() => setHop([]), 900) }
  const add = (it: { id: string; m?: string }) => {
    if (full) { sfx.pop(); void say('bd_full'); return }
    const h = it.m ? 330 : BABY_ART[it.id].h
    const p: Placed = { u: nextU(scene), id: it.id, ...babySpot(it.id, h, scene), s: 1, f: false, b: true, ...(it.m ? { m: { id: it.m } } : {}) }
    const next = { ...scene, stickers: [...scene.stickers, p] }
    setScene(next); jump(p.u); stopVoice(); hello(p)
    if (!canAdd(next)) setTimeout(() => void say('bd_full'), 1400)
  }
  const touch = (e: { target: EventTarget | null }) => {
    const el = (e.target as Element | null)?.closest?.('[data-u]')
    const p = el && scene.stickers.find((x) => x.u === Number(el.getAttribute('data-u')))
    if (p) { jump(p.u); stopVoice(); hello(p) } else sfx.pop()
  }
  const turn = () => { sfx.pop(); setPage((p) => (p + 1) % pages.length) }
  return (
    <div className={css.play}>
      <SceneBg scene="field" />
      <ListenButton wiggle={idle === 1} onTap={() => { stopVoice(); void ask() }} />
      <div className={css.paper} data-nopoke=""><SceneView scene={scene} ctx={ctx} hl={hop} onPointerDown={touch} /></div>
      <div className={css.side}>
        <div className={css.six}>
          {pages[page].map((it, i) => (
            <Tap key={page + '-' + i} className={css.st} data-sticker={it.id} aria-label={it.m ? '내 괴물' : BABY_ART[it.id].w} onTap={() => add(it)}>
              {it.m ? <MonsterView still recipe={parseRecipe(it.m)!} className={css.stPic} /> : <Pic e={BABY_ART[it.id].e} className={css.stPic} />}
              {idle === 2 && i === 0 && !full && <Pic e="👆" className={css.finger} />}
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
  useEffect(() => { const t = setTimeout(() => void say(made ? 'bd_wow' : 'bd_mine'), made ? 900 : 350); return () => { clearTimeout(t); stopVoice() } }, [made])
  const touch = (e: { target: EventTarget | null }) => {
    const p = scene.stickers.find((x) => x.u === Number((e.target as Element | null)?.closest?.('[data-u]')?.getAttribute('data-u')))
    if (p) { setHop([]); requestAnimationFrame(() => setHop([p.u])); stopVoice(); hello(p) } else celebrate('stars')
  }
  return (
    <div className={css.show}>
      <SceneBg scene="field" />
      <div className={css.frame} data-nopoke=""><SceneView scene={scene} ctx={ctx} hl={hop} onPointerDown={touch} /></div>
      <div className={css.foot}>
        <Tap className={babyCss.arrow} aria-label="더 꾸미기" onTap={() => { sfx.pop(); onMore() }}><Pic e="🎨" className={babyCss.arrowPic} /></Tap>
        <Tap className={babyCss.arrow} aria-label="새 그림" onTap={() => { sfx.pop(); onNew() }}><Pic e="➕" className={babyCss.arrowPic} /></Tap>
      </div>
    </div>
  )
}
