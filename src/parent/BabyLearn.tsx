import { Tap } from '../shared/Tap'
import { AREA_NAME, AREAS, BABY_SKILLS, learnState, addDays, readyUp, setParentStage } from '../shared/learn/engine'
import { todayKey } from '../shared/storage'
import TIPS from './tips.json'

/* 17차 E-3: 동생 방 「배움 기록」 — 자주 들은 낱말 3개 + 집에서 한마디. 점수·또래 비교 없음.
   단계는 저절로 오르지 않고, 부모가 눌러야 1단계로 */
type Items = Record<string, { n: number; last: string }>
/** 이번 주에 자주 들은 낱말 (한글 낱말만, 많이 들은 순) */
export function heardWords(items: Items, since: string, max = 3): string[] {
  const sum = new Map<string, number>()
  for (const [k, it] of Object.entries(items)) {
    const w = k.slice(k.indexOf(':') + 1)
    if (it.last >= since && /^(ko|think):/.test(k) && /^[가-힣]{1,5}$/.test(w)) sum.set(w, (sum.get(w) ?? 0) + it.n)
  }
  return [...sum].sort((a, b) => b[1] - a[1]).slice(0, max).map(([w]) => w)
}

export function BabyLearn() {
  const ls = learnState.use()
  const words = heardWords(ls.items, addDays(todayKey(), -6))
  const tip = (TIPS.tips as Record<string, string>)[BABY_SKILLS[new Date().getDate() % BABY_SKILLS.length].id]
  const up = AREAS.filter((a) => readyUp(a, ls))
  const raised = AREAS.filter((a) => ls.parent[a])
  return (
    <div className="stack">
      <p className="note">👂 <b>이번 주에 자주 들은 낱말</b> — {words.join(' · ') || '아직 없어요'}</p>
      {tip && <p className="note">💬 <b>집에서 이렇게 말해 보세요</b> — {tip}</p>}
      {up.map((a) => (
        <div key={a} className="name-row">🌱 {AREA_NAME[a]} 놀이를 편하게 해요. 1단계로 올려 볼까요?
          <Tap className="toolbtn" onTap={() => setParentStage(a, 1)}>1단계로 올리기</Tap></div>
      ))}
      {raised.map((a) => (
        <div key={a} className="name-row">{AREA_NAME[a]} · 어른이 1단계로 올렸어요
          <Tap className="toolbtn" onTap={() => setParentStage(a, 0)}>아기 단계로 되돌리기</Tap></div>
      ))}
    </div>
  )
}
