import { Tap } from '../shared/Tap'
import { todayKey } from '../shared/storage'
import { currentStage, dueWords, learnStore, STAGE_TABLE, stageStore } from '../shared/learnWords'
import { kidConfig } from '../shared/kidConfig'

/* 23차 (형 방 수정의뢰서 8장): 부모 화면 「배움 기록」 — 오늘 한 것 · 잘한 것 · 자주 틀린 낱말 · 학습 단계 */
const SRC: Record<string, string> = { dohwaji: '상상도화지', alpha: '알파벳 몬스터', storybook: '동화책' }
export function LearnSummary() {
  const r = learnStore.use()
  const st = stageStore.use()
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
      <p className="note">학습 단계 (해낸 정도에 따라 바꿔 주세요 — 개월 수는 대략): {row && `${row.stage}단계 ${row.age} · 한글 ${row.ko} · 수 ${row.num} · 영어 ${row.en} · 쓰기 ${row.write}`}</p>
      <div className="seg">
        {([0, 1, 2, 3, 4] as const).map((s) => (
          <Tap key={s} aria-pressed={st.stage === s} onTap={() => stageStore.patch({ stage: s })}>{s === 0 ? `기본(${kidConfig().stage})` : `${s}단계`}</Tap>
        ))}
      </div>
    </div>
  )
}
