import { cx } from '../cx'
import { useMemo, type CSSProperties } from 'react'
import { Tap } from '../../../shared/Tap'
import { StarSticker, PALETTE } from '../../../shared/art/Art'
import { CharTap, LiveDundun, LiveFriend } from '../../../shared/actor/Live'
import { say } from '../../../shared/useVoice'
import { sfx } from '../../../shared/sfx'
import { Eye as PEye } from '../../../shared/art/parts'
import type { Settings } from '../progress'

const TITLE = '형아랑 같이'
const DECO = ['🌉', '🧱', '🎨', '📦', '🖐️', '💛', '⭐', '🌈']

export function Start({ s, total, onStart, onBoard, onSettings, onPuzzle }: { s: Settings; total: number; onStart: () => void; onBoard: () => void; onSettings: () => void; onPuzzle?: () => void }) {
  const deco = useMemo(
    () => Array.from({ length: 14 }, (_, k) => ({ e: DECO[k % DECO.length], l: Math.random() * 92, t: Math.random() * 90, fs: 26 + Math.random() * 26, d: 3 + Math.random() * 3, dl: Math.random() * 5, r: Math.random() * 40 - 20 })),
    [],
  )
  let i = 0
  return (
    <div className={cx('start')}>
      <div className={cx('deco')} aria-hidden="true">
        {deco.map((d, k) => (
          <span key={k} style={{ left: d.l + '%', top: d.t + '%', '--fs': d.fs + 'px', '--dur': d.d + 's', '--dl': -d.dl + 's', '--rot': d.r + 'deg' } as CSSProperties}>{d.e}</span>
        ))}
      </div>
      <Tap className={cx('icon small start-set')} aria-label="어른 설정" onTap={onSettings}>⚙️</Tap>
      <div className={cx('maker')}>💛 든든이 교육 게임</div>
      <h1 className={cx('title')} aria-label={TITLE}>
        {[...TITLE].map((ch, k) => (ch === ' ' ? <span key={k} className={cx('sp')} /> : <span key={k} style={{ '--i': i++ } as CSSProperties}>{ch}</span>))}
      </h1>
      <CharTap className={cx('hero trio')} aria-label="든든이와 친구들" onTap={() => { sfx.boing(); say('hello') }}>
        <LiveFriend kind={s.hyeongKind} color={PALETTE[s.hyeongColor]} mood="happy" wave />
        <LiveDundun mood="joy" />
        <LiveFriend kind={s.dongKind} color={PALETTE[s.dongColor]} mood="happy" />
      </CharTap>
      <Tap className={cx('big-btn bounce')} onTap={onStart}>▶ 시작</Tap>
      <Tap className={cx('big-btn soft')} aria-label="우리 별 스티커판" onTap={onBoard}>
        <StarSticker style={{ width: 48, height: 48 }} /> 우리 별 {total}
      </Tap>
      {/* 이 게임 안에 들어가는 게임: 쏙쏙 퍼즐 (2026-11-30) */}
      {onPuzzle && (
        <Tap className={cx('big-btn soft puzzle-door')} aria-label="쏙쏙 퍼즐" onTap={() => { sfx.pop(); onPuzzle() }}>
          <svg viewBox="0 0 100 100" width="64" height="64" aria-hidden="true">
            <path d="M14 30 H40 Q36 14 50 14 Q64 14 60 30 H86 V56 Q70 52 70 66 Q70 80 86 76 V90 H14Z" fill="#F7B4C4" stroke="#3B3651" strokeWidth="5" strokeLinejoin="round" />
            <PEye cx={36} cy={56} r={6} /><PEye cx={56} cy={56} r={6} /><path d="M38 70 Q46 78 54 70" fill="none" stroke="#7A2E3B" strokeWidth="4" strokeLinecap="round" />
          </svg>
          쏙쏙 퍼즐
        </Tap>
      )}
    </div>
  )
}
