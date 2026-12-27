import FACING from '../shared/art/facing.json'
import { flipFor, type Dir } from '../shared/art/facing'
import { Pic } from '../shared/art/Pic'

/* 21차 1-3 점검 화면 (#/dev/moving): 움직이는 그림을 모두 모아 왼쪽·오른쪽으로 보냄 — 앞을 보고 가야 함 (뒷걸음이면 facing.json 을 고침) */
const ALL = [...FACING.left, ...FACING.right]
const css = `@keyframes mvL{from{transform:translateX(130px)}to{transform:translateX(-10px)}}@keyframes mvR{from{transform:translateX(-10px)}to{transform:translateX(130px)}}`
export default function MovingPage() {
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'auto', background: '#eaf6ff', padding: 10, touchAction: 'pan-y' }} data-scroll>
      <style>{css}</style>
      {(['left', 'right'] as Dir[]).map((dir) => (
        <section key={dir}>
          <h2 style={{ margin: '4px 0' }}>{dir === 'left' ? '← 왼쪽으로' : '오른쪽으로 →'}</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 6 }}>
            {ALL.map((e) => (
              <div key={e} data-move={dir} data-e={e} data-flip={flipFor(e, dir) ? '' : undefined} style={{ background: '#fff', borderRadius: 12, height: 64, overflow: 'hidden' }}>
                <span data-anim-scope="" style={{ display: 'inline-block', animation: `${dir === 'left' ? 'mvL' : 'mvR'} 3s linear infinite` }}>
                  <Pic e={e} style={{ width: 56, height: 56, ...(flipFor(e, dir) ? { transform: 'scaleX(-1)' } : {}) }} />
                </span>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
