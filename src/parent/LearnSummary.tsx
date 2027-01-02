import { Tap } from '../shared/Tap'
import { todayKey } from '../shared/storage'
import { currentStage, dueWords, learnStore, STAGE_TABLE } from '../shared/learnWords'
import { kidConfig } from '../shared/kidConfig'
import { AREA_NAME, AREAS, areaStage, currentSkills, learnState, placed, setParentStage, skillById, weekSummary } from '../shared/learn/engine'
import TIPS from './tips.json'
import { lazy, Suspense, useState } from 'react'
const KoNumSheet = lazy(() => import('./KoNumSheet'))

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
  const weekAgo = new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10)
  const tipArea = AREAS[new Date().getDate() % AREAS.length]
  const tipSkill = currentSkills(tipArea, ls)[0] ?? currentSkills('ko', ls)[0]
  const tip = tipSkill ? (TIPS.tips as Record<string, string>)[tipSkill.id] : undefined
  /* 19차 4-5: 이번 주 찍은 것 같은 답 · 새로 읽은 글자 · 한글·수 활동지 */
  const [sheet, setSheet] = useState(false)
  const quickN = Object.entries(ls.quick ?? {}).filter(([d]) => d >= weekAgo).reduce((a, [, n]) => a + n, 0)
  const newKo = [...new Set(Object.entries(ls.items).filter(([k, it]) => k.startsWith('ko:') && it.first >= weekAgo).flatMap(([k]) => [...k.slice(3)].filter((c) => c >= '가' && c <= '힣')))].slice(0, 12)
  const numsWeek = [...new Set(Object.entries(ls.items).filter(([k, it]) => k.startsWith('num:') && it.last >= weekAgo).flatMap(([k]) => (k.match(/\d+/g) ?? []).map(Number)).filter((n) => n >= 1 && n <= 10))].sort((a, b) => a - b).slice(0, 6)
  return (
    <div className="stack">
      <p className="note">🎯 이번 주 찍은 것 같은 답 {quickN}개 <small>(나오자마자 누르거나 같은 자리만 누른 답 — 「해냈다」 계산에서 뺌)</small></p>
      {newKo.length > 0 && <p className="note">🆕 이번 주에 새로 읽은 글자: {newKo.join('·')}</p>}
      <Tap className="toolbtn" onTap={() => setSheet(true)}>🖨️ 한글·수 활동지 (이번 주 글자와 숫자)</Tap>
      {sheet && <Suspense fallback={null}><KoNumSheet letters={newKo.length ? newKo.slice(0, 6) : ['가', '나', '다', '라']} nums={numsWeek.length >= 3 ? numsWeek : [3, 5, 7, 9]} onClose={() => setSheet(false)} /></Suspense>}
      <p className="note">오늘 만난 영어 낱말 {today.length}개 (새 낱말 {fresh.length}/{kidConfig().learn.newWordsPerDay}) · 모은 낱말 모두 {all.length}개</p>
      {today.length > 0 && <p className="note">오늘: {today.map(([w, x]) => `${w}(${x.src.map((s) => SRC[s] ?? s).join('·')})`).join(', ')}</p>}
      {good.length > 0 && <p className="note">⭐ 잘하는 낱말: {good.map(([w]) => w).join(', ')}</p>}
      {missed.length > 0 && <p className="note">🔁 자주 헷갈린 낱말: {missed.map(([w, x]) => `${w}(${x.miss})`).join(', ')}</p>}
      {due.length > 0 && <p className="note">📅 오늘 다시 볼 낱말 (틀린 다음 날·3일·7일): {due.join(', ')}</p>}
      <p className="note">학습 단계 — 영역마다 따로 (「자동」은 시작 놀이와 해낸 정도로 정해짐, 개월 수는 대략): {row && `${row.age}`}</p>
      {/* 13차 G: 오늘 집에서 한마디 (지금 배우는 기술에서, 날마다 다른 영역) */}
      {tip && <p className="note" style={{ background: '#FFF6DC', padding: '10px 14px', borderRadius: 14 }}>💬 <b>오늘 집에서 이렇게 말해 보세요</b> — {tip}</p>}
      {AREAS.map((a) => {
        const w = weekSummary(a)
        const fresh = (w.newDone.length ? w.newDone : w.learning).slice(0, 3)
        const again = [...new Set(Object.values(ls.items).filter((it) => it.miss > 0 && skillById(it.skill)?.area === a && (it.due || it.last >= weekAgo)).map((it) => skillById(it.skill)!.name))].slice(0, 3)
        return (
        <div key={a} className="stack">
          <p className="note"><b>{AREA_NAME[a]}</b> 지금 {areaStage(a, ls)}단계{ls.parent[a] ? ' (어른이 정함)' : placed(a, ls) ? ' (자동' + (a === 'ko' || a === 'en' ? ' — 한글·영어는 둘 다 해내면 같이 올라가요' : '') + ')' : ' (시작 놀이 전 — 기본값)'}</p>
          <p className="note">{w.newDone.length ? '🌱 이번 주 새로 해낸 것' : '🌱 지금 배우는 것'}: {fresh.join(' · ') || '아직 없어요'}</p>
          <p className="note">🔁 다시 볼 것: {again.join(' · ') || '없어요'}</p>
          {a === 'ko' && <p className="note">📖 한글을 <b>읽고 고르는</b> 문제는 여기서 2단계 이상을 직접 눌렀을 때만 나와요. 그 전에는 듣고 그림을 골라요.</p>}
          <div className="seg">
            {([0, 1, 2, 3, 4] as const).map((s) => (
              <Tap key={s} aria-pressed={ls.parent[a] === s} onTap={() => setParentStage(a, s)}>{s === 0 ? '자동' : `${s}단계`}</Tap>
            ))}
          </div>
        </div>
        )
      })}
    </div>
  )
}
