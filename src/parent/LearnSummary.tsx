import { Tap } from '../shared/Tap'
import { todayKey } from '../shared/storage'
import { currentStage, dueWords, learnStore, STAGE_TABLE } from '../shared/learnWords'
import { kidConfig } from '../shared/kidConfig'
import { AREA_NAME, AREAS, areaStage, learnState, placed, setParentStage } from '../shared/learn/engine'

/* 23차 (형 방 수정의뢰서 8장): 부모 화면 「배움 기록」 — 오늘 한 것 · 잘한 것 · 자주 틀린 낱말 · 학습 단계 */
const SRC: Record<string, string> = { dohwaji: '상상도화지', alpha: '알파벳 몬스터', storybook: '동화책' }
export function LearnSummary() {
  const r = learnStore.use()
  const ls = learnState.use()
  const day = todayKey()
  const all = Object.entries(r.words)
  const today = all.filter(([, w]) => w.last === day)
  const fresh = r.today.day === day ? r.today.fresh : []
  const good = all.filter(([, w]) => w.n >= 2 && w.miss === 0).sort((a, b) => b[1].n - a[1].n).slice(0, 8)
  const missed = all.filter(([, w]) => w.miss > 0).sort((a, b) => b[1].miss - a[1].miss).slice(0, 8)
  const due = dueWords(day)
  const stage = currentStage()
  const row = STAGE_TABLE.find((s) => s.stage === stage)
  return (
    <div className="stack">
      <p className="note">오늘 만난 영어 낱말 {today.length}개 (새 낱말 {fresh.length}/{kidConfig().learn.newWordsPerDay}) · 모은 낱말 모두 {all.length}개</p>
      {today.length > 0 && <p className="note">오늘: {today.map(([w, x]) => `${w}(${x.src.map((s) => SRC[s] ?? s).join('·')})`).join(', ')}</p>}
      {good.length > 0 && <p className="note">⭐ 잘하는 낱말: {good.map(([w]) => w).join(', ')}</p>}
      {missed.length > 0 && <p className="note">🔁 자주 헷갈린 낱말: {missed.map(([w, x]) => `${w}(${x.miss})`).join(', ')}</p>}
      {due.length > 0 && <p className="note">📅 오늘 다시 볼 낱말 (틀린 다음 날·3일·7일): {due.join(', ')}</p>}
      <p className="note">학습 단계 — 영역마다 따로 (「자동」은 시작 놀이와 해낸 정도로 정해짐, 개월 수는 대략): {row && `${row.age}`}</p>
      {AREAS.map((a) => (
        <div key={a} className="stack">
          <p className="note"><b>{AREA_NAME[a]}</b> 지금 {areaStage(a, ls)}단계{ls.parent[a] ? ' (어른이 정함)' : placed(a, ls) ? ' (자동)' : ' (시작 놀이 전 — 기본값)'}</p>
          <div className="seg">
            {([0, 1, 2, 3, 4] as const).map((s) => (
              <Tap key={s} aria-pressed={ls.parent[a] === s} onTap={() => setParentStage(a, s)}>{s === 0 ? '자동' : `${s}단계`}</Tap>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
