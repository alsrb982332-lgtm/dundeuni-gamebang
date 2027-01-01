import { lazy, Suspense } from 'react'
import { useParams } from 'react-router'
import { allCombos, monsterInfo, parseId, PARTS, SLOTS } from '../games/monster-maker/logic'
import { Monster } from '../games/monster-maker/MonsterArt'
import { allWorlds, autoPlace, newScene, PROJECTS, rules, specialOf, stickerById, STICKERS, WORLDS, type Scene } from '../games/sangsang-dohwaji/logic'
import { Decorate } from '../games/sangsang-dohwaji/Decorate'
import { Maker } from '../games/monster-maker/Maker'
import { SceneView } from '../games/sangsang-dohwaji/Canvas'
import { StickerArt } from '../games/sangsang-dohwaji/StickerArt'

const LabPages = lazy(() => import('./LabPages'))
const ActPage = lazy(() => import('./ActPage'))
const MovingPage = lazy(() => import('./MovingPage'))
const PuzzleArtPage = lazy(() => import('./PuzzleArtPage'))
const RaceDev = lazy(() => import('./RaceDev'))
const PlaygroundDev = lazy(() => import('./PlaygroundDev'))
const DinoVillageDev = lazy(() => import('./DinoVillageDev'))
const EggMoves = lazy(() => import('./EggMoves'))
const SnackBotsDev = lazy(() => import('./SnackBotsDev'))
/* 개발용 점검 페이지 (npm run dev 에서만 — 배포 빌드에는 들어가지 않음)
   /dev/monsters  괴물이 어색하지 않게 붙는지 (부품마다 한 번 이상 나오는 견본 40마리)
   /dev/lab       16차 형 방 괴물 — 무작위 100마리 · /dev/lab-<몸> 그 몸에 모든 부품 · /dev/lab-act-<놀이> 만든 뒤 놀이 하나
   /dev/worlds    상상도화지 나라 72가지
   /dev/stickers  스티커 전체 */
const wrap = { position: 'absolute', inset: 0, overflow: 'auto', padding: 16, touchAction: 'pan-y', background: '#fff' } as const
const grid = (min: number) => ({ display: 'grid', gridTemplateColumns: `repeat(auto-fill, minmax(${min}px, 1fr))`, gap: 12 }) as const

/* 시험용 장면: 여러 스티커를 자동 자리 잡기로 붙임 (같은 결과가 나오게 고정된 난수) */
function sampleScene(): Scene {
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const sc = newScene({ season: 'summer', land: 'sea', sky: 'day' })
  let u = 1
  for (const id of ['house', 'lighthouse', 'tree', 'car', 'bus', 'train', 'boat', 'whale', 'fish', 'duck', 'airplane', 'balloon-air', 'mom', 'kid-a', 'dog', 'penguin', 'parasol', 'cloud', 'fam-hyeong']) {
    const def = stickerById(id)!
    const a = autoPlace(def, sc, rnd)
    if (a.extra) sc.stickers.push({ u: u++, id: a.extra.id, x: a.extra.x, y: a.extra.y, s: 1, f: false })
    sc.stickers.push({ u: u++, id, x: Math.round(a.x), y: Math.round(a.y), s: 1, f: false })
  }
  sc.ink.push({ t: 'line', c: '#F26B6B', w: 2, p: [200, 900, 300, 860, 420, 900, 520, 860] }, { t: 'stamp', k: 'heart', c: '#FF8AB8', x: 700, y: 960 })
  return sc
}

export default function DevPages() {
  const { page } = useParams()
  if (page?.startsWith('lab-act-')) return <Suspense fallback={null}><ActPage act={page.slice(8)} /></Suspense>
  if (page === 'monster-faces') return <Suspense fallback={null}><LabPages body="faces" /></Suspense>
  if (page === 'moving') return <Suspense fallback={null}><MovingPage /></Suspense>
  if (page?.startsWith('lab')) return <Suspense fallback={null}><LabPages body={page.slice(4)} /></Suspense>
  if (page === 'puzzle-art') return <Suspense fallback={null}><PuzzleArtPage /></Suspense>
  if (page?.startsWith('snackbots')) return <Suspense fallback={null}><SnackBotsDev page={page} /></Suspense>
  if (page?.startsWith('pals') || page?.startsWith('race')) return <Suspense fallback={null}><RaceDev key={page} page={page} /></Suspense>
  if (page?.startsWith('pg-')) return <Suspense fallback={null}><PlaygroundDev key={page} page={page} /></Suspense>
  if (page?.startsWith('dv-')) return <Suspense fallback={null}><DinoVillageDev key={page} page={page} /></Suspense>
  if (page === 'egg-moves') return <Suspense fallback={null}><EggMoves /></Suspense>
  if (page === 'scene') return <div style={wrap}><SceneView scene={sampleScene()} ctx={{}} moving /></div>
  if (page === 'deco') return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', background: '#EEF7E8' }}>
      <Decorate start={sampleScene()} mode="hyeong" level={3} rules={rules('hyeong', 3)} ctx={{}} names={{}} monsters={[]}
        habitatOn drawersOff={[]} off={[]} project={PROJECTS[0]} onDone={() => {}} />
    </div>
  )
  if (page === 'maker') return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', background: '#F3EEFC' }}>
      <Maker mode="hyeong" level={2} settings={{ off: [], dice: true, drag: true, prank: true, level: 0 }} onMerge={() => {}} />
    </div>
  )
  if (page === 'monsters') return (
    <div style={wrap} data-scroll>
      <h2>괴물 {allCombos().length}가지 중 견본 40마리</h2>
      <div style={grid(150)}>
        {Array.from({ length: 40 }, (_, i) => SLOTS.map((s, k) => PARTS[s][(i + (i >= 20 ? k * (i % 3 + 1) : 0)) % PARTS[s].length].id).join('-')).filter((id, i, a) => a.indexOf(id) === i).map((id) => (
          <figure key={id} style={{ margin: 0, textAlign: 'center', background: '#F3EEFC', borderRadius: 16, padding: 6 }}>
            <Monster pick={parseId(id)!} phase="still" style={{ height: 180 }} />
            <figcaption style={{ fontSize: 14 }}>{id} {monsterInfo(id).name}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  )
  if (page === 'worlds') return (
    <div style={wrap} data-scroll>
      <h2>나라 {allWorlds().length}가지</h2>
      <div style={grid(260)}>
        {allWorlds().map((w) => {
          const key = `${w.season}-${w.land}-${w.sky}`
          const sp = specialOf(w)
          return (
            <figure key={key} style={{ margin: 0 }}>
              <SceneView scene={newScene(w)} ctx={{}} />
              <figcaption style={{ fontSize: 13 }}>
                {WORLDS.seasons.find((s) => s.id === w.season)?.name} · {WORLDS.lands.find((l) => l.id === w.land)?.name} · {WORLDS.skies.find((s) => s.id === w.sky)?.name}{sp ? ' ★' + sp.id : ''}
              </figcaption>
            </figure>
          )
        })}
      </div>
    </div>
  )
  return (
    <div style={wrap} data-scroll>
      <h2>스티커 {STICKERS.filter((s) => !s.hidden && !s.virtual).length}개</h2>
      <div style={grid(120)}>
        {STICKERS.map((s) => (
          <figure key={s.id} style={{ margin: 0, textAlign: 'center', background: '#EEF7E8', borderRadius: 12, padding: 4 }}>
            <svg viewBox="-30 -20 260 230" style={{ width: '100%', height: 110 }}><StickerArt id={s.id} ctx={{ season: 'spring' }} /></svg>
            <figcaption style={{ fontSize: 13 }}>{s.drawer} · {s.name}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  )
}
