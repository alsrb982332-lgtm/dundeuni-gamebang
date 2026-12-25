import { memo } from 'react'
import { picURL } from './art/pics'
import css from './scene.module.css'

/* 14차 E-4: 놀이 장면 배경 — 하늘·먼 언덕·가까운 땅 3겹은 CSS 그라데이션, 나무·꽃·집·구름·해는 Fluent 그림
   움직이지 않는 한 겹(다시 그리지 않음), 남색 테두리 없음. 장소는 놀이 이름에 맞춤 (시장 = 가게, 다리 = 강, 공룡 = 화산, 잠 = 밤하늘) */
export type Scene = 'field' | 'market' | 'river' | 'volcano' | 'night' | 'sea' | 'room'
type Deco = [emoji: string, left: string, bottom: string, size: number]
const DECO: Record<Scene, Deco[]> = {
  field: [['☀️', '70%', '78%', 120], ['☁️', '8%', '80%', 110], ['🌳', '2%', '38%', 150], ['🌷', '88%', '36%', 56], ['🌼', '14%', '33%', 48]],
  market: [['☀️', '74%', '80%', 110], ['☁️', '6%', '82%', 100], ['🏪', '2%', '38%', 170], ['🍎', '86%', '36%', 60], ['🌳', '80%', '40%', 120]],
  river: [['☀️', '72%', '80%', 110], ['☁️', '10%', '82%', 100], ['🌳', '2%', '46%', 140], ['🏡', '80%', '46%', 120]],
  volcano: [['🌋', '4%', '44%', 170], ['🌴', '82%', '40%', 150], ['☁️', '60%', '82%', 100]],
  night: [['🌙', '74%', '80%', 110], ['⭐', '12%', '84%', 46], ['⭐', '38%', '90%', 36], ['🏡', '4%', '38%', 130]],
  sea: [['☀️', '74%', '80%', 110], ['☁️', '8%', '82%', 100], ['🐚', '84%', '30%', 56], ['🌴', '2%', '38%', 140]],
  room: [['🪟', '70%', '62%', 120], ['🪴', '4%', '34%', 120], ['🧸', '86%', '32%', 70]],
}
export const SceneBg = memo(function SceneBg({ scene = 'field' }: { scene?: Scene }) {
  return (
    <div className={css.scene + ' ' + css[scene]} aria-hidden="true">
      <div className={css.far} />
      <div className={css.near} />
      {DECO[scene].map(([e, l, b, s], k) => { const u = picURL(e); return u ? <img key={k} src={u} alt="" draggable={false} className={css.deco} style={{ left: l, bottom: b, width: s }} /> : null })}
    </div>
  )
})
