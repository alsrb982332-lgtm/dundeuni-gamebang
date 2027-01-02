import { memo, type CSSProperties } from 'react'
import { PalPic } from '../../shared/art/characters/animalpals/AnimalPal'
import { Pic } from '../../shared/art/Pic'
import { spot, type Cover, type Where } from './lines'
import css from './playground.module.css'

/* 28번 4장: 숨은 동물 — 동물을 먼저, 그 위에 숨는 곳. 상자·바구니는 위로(열린 상자처럼 보이게 같은 그림을 앞면·속으로 나눠 씀), 나무·바위·집은 옆으로
   숫자는 동물 그림(280칸)에서 눈 높이와 얼굴 왼쪽·오른쪽 (그림을 재어 적음) */
const HEAD: Record<string, [eye: number, left: number, right: number]> = {
  lion: [115, 130, 250], tiger: [112, 140, 240], giraffe: [57, 132, 238], koala: [122, 118, 262], elephant: [105, 118, 260], zebra: [104, 132, 230], panda: [112, 134, 242], rabbit: [132, 135, 230], kangaroo: [77, 130, 212], fox: [125, 128, 224],
  /* 34번: 숨을 수 있는 곤충 */
  ant: [136, 142, 238], mantis: [82, 122, 234], caterpillar: [153, 147, 245], grasshopper: [136, 144, 235], cricket: [139, 142, 234], beetle: [143, 122, 214], ladybug: [150, 136, 228],
}
const C = 0.72 /* 숨는 곳의 크기 (칸에서) */
const SIDE: Record<string, [x: number, y: number]> = { tree: [0.84, 0.6], rock: [0.84, 0.62], house: [0.84, 0.68], box: [0.86, 0.55] } /* 얼굴이 나오는 자리 (숨는 곳 그림에서) */
const pc = (n: number) => (n * 100).toFixed(1) + '%'
const img = (x: number): CSSProperties => ({ left: pc(x), top: pc(1 - C), width: pc(C), height: pc(C) })
/** up = 눈까지 보이게 (장면 카드), out = 누르면 고개를 내밂, empty = 동물 없이 */
export const Hidden = memo(function Hidden({ id, at, side, up, out, empty }: { id?: string; at: Cover; side?: boolean; up?: boolean; out?: boolean; empty?: boolean }) {
  const s = spot(at), h = id ? HEAD[id] : undefined, lay = side ?? s.side
  const tall = id === 'giraffe' || id === 'kangaroo' /* 키가 커서 머리가 다 보임 */
  if (lay) {
    const x0 = 0.02, [ex, ey] = SIDE[at], X = x0 + ex * C, Y = 1 - C + ey * C
    /* 머리 아래는 숨는 곳 밑단까지만 (다리·꼬리 조각이 떠 보이지 않게) */
    const low = id === 'giraffe' || id === 'elephant' ? 0.955 : Math.min(0.955, Y + (id === 'kangaroo' ? 0.18 : 0.24)), x1 = pc(X - 0.03)
    return <span className={css.hid} data-at={at}>
      {h && !empty && <span className={css.clip} style={{ clipPath: `polygon(${x1} -60%, 160% -60%, 160% ${pc(low)}, ${x1} ${pc(low)})` }}><span className={css.hpal} data-out={out ? 'x' : undefined} style={{ left: pc(X - (h[2] - (h[2] - h[1]) * (up ? 0.62 : 0.46)) / 280), top: pc(Y - (h[0] + 8) / 280) }}><PalPic id={id!} /></span></span>}
      <span className={css.himg} style={img(x0)}><Pic e={s.e} /></span>
    </span>
  }
  const x0 = (1 - C) / 2, box = at === 'box', rim = 1 - C + (box ? 0.5 : 0.37) * C
  const clip = box ? `polygon(${pc(x0 + 0.13 * C)} -80%, ${pc(x0 + 0.872 * C)} -80%, ${pc(x0 + 0.872 * C)} ${pc(1 - C + 0.31 * C)}, 50% ${pc(1 - C + 0.54 * C)}, ${pc(x0 + 0.13 * C)} ${pc(1 - C + 0.31 * C)})` : `polygon(${pc(x0 + 0.07 * C)} -80%, ${pc(x0 + 0.93 * C)} -80%, ${pc(x0 + 0.93 * C)} ${pc(rim + 0.02)}, ${pc(x0 + 0.07 * C)} ${pc(rim + 0.02)})`
  const line = h ? h[0] + (tall ? 46 : up ? 26 : box ? 2 : -10) : 0
  return <span className={css.hid} data-at={at}>
    <span className={css.himg} style={{ ...img(x0), ...(box ? { clipPath: 'polygon(12.7% 30.5%, 50% 5.5%, 87.5% 30.5%, 50% 54%)', filter: 'brightness(.5)' } : {}) }}><Pic e={s.e} /></span>
    {h && !empty && <span className={css.clip} style={{ clipPath: clip }}><span className={css.hpal} data-out={out ? 'y' : undefined} style={{ left: pc(0.5 - (h[1] + h[2]) / 560), top: pc(rim - line / 280) }}><PalPic id={id!} /></span></span>}
    <span className={css.himg} style={{ ...img(x0), clipPath: box ? 'polygon(12% 30%, 50% 53.5%, 88% 30%, 88% 100%, 12% 100%)' : 'polygon(0 37%, 100% 37%, 100% 101%, 0 101%)' }}><Pic e={s.e} /></span>
  </span>
})

/* ---------- 장면 카드 (3·4단계): in · on · behind · under ---------- */
function One({ id, w, empty }: { id: string; w: Where; empty?: boolean }) {
  if (w.prep === 'in') return <Hidden id={id} at="box" up empty={empty} />
  if (w.prep === 'behind') return <Hidden id={id} at={w.obj === 'tree' ? 'tree' : 'box'} side up empty={empty} />
  const under = w.prep === 'under'
  return <span className={css.hid}>
    <span className={css.himg} style={under ? { left: '4%', top: '8%', width: '92%', height: '92%' } : { left: '22%', top: '46%', width: '56%', height: '54%' }}><Pic e={under ? '⛱️' : '📦'} /></span>
    {!empty && <span className={css.hpal} style={under ? { left: '24%', top: '47%', width: '48%', height: '48%' } : { left: '18%', top: '-2%', width: '62%', height: '62%' }}><PalPic id={id} /></span>}
  </span>
}
export const SceneCard = memo(function SceneCard({ id, w }: { id: string; w: Where }) {
  if (!w.size) return <span className={css.sq}><One id={id} w={w} /></span>
  return <span className={css.two}>{(['big', 'little'] as const).map((z) => <span key={z} className={css.sq} data-z={z}><One id={id} w={w} empty={z !== w.size} /></span>)}</span>
})
