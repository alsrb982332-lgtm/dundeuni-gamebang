import { Tap } from '../../shared/Tap'
import { Pic } from '../../shared/art/Pic'
import { STEPS, tlStore, todayState, type StepId } from './store'
import css from './band.module.css'

/* 24차 (2026-12-26, 부모 요청): 메인 위 「오늘 하면 재밌는 놀이」 띠 — 예전 「📅 오늘의 학습 가 → 🔢 → abc → 🎮」 한 줄 글씨를 바꿈
   - 「학습」이라는 말은 쓰지 않음 (아이가 거부감) · 제목은 크게, 차례는 제목과 다른 모양(그림 + 이름 칩)으로 구분
   - 「가」→「한글」, 「abc」→「영어」, 수·생각은 요일마다 (num-think 의 mathDay 와 같은 규칙: 홀수 요일 = 수) */
export const stepLabel = (s: StepId, d = new Date()): [string, string] => {
  if (s === 'ko') return ['📖', '한글']
  if (s === 'mt') return d.getDay() % 2 === 1 ? ['🔢', '숫자'] : ['💡', '생각']
  if (s === 'en') return ['🔤', '영어']
  return ['🎮', '자유 놀이']
}

export function TodayBand({ onTap }: { onTap: () => void }) {
  tlStore.use()
  const st = todayState()
  const at = STEPS.indexOf(st.step)
  return (
    <Tap className={css.band} aria-label="오늘 하면 재밌는 놀이" onTap={onTap}>
      <span className={css.title}><Pic e="🌟" className={css.titlePic} /><span>오늘 하면<br />재밌는 놀이</span></span>
      <span className={css.chips}>
        {STEPS.map((s, k) => {
          const [e, label] = stepLabel(s)
          return (
            <span key={s} className={css.chip + (k < at ? ' ' + css.done : k === at ? ' ' + css.now : '')}>
              <Pic e={k < at ? '⭐' : e} className={css.chipPic} />
              <b>{label}</b>
            </span>
          )
        })}
      </span>
      <span className={css.go}><Pic e="▶️" className={css.goPic} /></span>
    </Tap>
  )
}
