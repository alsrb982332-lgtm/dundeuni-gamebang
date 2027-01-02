import { memo } from 'react'
import { picURL } from './art/pics'
import css from './scene.module.css'

/* 14차 E-4: 놀이 장면 배경 — 하늘·먼 언덕·가까운 땅 3겹은 CSS 그라데이션, 나무·꽃·집·구름·해는 Fluent 그림
   움직이지 않는 한 겹(다시 그리지 않음), 남색 테두리 없음. 장소는 놀이 이름에 맞춤 (시장 = 가게, 다리 = 강, 공룡 = 화산, 잠 = 밤하늘) */
export type Scene = 'field' | 'market' | 'river' | 'volcano' | 'night' | 'sea' | 'room'
type Deco = [emoji: string, left: string, bottom: string, size: number]
/* 2027-01-02 부모 「겹친다」: 해·구름은 말풍선·문제 글자 뒤에 오지 않게 양 끝으로 */
const DECO: Record<Scene, Deco[]> = {
  field: [['☀️', '89%', '63%', 90], ['☁️', '-4%', '75%', 90], ['🌳', '2%', '38%', 150], ['🌷', '88%', '36%', 56], ['🌼', '14%', '33%', 48]],
  market: [['☀️', '89%', '63%', 90], ['☁️', '-4%', '75%', 90], ['🏪', '2%', '38%', 170], ['🌳', '80%', '46%', 110]],
  river: [['☀️', '89%', '63%', 90], ['☁️', '-4%', '75%', 90], ['🌳', '2%', '46%', 140], ['🏡', '80%', '46%', 120]],
  volcano: [['🌋', '4%', '44%', 170], ['🌴', '82%', '40%', 150], ['☁️', '90%', '75%', 90]],
  night: [['🌙', '88%', '63%', 90], ['⭐', '1%', '78%', 46], ['⭐', '95%', '56%', 36], ['🏡', '4%', '38%', 130]],
  sea: [['☀️', '89%', '63%', 90], ['☁️', '-4%', '75%', 90], ['🐚', '84%', '30%', 56], ['🌴', '2%', '38%', 140]],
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
