import { Tap } from '../shared/Tap'
import css from '../games/english-town/print/print.module.css'

/* 19차 4-5: 🖨️ 한글·수 활동지 1장 (부모 설정 → 배움 기록) — 영어 활동지와 같은 방식(A4 흑백, 브라우저 인쇄)
   위: 이번 주에 읽은 글자를 테두리 글씨로 3번씩 따라 쓰기 · 아래: 숫자를 쓰고 그 수만큼 동그라미 색칠 */
const outline = { fill: 'none', stroke: '#888', strokeWidth: 1.6, strokeDasharray: '4 3' } as const

export default function KoNumSheet({ letters, nums, onClose }: { letters: string[]; nums: number[]; onClose: () => void }) {
  return (
    <div className={css.root} data-raw="">
      <div className={css.bar}>
        <b>🖨️ 한글·수 활동지</b>
        <p className="note">이번 주에 읽은 글자 {letters.join('·')} 와 숫자 {nums.join('·')} 로 만들어요.</p>
        <div className={css.barBtns}>
          <Tap className="toolbtn" onTap={() => window.print()}>🖨️ 인쇄하기 (A4)</Tap>
          <Tap className="toolbtn" onTap={onClose}>닫기</Tap>
        </div>
      </div>
      <div className={css.printArea}>
        <section className={css.sheet}>
          <h2>글자 따라 쓰기 <small>이번 주에 읽은 글자</small></h2>
          {letters.map((c) => (
            <svg key={c} viewBox="0 0 600 120" style={{ width: '100%' }}>
              <text x="10" y="98" fontSize="104" fontFamily="Jua, sans-serif">{c}</text>
              {[150, 300, 450].map((x) => <g key={x}><rect x={x} y="8" width="112" height="108" rx="10" fill="none" stroke="#ccc" /><text x={x + 4} y="98" fontSize="104" fontFamily="Jua, sans-serif" {...outline}>{c}</text></g>)}
            </svg>
          ))}
          <h2 style={{ marginTop: 18 }}>숫자 쓰고 세기 <small>쓰고, 그만큼 동그라미 색칠</small></h2>
          {nums.map((n) => (
            <svg key={n} viewBox="0 0 600 90" style={{ width: '100%' }}>
              <text x="10" y="76" fontSize="76" fontFamily="Jua, sans-serif" {...outline}>{n}</text>
              {Array.from({ length: 10 }, (_, k) => <circle key={k} cx={130 + k * 46} cy="46" r="18" fill="none" stroke="#999" strokeWidth="2" />)}
            </svg>
          ))}
        </section>
      </div>
    </div>
  )
}
