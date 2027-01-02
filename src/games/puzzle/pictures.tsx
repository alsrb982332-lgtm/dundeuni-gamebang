import { createRoot } from 'react-dom/client'
import { warmMonsters } from '../monster-lab/SvgMonster'
import { flushSync } from 'react-dom'
import type { ReactNode } from 'react'
import { Background, SpecialFx, WorldDefs } from '../sangsang-dohwaji/WorldArt'
import { StickerArt } from '../sangsang-dohwaji/StickerArt'
import { warmBaby } from '../sangsang-dohwaji/BabySticker'
import { warmStickers } from '../sangsang-dohwaji/stickerPic'
import { SceneView } from '../sangsang-dohwaji/Canvas'
import { H, W, type Scene, type World } from '../sangsang-dohwaji/logic'
import type { AvatarPick } from '../../shared/settings'
import { BABY_SCENES, CLAY_PICTURES } from './clayPictures'
import { paintScene } from './clayScene'

/* 그림 퍼즐 (오리지널 그림): 상상도화지 배경·스티커로 그린 그림 — 사진보다 색 면이 커서 어린 동생도 맞추기 쉬움
   effect: 다 맞췄을 때 그림 위에 겹치는 움직임 / fact: 든든이 한마디 지식 */
export type Effect = 'hearts' | 'sparkle' | 'snow' | 'petals' | 'leaves' | 'waves' | 'breathe'
export type Picture = { id: string; name: string; fact: string; effect: Effect; sound?: string; world: World; items: { id: string; x: number; y: number; k: number; f?: boolean }[] }

export const PICTURES: Picture[] = [
  /* 24차: 사자(pic-lion)는 새 그림체 그림이 없어서 빼고 아기 공룡으로 (예전 기록은 그대로 남음) */
  { id: 'pic-dino', name: '아기 공룡', fact: '티라노사우루스는 알에서 태어났어. 아기 공룡도 알에서 나와!', effect: 'sparkle', sound: '크앙~', world: { season: 'summer', land: 'field', sky: 'day' }, items: [] },
  { id: 'pic-elephant', name: '코끼리', fact: '코끼리는 긴 코로 물도 마시고 목욕도 한대!', effect: 'breathe', sound: '뿌우~', world: { season: 'summer', land: 'mountain', sky: 'day' },
    items: [{ id: 'elephant', x: 760, y: 930, k: 2.4 }, { id: 'bird', x: 1300, y: 300, k: 2 }, { id: 'rock', x: 1360, y: 950, k: 2 }] },
  { id: 'pic-giraffe', name: '기린', fact: '기린은 목이 길어서 높은 나무의 잎도 먹을 수 있어!', effect: 'breathe', world: { season: 'summer', land: 'field', sky: 'sunset' },
    items: [{ id: 'tree', x: 1250, y: 820, k: 1.9 }, { id: 'giraffe', x: 700, y: 960, k: 2.4 }, { id: 'zebra', x: 260, y: 960, k: 1.6 }] },
  { id: 'pic-duck', name: '오리', fact: '오리 발은 물갈퀴가 있어서 헤엄을 잘 쳐!', effect: 'waves', sound: '꽥꽥!', world: { season: 'spring', land: 'field', sky: 'day' },
    items: [{ id: 'pond', x: 800, y: 900, k: 3.2 }, { id: 'duck', x: 760, y: 905, k: 2.6 }, { id: 'flower', x: 180, y: 930, k: 1.8 }, { id: 'flower', x: 1420, y: 940, k: 1.8 }, { id: 'tree', x: 1350, y: 640, k: 1.2 }] },
  { id: 'pic-fish', name: '물고기', fact: '물고기는 아가미로 물속에서 숨을 쉬어!', effect: 'waves', world: { season: 'summer', land: 'sea', sky: 'day' },
    items: [{ id: 'boat', x: 1250, y: 650, k: 1.4 }, { id: 'fish', x: 450, y: 820, k: 3 }, { id: 'fish', x: 1050, y: 930, k: 2.4, f: true }, { id: 'whale', x: 300, y: 1000, k: 1.2 }] },
  { id: 'pic-spring', name: '봄 꽃밭', fact: '봄이 되면 꽃이 활짝! 나비랑 벌이 놀러 와~', effect: 'petals', world: { season: 'spring', land: 'field', sky: 'day' },
    items: [{ id: 'tree', x: 250, y: 720, k: 1.6 }, { id: 'rabbit', x: 800, y: 900, k: 2.2 }, { id: 'flower', x: 480, y: 960, k: 2 }, { id: 'flower', x: 1120, y: 950, k: 2.2 }, { id: 'flower', x: 1420, y: 900, k: 1.6 }, { id: 'bird', x: 1150, y: 300, k: 1.6 }] },
  { id: 'pic-summer', name: '여름 바다', fact: '여름엔 바다에서 첨벙첨벙! 모자 쓰는 거 잊지 마~', effect: 'waves', world: { season: 'summer', land: 'sea', sky: 'day' },
    items: [{ id: 'parasol', x: 330, y: 590, k: 1.4 }, { id: 'kid-a', x: 620, y: 590, k: 1.6 }, { id: 'boat', x: 1150, y: 760, k: 1.8 }, { id: 'whale', x: 520, y: 960, k: 1.5 }] },
  { id: 'pic-autumn', name: '가을 나무', fact: '가을이 되면 나뭇잎이 빨강, 노랑으로 바뀌어!', effect: 'leaves', world: { season: 'autumn', land: 'forest', sky: 'day' },
    items: [{ id: 'tree', x: 800, y: 900, k: 2.5 }, { id: 'mushroom', x: 380, y: 950, k: 2 }, { id: 'rabbit', x: 1250, y: 950, k: 1.8, f: true }] },
  { id: 'pic-winter', name: '겨울 눈사람', fact: '눈을 데굴데굴 굴려서 눈사람을 만들어!', effect: 'snow', world: { season: 'winter', land: 'field', sky: 'day' },
    items: [{ id: 'igloo', x: 300, y: 820, k: 1.7 }, { id: 'snowman', x: 800, y: 930, k: 2.6 }, { id: 'penguin', x: 1300, y: 940, k: 2 }] },
  { id: 'pic-train', name: '칙칙폭폭 기차', fact: '기차는 기찻길 위로만 달려. 칙칙폭폭!', effect: 'sparkle', sound: '칙칙폭폭!', world: { season: 'spring', land: 'field', sky: 'day' },
    items: [{ id: 'balloons', x: 220, y: 760, k: 1.6 }, { id: 'rail', x: 800, y: 950, k: 1.3 }, { id: 'train', x: 900, y: 940, k: 1.9 }, { id: 'tree', x: 1450, y: 700, k: 1.2 }] },
]

/** 그림 퍼즐 그림 (1600 × 1000) */
export function PictureArt({ p, avatars }: { p: Picture; avatars?: Record<'hyeong' | 'dong', AvatarPick> }) {
  const ctx = { season: p.world.season, night: p.world.sky === 'night', avatars }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} xmlns="http://www.w3.org/2000/svg">
      <WorldDefs />
      <Background w={p.world} />
      <SpecialFx fx={null} w={p.world} />
      {[...p.items].sort((a, b) => a.y - b.y).map((it, i) => (
        <g key={i} transform={`translate(${it.x} ${it.y}) scale(${it.k * (it.f ? -1 : 1)} ${it.k}) translate(-100 -200)`}>
          <StickerArt id={it.id} ctx={ctx} />
        </g>
      ))}
    </svg>
  )
}

/* ---------- 그림을 이미지 주소로 (조각마다 같은 그림을 <image> 로 잘라 쓰기 위해 한 번만 그림) ---------- */
const cache = new Map<string, string>()
function rasterize(key: string, node: ReactNode): string {
  const hit = cache.get(key)
  if (hit) return hit
  const div = document.createElement('div')
  div.style.cssText = 'position:absolute;left:-99999px;top:0;width:1600px;height:1000px'
  document.body.appendChild(div)
  const root = createRoot(div)
  flushSync(() => root.render(node))
  const svg = div.querySelector('svg')!
  svg.setAttribute('width', String(W)); svg.setAttribute('height', String(H))
  svg.removeAttribute('class')
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }))
  root.unmount(); div.remove()
  cache.set(key, url)
  return url
}
export type Job = { key: string; node: () => ReactNode; ready?: () => Promise<unknown>; /** 24차: 점토 그림 — 캔버스로 그려 주소를 돌려줌 */ paint?: () => Promise<string | null> }
export const pictureJob = (p: Picture, avatars?: Record<'hyeong' | 'dong', AvatarPick>): Job => {
  const sc = CLAY_PICTURES[p.id]
  return sc ? { key: 'clay:' + p.id, node: () => null, paint: () => paintScene(sc, W, H) } : { key: p.id, node: () => <PictureArt p={p} avatars={avatars} /> }
}
/** 24차: 동생 방 아기 퍼즐 그림 (4:3) */
export const babyJob = (id: string): Job | null => { const sc = BABY_SCENES[id]; return sc ? { key: 'baby:' + id, node: () => null, paint: () => paintScene(sc, 1200, 900) } : null }
export const sceneJob = (id: string, scene: Scene, avatars?: Record<'hyeong' | 'dong', AvatarPick>): Job => ({ key: 'mine:' + id + ':' + (scene.done ?? 0), node: () => <SceneView scene={scene} ctx={{ avatars }} />, ready: () => warmStickers(scene.stickers.filter((x) => !x.b).map((x) => x.id), scene.world.season).then(() => warmBaby(scene.stickers.filter((x) => x.b).map((x) => x.id)).then(() => warmMonsters(scene.stickers.flatMap((s) => (s.m ? [s.m.id] : []))))) /* 16차: 새 괴물 그림을 먼저 준비 */ })
export const cachedUrl = (key: string) => cache.get(key)
/** 화면을 그린 다음(렌더 밖에서) 아직 없는 그림 이미지를 만듦 */
export function ensureUrls(jobs: Job[], each?: () => void /* 22차: 하나 준비될 때마다 */): Promise<boolean> {
  const todo = jobs.filter((j) => !cache.has(j.key))
  if (!todo.length) return Promise.resolve(false)
  const painted = todo.filter((j) => j.paint)
  /* 33번 2-3: 빈 칸이 오래 보이지 않게 — 한 장씩 차례로 칠해서 되는 대로 보여 줌 */
  if (painted.length) return (async () => { for (const j of painted) { if (cache.has(j.key)) continue; try { const u = await j.paint!(); if (u) { cache.set(j.key, u); each?.() } } catch { /* 이 그림만 건너뜀 */ } await new Promise((r) => setTimeout(r, 0)) } })().then(() => ensureUrls(todo.filter((j) => !j.paint)).then(() => true))
  return Promise.all(todo.map((j) => j.ready?.().catch(() => 0))).then(() => new Promise((res) => setTimeout(() => { for (const j of todo) { try { rasterize(j.key, j.node()) } catch { /* 이 그림만 건너뜀 */ } } res(true) }, 0)))
}
